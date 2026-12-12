import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { riderPlugin } from './server/rider-api.js'

export default defineConfig(({ mode }) => ({
  plugins: [react(), riderPlugin({ ...loadEnv(mode, process.cwd(), ''), ...process.env })],
}))
