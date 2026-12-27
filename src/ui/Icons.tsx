import { berrySpriteUrl } from '../renderer/sprites'
import { dogShapes, type Dog } from '../renderer/characters'
export function Portrait({ dog, owned }: { dog: Dog; owned: boolean }) {
  if (dog.id === 'berry') {
    return (
      <img
        alt=""
        src={berrySpriteUrl('south', !owned)}
        style={{ objectFit: 'contain', width: '100%', height: '100%' }}
      />
    )
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" strokeLinejoin="round">
      {dogShapes(dog).map(
        ([p, color], i) =>
          p && (
            <path
              key={i}
              d={p}
              fill={owned ? color : '#111827'}
              stroke={owned ? '#583829' : '#111827'}
              strokeWidth="2"
            />
          ),
      )}
      {owned && (
        <g fill="#382525">
          {[34, 66].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="44" rx="6" ry="7" />
              <circle cx={x - 2} cy="42" r="2" fill="white" />
              <ellipse cx={x} cy="54" rx="5" ry="2" fill="#ff9991" />
            </g>
          ))}
          <ellipse cx="50" cy="54" rx="5" ry="3" />
          <path d="M44 60Q50 72 56 60Z" fill="#f97575" />
          <circle cx="50" cy="74" r="5" fill="#ffcc59" />
        </g>
      )}
    </svg>
  )
}
export function Badge({ pig }: { pig: boolean }) {
  const color = pig ? '#ff9cb0' : '#de9b61'
  return (
    <svg viewBox="0 0 54 54" stroke="#693d2c" strokeWidth="2" strokeLinejoin="round">
      {pig ? (
        <g fill={color}>
          <circle cx="11" cy="13" r="8" />
          <circle cx="43" cy="13" r="8" />
        </g>
      ) : (
        <path d="M7 26L3 1L23 16H31L51 1L47 26" fill={color} />
      )}
      <rect x="4" y="9" width="46" height="39" rx="19" fill={color} />
      <rect x="8" y="26" width="38" height="21" rx="11" fill="#ffdeb6" />
      <g fill="#553127" stroke="none">
        {[17, 37].map((x) => (
          <g key={x}>
            <circle cx={x} cy="19" r="2.4" />
            <ellipse cx={x + Math.sign(27 - x) * 2} cy="36" rx="2" ry="3" />
            <ellipse cx={x - 3 * Math.sign(27 - x)} cy="40" rx="3" ry="2" fill="#ff9b8e" />
          </g>
        ))}
      </g>
      <ellipse cx="27" cy="23" rx="7" ry="5" fill={pig ? '#ffbbc7' : '#fff4dc'} />
      {pig ? <path d="M25 22v2M29 22v2" /> : <circle cx="27" cy="22" r="2" />}
      <path d="M24 39q3 4 6 0" fill="none" />
    </svg>
  )
}
export function DockIcon({ i }: { i: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 44"
      stroke="#723f29"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {
        [
          <g transform="rotate(-9 24 22)">
            <rect x="10" y="5" width="29" height="36" rx="4" fill="#d78a51" />
            <rect x="14" y="9" width="21" height="27" rx="2" fill="#fff9da" />
            <rect x="18" y="3" width="13" height="9" rx="3" fill="#ffc14e" />
            <path d="M19 19h11M19 25h8M19 31h5" />
            <path d="M28 30l5 5 10-12" stroke="#368982" strokeWidth="4" fill="none" />
          </g>,
          <g>
            <path d="M4 11Q13 6 24 12Q34 6 44 11V39Q34 35 24 40Q13 35 4 39Z" fill="#ed734b" />
            <path d="M7 6Q17 4 24 10Q31 4 41 6V34Q31 32 24 37Q16 32 7 34Z" fill="#fff7d5" />
            <path d="M24 10V36M29 16H37M29 22H36M29 28H34M11 14H20L16 22V27M13 28H19" fill="#ff9963" />
          </g>,
          <g>
            <path d="M5 15L24 6L43 15V34L24 42L5 34Z" fill="#dc9051" />
            <path d="M5 15L24 23L43 15L24 6Z" fill="#ffd185" />
            <path d="M24 23V42M14 11L33 19V27L38 25V17L19 9Z" fill="#fff2bd" />
            <path d="M11 29L17 32" />
          </g>,
          <g transform="rotate(9 24 22)">
            <rect x="8" y="4" width="32" height="36" rx="5" fill="#67bec6" />
            <path d="M14 6v32M5 12h7M5 22h7M5 32h7" />
            <g fill="#fff7db" strokeWidth="1.5">
              <path d="M20 27q6-14 14 0q1 6-7 3q-9 3-7-3" />
              {[19, 24, 30, 35].map((x, j) => (
                <ellipse key={x} cx={x} cy={j === 0 || j === 3 ? 20 : 15} rx="2" ry="3" />
              ))}
            </g>
          </g>,
          <g>
            <path d="M9 19V39H39V19L24 7Z" fill="#ffe2a6" />
            <path d="M3 20L24 3L45 20L41 25L24 11L7 25Z" fill="#ef7951" />
            <rect x="18" y="23" width="12" height="16" rx="3" fill="#62b9bd" />
            <path d="M25 31h2" />
          </g>,
        ][i]
      }
    </svg>
  )
}
