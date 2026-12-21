'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Crown, Download, Printer } from 'lucide-react'
import qrcode from 'qrcode-generator'
import { usePlatform } from '@/context/PlatformContext'
import { paymentLabel, paymentStatus } from '@/lib/platform'
import type { PaymentStatus, PlatformSettings, Student } from '@/lib/types'
import { QRCode } from './qr-code'
import { PayBadge, RButton } from './ui'

const CARD_W = 1000
const CARD_H = 600
const CARD_SCALE = 2
const ARABIC_FONT = '"Amiri", "Cairo", serif'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('تعذّر تحميل الصورة'))
    img.src = src
  })
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** يرسم البطاقة على canvas ويعيد blob بصيغة PNG (يعمل داخل نفس الصفحة دون مكتبات). */
async function renderCardBlob(
  student: Student,
  settings: PlatformSettings,
  status: PaymentStatus,
): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_W * CARD_SCALE
  canvas.height = CARD_H * CARD_SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.scale(CARD_SCALE, CARD_SCALE)

  // الخلفية الكحلية
  ctx.fillStyle = '#0b132b'
  ctx.fillRect(0, 0, CARD_W, CARD_H)

  // لوح داخلي خفيف
  ctx.fillStyle = 'rgba(197, 160, 89, 0.06)'
  roundRect(ctx, 32, 32, CARD_W - 64, CARD_H - 64, 32)
  ctx.fill()

  // الإطار الذهبي المستدير
  ctx.strokeStyle = '#c5a059'
  ctx.lineWidth = 4
  roundRect(ctx, 24, 24, CARD_W - 48, CARD_H - 48, 36)
  ctx.stroke()

  const cx = 350

  // اسم المنصة
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#c5a059'
  ctx.font = `bold 40px ${ARABIC_FONT}`
  ctx.fillText(settings.platformName, cx, 72)

  // وصف البطاقة
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
  ctx.font = `24px ${ARABIC_FONT}`
  ctx.fillText('البطاقة الملكية للطالب', cx, 118)

  // اسم الطالب
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold 58px ${ARABIC_FONT}`
  ctx.fillText(student.name, cx, 196)

  // الصف / المستوى
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.font = `28px ${ARABIC_FONT}`
  ctx.fillText(student.level, cx, 254)

  // كود الطالب
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.font = `22px ${ARABIC_FONT}`
  ctx.fillText('كود الطالب', cx, 320)

  ctx.direction = 'ltr'
  ctx.fillStyle = '#c5a059'
  ctx.font = 'bold 42px "Courier New", monospace'
  ctx.fillText(student.code, cx, 368)

  // الكود البديل إن وُجد
  if (student.alternateCode) {
    ctx.direction = 'rtl'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.font = `20px ${ARABIC_FONT}`
    ctx.fillText(`الكود البديل: ${student.alternateCode}`, cx, 414)
  }

  // شارة حالة الدفع
  const statusText = paymentLabel[status]
  ctx.font = `bold 22px ${ARABIC_FONT}`
  const statusW = ctx.measureText(statusText).width
  const pillW = statusW + 56
  const pillH = 48
  const pillX = cx - pillW / 2
  const pillY = 452
  roundRect(ctx, pillX, pillY, pillW, pillH, 24)
  ctx.fillStyle = status === 'paid' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(220, 38, 38, 0.18)'
  ctx.fill()
  ctx.strokeStyle = status === 'paid' ? '#10b981' : '#dc2626'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = status === 'paid' ? '#34d399' : '#f87171'
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  ctx.fillText(statusText, cx, pillY + pillH / 2)

  // تنبيه عدم طباعة الدرجات
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.font = `17px ${ARABIC_FONT}`
  ctx.fillText('لا تُطبع الدرجات على البطاقة', cx, 552)

  // رمز QR على اليمين
  const qrBoxX = 680
  const qrBoxY = 170
  const qrSize = 260
  roundRect(ctx, qrBoxX, qrBoxY, qrSize, qrSize, 24)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.strokeStyle = '#c5a059'
  ctx.lineWidth = 3
  ctx.stroke()

  try {
    const qr = qrcode(0, 'M')
    qr.addData(student.code)
    qr.make()
    const img = await loadImage(qr.createDataURL(8, 2))
    const pad = 20
    ctx.drawImage(img, qrBoxX + pad, qrBoxY + pad, qrSize - pad * 2, qrSize - pad * 2)
  } catch {
    // في حال فشل توليد الرمز نكمل تصدير البطاقة دون QR
  }

  return await new Promise<Blob | null>((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

/** يصدّر بطاقة الطالب كملف PNG (يُشارَك بين البطاقة الفردية والتصدير الجماعي). */
export async function downloadStudentCardPng(
  student: Student,
  settings: PlatformSettings,
  status: PaymentStatus,
): Promise<void> {
  const blob = await renderCardBlob(student, settings, status)
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${student.code}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function StudentPass({ student }: { student: Student }) {
  const { data } = usePlatform()
  const status = paymentStatus(data, student.id)
  const [exporting, setExporting] = useState(false)
  const showAvatar = Boolean(data.settings.showStudentPhotoOnCard && student.avatar)

  const handleDownload = async () => {
    setExporting(true)
    try {
      await downloadStudentCardPng(student, data.settings, status)
    } finally {
      setExporting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, rotateX: 12, y: 24 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ transformPerspective: 1000 }}
      className="royal-aurora relative overflow-hidden rounded-3xl border border-gold/50 p-1 shadow-2xl shadow-navy/30"
    >
      <div className="relative flex flex-col gap-6 rounded-[1.35rem] border border-gold/25 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="gold-shimmer inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-bold text-navy">
              <Crown className="size-3.5" /> عضوية ملكية
            </span>
            <PayBadge status={status} className="bg-ivory/90" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs tracking-widest text-gold/80">البطاقة الملكية للطالب</p>
            <div className="flex items-center gap-3">
              {showAvatar && (
                <img
                  src={student.avatar}
                  alt={`صورة ${student.name}`}
                  className="size-16 shrink-0 rounded-xl border-2 border-gold/50 object-cover shadow-lg shadow-navy/40"
                />
              )}
              <h2 className="font-serif text-3xl font-bold text-ivory text-balance md:text-4xl">{student.name}</h2>
            </div>
            <p className="text-sm text-ivory/70">{student.level}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-ivory/60">كود الطالب</p>
            <p className="font-mono text-2xl font-bold tracking-[0.25em] text-gold" dir="ltr">
              {student.code}
            </p>
            {student.alternateCode && (
              <p className="text-xs text-ivory/50">الكود البديل: {student.alternateCode}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <RButton variant="gold" onClick={handleDownload} disabled={exporting}>
              <Download /> {exporting ? 'جارٍ التحضير…' : 'تحميل البطاقة PNG'}
            </RButton>
            <RButton variant="ivory" onClick={() => window.print()}>
              <Printer /> طباعة
            </RButton>
          </div>
          <p className="text-xs text-ivory/40">لا تُطبع الدرجات على البطاقة</p>
        </div>
        <div className="flex flex-col items-center gap-2 self-center">
          <div className="rounded-2xl border-2 border-gold bg-card p-2.5 shadow-lg shadow-gold/20">
            <QRCode value={student.code} size={168} label={`رمز QR الخاص بالطالب ${student.name}`} />
          </div>
          <p className="text-xs text-ivory/60">اعرض الرمز عند بوابة الحضور</p>
        </div>
      </div>
    </motion.div>
  )
}
