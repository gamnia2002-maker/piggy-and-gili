import { createPortal } from 'react-dom'
import { useState } from 'react'
import { X, Gift, Check } from 'lucide-react'
import { menus, stages } from '../data/menus'
import { furniture, type Zone } from '../data/furniture'
import { chihuahuas, rarityOrder } from '../data/chihuahuas'
import { affinity, exchangeCost, drawPrice } from '../engine/gacha'
import { orderLimit } from '../engine/orders'
import { useGameStore as useGame } from '../state/useGameStore'
import { Portrait } from './Icons'
import { advance } from './order'

export function Orders({ full = false }: { full?: boolean }) {
  const s = useGame((g) => g.world),
    orders = s.orders.filter((o) => o.status !== 'completed')
  if (!orders.length)
    return full ? <p>{s.businessPaused ? '目前暫停營業' : '客人正沿著木棧道走來。'}</p> : null
  return (
    <div className="orders">
      {orders.map((o) => {
        const m = menus.find((v) => v.id === o.menuId)!
        return (
          <div className="ticket" key={o.id}>
            <span className="food">{m.category === 'drink' ? '🍹' : '🥪'}</span>
            <div>
              <strong>{m.name}</strong>
              <small>
                {m.price} G ・ {o.remaining ? Math.ceil(o.remaining) + ' 秒' : '可出餐'}
              </small>
            </div>
            <button disabled={o.status === 'preparing'} onClick={() => advance(o)}>
              {
                { pending: '接單', accepted: '製作', preparing: '製作中', ready: '出餐', completed: '完成' }[
                  o.status
                ]
              }
            </button>
          </div>
        )
      })}
      {(orderLimit(s) === 4 || orders.some((o) => o.participants.length === 2)) && (
        <small className="tip">雙人協作 ・ 默契小費 15%</small>
      )}
    </div>
  )
}
export function Menu() {
  const s = useGame()
  return stages.map((stage, i) => (
    <section key={stage}>
      <h3>
        {i + 1} ・ {stage}
      </h3>
      {menus
        .filter((m) => m.stage === i + 1)
        .map((m) => (
          <div className="row" key={m.id}>
            <span className="food" style={{ background: m.iconColor + '49' }}>
              {m.category === 'drink' ? '🍹' : '🥪'}
            </span>
            <div>
              <strong>{m.name}</strong>
              <small>
                售價 {m.price} G ・ {m.prepSeconds} 秒
              </small>
            </div>
            {s.world.unlockedMenus.includes(m.id) ? (
              <em>
                <Check size={16} />
                已解鎖
              </em>
            ) : (
              <button onClick={() => s.unlockMenu(m.id)}>解鎖 {m.unlockCost} G</button>
            )}
          </div>
        ))}
    </section>
  ))
}
function Tabs({ items, index, change }: { items: string[]; index: number; change: (i: number) => void }) {
  return (
    <div className="tabs">
      {items.map((t, i) => (
        <button key={t} aria-pressed={index === i} onClick={() => change(i)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export const steps = '1. 選物件 → 2. 點格位 → 3. 確認擺放'
export function Decor({ select, initial }: { initial: Zone; select: (id: string, zone: Zone) => void }) {
  const [place, setPlace] = useState(initial === 'house' ? 1 : 0),
    [shop, setShop] = useState(0),
    s = useGame()
  const zone = place ? 'house' : 'bar'
  const items = furniture.filter((f) => f.zone === zone)
  const owned = s.world.pieces.filter((p) => items.some((f) => f.id === p.type))
  const [sale, setSale] = useState('')
  return (
    <>
      <p>{steps}</p>
      <Tabs items={['餐車酒吧', '海邊小屋']} index={place} change={setPlace} />
      <Tabs items={['倉庫', '商店']} index={shop} change={setShop} />
      {shop ? (
        items.map((f) => (
          <div className="row" key={f.id}>
            <div>
              <strong>{f.name}</strong>
              <small>
                {f.width} × {f.height} 格 ・ {f.category}
              </small>
            </div>
            <button
              onClick={() => {
                if (s.buyFurniture(f.id)) setShop(0)
              }}
            >
              購買 {f.price} G
            </button>
          </div>
        ))
      ) : owned.length ? (
        owned.map((p) => {
          const f = items.find((f) => f.id === p.type)!
          return (
            <div className="piece" key={p.id}>
              <strong>
                {f.name} ・ {p.placement ? '已擺放' : '庫存'}
              </strong>
              <div className="actions">
                <button onClick={() => select(p.id, zone)}>{p.placement ? '移動' : '擺放'}</button>
                {p.placement && <button onClick={() => s.storeFurniture(p.id)}>收納</button>}
                <button
                  onClick={() => {
                    if (sale === p.id) s.sellFurniture(p.id)
                    else setSale(p.id)
                  }}
                >
                  {sale === p.id ? '確認售出' : '70% 售出'} {Math.floor(f.price * 0.7)} G
                </button>
              </div>
            </div>
          )
        })
      ) : (
        <p>倉庫空空的，到商店挑一件吧。</p>
      )}
    </>
  )
}
const ranks = ['普通', '稀有', '史詩', '傳說']
export function Codex() {
  const s = useGame(),
    { pets, pity, fragments } = s.world
  const [tab, setTab] = useState(0),
    [prize, setPrize] = useState<ReturnType<typeof s.draw>>()
  const dog = chihuahuas.find((d) => d.id === prize?.id)
  return (
    <>
      <button className="draw" onClick={() => setPrize(s.draw())}>
        <Gift />
        開啟吉娃娃盲盒（{drawPrice} G）
      </button>
      <p>
        保底倒數 ・{' '}
        {pets.length === 20 ? '全數收集' : '新角色 ' + (pity.draws ? 4 - pity.withoutNew : 1) + ' 抽'} ・ 史詩{' '}
        {Math.max(1, 10 - pity.withoutEpic)} 抽 ・ 傳說 {Math.max(1, 25 - pity.withoutLegendary)} 抽
      </p>
      <Tabs items={['圖鑑 ' + pets.length + ' / 20', '爪印碎片兌換']} index={tab} change={setTab} />
      {!!tab && <p>持有 {fragments} 枚爪印碎片</p>}
      {rarityOrder.map((r, i) => (
        <section key={r}>
          <h3>{ranks[i]}</h3>
          <div className="dogs">
            {chihuahuas
              .filter((d) => d.rarity === r)
              .map((d) => {
                const pet = pets.find((p) => p.id === d.id)
                return pet ? (
                  <div key={d.id} className="owned">
                    <Portrait dog={d} owned />
                    <strong>
                      {d.name} ・ {ranks[i]}
                    </strong>
                    <small>
                      {d.personality} ・ {d.story}
                    </small>
                    <small>
                      親密度 {affinity(pet.xp).level} / 5 ・ {affinity(pet.xp).title}
                    </small>
                    <progress value={pet.xp} max="280" />
                    <div className="actions">
                      {(['pet', 'feed', 'play'] as const).map((k, j) => (
                        <button key={k} onClick={() => s.interact(d.id, k)}>
                          {['撫摸', '餵零食', '陪玩'][j]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div key={d.id} className="locked">
                    <Portrait dog={d} owned={false} />
                    <strong>???</strong>
                    {!!tab && (
                      <button
                        onClick={() => {
                          if (s.exchangePet(d.id)) setPrize({ id: d.id, isNew: true, fragments: 0 })
                        }}
                      >
                        兌換 {exchangeCost[r]}
                      </button>
                    )}
                  </div>
                )
              })}
          </div>
        </section>
      ))}
      {dog &&
        prize &&
        createPortal(
          <div className="veil" onClick={(e) => e.stopPropagation()}>
            <div className="prize glass" role="dialog">
              <button aria-label="關閉開箱" onClick={() => setPrize(undefined)}>
                <X />
              </button>
              <Portrait dog={dog} owned />
              <h2>{dog.name}</h2>
              <p>
                {prize.isNew ? '歡迎來到海邊小屋！' : '重複相遇，獲得 ' + prize.fragments + ' 枚爪印碎片'}
              </p>
              <button onClick={() => setPrize(undefined)}>收下</button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
