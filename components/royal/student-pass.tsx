'use client'

import { motion } from 'framer-motion'
import { Crown } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { paymentStatus } from '@/lib/platform'
import type { Student } from '@/lib/types'
import { QRCode } from './qr-code'
import { PayBadge } from './ui'

export function StudentPass({ student }: { student: Student }) {
  const { data } = usePlatform()
  const status = paymentStatus(data, student.id)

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
            <h2 className="font-serif text-3xl font-bold text-ivory text-balance md:text-4xl">{student.name}</h2>
            <p className="text-sm text-ivory/70">{student.level}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-ivory/60">كود الطالب</p>
            <p className="font-mono text-2xl font-bold tracking-[0.25em] text-gold" dir="ltr">
              {student.code}
            </p>
          </div>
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
