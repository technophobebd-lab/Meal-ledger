import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  registerSW({
    immediate: true,
    onNeedRefresh() {
      // Auto-updating service worker activates via skipWaiting + controllerchange reload
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
