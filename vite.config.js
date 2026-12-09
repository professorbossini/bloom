import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/bloom/',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['flower.svg', 'apple-touch-icon.png'],
    manifest: {
      id: '/bloom/', name: 'Bloom', short_name: 'Bloom',
      description: 'Bloom, o meu armário de beleza.', lang: 'pt-BR',
      start_url: '/bloom/', scope: '/bloom/', display: 'standalone',
      theme_color: '#F2D4DC', background_color: '#FFFCF7',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'], navigateFallback: 'index.html', cleanupOutdatedCaches: true },
  })],
})
