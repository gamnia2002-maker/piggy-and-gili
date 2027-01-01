import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { sound } from '../audio/sound'
import type { chihuahuas } from '../data/chihuahuas'
import { Portrait } from './Icons'

const ranks = { common: '普通', rare: '稀有', epic: '史詩', legendary: '傳說' }
export type Prize = { id: string; isNew: boolean; fragments: number }
function GiftBox() {
  return (
    <svg viewBox="0 0 160 160" stroke="#65483e" strokeWidth="4" strokeLinejoin="round" aria-hidden="true">
      <path d="M26 70h108v72q0 8-8 8H34q-8 0-8-8z" fill="#ffad67" />
      <path d="M70 70h20v80H70z" fill="#fff3dc" />
      <g fill="#65483e" stroke="none">
        <ellipse cx="80" cy="117" rx="11" ry="9" />
        <circle cx="66" cy="104" r="5" />
        <circle cx="75" cy="98" r="5" />
        <circle cx="86" cy="98" r="5" />
        <circle cx="95" cy="104" r="5" />
      </g>
      <g className="lid">
        <rect x="18" y="48" width="124" height="26" rx="7" fill="#f58f4f" />
        <path d="M70 48h20v26H70z" fill="#fff3dc" />
        <path d="M80 48Q48 44 50 24Q66 14 80 48Q94 14 110 24Q112 44 80 48z" fill="#ff9cb0" />
      </g>
    </svg>
  )
}
export function Unbox({
  dog,
  prize,
  boxed,
  close,
}: {
  dog: (typeof chihuahuas)[number]
  prize: Prize
  boxed: boolean
  close: () => void
}) {
  const [open, setOpen] = useState(
    () => !boxed || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (open) {
      sound.play(dog.rarity === 'epic' || dog.rarity === 'legendary' ? 'fanfare' : 'reveal')
      const bark = setTimeout(() => sound.play('bark'), 650)
      return () => clearTimeout(bark)
    }
    sound.play('shake')
    const again = setTimeout(() => sound.play('shake'), 750)
    const reveal = setTimeout(() => setOpen(true), 1500)
    return () => {
      clearTimeout(again)
      clearTimeout(reveal)
    }
  }, [open, dog])
  return (
    <div className={'veil unbox ' + dog.rarity} onClick={(e) => e.stopPropagation()}>
      {open ? (
        <div className="prize glass" role="dialog" aria-label="開箱結果">
          <div className="rays" />
          {dog.rarity !== 'common' && (
            <div className="sparks" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <b key={i} style={{ rotate: `${(i * 360) / 14}deg`, animationDelay: `${(i % 3) * 70}ms` }} />
              ))}
            </div>
          )}
          <button className="close" aria-label="關閉開箱" onClick={close}>
            <X />
          </button>
          <Portrait dog={dog} owned />
          <em className="rank">{ranks[dog.rarity]}</em>
          <h2>{dog.name}</h2>
          <p>{prize.isNew ? '歡迎來到海邊小屋！' : '重複相遇，獲得 ' + prize.fragments + ' 枚爪印碎片'}</p>
          <button className="take" onClick={close}>
            收下
          </button>
        </div>
      ) : (
        <button className="box" aria-label="立即打開盲盒" onClick={() => setOpen(true)}>
          <GiftBox />
          <span>裡面有動靜！點一下立即打開</span>
        </button>
      )}
    </div>
  )
}
