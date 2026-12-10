import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

const siteTarget = process.env.SITE_TARGET === 'gitglow' ? 'gitglow' : 'portfolio';
const siteUrl = (
  process.env.SITE_URL ||
  (siteTarget === 'gitglow' ? 'https://gitglow.in' : 'https://ayushpaul.vercel.app')
).replace(/\/+$/, '');

function siteTargetHtmlPlugin(): Plugin {
  const htmlPath = path.resolve(__dirname, 'sites', siteTarget, 'index.html');
  return {
    name: 'site-target-html',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        if (fs.existsSync(htmlPath)) {
          return fs.readFileSync(htmlPath, 'utf-8');
        }
      },
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    siteTargetHtmlPlugin(),
    react(),
    tailwindcss(),
    visualizer({ filename: 'stats.json', template: 'raw-data' }),
  ],
  define: {
    'import.meta.env.VITE_SITE_TARGET': JSON.stringify(siteTarget),
    'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        ...(isSsrBuild
          ? {}
          : {
              manualChunks: {
                'vendor-ui': ['motion/react'],
                'vendor-charts': ['recharts'],
                'vendor-base': ['react', 'react-dom', 'react-router-dom'],
              },
            }),
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));
