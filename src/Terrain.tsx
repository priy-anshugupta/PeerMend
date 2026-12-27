import { memo } from 'react'

// A fixed world-coordinate system keeps the ridges continuous when the chart resizes.
// A line is a slice through the same height field as its neighbours.
const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) ** 2) / (w * w))
const project = (x: number, t: number) => {
  const u = x + 150 * t
  const ridge =
    111 * gauss(u, 85, 184) +
    77 * gauss(u, 384, 125) +
    105 * gauss(u, 932, 155) +
    92 * gauss(u, 1176, 128)
  const detail =
    10 * Math.sin(u * 0.023 - 3 * t) +
    7 * Math.sin(u * 0.041 + 6 * t) +
    3 * Math.cos(u * 0.069 - 2 * t)
  return (
    250 +
    119 * t -
    (ridge + detail) * (1 - 0.44 * t) +
    20 * Math.sin(x * 0.009 + 5 * t) +
    15 * Math.cos(x * 0.013 - 8 * t)
  )
}
function contours() {
  return Array.from({ length: 75 }, (_, i) => {
    const t = i / 74
    let d = ''
    for (let x = -60; x <= 1270; x += 5) d += (d ? 'L' : 'M') + x + ',' + project(x, t).toFixed(1)
    return d
  })
}
const lines = contours()
const stars = Array.from({ length: 115 }, (_, i) => ({
  x: (i * 879.6 + 99 * Math.sin(i * 32) + 100) % 1200,
  y: (i * 1078.5 + 66 * Math.cos(i) + 70) % 300,
  r: i % 9 === 0 ? 1.4 : 0.72,
}))
export const Terrain = memo(function Terrain({ scope }: { scope: string }) {
  const id = (name: string) => scope + '-' + name
  const fill = (name: string) => 'url(#' + id(name) + ')'
  return (
    <svg className="terrain" aria-hidden="true" viewBox="0 0 1200 360" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id('metal')} gradientTransform="rotate(12)">
          <stop stopColor="#ffc089" />
          <stop offset=".25" stopColor="#d26940" />
          <stop offset=".48" stopColor="#745247" />
          <stop offset=".72" stopColor="#dd6035" />
          <stop offset=".9" stopColor="#ffba70" />
          <stop offset="1" stopColor="#a44328" />
        </linearGradient>
        <linearGradient id={id('shadow')} x2="0" y2="1">
          <stop stopColor="#17191d" stopOpacity="0" />
          <stop offset="1" stopColor="#151516" stopOpacity=".65" />
        </linearGradient>
        <pattern id={id('grid')} x="0" y="0" width="55" height="55" patternUnits="userSpaceOnUse">
          <path d="M0 55V0H55" stroke="#ffffff" strokeOpacity=".06" fill="none" />
          <path d="M0 2V0H2M55 53V55H53" stroke="#f6ebe0" strokeOpacity=".32" fill="none" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={fill('grid')} />
      <g fill="#fddabe">
        {stars.map(({ x, y, r }, i) => (
          <circle key={i} cx={x} cy={y} r={r} opacity={0.24 + (i % 5) * 0.1} />
        ))}
      </g>
      <g className="distant" fill="none" stroke={fill('metal')} strokeWidth=".78">
        {lines.slice(0, 34).map((d, i) => (
          <path key={i} d={d} opacity={0.12 + i * 0.008} transform="translate(-32 -34)" />
        ))}
      </g>
      <g className="ridges" fill="none" stroke={fill('metal')} strokeWidth=".93">
        {lines.map((d, i) => (
          <path key={i} d={d} opacity={0.46 + 0.35 * Math.cos(i * 0.16)} />
        ))}
      </g>
      <rect width="100%" height="100%" fill={fill('shadow')} />
    </svg>
  )
})
