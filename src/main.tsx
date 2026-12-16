import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PreferencesProvider } from './context/PreferencesContext.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Registration failed silently in unsupported contexts
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <PreferencesProvider>
    <App />
  </PreferencesProvider>
);
