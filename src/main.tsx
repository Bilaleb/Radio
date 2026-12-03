import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Registers the service worker and tells the app when a new build is ready.
import './lib/appUpdate';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
