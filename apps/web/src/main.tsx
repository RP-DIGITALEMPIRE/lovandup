import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider, loadState } from './store/AppContext';
import { ToastProvider } from './components/ui/Toast';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { applyTheme } from './theme/themes';
import { applyDesignOverrides } from './theme/customTokens';
import { ensurePartnersSeeded } from './store/partnersStore';
import './theme/tokens.css';
import './index.css';

// Applique le thème, les surcharges design et initialise la base partenaires
applyTheme(loadState().theme);
applyDesignOverrides();
void ensurePartnersSeeded();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AppProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AppProvider>
    </ErrorBoundary>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
