import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PCW Foto-upload',
        short_name: 'PCW Fotky',
        description: 'Nahrávanie fotiek z montáže',
        start_url: '/foto-upload-pwa/',
        scope: '/foto-upload-pwa/',
        display: 'standalone',
        background_color: '#1a1a1a',
        theme_color: '#8b6914',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ],
  base: '/foto-upload-pwa/'
})
