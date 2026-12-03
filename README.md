# FOOTY · 全球足球赛事聚合

> 定位：**足球赛事导航 + 实时赛程比分 + 第三方授权播放器聚合**。
> 不是视频直播平台，不盈利，不托管、不转发、不下载再分发任何比赛视频。
> 视频由第三方平台直接提供和传输，不经过本站服务器。

- 品牌（暂定）：FOOTY
- 界面：中文为主，保留英文联赛 / 球队名；深蓝黑背景 + 荧光绿强调色
- 技术：Vite + React + TypeScript（前端）+ Cloudflare Workers（动态 API）+ Static Assets（静态托管）
- 部署：GitHub → Cloudflare 自动构建部署（见 `DEPLOY.md`，目标域名 `https://kyzmyapi.kdns.fr/`）

## 架构（文字图）

```
用户（电脑 / 手机）
   │  HTTPS
   ▼
Cloudflare Workers（footy-live-hub）
   ├─ /api/matches?date=YYYY-MM-DD   赛程比分（60 秒统一缓存）
   ├─ /api/live                      正在进行的比赛
   ├─ /api/standings?competition=CODE 积分榜（需 football-data.org token）
   ├─ /api/scorers?competition=CODE   射手榜（需 football-data.org token）
   ├─ /api/players?matchId=...       白名单播放器入口（服务端二次校验）
   └─ /api/health                    健康检查（不泄露 token）
   │
   ├─ 上游 A：ESPN 公开比分（非官方接口，无需 key）
   ├─ 上游 B：football-data.org（需免费 token，见下表）
   └─ 兜底：演示数据（整批标注 DEMO，绝不与真实数据混排）
   │
   ▼
Static Assets（dist/，React 前端）
   视频链路：浏览器 ──直接──▶ 第三方平台（FIFA+ / UEFA.tv / OneFootball / DAZN）
   本站服务器不参与视频传输，不承担视频带宽。
```

缓存策略：Worker 进程内 60 秒缓存（可选 KV，见 `wrangler.toml`，不配也能运行）。
一个缓存窗口内只向上游请求一次，所有访客共享缓存结果，避免每个访客单独请求外部 API。

## API 对比（按交接时核实的事实，不夸大覆盖）

| 数据源 | 免费额度 | 联赛覆盖 | 实时比分 | 说明 |
|---|---|---|---|---|
| **football-data.org 免费版** | 免费，10 次调用/分钟 | **仅 12 项赛事**：欧冠、英超、英冠、德甲、意甲、西甲、法甲、荷甲、葡超、巴西甲、世界杯、欧洲杯 | 免费版为**延迟比分**，实时比分需付费（约 €12/月） | Token 放 `X-Auth-Token` 请求头，**只在 Worker 侧用，绝不写进前端代码**。积分榜 / 射手榜走这个源。 |
| **API-Football 免费版** | 100 次请求/天 | 1000+ 联赛，全部端点 | 是 | 付费 Pro 约 $19/月。**本项目 v1 未接入**（免费额度太小，不适合公开站轮询），如需接入再按同样“Worker 侧 + 缓存”模式加。 |
| **ESPN 公开比分** | 无需注册、无 key | 广（本项目注册了 13 个 slug，见 `src/data/leagues.ts`） | 是 | 非官方接口：`site.api.espn.com/apis/site/v2/sports/soccer/{league}/scoreboard`，端点可能变化，**不能硬依赖**。v1 用它做广覆盖的直播 / 赛程主源，football-data.org 做有版权的积分榜 / 赛程辅源。 |

**诚实覆盖声明：**

- football-data.org 免费版只有上面 12 项赛事；欧联杯、欧协联、美职联等不在其中，`src/data/leagues.ts` 里已用 `fdFree: false` 标出，只靠 ESPN。
- FIFA+ 现已并入 DAZN；OneFootball **不持有英超直播版权**，不要向用户承诺“英超免费直播”。
- 没有任何一个免费合法源能承诺“全部联赛、全部场次、全部免费直播”。本站是导航 + 比分，直播入口只列官方 / 授权源。

## 本地运行

```bash
cd football-live-hub
npm install
npm run dev          # 前端 http://localhost:5173（/api 代理到 wrangler dev，见 vite.config.ts）
# 另开一个终端，启动 Worker（含 /api）：
npx wrangler dev     # http://127.0.0.1:8787；本地可用 .dev.vars 放 FOOTBALL_DATA_API_TOKEN
npm run build        # tsc + vite build，生成 dist/
npm run preview      # 预览静态产物（不含 /api，需配合 wrangler dev）
```

环境变量（见 `.env.example`，真实值绝不提交）：

```bash
FOOTBALL_DATA_API_TOKEN=   # 可选，无 key 时仍可用 ESPN + 演示兜底
DATA_SOURCE=auto           # auto | espn | football-data，默认 auto
```

切换数据源：

- `auto`（默认）：先试 ESPN，失败且有 token 时再试 football-data.org。
- `espn`：只用 ESPN 公开比分。
- `football-data`：只用 football-data.org（必须有 token，否则返回演示数据并标注 DEMO）。

## GitHub + Cloudflare 部署

完整步骤见 [`DEPLOY.md`](DEPLOY.md)。要点：

- 目标仓库（待主代理创建）：`espinosacenterfold-rgb/football-live-hub`
- Worker 名：`footy-live-hub`；目标域名：`https://kyzmyapi.kdns.fr/`
- GitHub Secrets：`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`、`FOOTBALL_DATA_API_TOKEN`（可选）
- football-data.org 的 token 另需在 Cloudflare Dashboard 用 `wrangler secret put FOOTBALL_DATA_API_TOKEN` 设为 Worker Secret，不要写进仓库。
- 推送到 `main` 即触发 `.github/workflows/deploy.yml` 自动构建 + 部署。

## 成本

- 目标：初期月基础设施支出尽可能为 0 美元。Workers 免费额度不是无限的；KV / D1 / R2 在 v1 默认关闭（wrangler.toml 里 KV 为注释状态），不需要就不要开。
- 视频带宽：本站不承担（视频直连第三方）。
- 可能独立产生费用的项：域名、外部赛事 API 付费档、超出免费额度的 Workers 用量。
- 国内电信 / 联通 / 移动访问 Cloudflare 的表现需实测，不能保证大陆网络访问稳定；本项目未做任何绕过网络限制的配置。

## 演示数据 vs 真实数据

- 无上游 key 且 ESPN 也失败时，Worker 返回整批演示数据，前端全站显示 **“演示数据（DEMO）”** 横幅，每张卡片也带 DEMO 标记。
- 演示与真实数据绝不混在同一列表，绝不把演示比分说成真实比分。
- 本地只跑 `vite dev`、没启动 Worker 时，前端同样回退到演示数据并标注。

## 播放器管理（无管理后台，v1 用配置）

白名单域名（前端 `src/config/players.ts` 与 Worker `worker/src/whitelist.ts` 必须同步改）：

`plus.fifa.com`、`www.uefa.tv`、`onefootball.com`、`dazn.com`、`www.youtube.com`、`www.youtube-nocookie.com`

当前嵌入状态（2026-12-03 查响应头实测）：

- **可站内框内打开**：UEFA.tv（`uefa.tv/live` 直播页）、DAZN（首页）。框内是官方平台自己的页面，登录 / 付费 / 地区限制在框内照常生效，视频流量仍是浏览器直连官方平台，不经过本站 Worker / 服务器。
- **只能外链**：OneFootball（返回 `X-Frame-Options: DENY`，禁止被嵌入）、FIFA+（已并入 DAZN，走外链）。
- YouTube 官方视频也可以嵌入，但必须用官方真实视频 ID，不编 ID；ESPN / football-data.org 不提供视频 ID，所以目前没有默认的 YouTube 条目。

添加一个已审核来源的方法：

1. 拿到官方提供的 embed URL（例如某官方 YouTube 视频的 `/embed/` 链接）；不要编视频 ID。
2. 在 `src/config/players.ts` 和 `worker/src/players.ts` 各加一条，`embedAllowed: true`，并确认域名在白名单内。
3. 提交 GitHub，Cloudflare 自动重新部署。Worker 会在 `/api/players` 再校验一次域名，不在白名单的 embed 会被过滤掉。
4. 不支持嵌入的来源：`embedUrl` 留空，前端只显示“在原站观看”外链按钮。

禁止事项：不做视频代理、不下载再分发、不绕过登录 / 付费 / 地区限制、不抓取未经授权的直播流、不接受任意用户提交的 iframe 地址。

## 项目结构

```
football-live-hub/
├─ index.html                    入口
├─ package.json                  dev / build / preview / worker:dev 脚本
├─ vite.config.ts                本地 /api 代理到 wrangler dev
├─ tsconfig.json
├─ wrangler.toml                 Worker 名 footy-live-hub；Static Assets = dist/
├─ .env.example                  FOOTBALL_DATA_API_TOKEN / DATA_SOURCE（无真实值）
├─ .github/workflows/deploy.yml  push 到 main 自动部署
├─ DEPLOY.md                     目标域名 / 仓库 / 自定义域名注意事项
├─ src/
│  ├─ main.tsx / App.tsx / index.css        首页、筛选、搜索、详情弹窗
│  ├─ types.ts                   共享比赛 / 积分榜 / 播放器类型
│  ├─ data/leagues.ts           联赛注册表（12 项免费 + ESPN 补充，诚实标注）
│  ├─ data/demo.ts              演示比赛（仅兜底，带 DEMO 标记）
│  ├─ config/players.ts        播放器白名单 + 配置（UEFA.tv、DAZN 站内嵌，OneFootball 仅外链）
│  ├─ lib/api.ts                只调本站 /api，不直调上游、不带 key
│  └─ components/PlayerBox.tsx  白名单 iframe / 外链按钮
├─ worker/src/
│  ├─ worker.ts                 /api/matches|live|standings|scorers|players|health
│  ├─ whitelist.ts              服务端白名单
│  └─ players.ts                Worker 侧播放器配置副本
└─ public/                      静态资源（预留）
```

## 已知限制（v1）

- 积分榜 / 射手榜必须有 football-data.org 免费 token，否则接口返回 503 并在页面说明原因。
- ESPN 是非官方接口，端点变化或被限流时会自动回退到 football-data.org 或演示数据。
- 没有登录 / 会员 / 收藏 / PWA（按交接顺序，这些在后续阶段再做）。
- 未做真实 Cloudflare 部署验证（部署步骤见 DEPLOY.md，由主代理执行）。
