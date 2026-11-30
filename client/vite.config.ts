import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const shim = (f: string) => path.resolve(__dirname, 'src/demo/shims', f);

// `vite build --mode demo` => static GitHub Pages bundle with the backend running in-browser.
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    base: demo ? './' : '/',
    plugins: [react()],
    define: demo ? { 'import.meta.env.VITE_DEMO': 'true' } : {},
    resolve: demo
      ? {
          alias: [
            { find: /^fs$/, replacement: shim('fs.ts') },
            { find: /^path$/, replacement: shim('path.ts') },
            { find: /^crypto$/, replacement: shim('crypto.ts') },
            { find: /^express$/, replacement: shim('express.ts') },
            { find: /^multer$/, replacement: shim('multer.ts') },
            { find: /^googleapis$/, replacement: shim('googleapis.ts') },
            { find: /^dotenv$/, replacement: shim('dotenv.ts') },
            { find: /^buffer$/, replacement: path.resolve(__dirname, 'node_modules/buffer/index.js') },
            { find: /^\.\/token-vault(\.js)?$/, replacement: shim('token-vault.ts') }
          ]
        }
      : {},
    build: { chunkSizeWarningLimit: 2500 },
    server: {
      port: 3000,
      proxy: { '/api': { target: 'http://localhost:3001', changeOrigin: true } }
    }
  };
});
