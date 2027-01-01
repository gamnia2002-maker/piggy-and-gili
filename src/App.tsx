import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  CloudCheck,
  Focus,
  Minus,
  MoonStar,
  Pause,
  PawPrint,
  Play,
  Plus,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { cuesFor } from './audio/cues'
import { sound } from './audio/sound'
import { isInsideHouse } from './data/mapLayout'
import type { Lighting } from './engine/types'
import { definition } from './engine/layout'
import { useGameStore as useGame } from './state/useGameStore'
import { SeasideWorldRenderer } from './renderer/SeasideWorldRenderer'
import type { View } from './renderer/gesture'
import { Badge, DockIcon } from './ui/Icons'
import { Codex, Decor, Menu, Orders, steps } from './ui/Panels'
const panels = { orders: '訂單', menu: '菜單', decor: '佈置', codex: '圖鑑' }
type Panel = keyof typeof panels | null
type Destination = 'house' | 'bar'
const gestures = ['pointerup', 'click', 'keydown'] as const
declare global {
  interface Window {
    __PIGGY_GILI__?: {
      getState: typeof useGame.getState
      getView: () => View
      grantCoinsForTest: (amount: number) => void
      openPanel: (p: Panel) => void
      quickTravel: (to: Destination) => void
      setLighting: (l: Lighting) => void
    }
  }
}
export default function App() {
  const s = useGame(),
    w = s.world,
    sel = s.selection
  const [muted, setMuted] = useState(sound.muted)
  const [failed, setFailed] = useState(false)
  const [zone, setZone] = useState<Destination>('bar')
  const [panel, setPanel] = useState<Panel>(null)
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<SeasideWorldRenderer | null>(null)
  const pos = w.players[w.active].position,
    inside = isInsideHouse(pos.x, pos.y)
  function openPanel(p: Panel) {
    if (useGame.getState().selection) useGame.getState().selectFurniture(null)
    setPanel(p)
  }
  function quickTravel(to: Destination) {
    openPanel(null)
    const game = useGame.getState()
    if (to === 'house') game.enterHouse()
    else game.returnToBar()
    scene.current?.center(to === 'bar' ? 'all' : to)
  }
  useEffect(() => {
    const world = new SeasideWorldRenderer()
    scene.current = world
    void world.mount(host.current!)
    const game = useGame.getState()
    let timer = 0,
      stopped = false
    void game.load().then((ok) => {
      if (stopped) return
      if (!ok) {
        setFailed(true)
        return
      }
      window.__PIGGY_GILI__ = {
        getState: useGame.getState,
        getView: () => world.view(),
        openPanel,
        quickTravel,
        setLighting: game.setLighting,
        grantCoinsForTest(amount) {
          if (
            Number.isSafeInteger(amount) &&
            amount > 0 &&
            Number.isSafeInteger(useGame.getState().world.coins + amount)
          )
            useGame.setState(({ world }) => ({ world: { ...world, coins: world.coins + amount } }))
        },
      }
      let last = performance.now()
      timer = window.setInterval(() => {
        const now = performance.now()
        if (!document.hidden) game.tick(Math.min(0.5, (now - last) / 1000), Date.now())
        last = now
      }, 250)
    })
    const unhear = useGame.subscribe((next, prev) => {
      for (const cue of cuesFor(prev, next)) sound.play(cue)
    })
    function save() {
      void game.flush()
    }
    function visibility() {
      save()
      if (document.hidden) sound.pause()
      else sound.unlock()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') openPanel(null)
    }
    window.addEventListener('pagehide', save)
    window.addEventListener('keydown', escape)
    document.addEventListener('visibilitychange', visibility)
    for (const type of gestures) window.addEventListener(type, sound.unlock)
    return () => {
      stopped = true
      world.destroy()
      clearInterval(timer)
      delete window.__PIGGY_GILI__
      window.removeEventListener('pagehide', save)
      window.removeEventListener('keydown', escape)
      document.removeEventListener('visibilitychange', visibility)
      for (const type of gestures) window.removeEventListener(type, sound.unlock)
      unhear()
      sound.pause()
    }
  }, [])
  useEffect(() => {
    if (!sel?.target) return
    const occupants = () => {
      const g = useGame.getState().world
      return JSON.stringify([
        g.players.GiLi.position,
        g.players.Piggy.position,
        ...g.pets.map((p) => p.position),
      ])
    }
    let before = occupants()
    return useGame.subscribe(() => {
      const next = occupants()
      if (before !== next && sel.target) {
        before = next
        s.previewFurniture(sel.target)
      }
    })
  }, [sel, s.previewFurniture])
  const current = w.pieces.find((p) => p.id === sel?.id)
  return (
    <main>
      <div className="world" ref={host} />
      <header>
        <button
          className="glass player"
          onClick={() => {
            s.switchPlayer()
            scene.current?.center('all')
          }}
        >
          <Badge pig={w.active === 'Piggy'} />
          <div>
            <b>
              {w.active} <ArrowLeftRight size={15} />
            </b>
            <small>單機雙人預覽</small>
          </div>
        </button>
        <div className="wallet glass">
          <span aria-label="海灣幣">
            <i>★</i>
            {w.coins} G
          </span>
          <span aria-label="爪印碎片">
            <PawPrint size={19} fill="#bb7450" />
            {w.fragments}
          </span>
        </div>
        <div className="light glass">
          {(['day', 'sunset', 'night'] as const).map((l, i) => {
            const Icon = [Sun, Sunset, MoonStar][i],
              label = ['白天', '黃昏', '星空'][i]
            return (
              <button
                key={l}
                aria-pressed={w.lighting === l}
                aria-label={label}
                onClick={() => s.setLighting(l)}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
        <button className="business glass" onClick={() => s.pauseBusiness(!w.businessPaused)}>
          {w.businessPaused ? <Play size={16} /> : <Pause size={16} fill="currentColor" />}
          {w.businessPaused ? '開始營業' : '營業中'}
        </button>
        {failed ? (
          <button onClick={() => window.location.reload()}>重新讀取</button>
        ) : (
          <small className="save">
            <CloudCheck size={16} />
            {s.loading ? '讀取中' : s.error && /存檔|儲存/.test(s.error) ? '存檔異常' : '自動存檔'}
          </small>
        )}
      </header>
      {!panel && !sel && (
        <aside>
          <Orders />
        </aside>
      )}
      <div className="zoom glass">
        {[Plus, Minus, Focus].map((Icon, i) => (
          <button
            key={i}
            aria-label={['放大', '縮小', '全景'][i]}
            onClick={() =>
              i === 2 ? scene.current?.center('all') : scene.current?.zoom(i === 0 ? 1.22 : 1 / 1.22)
            }
          >
            <Icon size={21} />
          </button>
        ))}
        <button
          aria-label={muted ? '開啟聲音' : '關閉聲音'}
          onClick={() => {
            sound.setMuted(!muted)
            setMuted(!muted)
          }}
        >
          {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
        </button>
      </div>
      {sel && current ? (
        <div className="place glass">
          <strong>
            {definition(current.type)?.name} ・ {sel.rotated ? '直向' : '橫向'}
          </strong>
          <p>{steps}</p>
          {sel.reason && <p role="alert">{sel.reason}</p>}
          <div className="actions">
            <button onClick={() => openPanel('decor')}>取消</button>
            <button disabled={!definition(current.type)?.rotatable} onClick={s.rotateFurniture}>
              旋轉
            </button>
            <button
              disabled={!sel.target || !!sel.reason}
              onClick={() => {
                if (s.confirmFurniture()) setPanel('decor')
                else if (sel.target) s.previewFurniture(sel.target)
              }}
            >
              確認擺放
            </button>
          </div>
        </div>
      ) : (
        <nav className="glass">
          {[...Object.values(panels), inside ? '回餐車' : '進屋'].map((label, i) => (
            <button
              key={label}
              onClick={() =>
                i === 4 ? quickTravel(inside ? 'bar' : 'house') : openPanel(Object.keys(panels)[i] as Panel)
              }
            >
              <DockIcon i={i} />
              {label}
            </button>
          ))}
        </nav>
      )}
      {panel && (
        <div className="veil" onClick={() => openPanel(null)}>
          <article
            className="glass"
            role="dialog"
            aria-label={panels[panel]}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="title">
              <h2>{panels[panel]}</h2>
              <strong>{w.coins} G</strong>
              <button aria-label="關閉" onClick={() => openPanel(null)}>
                <X />
              </button>
            </div>
            {panel === 'orders' ? (
              <>
                <Orders full />
                <button
                  onClick={() => {
                    openPanel(null)
                    scene.current?.center('bar')
                  }}
                >
                  聚焦餐車
                </button>
              </>
            ) : panel === 'menu' ? (
              <Menu />
            ) : panel === 'codex' ? (
              <Codex />
            ) : (
              <Decor
                initial={zone}
                select={(id, zone) => {
                  setZone(zone)
                  s.selectFurniture(id)
                  setPanel(null)
                  scene.current?.center(zone)
                }}
              />
            )}
          </article>
        </div>
      )}
      {s.error && (
        <div className="error glass" role="alert">
          {s.error}
          <button aria-label="關閉提示" onClick={() => useGame.setState({ error: null })}>
            <X />
          </button>
        </div>
      )}
    </main>
  )
}
