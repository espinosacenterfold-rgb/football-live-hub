// scripts/build-standalone.mjs — 生成可直接用 Cloudflare API 上传的单文件 Worker。
// 用途：当没有 wrangler 登录态 / GitHub Secrets 时，用 cfapi.py worker-upload
// 直接部署 footy-live-hub。仓库的正式部署仍走 wrangler + Static Assets
// （见 wrangler.toml 与 .github/workflows/deploy.yml），本文件只是等价的
// 直接部署路径，不改变任何业务逻辑。
// 用法：node scripts/build-standalone.mjs  → 输出 /tmp/footy-worker.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const dist = join(root, 'dist')
const files = {}
const walk = (dir, prefix = '') => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    const rel = prefix + e.name
    if (e.isDirectory()) walk(p, rel + '/')
    else files['/' + rel] = readFileSync(p).toString('base64')
  }
}
walk(dist)

const entry = `
import worker from './worker'
const ASSETS = ${JSON.stringify(files)}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' }
function staticResp(path) {
  let key = path === '/' ? '/index.html' : path
  if (!(key in ASSETS)) key = '/index.html'
  const ext = key.slice(key.lastIndexOf('.'))
  const bin = Uint8Array.from(atob(ASSETS[key]), (c) => c.charCodeAt(0))
  return new Response(bin, { headers: { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'public, max-age=300' } })
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) return worker.fetch(request, env)
    return staticResp(url.pathname)
  },
}
`
writeFileSync(join(root, 'worker/src/deploy-entry.ts'), entry)
console.log('wrote worker/src/deploy-entry.ts, assets:', Object.keys(files).join(', '))
