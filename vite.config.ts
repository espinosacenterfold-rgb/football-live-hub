import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 本地开发时把 /api/* 代理到 wrangler dev（默认 http://127.0.0.1:8787）。
// 若未启动 worker，见 src/lib/api.ts：前端会回退到演示数据并明确标注 DEMO。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
  preview: { port: 4173, strictPort: true },
})
