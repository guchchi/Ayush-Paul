import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import Stripe from "stripe";
import dotenv from "dotenv";
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import { Resend } from "resend";
import {
  checkAndRecordBotUsage,
  checkBotCircuitBreaker,
  checkWaitlistIpLimit,
  maybeTripOnGitHubStatus,
} from "./src/lib/gitglow/bot-guard";

dotenv.config();
dotenv.config({ path: ".env.local" });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  // Initialize Firebase Admin
  if (admin.apps.length === 0) {
    const serviceAccountPath = path.resolve(process.cwd(), "service-account.json");
    if (fs.existsSync(serviceAccountPath)) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath)
      });
    } else {
      admin.initializeApp({
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      });
    }
  }
  const db = getFirestore(admin.app(), process.env.VITE_FIREBASE_FIRESTORE_DB_ID);
  
  const verifyIdToken = async (req: express.Request): Promise<string | null> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }
    const token = authHeader.split("Bearer ")[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      return decodedToken.uid;
    } catch (error) {
      return null;
    }
  };

  const getDb = () => db;

  // Initialize Stripe lazily
  let stripe: Stripe | null = null;
  const getStripe = () => {
    if (!stripe) {
      const key = process.env.STRIPE_SECRET_KEY;
      if (!key) {
        throw new Error("STRIPE_SECRET_KEY is not defined");
      }
      stripe = new Stripe(key);
    }
    return stripe;
  };

  app.use(express.json());

  // API Route: Create Checkout Session (Product & Support)
  app.post("/api/create-checkout-session", async (req, res) => {
    try {
      const { productId, userId, email, amount, tierName, creatorCode, couponCode } = req.body;

      // Handle donation tier purchase (legacy support)
      if (amount && tierName) {
        const validTiers = [99, 299, 999];
        if (!validTiers.includes(amount)) {
          return res.status(400).json({ error: "Invalid support tier" });
        }

        const stripeClient = getStripe();
        const session = await stripeClient.checkout.sessions.create({
          payment_method_types: ["card", "upi"],
          line_items: [
            {
              price_data: {
                currency: "inr",
                product_data: {
                  name: `Support Ayush Paul - ${tierName}`,
                  description: "Thank you for supporting my work and projects!",
                  images: ["https://ayushpaul.in/og-image.png"],
                },
                unit_amount: amount * 100,
              },
              quantity: 1,
            },
          ],
          mode: "payment",
          success_url: `${process.env.APP_URL || "http://localhost:3000"}/success`,
          cancel_url: `${process.env.APP_URL || "http://localhost:3000"}/cancel`,
        });

        return res.json({ url: session.url });
      }

      // Handle product purchase flow
      if (!productId || !userId) {
        return res.status(400).json({ error: "Missing required parameters (productId or userId)" });
      }

      const decodedUid = await verifyIdToken(req);
      if (!decodedUid) {
        return res.status(401).json({ error: "Unauthorized: Invalid or missing token" });
      }
      if (decodedUid !== userId) {
        return res.status(403).json({ error: "Forbidden: User ID mismatch" });
      }

      // 1. Fetch Product from Firestore
      const productDoc = await db.collection("products").doc(productId).get();
      if (!productDoc.exists) {
        return res.status(404).json({ error: "Product not found" });
      }

      const product = productDoc.data();
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      if (product.type === "free" && !product.stripePriceId) {
        return res.status(400).json({ error: "Invalid product for checkout (free product)" });
      }

      if (!product.stripePriceId) {
        return res.status(400).json({ error: "Product not configured with a Stripe Price ID" });
      }

      // 1.5. Prevent Duplicate Purchases
      const userDoc = await db.collection("users").doc(userId).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        const ownedProducts = userData?.ownedProducts || {};
        if (ownedProducts[productId] === "premium") {
          return res.status(400).json({ error: "You already own the Premium tier for this product." });
        }
      }

      const stripeClient = getStripe();
      
      // Determine the base URL for redirects (Success/Cancel)
      const protocol = req.headers["x-forwarded-proto"] || "http";
      const host = req.headers.host || "localhost:3000";
      const appUrl = process.env.APP_URL || `${protocol}://${host}`;

      // 2. Retrieve Price from Stripe to determine mode
      const stripePrice = await stripeClient.prices.retrieve(product.stripePriceId);
      const mode = stripePrice.type === 'recurring' ? 'subscription' : 'payment';
      const effectivePrice = Number(product.salePrice) || Number(product.basePrice) || (stripePrice.unit_amount ? stripePrice.unit_amount / 100 : 0);

      // 3. Build metadata with creator commission info if applicable
      const metadata: Record<string, string> = {
        productId,
        userId,
        productTitle: product?.title || '',
        originalPrice: String(effectivePrice),
      };
      if (creatorCode) {
        const normalizedCreator = creatorCode.trim().toUpperCase();
        metadata.creatorCode = normalizedCreator;
        try {
          const creatorQuery = await db.collection('creator_codes').where('code', '==', normalizedCreator).limit(1).get();
          if (!creatorQuery.empty) {
            const creatorData = creatorQuery.docs[0].data();
            metadata.commissionPercent = String(creatorData.creatorCommissionPercent || creatorData.commissionRate || 10);
          } else {
            metadata.commissionPercent = '10';
          }
        } catch {
          metadata.commissionPercent = '10';
        }
      }
      if (couponCode) {
        metadata.couponCode = couponCode.trim().toUpperCase();
      }

      // 4. Create Stripe Checkout Session
      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ["card", "upi"], // Optimized for Indian Users
        line_items: [
          {
            price_data: {
              currency: 'inr',
              product_data: {
                name: product.title || 'Product',
                images: product.thumbnail ? [product.thumbnail] : undefined,
              },
              unit_amount: effectivePrice * 100,
            },
            quantity: 1,
          },
        ],
        mode: mode,
        success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}&product_id=${productId}`,
        cancel_url: `${appUrl}/products/${product.slug || product.productId || productId || "unknown"}?payment=cancelled`,
        metadata,
        customer_email: email || undefined,
      });

      return res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe Session Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API Route: Create Donation Session
  app.post("/api/create-donation-session", async (req, res) => {
    try {
      const { amount, userId } = req.body;
      if (!amount) {
        return res.status(400).json({ error: "Missing donation amount" });
      }

      const stripeClient = getStripe();
      const appUrl = process.env.APP_URL || "http://localhost:3000";

      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ["card", "upi"],
        line_items: [
          {
            price_data: {
              currency: "inr", // Donations use INR
              product_data: {
                name: "Donation: Support Open Innovation",
                description: "Thank you for supporting Ayush Paul's engineering research.",
                images: ["https://ayushpaul.in/founder.png"],
              },
              unit_amount: amount * 100,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/vault?donation=success`,
        cancel_url: `${appUrl}/thank-you`,
        metadata: {
          type: "donation",
          userId: userId || "anonymous",
        },
      });

      return res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe Donation Error:", error.message);
      return res.status(500).json({ error: "Failed to create donation session" });
    }
  });

  // API Route: Verify Checkout Session
  app.post("/api/verify-checkout-session", async (req, res) => {
    try {
      const { sessionId, userId } = req.body;
      if (!sessionId || !userId) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const decodedUid = await verifyIdToken(req);
      if (!decodedUid) {
        return res.status(401).json({ error: "Unauthorized: Invalid or missing token" });
      }
      if (decodedUid !== userId) {
        return res.status(403).json({ error: "Forbidden: User ID mismatch" });
      }

      const stripeClient = getStripe();
      const session = await stripeClient.checkout.sessions.retrieve(sessionId);

      if (session.payment_status !== "paid") {
        return res.status(400).json({ error: "Session has not been paid yet" });
      }

      const metaUserId = session.metadata?.userId;
      const productId = session.metadata?.productId;

      if (!productId) {
        return res.status(400).json({ error: "No product ID found in session metadata" });
      }

      if (metaUserId !== userId) {
        return res.status(403).json({ error: "Unauthorized: User ID mismatch" });
      }

      // Idempotently update user's ownedProducts map in Firestore
      const userRef = db.collection("users").doc(userId);
      const existingSnap = await userRef.get();
      const currentOwned = existingSnap.exists ? (existingSnap.data()?.ownedProducts || {}) : {};
      currentOwned[productId] = "premium";
      await userRef.set({
        ownedProducts: currentOwned,
        purchasedProducts: admin.firestore.FieldValue.arrayUnion(productId)
      }, { merge: true });

      // Idempotently log to purchases collection
      const purchaseQuery = await db.collection("purchases").where("stripeSessionId", "==", sessionId).get();
      if (purchaseQuery.empty) {
        const originalPrice = Number(session.metadata?.originalPrice) || (session.amount_subtotal || 0) / 100 || (session.amount_total || 0) / 100;
        await db.collection("purchases").add({
          userId,
          productId,
          stripeSessionId: sessionId,
          amountTotal: session.amount_total,
          originalPrice: Math.round(originalPrice * 100),
          currency: session.currency,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          status: "completed",
          ...(session.metadata?.creatorCode ? { creatorCode: session.metadata.creatorCode } : {}),
          ...(session.metadata?.couponCode ? { couponCode: session.metadata.couponCode } : {}),
        });

        // Also log safe public purchase for SocialProofTicker
        await db.collection("public_purchases").add({
          productId,
          productTitle: session.metadata?.productTitle || '',
          currency: session.currency,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // Track coupon usage
        const couponCode = session.metadata?.couponCode;
        if (couponCode) {
          const couponQuery = await db.collection('coupons').where('code', '==', couponCode).limit(1).get();
          if (!couponQuery.empty) {
            await db.collection('coupons').doc(couponQuery.docs[0].id).update({
              usedCount: admin.firestore.FieldValue.increment(1),
              lastUsedAt: admin.firestore.FieldValue.serverTimestamp(),
            }).catch((err: any) => console.warn(`[Coupon] Could not increment ${couponCode}: ${err.message}`));
          }
        }

        // Process creator commission
        const creatorCode = session.metadata?.creatorCode;
        const normalizedCreatorCode = creatorCode?.trim().toUpperCase();
        if (normalizedCreatorCode) {
          try {
            const originalPrice = Number(session.metadata?.originalPrice) || (session.amount_subtotal || 0) / 100 || (session.amount_total || 0) / 100;
            const amountPaid = (session.amount_total || 0) / 100;
            const discountApplied = Math.max(0, originalPrice - amountPaid);
            const commissionPercent = Number(session.metadata?.commissionPercent) || 10;
            const commission = +(originalPrice * commissionPercent / 100).toFixed(2);

            const creatorQuery = await db.collection('creator_codes').where('code', '==', normalizedCreatorCode).limit(1).get();
            if (!creatorQuery.empty) {
              const creatorDoc = creatorQuery.docs[0];
              const creatorData = creatorDoc.data()!;

              // Block commission for inactive creators
              if (creatorData.isActive === false) {
                console.warn(`[Creator] Server: Creator "${normalizedCreatorCode}" is inactive — skipping commission`);
              } else {
                await db.collection('creator_sales_log').add({
                  creatorCode: normalizedCreatorCode,
                  creatorName: creatorData.creatorName || 'Creator',
                  orderId: sessionId,
                  productId,
                  productTitle: session.metadata?.productTitle || '',
                  userId,
                  originalPrice,
                  paidAmount: amountPaid,
                  discountApplied,
                  commission,
                  commissionPercent,
                  currency: session.currency || 'inr',
                  timestamp: admin.firestore.FieldValue.serverTimestamp(),
                });
                await db.collection('creator_codes').doc(creatorDoc.id).update({
                  totalSales: admin.firestore.FieldValue.increment(1),
                  totalRevenue: admin.firestore.FieldValue.increment(originalPrice),
                  totalCommission: admin.firestore.FieldValue.increment(commission),
                  totalCustomers: admin.firestore.FieldValue.increment(1),
                  updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
              }
            } else {
              console.warn(`[Creator] Code "${normalizedCreatorCode}" not found in creator_codes`);
            }
          } catch (creatorError) {
            console.error('[Creator] Failed to process commission:', creatorError);
          }
        }
      }

      return res.json({ success: true, productId });
    } catch (error: any) {
      console.error("Stripe verification error:", error.message);
      return res.status(500).json({ error: error.message || "Failed to verify payment session" });
    }
  });

  // API Route: Chat (AI Assistant)
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, systemPrompt } = req.body;
      const apiKey = process.env.GOOGLE_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "GOOGLE_API_KEY is not set in local .env" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(apiKey);
      
      const modelsToTry = ["gemini-1.5-flash-8b", "gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash"];
      let lastError = null;

      for (const modelId of modelsToTry) {
        try {
          const model = genAI.getGenerativeModel({ 
            model: modelId,
            systemInstruction: systemPrompt
          });
          
          const chat = model.startChat({
            history: (messages || []).slice(0, -1).map((m: any) => ({
              role: m.role === 'ai' ? 'model' : 'user',
              parts: [{ text: m.text }]
            })),
            generationConfig: { maxOutputTokens: 800 },
          });

          const lastUserMessage = messages[messages.length - 1]?.text || "Hello";
          const result = await chat.sendMessage(lastUserMessage);
          const response = await result.response;
          return res.json({ text: response.text() });
        } catch (err: any) {
          console.error(`Local AI model ${modelId} failed:`, err.message);
          lastError = err;
          // Continue to the next model
        }
      }

      throw lastError || new Error("All local AI models failed.");
    } catch (error: any) {
      console.error("Local AI Error:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // API Route: Secure Content Publishing (AI Hub)
  app.post("/api/publish-content", async (req, res) => {
    try {
      const apiKey = req.headers["x-api-key"];
      const secretKey = process.env.PUBLISH_API_KEY;

      if (!secretKey || apiKey !== secretKey) {
        return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
      }

      const { type, data } = req.body;
      const collectionName = type === "project" ? "projects" : type === "update" ? "updates" : "blogPosts";

      // Auto-generate slug if missing
      if (data.title && !data.slug) {
        data.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      }

      // Add timestamps
      data.createdAt = admin.firestore.FieldValue.serverTimestamp();
      data.updatedAt = admin.firestore.FieldValue.serverTimestamp();

      console.log(`📡 Attempting to write to collection: ${collectionName} in database: ${process.env.VITE_FIREBASE_FIRESTORE_DB_ID || '(default)'}`);
      
      const docId = data.slug || `post-${Date.now()}`;
      await db.collection(collectionName).doc(docId).set(data);
      
      console.log(`✅ SUCCESSFULLY PUBLISHED: ${docId}`);
      
      res.json({ 
        success: true, 
        id: docId, 
        url: `/${type === 'blog' ? 'blog' : 'projects'}/${data.slug}` 
      });
    } catch (error: any) {
      console.error("Publishing Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // GitGlow Waitlist Notification Endpoint
  app.post("/api/gitglow/waitlist", async (req, res) => {
    try {
      const forwarded = req.headers["x-forwarded-for"];
      const clientIp =
        (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() ||
        req.socket?.remoteAddress ||
        "unknown";
      const ipGuard = checkWaitlistIpLimit(clientIp);
      if (!ipGuard.allowed) {
        return res.status(ipGuard.status || 429).json({ error: ipGuard.error });
      }

      const { badgeName, email, githubUsername } = req.body || {};
      const cleanBadge = typeof badgeName === "string" ? badgeName.trim() : "";
      const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      const cleanGithub = typeof githubUsername === "string" ? githubUsername.trim().replace(/^@/, "") : "";

      if (!cleanBadge) {
        return res.status(400).json({ error: "Badge name is required." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }

      const docId = `${cleanBadge.toLowerCase().replace(/[^a-z0-9]+/g, "-")}__${cleanEmail.replace(/[^a-z0-9@._-]/g, "_")}`;
      await db.collection("gitglow_waitlist").doc(docId).set(
        {
          badgeName: cleanBadge,
          email: cleanEmail,
          githubUsername: cleanGithub || null,
          source: "gitglow-roadmap",
          updatedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
        { merge: true }
      );

      let emailSent = false;
      if (process.env.RESEND_API_KEY) {
        try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL || "GitGlow <hello@ayushpaul.in>",
            to: cleanEmail,
            subject: `You're on the GitGlow waitlist for ${cleanBadge}`,
            html: `<p>You're on the list for <strong>${cleanBadge}</strong>. We'll notify you as soon as it's ready.</p>`,
          });
          emailSent = true;
        } catch (mailErr) {
          console.warn("[GitGlow Waitlist] Resend skipped:", mailErr);
        }
      }

      return res.status(200).json({ ok: true, emailSent });
    } catch (err: any) {
      console.error("[GitGlow Waitlist] Error:", err);
      return res.status(500).json({ error: err?.message || "Could not save notification request." });
    }
  });

  // GitGlow Live GitHub Achievements Scanner (Ground Truth)
  const achievementsCache = new Map<string, { achievements: string[]; timestamp: number }>();
  app.get("/api/gitglow/achievements/:username", async (req, res) => {
    try {
      const { username } = req.params;
      const clean = username.trim().replace(/^@/, "").toLowerCase();
      const cached = achievementsCache.get(clean);
      if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
        return res.json({ username: clean, achievements: cached.achievements });
      }

      const ghRes = await fetch(`https://github.com/${encodeURIComponent(clean)}?tab=achievements`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!ghRes.ok) {
        return res.status(ghRes.status).json({ achievements: [] });
      }
      const html = await ghRes.text();
      const slugMatches = Array.from(html.matchAll(/data-achievement-slug="([^"]+)"/g)).map((m) => m[1]);
      const queryMatches = Array.from(html.matchAll(/[?&]achievement=([a-z0-9-]+)/gi)).map((m) => m[1].toLowerCase());
      const unique = Array.from(new Set([...slugMatches, ...queryMatches]));
      achievementsCache.set(clean, { achievements: unique, timestamp: Date.now() });
      res.json({ username: clean, achievements: unique });
    } catch (err: any) {
      res.status(500).json({ error: err.message, achievements: [] });
    }
  });

  // GitGlow Automated Companion Bot Endpoints
  app.get("/api/gitglow/bot/status", (req, res) => {
    const hasToken = Boolean(process.env.GITGLOW_BOT_TOKEN);
    res.json({
      botConfigured: hasToken,
      botHandle: process.env.GITGLOW_BOT_USERNAME || "gitglow-agent",
      message: hasToken
        ? "Automated companion bot active."
        : "Bot token not configured in .env. Using 1-Click Branch Protection Override mode.",
    });
  });

  app.post("/api/gitglow/bot/accept-invite", async (req, res) => {
    try {
      const { invitationId, owner, repo } = req.body;
      const botToken = process.env.GITGLOW_BOT_TOKEN;
      if (!botToken) {
        return res.status(503).json({
          error: "GITGLOW_BOT_TOKEN not configured in server environment.",
        });
      }

      let targetInviteId = invitationId;

      // If invitationId not provided, search pending invitations for gitglow-agent
      if (!targetInviteId && owner && repo) {
        const listRes = await fetch("https://api.github.com/user/repository_invitations", {
          headers: {
            Accept: "application/vnd.github.v3+json",
            Authorization: `Bearer ${botToken}`,
          },
        });
        if (listRes.ok) {
          const invites = await listRes.json();
          const match = Array.isArray(invites) && invites.find((inv: any) => 
            inv.repository?.owner?.login?.toLowerCase() === owner.toLowerCase() &&
            inv.repository?.name?.toLowerCase() === repo.toLowerCase()
          );
          if (match) {
            targetInviteId = match.id;
          }
        }
      }

      if (!targetInviteId) {
        // Check if bot is already a collaborator
        if (owner && repo) {
          const botUser = process.env.GITGLOW_BOT_USERNAME || "gitglow-agent";
          const checkRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(botUser)}`, {
            headers: {
              Accept: "application/vnd.github.v3+json",
              Authorization: `Bearer ${botToken}`,
            },
          });
          if (checkRes.status === 204) {
            return res.json({ success: true, message: "Bot is already an active collaborator on repository" });
          }
        }
        return res.status(400).json({ error: "Missing invitationId or matching repository invitation" });
      }

      const patchRes = await fetch(`https://api.github.com/user/repository_invitations/${encodeURIComponent(targetInviteId)}`, {
        method: "PATCH",
        headers: {
          Accept: "application/vnd.github.v3+json",
          Authorization: `Bearer ${botToken}`,
        },
      });

      if (!patchRes.ok) {
        const err = await patchRes.json().catch(() => ({}));
        return res.status(patchRes.status).json({ error: err.message || "Failed to accept repository invitation" });
      }

      res.json({ success: true, message: "Invitation accepted by GitGlow Companion Bot" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/gitglow/bot/leave-repo", async (req, res) => {
    try {
      const { owner, repo } = req.body;
      const botToken = process.env.GITGLOW_BOT_TOKEN;
      const botUser = process.env.GITGLOW_BOT_USERNAME || "gitglow-agent";
      if (!botToken || !owner || !repo) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(botUser)}`, {
        method: "DELETE",
        headers: {
          Accept: "application/vnd.github.v3+json",
          Authorization: `Bearer ${botToken}`,
        },
      });

      res.json({ success: true, message: `GitGlow Bot @${botUser} cleanly left repository ${owner}/${repo}` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GitGlow Autonomous Pair Extraordinaire PR Engine
  app.post("/api/gitglow/bot/create-coauthored-pr", async (req, res) => {
    try {
      const { owner, repo, userName, userEmail, userLogin, defaultBranch = "main" } = req.body;
      const botToken = process.env.GITGLOW_BOT_TOKEN;
      const botUser = process.env.GITGLOW_BOT_USERNAME || "gitglow-agent";

      if (!botToken || !owner || !repo) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const guard = checkAndRecordBotUsage("pair", userLogin || owner);
      if (!guard.allowed) {
        return res.status(guard.status || 429).json({ error: guard.error });
      }

      const headers = {
        Accept: "application/vnd.github.v3+json",
        Authorization: `Bearer ${botToken}`,
        "Content-Type": "application/json",
      };

      // 1. Get default branch commit SHA
      const refRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`, {
        headers,
      });
      if (!refRes.ok) {
        return res.status(refRes.status).json({ error: `Could not resolve branch refs/heads/${defaultBranch}` });
      }
      const refData = await refRes.json();
      const baseSha = refData.object.sha;

      // 2. Create feature branch by bot
      const branchSuffix = Date.now().toString().slice(-4);
      const pairBranch = `feat/pair-with-${owner.toLowerCase()}-${branchSuffix}`;
      const branchRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ref: `refs/heads/${pairBranch}`,
          sha: baseSha,
        }),
      });

      if (!branchRes.ok) {
        const err = await branchRes.json().catch(() => ({}));
        return res.status(branchRes.status).json({ error: err.message || "Bot failed to create pair branch" });
      }

      // 3. Create Dual Co-Authored Commits on the Branch (Discussion #20481 Standard)
      const resolvedUserName = userName || userLogin || owner;
      const resolvedUserEmail = userEmail || `${owner}@users.noreply.github.com`;

      // Commit 1: Authored by the User, co-authored by the Bot
      const file1Path = `pair-sessions/user-${branchSuffix}.md`;
      const file1Content = Buffer.from(`# Pair Programming Sprint\n\n- Primary Author: @${owner}\n- Partner: @${botUser}\n- Timestamp: ${new Date().toISOString()}\n`).toString("base64");
      const commit1Message = `feat(collab): initiate pairing session #${branchSuffix}\n\nCo-authored-by: ${botUser} <356865526+${botUser}@users.noreply.github.com>`;

      const file1Res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(file1Path)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: commit1Message,
          content: file1Content,
          branch: pairBranch,
          author: {
            name: resolvedUserName,
            email: resolvedUserEmail,
          },
          committer: {
            name: resolvedUserName,
            email: resolvedUserEmail,
          },
        }),
      });

      if (!file1Res.ok) {
        const err = await file1Res.json().catch(() => ({}));
        return res.status(file1Res.status).json({ error: err.message || "Failed to commit user pairing patch" });
      }

      // Commit 2: Authored by the Bot, co-authored by the User
      const file2Path = `pair-sessions/partner-${branchSuffix}.md`;
      const file2Content = Buffer.from(`# Partner Collaboration Record\n\n- Verified Partner: @${botUser}\n- Co-Author: @${owner}\n- Timestamp: ${new Date().toISOString()}\n`).toString("base64");
      const commit2Message = `feat(collab): partner signoff #${branchSuffix}\n\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>`;

      const file2Res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(file2Path)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: commit2Message,
          content: file2Content,
          branch: pairBranch,
          author: {
            name: botUser,
            email: `356865526+${botUser}@users.noreply.github.com`,
          },
          committer: {
            name: botUser,
            email: `356865526+${botUser}@users.noreply.github.com`,
          },
        }),
      });

      if (!file2Res.ok) {
        const err = await file2Res.json().catch(() => ({}));
        return res.status(file2Res.status).json({ error: err.message || "Failed to commit partner co-authored patch" });
      }

      // 4. Bot opens Pull Request into defaultBranch
      const prRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: `feat(collab): pair programming session with @${owner} #${branchSuffix}`,
          head: pairBranch,
          base: defaultBranch,
          body: `### Pair Extraordinaire Qualification\n\nThis pull request is created by **@${botUser}** and officially co-authored by **@${owner}** via RFC Git trailer:\n\`\`\`\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>\n\`\`\`\n\nMerging this PR qualifies **@${owner}** for the official GitHub **Pair Extraordinaire** achievement!`,
        }),
      });

      if (!prRes.ok) {
        const err = await prRes.json().catch(() => ({}));
        return res.status(prRes.status).json({ error: err.message || "Bot failed to open Pull Request" });
      }

      const pr = await prRes.json();
      return res.json({
        success: true,
        number: pr.number,
        id: pr.id,
        title: pr.title,
        html_url: pr.html_url,
        headBranch: pairBranch,
        baseBranch: defaultBranch,
        primaryAuthor: botUser,
        coAuthorName: resolvedUserName,
        coAuthorEmail: resolvedUserEmail,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ── Galaxy Brain Automation Endpoints ──
  const GALAXY_BRAIN_REPO_ID = "R_kgDOVvDYUg";
  const GALAXY_BRAIN_CATEGORY_ID = "DIC_kwDOVvDYUs4DLLMD"; // Q&A Category

  const GALAXY_QUESTION_POOL = [
    {
      title: "How to resolve TypeScript 'Type is not assignable to type never' in generic conditional types?",
      body: "I am writing a generic utility helper in TypeScript 5+ and running into `Type is not assignable to never` when filtering union types.\n\n```ts\ntype NonNullable<T> = T extends null | undefined ? never : T;\n```\n\nWhat is the standard and type-safe way to distribute unions or prevent unwanted never reduction?",
      solution: "In TypeScript, conditional types distribute over union types automatically when the type parameter is naked. To prevent distribution or enforce tuple matching, wrap both sides in square brackets:\n\n```ts\ntype SafeMatch<T> = [T] extends [never] ? true : false;\n```\n\nAdditionally, ensure your tsconfig enables `strictNullChecks: true` to prevent `never` from being accidentally coerced during type widening.",
    },
    {
      title: "What is the optimal caching strategy for TanStack Query v5 with React 19 Server Components?",
      body: "With React 19 server components and TanStack Query v5, how should `staleTime` and `gcTime` be tuned to avoid duplicate network waterfalls during client hydration?",
      solution: "In TanStack Query v5, set `staleTime: 60 * 1000` (1 minute) and `gcTime: 5 * 60 * 1000` so queries don't refetch on initial client hydration.\n\n```tsx\n// query-client.ts\nexport const queryClient = new QueryClient({\n  defaultOptions: {\n    queries: {\n      staleTime: 60 * 1000,\n      gcTime: 10 * 60 * 1000,\n      refetchOnWindowFocus: false,\n    },\n  },\n});\n```\n\nWrap server fetching in `dehydrate(queryClient)` so the client automatically reuses the server-rendered snapshot.",
    },
    {
      title: "How to prevent race conditions during asynchronous batch updates in Zustand 5?",
      body: "When two asynchronous actions update the same nested Zustand store slice simultaneously, how do you ensure sequential consistency without corrupting localStorage persistence?",
      solution: "Always use functional state updates inside `set((state) => ({ ... }))` instead of reading from `get()` beforehand. For concurrent async actions, wrap with an `AbortController` or a sequencing promise queue:\n\n```ts\nconst useStore = create<State>((set) => ({\n  counter: 0,\n  incrementSafe: async () => {\n    set((state) => ({ counter: state.counter + 1 }));\n  },\n}));\n```\n\nThis guarantees atomicity across asynchronous microtask intervals.",
    },
  ];

  app.post("/api/gitglow/bot/create-galaxy-discussion", async (req, res) => {
    try {
      const { topicIndex = 0, targetUsername = "developer" } = req.body;
      const botToken = process.env.GITGLOW_BOT_TOKEN;
      if (!botToken) {
        return res.status(503).json({ error: "GITGLOW_BOT_TOKEN not configured." });
      }

      const guard = checkAndRecordBotUsage("galaxy", targetUsername);
      if (!guard.allowed) {
        return res.status(guard.status || 429).json({ error: guard.error });
      }

      const selected = GALAXY_QUESTION_POOL[topicIndex % GALAXY_QUESTION_POOL.length];
      const titleWithTag = `${selected.title} [Session #${Date.now().toString().slice(-4)}]`;

      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${botToken}`,
          "User-Agent": "GitGlow-Engine",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            mutation($repositoryId: ID!, $categoryId: ID!, $title: String!, $body: String!) {
              createDiscussion(input: {
                repositoryId: $repositoryId,
                categoryId: $categoryId,
                title: $title,
                body: $body
              }) {
                discussion {
                  id
                  number
                  url
                }
              }
            }
          `,
          variables: {
            repositoryId: GALAXY_BRAIN_REPO_ID,
            categoryId: GALAXY_BRAIN_CATEGORY_ID,
            title: titleWithTag,
            body: `### Community Technical Question\n\n${selected.body}\n\n*Targeted for discussion by @${targetUsername} on GitGlow Community Hub.*`,
          },
        }),
      });

      const data = await gqlRes.json();
      if (data.errors && data.errors.length > 0) {
        return res.status(400).json({ error: data.errors[0].message });
      }

      const discussion = data.data?.createDiscussion?.discussion;
      res.json({
        success: true,
        discussionId: discussion.id,
        discussionNumber: discussion.number,
        discussionUrl: discussion.url,
        title: titleWithTag,
        body: selected.body,
        suggestedAnswer: selected.solution,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/gitglow/bot/mark-galaxy-answer", async (req, res) => {
    try {
      const cb = checkBotCircuitBreaker();
      if (!cb.allowed) {
        return res.status(cb.status || 503).json({ error: cb.error });
      }
      const { commentId } = req.body;
      const botToken = process.env.GITGLOW_BOT_TOKEN;
      if (!botToken || !commentId) {
        return res.status(400).json({ error: "Missing required commentId or botToken" });
      }

      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${botToken}`,
          "User-Agent": "GitGlow-Engine",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            mutation($commentId: ID!) {
              markDiscussionCommentAsAnswer(input: {
                id: $commentId
              }) {
                discussion {
                  id
                  answer {
                    id
                    isAnswer
                  }
                }
              }
            }
          `,
          variables: {
            commentId,
          },
        }),
      });

      const data = await gqlRes.json();
      if (data.errors && data.errors.length > 0) {
        return res.status(400).json({ error: data.errors[0].message });
      }

      res.json({
        success: true,
        isAnswer: data.data?.markDiscussionCommentAsAnswer?.discussion?.answer?.isAnswer ?? true,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      const host = (req.hostname || "").toLowerCase();
      const isGitGlow = host === "gitglow.in" || host === "www.gitglow.in";
      if (isGitGlow) {
        if (req.path === "/") {
          const homeFile = path.join(distPath, "home-gitglow.html");
          if (fs.existsSync(homeFile)) return res.sendFile(homeFile);
        }
        const cleanHtml = path.join(distPath, `${req.path.replace(/^\/+/, "")}.html`);
        if (req.path !== "/" && fs.existsSync(cleanHtml) && fs.statSync(cleanHtml).isFile()) {
          return res.sendFile(cleanHtml);
        }
        const notFoundFile = path.join(distPath, "404.html");
        if (fs.existsSync(notFoundFile)) {
          return res.status(404).sendFile(notFoundFile);
        }
        return res.status(404).send("Not Found");
      }
      const candidates = ["home-portfolio.html", "index.html"];
      for (const file of candidates) {
        const full = path.join(distPath, file);
        if (fs.existsSync(full)) {
          return res.sendFile(full);
        }
      }
      res.status(404).send("Not Found");
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
