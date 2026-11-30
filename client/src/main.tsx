import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';

async function start() {
  // GitHub Pages build: run the whole Orbit backend inside the browser (see src/demo/boot.ts)
  if (import.meta.env.VITE_DEMO) await import('./demo/boot');
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
start();
