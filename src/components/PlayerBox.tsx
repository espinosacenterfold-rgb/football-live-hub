// 播放器组件：只渲染白名单校验通过的来源。
// embedUrl 存在且域名在白名单内才放 iframe（sandbox + 仅 fullscreen）；
// 否则只显示“在原站观看”外链。绝不接受用户提交的任意 iframe 地址。
import { useEffect, useState } from 'react'
import type { PlayerEntry } from '../types'
import { fetchPlayers } from '../lib/api'
import { isAllowedEmbedUrl } from '../config/players'

export default function PlayerBox({ matchId }: { matchId: string }) {
  const [entries, setEntries] = useState<PlayerEntry[] | null>(null)
  const [active, setActive] = useState<PlayerEntry | null>(null)

  useEffect(() => {
    let alive = true
    fetchPlayers(matchId).then((list) => {
      if (!alive) return
      const safe = list.filter((e) => !e.embedUrl || isAllowedEmbedUrl(e.embedUrl))
      setEntries(safe)
      setActive(safe.find((e) => e.embedAllowed && e.embedUrl) ?? null)
    })
    return () => { alive = false }
  }, [matchId])

  if (entries === null) return <div className="player"><p className="note">正在加载播放入口…</p></div>
  if (entries.length === 0) {
    return (
      <div className="player">
        <h3>直播入口</h3>
        <p className="note">暂无可用的官方 / 授权播放入口。请以比赛当天的官方转播安排为准，本站不提供未经授权的直播流。</p>
      </div>
    )
  }
  return (
    <div className="player">
      <h3>直播入口</h3>
      <p className="note">“站内播放”是把官方平台自己的页面框在本站里打开，登录 / 付费 / 地区限制在框内照常生效；视频由第三方平台直接提供，不经过本站服务器。</p>
      {active?.embedUrl && (
        <>
          <iframe
            key={active.id}
            src={active.embedUrl}
            title={active.name}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
          <p className="note">如果框内空白或打不开，说明该平台临时不允许嵌入，请点下面“在原站观看”。</p>
        </>
      )}
      {entries.map((e) => (
        <div className="player-row" key={e.id}>
          <div>
            <strong>{e.name}</strong>
            <small>{e.note}</small>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {e.embedAllowed && e.embedUrl && (
              <button className="btn ghost" onClick={() => setActive(e)}>站内播放</button>
            )}
            <a className="btn" href={e.externalUrl} target="_blank" rel="noreferrer">在原站观看 ↗</a>
          </div>
        </div>
      ))}
    </div>
  )
}
