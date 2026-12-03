# DEPLOY.md — FOOTY 部署目标（本子代理只准备，不推送、不部署）

> 状态：构建优先。以下步骤由主代理在收到构建报告后执行。
> 本文件只记录已核实的目标信息，不编造已完成的部署。

## 目标

| 项目 | 值 |
|---|---|
| 入口 URL | `https://kyzmyapi.kdns.fr/` |
| Worker 名 | `footy-live-hub`（已写入 `wrangler.toml` 的 `name`） |
| GitHub 账号 | `espinosacenterfold-rgb` |
| 目标仓库 | `espinosacenterfold-rgb/football-live-hub`（**尚不存在，待主代理创建**） |
| Cloudflare 账号 ID | `b004f4a9ffbe478372a1a8625f6c398c` |
| Zone | `kyzmyapi.kdns.fr` 本身就是一个 Cloudflare zone，Zone ID `c892cf4ae8de08ac6aa35190d5e5a3c4`，Free 计划，已激活；**不是 `kdns.fr` 的子域名** |
| 部署方式 | GitHub Actions（`.github/workflows/deploy.yml`，push 到 `main` 自动部署）或本地 `npx wrangler deploy` |

## 自定义域名 — 关键限制（已核实）

- 用于部署的 Cloudflare API token **没有该 zone 的 `dns_records` 权限**（DNS 列表返回 403）。
- 因此**不要假设能用 API 创建 DNS 记录**。`kyzmyapi.kdns.fr` 作为 zone 本身，其根域名解析由 zone 的 DNS 设置决定，绑定 Worker 应走以下任一途径：
  1. **Workers custom-domains API**：`POST /accounts/{account_id}/workers/domains`（或 Dashboard → Workers & Pages → `footy-live-hub` → Settings → Custom Domains → 添加 `kyzmyapi.kdns.fr`），按 Cloudflare 返回的指引操作；
  2. 或在 Cloudflare Dashboard 里手动绑定自定义域名。
- 若 custom-domains API 也因 token 权限被拒，须在 Dashboard 手动完成，或换一个有相应权限的 token 后再试。**不要反复用无权限的 token 猜测 DNS 接口。**

## 主代理执行步骤（待办）

1. 在 GitHub 上创建空仓库 `espinosacenterfold-rgb/football-live-hub`（不要先初始化 README 冲突）。
2. 把 `~/workspace/football-live-hub/`（不含 `node_modules/`、`dist/` 可选、`.env`）推送到该仓库 `main` 分支。
3. 在 GitHub 仓库 Settings → Secrets and variables → Actions 里设置：
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID` = `b004f4a9ffbe478372a1a8625f6c398c`
   - `FOOTBALL_DATA_API_TOKEN`（可选，football-data.org 免费 token）
4. 在 Cloudflare Dashboard 里给 Worker 设置 Secret（如需积分榜 / 射手榜）：
   `npx wrangler secret put FOOTBALL_DATA_API_TOKEN`
5. 推送后检查 GitHub Actions 运行结果，确认 `https://kyzmyapi.kdns.fr/` 返回首页；再按上节绑定自定义域名（如尚未自动绑定）。
6. 用浏览器实测：首页、`/api/matches`、`/api/live`、`/api/health`，并记录大陆网络（电信 / 联通 / 移动）的访问表现。

## 本地验证（子代理已做）

- `npm run build` 必须通过（见构建报告）。
- 未做真实 Cloudflare 部署验证；`wrangler deploy` 不由本子代理执行。
## 部署实况（2026-12-03 21:16 CST，主代理实测）

- Worker `footy-live-hub` 已通过 Cloudflare API 直接上传部署（单文件 bundle，见 `scripts/build-standalone.mjs`，由 `dist/` 内联生成，等价于 wrangler Static Assets 部署；仓库正式部署仍走 GitHub Actions + wrangler）。
- 自定义域名已绑定：`https://kyzmyapi.kdns.fr/`（PUT /accounts/{id}/workers/domains 成功，enabled=true，有证书；POST 同接口返回 405，须用 PUT）。
- 实测（浏览器访问）：`/api/health` 200 `{ok:true}`；`/api/matches?date=2026-12-03` 真实 ESPN 数据，热刺 vs 富勒姆 1 场，`demo:false`；首页可打开。
- 注意：本机 curl 直接访问返回 403 "Your request was blocked"，是该 zone 开了 browser_check / security_level medium、机房 IP 被当机器人拦了，不是网站挂了；真实浏览器访问正常。
- GitHub：`espinosacenterfold-rgb/football-live-hub` 尚不存在，MCP create_repository 返回 403（GitHub App 无权建库），需在 github.com 上手动新建空仓库后再推送；推送后在仓库 Secrets 里补 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 才能让 Actions 自动部署生效。
- 积分榜/射手榜仍需 football-data.org 免费 token，设为 Worker Secret 后才有真实数据，目前返回 503。
