import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// The API lives on the same origin as the UI in production (the Node backend
// serves frontend/dist), so everything is relative. In dev, /api is proxied to
// the backend on :5000.
export default defineConfig({
  plugins: [vue()],
  base: './',
  server: {
    host: '0.0.0.0',
    port: 8080,
    // پیش‌نمایش پلتفرم از روی دامنه‌ی e2b.app می‌آید؛ بررسی Host باید باز باشد
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 8080,
    allowedHosts: true
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1500
  }
})
