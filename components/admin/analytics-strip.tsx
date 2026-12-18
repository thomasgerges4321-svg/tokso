'use client'

import { CheckCircle2, QrCode, Users, Wallet, XCircle } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { attendancePct, paymentStatus } from '@/lib/platform'
import { AnimatedNumber, Card } from '@/components/royal/ui'

export function AnalyticsStrip() {
  const { data } = usePlatform()
  const total = data.students.length
  const paid = data.students.filter((s) => paymentStatus(data, s.id) === 'paid').length
  const overdue = total - paid
  const attendance = total
    ? Math.round(data.students.reduce((sum, s) => sum + attendancePct(data, s.id), 0) / total)
    : 0
  const revenue = data.payments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)

  const stats = [
    { label: 'إجمالي الطلاب', value: total, suffix: '', icon: Users, tone: 'text-navy' },
    { label: 'مدفوع هذا الشهر', value: paid, suffix: '', icon: CheckCircle2, tone: 'text-emerald' },
    { label: 'متأخر عن السداد', value: overdue, suffix: '', icon: XCircle, tone: 'text-crimson' },
    { label: 'نسبة الحضور', value: attendance, suffix: '٪', icon: QrCode, tone: 'text-navy' },
    { label: 'إجمالي الإيرادات المحصّلة', value: revenue, suffix: ' ج.م', icon: Wallet, tone: 'text-[#7a5f2a]' },
  ]

  return (
    <section aria-label="مؤشرات الأداء" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.label} lift className="flex flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted-foreground">{stat.label}</p>
            <stat.icon className={`size-4 ${stat.tone}`} aria-hidden />
          </div>
          <p className={`font-serif text-3xl font-bold ${stat.tone}`}>
            <AnimatedNumber value={stat.value} suffix={stat.suffix} />
          </p>
        </Card>
      ))}
    </section>
  )
}
