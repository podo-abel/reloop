import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Laravel API runs on port 8000. The proxy makes the browser think the API
// lives on the same address as the React app, so the sign-in cookie just works.
const api = 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': api,
      '/sanctum': api,
      '/storage': api,
    },
  },
})
