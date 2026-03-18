import { defineConfig } from 'vite';
import { resolve } from 'path';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'scripts',
      filename: 'sw.js',
      includeAssets: ['favicon.png', 'robots.txt'],
      manifest: {
        name: 'Story App',
        short_name: 'StoryApp',
        description: 'Berbagi cerita menarik dengan lokasi di peta digital',
        theme_color: '#18181b',
        background_color: '#fafafa',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        id: '/',
        scope: '/',
        categories: ['social', 'lifestyle'],
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        screenshots: [
          {
            src: '/screenshots/home.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Halaman Beranda Story App'
          },
          {
            src: '/screenshots/add.png',
            sizes: '720x1280',
            type: 'image/png',
            label: 'Halaman Tambah Cerita Story App'
          }
        ],
        shortcuts: [
          {
            name: 'Tambah Cerita',
            short_name: 'Tambah',
            description: 'Bagikan momen baru Anda',
            url: '/#/add',
            icons: [{ src: '/favicon.png', sizes: '192x192' }]
          },
          {
            name: 'Cerita Tersimpan',
            short_name: 'Tersimpan',
            description: 'Lihat cerita yang telah Anda simpan',
            url: '/#/saved',
            icons: [{ src: '/favicon.png', sizes: '192x192' }]
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  root: resolve(__dirname, 'src'),
  publicDir: resolve(__dirname, 'src', 'public'),
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
