import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Token from our backend (avoids CORS)
      '/api/token': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      // Direct Line API – browser calls same origin, Vite forwards to Microsoft
      '/v3/directline': {
        target: 'https://directline.botframework.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
