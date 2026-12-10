import React, { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import { AnimatePresence } from "motion/react";

// --- Layouts ---
import { MainLayout } from "./layouts/MainLayout";

// --- Pages (Lazy Loaded) ---
const HomePage = lazy(() => import("./pages/Home").then(m => ({ default: m.HomePage })));
const BlogPage = lazy(() => import("./pages/BlogPage").then(m => ({ default: m.BlogPage })));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage").then(m => ({ default: m.BlogPostPage })));
const AdminPage = lazy(() => import("./pages/AdminPage").then(m => ({ default: m.AdminPage })));
const SuccessPage = lazy(() => import("./pages/SuccessPage").then(m => ({ default: m.SuccessPage })));
const CancelPage = lazy(() => import("./pages/CancelPage").then(m => ({ default: m.CancelPage })));
const AboutPage = lazy(() => import("./pages/AboutPage").then(m => ({ default: m.AboutPage })));
const CollaboratePage = lazy(() => import("./pages/CollaboratePage").then(m => ({ default: m.CollaboratePage })));
const DashboardPage = lazy(() => import("./pages/DashboardPage").then(m => ({ default: m.DashboardPage })));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage").then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("./pages/TermsPage").then(m => ({ default: m.TermsPage })));
const CookiePage = lazy(() => import("./pages/CookiePage").then(m => ({ default: m.CookiePage })));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage").then(m => ({ default: m.NotFoundPage })));
const BlueprintsPage = lazy(() => import("./pages/BlueprintsPage").then(m => ({ default: m.BlueprintsPage })));
const BlueprintDetailPage = lazy(() => import("./pages/BlueprintDetailPage").then(m => ({ default: m.BlueprintDetailPage })));
const BlueprintEnginePage = lazy(() => import("./pages/BlueprintEnginePage").then(m => ({ default: m.BlueprintEnginePage })));
const ThankYouPage = lazy(() => import("./pages/ThankYouPage").then(m => ({ default: m.ThankYouPage })));
const VaultPage = lazy(() => import("./pages/VaultPage").then(m => ({ default: m.VaultPage })));
const BuildingPage = lazy(() => import("./pages/BuildingPage").then(m => ({ default: m.BuildingPage })));
const MasteryPage = lazy(() => import("./pages/MasteryPage").then(m => ({ default: m.MasteryPage })));
const CourseDetailPage = lazy(() => import("./pages/CourseDetailPage").then(m => ({ default: m.CourseDetailPage })));
const LessonViewerPage = lazy(() => import("./pages/LessonViewerPage").then(m => ({ default: m.LessonViewerPage })));
const DesignSystemTestPage = lazy(() => import("./pages/DesignSystemTest").then(m => ({ default: m.DesignSystemTest })));
const AcquisitionWorkspacePage = lazy(() => import("./pages/AcquisitionWorkspace").then(m => ({ default: m.AcquisitionWorkspace })));
const OfferEngineeringPage = lazy(() => import("./pages/OfferEngineering").then(m => ({ default: m.OfferEngineering })));
const AuthoritySystemPage = lazy(() => import("./pages/AuthoritySystem").then(m => ({ default: m.AuthoritySystem })));
const PortfolioSystemPage = lazy(() => import("./pages/PortfolioSystem").then(m => ({ default: m.PortfolioSystemPage })));
const ClientPipelineSystemPage = lazy(() => import("./pages/ClientPipelineSystem").then(m => ({ default: m.ClientPipelineSystemPage })));
const OutreachEnginePage = lazy(() => import("./pages/OutreachEngine").then(m => ({ default: m.OutreachEnginePage })));
const DeliverySystemPage = lazy(() => import("./pages/DeliverySystem").then(m => ({ default: m.DeliverySystemPage })));
const DeveloperGraphInspector = lazy(() => import("./components/dev/DeveloperGraphInspector").then(m => ({ default: m.DeveloperGraphInspector })));

// --- B.Cyber Compass Pages (Lazy Loaded) ---
const BCyberHomePage = lazy(() => import("./pages/blueprints/b-cyber/BCyberHomePage").then(m => ({ default: m.BCyberHomePage })));
const BCyberAdmissionGuidePage = lazy(() => import("./pages/blueprints/b-cyber/BCyberAdmissionGuidePage").then(m => ({ default: m.BCyberAdmissionGuidePage })));
const BCyber2026PrecedentPage = lazy(() => import("./pages/blueprints/b-cyber/BCyber2026PrecedentPage").then(m => ({ default: m.BCyber2026PrecedentPage })));
const BCyberOfficialUpdatesPage = lazy(() => import("./pages/blueprints/b-cyber/BCyberOfficialUpdatesPage").then(m => ({ default: m.BCyberOfficialUpdatesPage })));
const BCyberEvidenceGuidePage = lazy(() => import("./pages/blueprints/b-cyber/BCyberEvidenceGuidePage").then(m => ({ default: m.BCyberEvidenceGuidePage })));
const BCyberPreparationPlannerPage = lazy(() => import("./pages/blueprints/b-cyber/BCyberPreparationPlannerPage").then(m => ({ default: m.BCyberPreparationPlannerPage })));

// --- GitGlow Pages (Lazy Loaded) ---
const GitGlowHomePage = lazy(() => import("./pages/blueprints/gitglow/GitGlowHomePage").then(m => ({ default: m.GitGlowHomePage })));
const GitGlowEnginePage = lazy(() => import("./pages/blueprints/gitglow/GitGlowEnginePage").then(m => ({ default: m.GitGlowEnginePage })));
const GitGlowLearnPage = lazy(() => import("./pages/blueprints/gitglow/GitGlowLearnPage").then(m => ({ default: m.GitGlowLearnPage })));
const GitGlowBadgesIndexPage = lazy(() => import("./pages/blueprints/gitglow/GitGlowBadgesIndexPage").then(m => ({ default: m.GitGlowBadgesIndexPage })));
const GitGlowBadgeGuidePage = lazy(() => import("./pages/blueprints/gitglow/GitGlowBadgeGuidePage").then(m => ({ default: m.GitGlowBadgeGuidePage })));
const GitGlowHowItWorksPage = lazy(() => import("./pages/blueprints/gitglow/GitGlowHowItWorksPage").then(m => ({ default: m.GitGlowHowItWorksPage })));
const GitGlowPrivacyPage = lazy(() => import("./pages/blueprints/gitglow/GitGlowPrivacyPage").then(m => ({ default: m.GitGlowPrivacyPage })));
const GitGlowTermsPage = lazy(() => import("./pages/blueprints/gitglow/GitGlowTermsPage").then(m => ({ default: m.GitGlowTermsPage })));



// --- Loading Fallbacks ---
const PageLoading = () => (
  <div className="fixed inset-0 z-[500] bg-bg-primary flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin" />
      <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#424754]/30">Loading Environment</span>
    </div>
  </div>
);

const GitGlowPageSkeleton = () => (
  <div className="min-h-screen bg-[#0a0e14] text-[#eef2f7] px-4 sm:px-6 pt-6 pb-16">
    <div className="max-w-[860px] mx-auto h-12 rounded-full bg-white/[0.04] border border-white/10 animate-pulse mb-12" />
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center pt-6">
      <div className="flex flex-col gap-5">
        <div className="h-6 w-52 rounded-full bg-white/[0.06] animate-pulse" />
        <div className="h-12 w-full max-w-md rounded-2xl bg-white/[0.06] animate-pulse" />
        <div className="h-10 w-3/4 rounded-2xl bg-white/[0.05] animate-pulse" />
        <div className="h-16 w-full max-w-lg rounded-xl bg-white/[0.04] animate-pulse" />
        <div className="flex gap-3 pt-2">
          <div className="h-12 flex-1 max-w-xs rounded-full bg-white/[0.05] animate-pulse" />
          <div className="h-12 w-44 rounded-full bg-[#D7FF36]/20 animate-pulse" />
        </div>
      </div>
      <div className="h-72 rounded-3xl bg-white/[0.03] border border-white/10 animate-pulse p-6 flex flex-col justify-between">
        <div className="h-5 w-40 rounded-full bg-white/[0.06]" />
        <div className="grid grid-cols-5 gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-white/[0.05]" />
          ))}
        </div>
        <div className="h-4 w-48 rounded-full bg-white/[0.04]" />
      </div>
    </div>
  </div>
);

// --- Components ---
import { ErrorBoundary } from "./components/ErrorBoundary";
import { DevTestTools } from "./dev/DevTestTools";
import { ScrollToTop, ScrollToTopButton } from "./components/ui/ScrollUtilities";
import { CursorFollower } from "./components/ui/CursorEffects";
import { FirebaseConfigWarning } from "./components/FirebaseConfigWarning";
import { BetaFeedbackButton } from "./components/ui/BetaFeedbackButton";

const CookieConsent = lazy(() => import("./components/ui/CookieConsent").then(m => ({ default: m.CookieConsent })));

import { getFirebaseStatus } from "./config/firebase-config";
import { useIsGitGlowHost } from "./contexts/SEOContext";

const RedirectWithSlug = () => {
  const { slug } = useParams();
  return <Navigate to={`/blueprints/${slug}`} replace />;
};

const RedirectPreserveSearch = ({ to }: { to: string }) => {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
};

const RedirectGitGlowBadge = () => {
  const { badgeId } = useParams<{ badgeId: string }>();
  const { search, hash } = useLocation();
  return <Navigate to={`/badges/${badgeId}${search}${hash}`} replace />;
};

export default function App() {
  const location = useLocation();
  const isGitGlowHost = useIsGitGlowHost();
  const isGitGlowRoute = isGitGlowHost || location.pathname.startsWith('/blueprints/gitglow');
  const [showConfigWarning, setShowConfigWarning] = useState(true);
  const [isIdle, setIsIdle] = useState(false);
  const { isConfigured, projectId, databaseId } = getFirebaseStatus();

  // Defer non-critical components until idle
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => setIsIdle(true), { timeout: 2000 });
    } else {
      setTimeout(() => setIsIdle(true), 2000);
    }
  }, []);

  // System Health Monitoring
  useEffect(() => {
    console.group("🚀 SYSTEM DIAGNOSTICS");
    console.log("Firebase Status:", isConfigured ? "✅ Configured" : "❌ Missing Config");
    console.log("Project ID:", projectId);
    console.log("Database ID:", databaseId);
    console.groupEnd();
  }, [isConfigured, projectId, databaseId]);

  // Konami Code Easter Egg
  useEffect(() => {
    const konamiCode = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let konami: string[] = [];
    
    const handleKeyDown = (e: KeyboardEvent) => {
      const newKonami = [...konami, e.key].slice(-10);
      konami = newKonami;
      if (JSON.stringify(newKonami) === JSON.stringify(konamiCode)) {
        alert("🚀 STARTUP MODE ACTIVATED! You found the secret easter egg.");
        document.documentElement.style.setProperty('--color-brand-primary', '#00C2FF');
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const wrapInLayout = (Component: React.ReactNode) => (
    <MainLayout>
      {Component}
    </MainLayout>
  );

  return (
    <ErrorBoundary>
      <ScrollToTop />
      <div
        className={
          isGitGlowRoute
            ? "font-sans min-h-screen w-full bg-[#0a0e14] text-[#eef2f7]"
            : "font-sans selection:bg-brand-primary/30 selection:text-brand-primary bg-bg-primary min-h-screen w-full text-text-primary"
        }
      >
        {!isGitGlowRoute && <CursorFollower />}
        
        {!isConfigured && showConfigWarning && (
            <FirebaseConfigWarning 
              variant="banner" 
              onDismiss={() => setShowConfigWarning(false)} 
            />
          )}
          
          <Suspense fallback={isGitGlowRoute ? <GitGlowPageSkeleton /> : <PageLoading />}>
            {isGitGlowHost ? (
              <Routes>
                <Route path="/" element={wrapInLayout(<GitGlowHomePage />)} />
                <Route path="/learn" element={wrapInLayout(<GitGlowLearnPage />)} />
                <Route path="/engine" element={<GitGlowEnginePage />} />
                <Route path="/badges" element={wrapInLayout(<GitGlowBadgesIndexPage />)} />
                <Route path="/badges/:badgeId" element={wrapInLayout(<GitGlowBadgeGuidePage />)} />
                <Route path="/how-it-works" element={wrapInLayout(<GitGlowHowItWorksPage />)} />
                <Route path="/privacy" element={wrapInLayout(<GitGlowPrivacyPage />)} />
                <Route path="/terms" element={wrapInLayout(<GitGlowTermsPage />)} />
                <Route path="/blueprints/gitglow" element={<RedirectPreserveSearch to="/" />} />
                <Route path="/blueprints/gitglow/learn" element={<RedirectPreserveSearch to="/learn" />} />
                <Route path="/blueprints/gitglow/engine" element={<RedirectPreserveSearch to="/engine" />} />
                <Route path="/blueprints/gitglow/badges" element={<RedirectPreserveSearch to="/badges" />} />
                <Route path="/blueprints/gitglow/badges/:badgeId" element={<RedirectGitGlowBadge />} />
                <Route path="/blueprints/gitglow/how-it-works" element={<RedirectPreserveSearch to="/how-it-works" />} />
                <Route path="/blueprints/gitglow/privacy" element={<RedirectPreserveSearch to="/privacy" />} />
                <Route path="/blueprints/gitglow/terms" element={<RedirectPreserveSearch to="/terms" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            ) : (
            <Routes>
              <Route path="/" element={wrapInLayout(<HomePage />)} />
              <Route path="/now" element={<Navigate to="/building" replace />} />
              <Route path="/about" element={wrapInLayout(<AboutPage />)} />
              <Route path="/projects" element={<Navigate to="/blueprints" replace />} />
              <Route path="/projects/:slug" element={<Navigate to="/blueprints" replace />} />
              <Route path="/experiments" element={<Navigate to="/blueprints" replace />} />
              <Route path="/experiments/:slug" element={<Navigate to="/blueprints" replace />} />
              <Route path="/blog" element={wrapInLayout(<BlogPage />)} />
              <Route path="/blog/:slug" element={wrapInLayout(<BlogPostPage />)} />
              <Route path="/collaborate" element={wrapInLayout(<CollaboratePage />)} />
              <Route path="/contact" element={<Navigate to="/collaborate" replace />} />
              <Route path="/privacy" element={wrapInLayout(<PrivacyPage />)} />
              <Route path="/terms" element={wrapInLayout(<TermsPage />)} />
              <Route path="/cookie-policy" element={wrapInLayout(<CookiePage />)} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/success" element={<SuccessPage />} />
              <Route path="/cancel" element={<CancelPage />} />
              <Route path="/products" element={<Navigate to="/blueprints" replace />} />
              <Route path="/products/:slug" element={<RedirectWithSlug />} />
              <Route path="/ebooks" element={<Navigate to="/blueprints" replace />} />
              <Route path="/ebooks/:slug" element={<RedirectWithSlug />} />
              <Route path="/systems" element={<Navigate to="/blueprints" replace />} />
              <Route path="/systems/:slug" element={<RedirectWithSlug />} />
              <Route path="/blueprints" element={wrapInLayout(<BlueprintsPage />)} />
              {/* B.Cyber Compass Routes (Declared before :slug) */}
              <Route path="/blueprints/b-cyber" element={wrapInLayout(<BCyberHomePage />)} />
              <Route path="/blueprints/b-cyber/admission" element={wrapInLayout(<BCyberAdmissionGuidePage />)} />
              <Route path="/blueprints/b-cyber/roadmap" element={wrapInLayout(<BCyberPreparationPlannerPage />)} />
              <Route path="/blueprints/b-cyber/prepare" element={<Navigate to="/blueprints/b-cyber/roadmap" replace />} />
              <Route path="/blueprints/b-cyber/2026-process" element={wrapInLayout(<BCyber2026PrecedentPage />)} />
              <Route path="/blueprints/b-cyber/updates" element={wrapInLayout(<BCyberOfficialUpdatesPage />)} />
              <Route path="/blueprints/b-cyber/evidence-of-work" element={wrapInLayout(<BCyberEvidenceGuidePage />)} />
              {/* GitGlow Routes (Declared before :slug) */}
              <Route path="/blueprints/gitglow" element={wrapInLayout(<GitGlowHomePage />)} />
              <Route path="/blueprints/gitglow/badges" element={wrapInLayout(<GitGlowBadgesIndexPage />)} />
              <Route path="/blueprints/gitglow/badges/:badgeId" element={wrapInLayout(<GitGlowBadgeGuidePage />)} />
              <Route path="/blueprints/gitglow/how-it-works" element={wrapInLayout(<GitGlowHowItWorksPage />)} />
              <Route path="/blueprints/gitglow/privacy" element={wrapInLayout(<GitGlowPrivacyPage />)} />
              <Route path="/blueprints/gitglow/terms" element={wrapInLayout(<GitGlowTermsPage />)} />
              <Route path="/blueprints/gitglow/engine" element={<GitGlowEnginePage />} />
              <Route path="/blueprints/gitglow/learn" element={wrapInLayout(<GitGlowLearnPage />)} />
              <Route path="/blueprints/:slug" element={wrapInLayout(<BlueprintDetailPage />)} />
              <Route path="/blueprints/:slug/engine" element={<BlueprintEnginePage />} />
              <Route path="/academy" element={<Navigate to="/mastery" replace />} />
              <Route path="/academy/courses/:courseId" element={<Navigate to="/mastery/courses/:courseId" replace />} />
              <Route path="/academy/courses/:courseId/lessons/:lessonId" element={<Navigate to="/mastery/courses/:courseId/lessons/:lessonId" replace />} />
              <Route path="/mastery" element={wrapInLayout(<MasteryPage />)} />
              <Route path="/mastery/courses/:courseId" element={wrapInLayout(<CourseDetailPage />)} />
              <Route path="/mastery/courses/:courseId/lessons/:lessonId" element={wrapInLayout(<LessonViewerPage />)} />
              <Route path="/labs" element={<Navigate to="/blueprints" replace />} />
              <Route path="/labs/:slug" element={<Navigate to="/blueprints" replace />} />
              <Route path="/thank-you" element={wrapInLayout(<ThankYouPage />)} />
              <Route path="/lab/dashboard" element={<Navigate to="/vault" replace />} />
              <Route path="/vault" element={wrapInLayout(<VaultPage />)} />
              <Route path="/blogs" element={<Navigate to="/blog" replace />} />
              <Route path="/research" element={<Navigate to="/blog" replace />} />
              <Route path="/building" element={wrapInLayout(<BuildingPage />)} />
              <Route path="/in-public" element={<Navigate to="/building" replace />} />
              <Route path="/milestones" element={<Navigate to="/building" replace />} />
              <Route path="/momentum" element={<Navigate to="/building" replace />} />
              <Route path="/design-system" element={wrapInLayout(<DesignSystemTestPage />)} />
              <Route path="/workspace/client-acquisition" element={<AcquisitionWorkspacePage />} />
              <Route path="/workspace/offer-engineering" element={<OfferEngineeringPage />} />
              <Route path="/workspace/authority-system" element={<AuthoritySystemPage />} />
              <Route path="/workspace/portfolio-system" element={<PortfolioSystemPage />} />
              <Route path="/workspace/client-pipeline" element={<ClientPipelineSystemPage />} />
<Route path="/workspace/outreach-engine" element={<OutreachEnginePage />} />
<Route path="/workspace/client-delivery" element={<DeliverySystemPage />} />
<Route path="/dev/inspector" element={<DeveloperGraphInspector />} />
<Route path="*" element={<NotFoundPage />} />
            </Routes>
            )}
          </Suspense>

          {!isGitGlowRoute && (
            <>
              <ScrollToTopButton />
              {isIdle && (
                <Suspense fallback={null}>
                  <CookieConsent />
                </Suspense>
              )}
              <BetaFeedbackButton />

              {import.meta.env.DEV && <DevTestTools />}
            </>
          )}
        </div>
    </ErrorBoundary>
  );
}
