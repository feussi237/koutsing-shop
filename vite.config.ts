import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En développement, l'API Laravel (php artisan serve) est servie sur le même domaine via un proxy :
// pas de CORS à gérer. En production, définissez VITE_API_URL (ex. https://api.exemple.com/api).
const backend = process.env.BACKEND_URL ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': backend, '/storage': backend } },
})
