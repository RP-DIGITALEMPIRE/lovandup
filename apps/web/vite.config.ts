import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@lovandup/core': path.resolve(rootDir, 'packages/core/src/index.ts'),
      '@lovandup/api-contract': path.resolve(rootDir, 'packages/api-contract/generated/ts/client.ts'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        /**
         * Découpage stratégique des chunks pour maintenir un premier chargement rapide
         * et une mise en cache navigateur optimale (vendor, icônes, catalogues 1 500 coupons).
         */
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (
            id.includes('packages/core/src/data/couponsCatalog') ||
            id.includes('packages/core/src/data/raphHortenseSeed') ||
            id.includes('packages/core/src/data/coupleGames') ||
            id.includes('packages/core/src/data/fightclub')
          ) {
            return 'core-catalogs';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: process.env.LOVANDUP_API_URL || 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
});
