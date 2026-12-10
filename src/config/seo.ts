import { getCanonicalUrl } from '../lib/domain';

export const defaultSEO = {
  siteName: "PaulX",
  title: "PaulX | AI Ecosystem & Engineering Blueprint OS",
  description:
    "PaulX is a venture-scale AI ecosystem and the creator of Blueprint OS. We engineer intelligent automation systems and high-performance digital platforms.",
  keywords:
    "PaulX, Ayush Paul, PaulX OS, Blueprint OS, AI Startup India, AI Ecosystem, Full Stack AI Developer",
  image: "/og-image.png",
  url: getCanonicalUrl()
};

export const gitglowDefaultSEO = {
  siteName: "GitGlow",
  title: "GitGlow — Free GitHub Badges Scanner & How to Claim Achievements (2026)",
  description:
    "Scan any GitHub profile in 3 seconds, see which of the 5 achievable GitHub badges are missing, and claim Pull Shark, Quickdraw, YOLO, Pair Extraordinaire, and Galaxy Brain free.",
  keywords:
    "gitglow, github badges, how to get github badges, claim github badges free, github achievements, pull shark, quickdraw, yolo, pair extraordinaire, galaxy brain",
  image: "https://gitglow.in/images/gitglow/og-gitglow.png",
  url: "https://gitglow.in/"
};
