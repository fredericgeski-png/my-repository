import { useEffect, useRef } from 'react'

interface Props {
  score: number
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  size?: number
}

const RISK = {
  low:      { stroke: '#22d3a5', glow: 'rgba(34,211,165,0.18)' },
  medium:   { stroke: '#f59e0b', glow: 'rgba(245,158,11,0.18)' },
  high:     { stroke: '#f97316', glow: 'rgba(249,115,22,0.18)' },
  critical: { stroke: '#ef4444', glow: 'rgba(239,68,68,0.22)' },
}

export function EntropyGauge({ score, riskLevel, size = 180 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef(0)
  const currentRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)
    const cx = size / 2, cy = size / 2, r = size * 0.37
    const colors = RISK[riskLevel]

    const draw = (val: number) => {
      ctx.clearRect(0, 0, size, size)

      // Glow bg
      const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.5)
      g.addColorStop(0, colors.glow)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)

      // Track
      ctx.beginPath()
      ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25)
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'
      ctx.lineWidth = size * 0.052
      ctx.lineCap = 'round'
      ctx.stroke()

      // Value arc
      if (val > 0.001) {
        ctx.shadowColor = colors.stroke
        ctx.shadowBlur = 14
        ctx.beginPath()
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * val)
        ctx.strokeStyle = colors.stroke
        ctx.lineWidth = size * 0.052
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.shadowBlur = 0
      }

      // Score text
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = colors.stroke
      ctx.font = `700 ${size * 0.21}px 'DM Mono', monospace`
      ctx.fillText((val * 100).toFixed(0), cx, cy - size * 0.05)

      ctx.fillStyle = 'rgba(255,255,255,0.3)'
      ctx.font = `${size * 0.085}px 'DM Mono', monospace`
      ctx.fillText('ENTROPY', cx, cy + size * 0.13)

      // Risk badge
      const label = riskLevel.toUpperCase()
      const bw = size * 0.54, bh = size * 0.13, by = cy + size * 0.29
      ctx.fillStyle = colors.stroke + '1a'
      ctx.strokeStyle = colors.stroke + '40'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect(cx - bw / 2, by - bh / 2, bw, bh, 3)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = colors.stroke
      ctx.font = `600 ${size * 0.082}px 'DM Mono', monospace`
      ctx.fillText(label, cx, by)
    }

    cancelAnimationFrame(animRef.current)
    const from = currentRef.current
    const to = score
    const t0 = performance.now()
    const dur = 650
    const tick = (now: number) => {
      const p = Math.min((now - t0) / dur, 1)
      const ease = 1 - Math.pow(1 - p, 3)
      currentRef.current = from + (to - from) * ease
      draw(currentRef.current)
      if (p < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animRef.current)
  }, [score, riskLevel, size])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size, display: 'block' }}
      aria-label={`Entropy ${(score * 100).toFixed(0)}% — ${riskLevel}`}
    />
  )
}
