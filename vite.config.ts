import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { apiDevServer } from './vite.apiDevServer';

export default defineConfig({
  // `apiDevServer` makes `/api/v1/*` work under `npm run dev` exactly as Vercel
  // serves it in production (see `api/v1/*.ts`).
  plugins: [react(), tailwindcss(), apiDevServer()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
