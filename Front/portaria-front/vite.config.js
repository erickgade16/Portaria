import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Encaminha /api para a API local (certificado de desenvolvimento).
    // Usado quando VITE_API_URL=/api (veja .env.local).
    proxy: {
      '/api': {
        target: 'https://localhost:7232',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
