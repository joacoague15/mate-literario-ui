import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // The app registers the service worker itself (src/main.tsx), so nothing is injected into index.html.
    // 'prompt': a new version waits instead of taking over mid-session.
    VitePWA({
      injectRegister: false,
      registerType: 'prompt',
      // The app shell only, fonts included; the plugin adds the manifest and its icons. API responses are never cached.
      includeAssets: ['icons/apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg}'],
      },
      manifest: {
        name: 'Mate Literario',
        short_name: 'Mate Literario',
        lang: 'es',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#2b2b2b',
        background_color: '#2b2b2b',
        // Placeholders until the final artwork: replace the files, keeping names and sizes.
        icons: [
          { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    tsconfigPaths: true,
  },
})
