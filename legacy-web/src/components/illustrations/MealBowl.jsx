import { useId } from 'react'

// Top-down illustration of a grain bowl, drawn in SVG (no external image needed).
const C = 100 // center
const R = 78 // inner bowl radius

const polar = (angleDeg, radius) => {
  const a = ((angleDeg - 90) * Math.PI) / 180
  return [C + radius * Math.cos(a), C + radius * Math.sin(a)]
}

const sector = (from, to) => {
  const [x1, y1] = polar(from, R + 2)
  const [x2, y2] = polar(to, R + 2)
  const large = (to - from + 360) % 360 > 180 ? 1 : 0
  return `M${C} ${C} L${x1} ${y1} A${R + 2} ${R + 2} 0 ${large} 1 ${x2} ${y2} Z`
}

// Deterministic scatter of points inside a sector (same result every render).
const scatter = (from, to, count, minR, maxR, seed) => {
  const points = []
  let s = seed
  const rand = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  const span = (to - from + 360) % 360
  for (let i = 0; i < count; i++) {
    points.push(polar(from + 6 + rand() * (span - 12), minR + rand() * (maxR - minR)))
  }
  return points
}

export default function MealBowl({ className = '' }) {
  const clipId = useId()

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Illustration of a grain bowl">
      <defs>
        <clipPath id={clipId}>
          <circle cx={C} cy={C} r={R} />
        </clipPath>
      </defs>

      <circle cx={C} cy={C + 4} r={92} fill="#26332D" opacity="0.08" />
      <circle cx={C} cy={C} r={92} fill="#FFFFFF" />
      <circle cx={C} cy={C} r={R} fill="#EFE6D2" />

      <g clipPath={`url(#${clipId})`}>
        {/* grain texture */}
        {scatter(0, 359, 70, 20, 78, 3).map(([x, y], i) => (
          <ellipse key={`g${i}`} cx={x} cy={y} rx="2.2" ry="1.2" fill="#DCCFB2" transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}

        {/* greens */}
        <path d={sector(205, 295)} fill="#4F8F61" />
        {scatter(205, 295, 14, 30, 76, 11).map(([x, y], i) => (
          <path
            key={`l${i}`}
            d={`M${x - 7} ${y} Q${x} ${y - 8} ${x + 7} ${y} Q${x} ${y + 8} ${x - 7} ${y} Z`}
            fill={i % 2 ? '#6DAE7B' : '#3E7A50'}
            transform={`rotate(${i * 53} ${x} ${y})`}
          />
        ))}

        {/* chickpeas */}
        {scatter(295, 20, 26, 28, 74, 7).map(([x, y], i) => (
          <g key={`c${i}`}>
            <circle cx={x} cy={y} r="5.2" fill="#F0B866" />
            <circle cx={x - 1.5} cy={y - 1.6} r="1.6" fill="#FFD9A0" />
          </g>
        ))}

        {/* tomatoes + cucumbers */}
        {scatter(25, 110, 7, 34, 70, 19).map(([x, y], i) => (
          <g key={`t${i}`}>
            <circle cx={x} cy={y} r="8.5" fill="#E85D5D" />
            <circle cx={x} cy={y} r="5" fill="#F28B7D" />
            <circle cx={x - 2.5} cy={y - 2.5} r="1.6" fill="#FFD3CB" />
          </g>
        ))}
        {scatter(40, 105, 5, 50, 72, 29).map(([x, y], i) => (
          <g key={`k${i}`}>
            <circle cx={x} cy={y} r="8" fill="#2F6B45" />
            <circle cx={x} cy={y} r="6.4" fill="#D8EDC4" />
            <circle cx={x} cy={y} r="2" fill="#B5D99A" />
          </g>
        ))}

        {/* avocado slices */}
        {[125, 145, 165, 185].map((angle) => {
          const [x, y] = polar(angle, 52)
          return (
            <g key={`a${angle}`} transform={`rotate(${angle} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="7" ry="19" fill="#5C8F3E" />
              <ellipse cx={x} cy={y} rx="5.6" ry="17.4" fill="#CFE5A2" />
            </g>
          )
        })}
      </g>

      {/* hummus center */}
      <circle cx={C} cy={C} r="24" fill="#F6EEDB" />
      <circle cx={C} cy={C} r="24" fill="none" stroke="#E8DBBE" strokeWidth="2" />
      <path d={`M${C - 12} ${C} q6 -8 12 0 t12 0`} fill="none" stroke="#E2CFA6" strokeWidth="2" strokeLinecap="round" />
      {scatter(0, 359, 9, 4, 17, 41).map(([x, y], i) => (
        <circle key={`p${i}`} cx={x} cy={y} r="1.4" fill="#C9572E" />
      ))}
      <circle cx={C + 4} cy={C - 5} r="2.5" fill="#7FAE5C" />
    </svg>
  )
}
