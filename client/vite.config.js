import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.svg'],
      manifest: {
        name: 'QueFore',
        short_name: 'QueFore',
        description: 'Know the queue. Plan ahead.',
        theme_color: '#153C30',
        background_color: '#F5F1E7',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'logo.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json}'],
        navigateFallback: '/index.html',
        // Never cache API responses in the service worker; offline data is handled by IndexedDB.
        navigateFallbackDenylist: [/^\/api\//]
      }
    })
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000' }
  }
});
