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
