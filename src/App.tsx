import { useEffect, useMemo, useState } from 'react'
import type { FootballMatch, MatchesResponse } from './types'
import { LEAGUES } from './data/leagues'
import { fetchMatches, fetchTables, filterMatches, formatDate, formatKickoff } from './lib/api'
import type { TableData } from './lib/api'
import PlayerBox from './components/PlayerBox'

type Tab = 'LIVE' | 'UPCOMING' | 'FINISHED' | 'ALL'

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function initials(name: string): string {
  return name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || 'FC'
}

function Crest({ name, crest }: { name: string; crest?: string }) {
  return (
    <span className="crest">
      {crest ? <img src={crest} alt={name} loading="lazy" /> : initials(name)}
    </span>
  )
}

function MatchCard({ m, onOpen, demo }: { m: FootballMatch; onOpen: (m: FootballMatch) => void; demo: boolean }) {
  const score = m.homeScore === null || m.awayScore === null
    ? formatKickoff(m.startTime)
    : `${m.homeScore} - ${m.awayScore}`
  return (
    <button className="card" onClick={() => onOpen(m)}>
      <div className="league">
        <span>{m.leagueName}</span>
        <span>
          {m.status === 'LIVE' && <span className="badge-live">● LIVE {m.minute ?? ''}</span>}
          {demo && <span className="badge-demo"> 演示数据</span>}
        </span>
      </div>
      <div className="teams">
        <div className="team"><Crest name={m.homeTeam.name} crest={m.homeTeam.crest} />{m.homeTeam.name}</div>
        <div className="score">
          {score}
          {m.status === 'LIVE' && m.minute && <small>{m.minute}</small>}
          {m.status === 'FINISHED' && <small>全场结束</small>}
        </div>
        <div className="team"><Crest name={m.awayTeam.name} crest={m.awayTeam.crest} />{m.awayTeam.name}</div>
      </div>
      <div className="meta">{formatDate(m.startTime)} · {formatKickoff(m.startTime)} · 点击查看详情与直播入口</div>
    </button>
  )
}

function DetailModal({ m, onClose, demo }: { m: FootballMatch; onClose: () => void; demo: boolean }) {
  const [tab, setTab] = useState<'detail' | 'table'>('detail')
  const [tables, setTables] = useState<TableData | null>(null)
  const [tableNote, setTableNote] = useState('')

  useEffect(() => {
    if (tab !== 'table') return
    setTableNote('正在加载…')
    fetchTables(m.leagueCode).then((d) => {
      setTables(d)
      setTableNote(d?.note ?? (d ? '' : '积分榜 / 射手榜需要 football-data.org 免费 token，当前未配置；或该联赛不在免费版 12 项内。'))
    })
  }, [tab, m.leagueCode])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>关闭 ✕</button>
        <p className="note">{m.leagueName} · {formatDate(m.startTime)} {formatKickoff(m.startTime)}</p>
        <h2>{m.homeTeam.name} vs {m.awayTeam.name}</h2>
        <p style={{ fontSize: 28, fontWeight: 900, margin: '8px 0' }}>
          {m.homeScore === null || m.awayScore === null ? '未开赛' : `${m.homeScore} - ${m.awayScore}`}
          {m.status === 'LIVE' && <span className="badge-live"> ● LIVE {m.minute ?? ''}</span>}
          {demo && <span className="badge-demo"> 演示数据</span>}
        </p>
        <p className="note">状态：{m.status === 'LIVE' ? '进行中' : m.status === 'FINISHED' ? '已结束' : '即将开始'} · 来源：{m.source === 'demo' ? '演示数据' : m.source === 'espn' ? 'ESPN 公开比分' : 'football-data.org'}</p>
        <div className="tabs">
          <button className={`tab ${tab === 'detail' ? 'active' : ''}`} onClick={() => setTab('detail')}>详情 / 直播</button>
          <button className={`tab ${tab === 'table' ? 'active' : ''}`} onClick={() => setTab('table')}>积分榜 / 射手榜</button>
        </div>
        {tab === 'detail' ? (
          <PlayerBox matchId={m.id} />
        ) : (
          <div>
            {tableNote && <p className="note">{tableNote}</p>}
            {tables && tables.standings.length > 0 && (
              <>
                <h3>积分榜</h3>
                <table>
                  <thead><tr><th>#</th><th>球队</th><th>场</th><th>胜</th><th>平</th><th>负</th><th>积分</th></tr></thead>
                  <tbody>
                    {tables.standings.slice(0, 10).map((r) => (
                      <tr key={r.position}><td>{r.position}</td><td>{r.team}</td><td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td><b>{r.points}</b></td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {tables && tables.scorers.length > 0 && (
              <>
                <h3>射手榜</h3>
                <table>
                  <thead><tr><th>球员</th><th>球队</th><th>进球</th><th>助攻</th></tr></thead>
                  <tbody>
                    {tables.scorers.slice(0, 10).map((s) => (
                      <tr key={s.name}><td>{s.name}</td><td>{s.team}</td><td><b>{s.goals}</b></td><td>{s.assists ?? '—'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [date, setDate] = useState(todayStr())
  const [data, setData] = useState<MatchesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('ALL')
  const [league, setLeague] = useState('ALL')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<FootballMatch | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchMatches(date).then((d) => { if (alive) { setData(d); setLoading(false) } })
    const timer = window.setInterval(() => {
      fetchMatches(date).then((d) => { if (alive) setData(d) })
    }, 60_000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [date])

  const matches = data?.matches ?? []
  const filtered = useMemo(() => filterMatches(matches, tab, league, query), [matches, tab, league, query])
  const liveCount = matches.filter((m) => m.status === 'LIVE').length
  const demo = data?.demo ?? true

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <div className="logo">FOOTY<b>.</b></div>
          <p className="sub">全球足球赛事聚合 · 赛程比分 + 第三方授权播放器导航</p>
        </div>
        <div className="note">数据：{data?.source ?? '—'} · 更新于 {data?.updatedAt ? new Date(data.updatedAt).toLocaleTimeString('zh-CN') : '—'}</div>
      </header>

      {demo ? (
        <div className="demo-banner">
          <b>演示数据（DEMO）</b>：当前未接通真实赛事接口（ESPN 公开比分不可用，且未配置 football-data.org 免费 token），
          以下比赛均为示例数据、比分不是真实比分。请按 README 配置 <code>FOOTBALL_DATA_API_TOKEN</code> 后重新部署，演示与真实数据不会混在一起显示。
        </div>
      ) : (
        <div className="real-banner">真实数据 · 来源：{data?.source === 'espn' ? 'ESPN 公开比分（非官方接口）' : 'football-data.org'} · 每 60 秒自动刷新，Worker 端统一缓存。</div>
      )}

      <div className="stats">
        <div className="stat"><div className="n">{matches.length}</div><div className="l">今日赛事</div></div>
        <div className="stat"><div className="n" style={{ color: 'var(--green)' }}>{liveCount}</div><div className="l">正在进行</div></div>
        <div className="stat"><div className="n">{matches.filter((m) => m.status === 'FINISHED').length}</div><div className="l">已结束</div></div>
        <div className="stat"><div className="n">{new Set(matches.map((m) => m.leagueCode)).size}</div><div className="l">覆盖联赛</div></div>
      </div>

      <div className="toolbar">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value || todayStr())} aria-label="选择日期" />
        <input type="search" placeholder="搜索球队 / 联赛，例如：阿森纳、英超…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="搜索球队或联赛" />
      </div>

      <div className="tabs" role="tablist">
        {([['ALL', '全部'], ['LIVE', `进行中 (${liveCount})`], ['UPCOMING', '即将开始'], ['FINISHED', '已结束']] as Array<[Tab, string]>).map(([t, label]) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{label}</button>
        ))}
      </div>

      <div className="chips">
        <button className={`chip ${league === 'ALL' ? 'active' : ''}`} onClick={() => setLeague('ALL')}>全部联赛</button>
        {LEAGUES.map((l) => (
          <button key={l.code} className={`chip ${league === l.code ? 'active' : ''}`} onClick={() => setLeague(l.code)}>
            {l.name}{l.fdFree ? '' : ' · ESPN'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="note">正在加载赛事…</p>
      ) : filtered.length === 0 ? (
        <div className="empty">这一天 / 该筛选下暂无比赛。试试换个日期或联赛（ESPN 公开接口在非比赛日可能返回空）。</div>
      ) : (
        <>
          <h2 className="section-title">今日赛事 · {filtered.length} 场</h2>
          <div className="grid">
            {filtered.map((m) => <MatchCard key={m.id} m={m} demo={demo} onOpen={setSelected} />)}
          </div>
        </>
      )}

      {selected && <DetailModal m={selected} demo={demo} onClose={() => setSelected(null)} />}

      <footer className="footer">
        FOOTY 不是视频直播平台，不托管、不转发、不下载再分发任何比赛视频；播放均由第三方平台直接提供。
        FIFA+ 现已并入 DAZN；OneFootball 不持有英超直播版权。联赛覆盖以 README 的 API 对比表为准，
        不要把演示数据当作真实比分。部署与数据切换方法见 README。
      </footer>
    </div>
  )
}
