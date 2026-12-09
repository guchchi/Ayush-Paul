import {StrictMode} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import App from './App.tsx';
import './index.css';
import { SEOProvider } from './contexts/SEOContext';

// Auto-recover once when a new Vercel deployment invalidates an old lazy-loaded chunk hash
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    const key = 'app_chunk_reload_ts';
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last > 15000) {
      event.preventDefault();
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  });
}

const rootElement = document.getElementById('root')!;

// If the root element has children other than our placeholder comment, we should hydrate
const hasPrerenderedHTML = rootElement.innerHTML !== '<!--app-html-->' && rootElement.hasChildNodes();

if (hasPrerenderedHTML) {
  hydrateRoot(
    rootElement,
    <StrictMode>
      <BrowserRouter>
        <SEOProvider>
          <App />
        </SEOProvider>
      </BrowserRouter>
    </StrictMode>
  );
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <BrowserRouter>
        <SEOProvider>
          <App />
        </SEOProvider>
      </BrowserRouter>
    </StrictMode>
  );
}
