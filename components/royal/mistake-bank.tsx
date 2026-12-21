'use client'

import { Clock, RefreshCw, Sparkles } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDate } from '@/lib/platform'
import { Card, EmptyState, FadeUp, Pill, RButton, SectionHeading } from '@/components/royal/ui'

export function MistakeBank({ studentId }: { studentId: string }) {
  const { data, setData, notify } = usePlatform()

  const courseName = (id?: string) => data.courses.find((c) => c.id === id)?.title ?? null

  const items = (data.mistakeBank ?? [])
    .filter((i) => i.studentId === studentId)
    .sort(
      (a, b) =>
        Number(a.resolved ?? false) - Number(b.resolved ?? false) || b.addedAt.localeCompare(a.addedAt),
    )

  const retry = (id: string) => {
    setData((prev) => ({
      ...prev,
      mistakeBank: (prev.mistakeBank ?? []).map((i) => (i.id === id ? { ...i, resolved: true } : i)),
    }))
    notify('أحسنت! تم تعليم السؤال كـ «تمت مراجعته»')
  }

  const unresolvedCount = items.filter((i) => !i.resolved).length

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading
        title="بنك الأخطاء"
        subtitle="كل خطأ فرصة للتعلّم — راجع أسئلتك وأعد المحاولة حتى تتقنها"
        action={<Pill tone={unresolvedCount ? 'crimson' : 'emerald'}>غير مُعالج: {unresolvedCount.toLocaleString('ar-EG')}</Pill>}
      />

      {items.length === 0 ? (
        <EmptyState text="لا توجد أخطاء مسجّلة — استمر في الأداء الممتاز، وستظهر هنا الأسئلة التي تخطئ فيها لتراجعها." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((item) => {
            const box = Math.max(1, Math.floor((Date.now() - new Date(item.addedAt).getTime()) / 86_400_000) + 1)
            const nextReview = new Date(new Date(item.addedAt).getTime() + box * 86_400_000)
            return (
              <Card
                key={item.id}
                className={`flex flex-col gap-3 p-4 ${item.resolved ? 'opacity-70' : 'border-crimson/30'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-relaxed text-navy">{item.questionText}</p>
                  {item.resolved ? <Pill tone="emerald">تمت المراجعة</Pill> : <Pill tone="crimson">بحاجة إلى مراجعة</Pill>}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {courseName(item.courseId) && <Pill tone="muted">{courseName(item.courseId)}</Pill>}
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" /> أُضيف {fmtDate(item.addedAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <RefreshCw className="size-3.5" /> صندوق {box.toLocaleString('ar-EG')} · التالي {fmtDate(nextReview.toISOString())}
                  </span>
                </div>
                {item.resolved ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald">
                    <Sparkles className="size-3.5" /> أحسنت، أتقنت هذا السؤال
                  </span>
                ) : (
                  <RButton variant="gold" size="sm" className="self-start" onClick={() => retry(item.id)}>
                    <RefreshCw /> أعد المحاولة
                  </RButton>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </FadeUp>
  )
}
