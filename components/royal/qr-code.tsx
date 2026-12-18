'use client'

import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

export function QRCode({
  value,
  size = 180,
  fg = 'var(--navy)',
  bg = '#ffffff',
  label,
}: {
  value: string
  size?: number
  fg?: string
  bg?: string
  label?: string
}) {
  const { path, count } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(value)
    qr.make()
    const n = qr.getModuleCount()
    let d = ''
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
      }
    }
    return { path: d, count: n }
  }, [value])

  const quiet = 3
  const total = count + quiet * 2

  return (
    <svg
      role="img"
      aria-label={label ?? `رمز QR: ${value}`}
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${total} ${total}`}
      shapeRendering="crispEdges"
      className="rounded-md"
    >
      <rect x={-quiet} y={-quiet} width={total} height={total} fill={bg} />
      <path d={path} fill={fg} />
    </svg>
  )
}
