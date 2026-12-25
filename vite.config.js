import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' : les chemins marcheront aussi sur GitHub Pages
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] })
