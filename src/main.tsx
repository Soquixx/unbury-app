import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline-ready service worker (caches app shell + self-hosted Tesseract files)
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
