'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, ScanLine, Sparkles } from 'lucide-react'
import jsQR from 'jsqr'
import { RButton } from './ui'

export function CameraScanner({
  onDetected,
  onSimulate,
}: {
  onDetected: (text: string) => void
  onSimulate: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastRef = useRef<{ text: string; at: number }>({ text: '', at: 0 })
  const onDetectedRef = useRef(onDetected)
  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setActive(false)
  }, [])

  useEffect(() => stop, [stop])

  const tick = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      const w = video.videoWidth
      const h = video.videoHeight
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (ctx) {
        ctx.drawImage(video, 0, 0, w, h)
        const img = ctx.getImageData(0, 0, w, h)
        const result = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' })
        if (result?.data) {
          const now = Date.now()
          if (result.data !== lastRef.current.text || now - lastRef.current.at > 3000) {
            lastRef.current = { text: result.data, at: now }
            onDetectedRef.current(result.data)
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const start = useCallback(async () => {
    setError(null)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setActive(true)
      rafRef.current = requestAnimationFrame(tick)
    } catch {
      stop()
      setError('تعذّر الوصول إلى الكاميرا. تأكد من منح الإذن، أو استخدم زر المحاكاة أو الماسح الضوئي.')
    }
  }, [tick, stop])

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-xl border border-gold/30 bg-navy">
        <video ref={videoRef} className="size-full object-cover" playsInline muted aria-label="معاينة الكاميرا" />
        <canvas ref={canvasRef} className="hidden" />
        {!active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-ivory/70">
            <ScanLine className="size-10 text-gold" />
            <p className="px-6 text-sm leading-relaxed">وجّه الكاميرا نحو البطاقة الملكية للطالب</p>
          </div>
        )}
        {active && (
          <div className="pointer-events-none absolute inset-8 rounded-lg border-2 border-gold/80 shadow-[0_0_0_9999px] shadow-navy/40" />
        )}
      </div>
      {error && <p className="rounded-lg bg-crimson/10 p-3 text-xs leading-relaxed text-crimson">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {active ? (
          <RButton variant="outline" onClick={stop}>
            <CameraOff /> إيقاف الكاميرا
          </RButton>
        ) : (
          <RButton variant="navy" onClick={start}>
            <Camera /> تشغيل الكاميرا
          </RButton>
        )}
        <RButton variant="gold" onClick={onSimulate}>
          <Sparkles /> محاكاة مسح QR
        </RButton>
      </div>
    </div>
  )
}
