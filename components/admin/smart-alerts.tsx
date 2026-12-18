'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Filter, MessageCircle, Radar, UserX } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { consecutiveAbsences, currentPayment, fmtMoney, fmtNum, parentOf, paymentStatus, waLink } from '@/lib/platform'
import type { Student } from '@/lib/types'
import { AnimatedNumber, Modal, RButton, RLinkButton } from '@/components/royal/ui'
import type { StudentFilter } from './students-tab'

export function SmartAlerts({ onFilter }: { onFilter: (f: StudentFilter) => void }) {
  const { data } = usePlatform()
  const [list, setList] = useState<'overdue' | 'absent' | null>(null)

  const overdue = useMemo(() => data.students.filter((s) => paymentStatus(data, s.id) === 'overdue'), [data])
  const absent = useMemo(() => data.students.filter((s) => consecutiveAbsences(data, s.id) >= 2), [data])
  const total = overdue.length + absent.length

  const cards = [
    {
      key: 'overdue' as const,
      icon: AlertTriangle,
      label: 'متأخرون عن سداد الاشتراك الشهري',
      count: overdue.length,
    },
    {
      key: 'absent' as const,
      icon: UserX,
      label: 'غياب حصتين متتاليتين أو أكثر',
      count: absent.length,
    },
  ]

  const message = (s: Student, kind: 'overdue' | 'absent') => {
    const parent = parentOf(data, s)
    const greet = `السلام عليكم ${parent ? `أ. ${parent.name}` : ''}،`
    if (kind === 'overdue') {
      const p = currentPayment(data, s.id)
      return `${greet} نود تذكيركم بأن اشتراك الطالب ${s.name} لهذا الشهر (${fmtMoney(p?.amount ?? s.monthlyFee)}) لم يُسدَّد بعد. مع خالص التقدير — الأكاديمية الملكية.`
    }
    return `${greet} نحيطكم علماً بغياب الطالب ${s.name} عن ${fmtNum(consecutiveAbsences(data, s.id))} حصص متتالية. نرجو التواصل معنا. — الأكاديمية الملكية.`
  }

  const people = list === 'overdue' ? overdue : list === 'absent' ? absent : []

  return (
    <section
      aria-labelledby="radar-title"
      className="royal-aurora relative overflow-hidden rounded-3xl border border-gold/30 p-5 md:p-6"
    >
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4 lg:w-72">
          <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl border border-gold/40 bg-gold/10">
            <Radar className="size-7 text-gold" aria-hidden />
            {total > 0 && <span className="absolute -top-1 -end-1 size-3 animate-ping rounded-full bg-gold" />}
          </span>
          <div>
            <h2 id="radar-title" className="font-serif text-2xl font-bold text-ivory">
              رادار التنبيهات الذكية
            </h2>
            <p className="text-xs text-ivory/60">محسوب تلقائياً من البيانات الحية</p>
          </div>
        </div>
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.key} className="flex flex-col gap-3 rounded-2xl border border-ivory/10 bg-ivory/5 p-4 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <c.icon className="size-5 text-gold" aria-hidden />
                  <p className="text-sm leading-snug text-ivory/80">{c.label}</p>
                </div>
                <p className="font-serif text-4xl font-bold text-gold">
                  <AnimatedNumber value={c.count} />
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <RButton variant="ivory" size="sm" onClick={() => onFilter(c.key)} disabled={c.count === 0}>
                  <Filter /> تصفية الجدول
                </RButton>
                <RButton variant="gold" size="sm" onClick={() => setList(c.key)} disabled={c.count === 0}>
                  <MessageCircle /> مراسلة أولياء الأمور
                </RButton>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={list !== null}
        onClose={() => setList(null)}
        title={list === 'overdue' ? 'تذكير المتأخرين عن السداد' : 'إشعارات الغياب المتكرر'}
      >
        <ul className="flex flex-col divide-y divide-border">
          {people.map((s) => {
            const parent = parentOf(data, s)
            return (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-navy">{s.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.code} · {parent?.name ?? 'بدون ولي أمر'}
                  </p>
                </div>
                {parent ? (
                  <RLinkButton
                    variant="emerald"
                    size="sm"
                    href={waLink(parent.phone, message(s, list ?? 'overdue'))}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle /> واتساب
                  </RLinkButton>
                ) : (
                  <span className="text-xs text-muted-foreground">لا يوجد رقم</span>
                )}
              </li>
            )
          })}
        </ul>
      </Modal>
    </section>
  )
}
