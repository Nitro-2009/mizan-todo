import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const buildDate = new Date().toISOString().slice(0, 10)

// https://vite.dev/config/
export default defineConfig({
  // Nisbiy yo'l — sayt GitHub Pages'dagi /mizan-todo/ kabi ichki papkada ham ishlaydi
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(`${process.env.npm_package_version || 'dev'} (${buildDate})`),
  },
  plugins: [react(), tailwindcss()],
})
