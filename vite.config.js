import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { riderPlugin } from './server/rider-api.js'

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the app from /<repo>/; local dev keeps /.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), riderPlugin({ ...loadEnv(mode, process.cwd(), ''), ...process.env })],
}))
