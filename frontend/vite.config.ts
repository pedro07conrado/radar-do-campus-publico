import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const login = process.env.LOGIN_URL ?? 'http://localhost:3001'
const avisos = process.env.AVISOS_URL ?? 'http://localhost:3333'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Mesmo papel do Nginx no diagrama: o navegador fala com uma origem só, sem CORS.
  server: {
    proxy: {
      '/auth': login,
      '/tipos-aviso': avisos,
      '/inscricoes': avisos,
      '/avisos': avisos,
    },
  },
})
