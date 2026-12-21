'use client'

import { useEffect, useMemo } from 'react'
import { Flame, Play, Sparkles, Target } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { MasteryLevel, MasteryRecord } from '@/lib/types'
import { AnimatedNumber, Card, EmptyState, FadeUp, Pill, RButton, SectionHeading } from '@/components/royal/ui'

const levelMeta: Record<MasteryLevel, { label: string; tone: 'emerald' | 'gold' | 'muted'; bar: string; pct: number }> = {
  'not-started': { label: 'لم يبدأ', tone: 'muted', bar: 'bg-muted-foreground/40', pct: 0 },
  learning: { label: 'قيد التعلم', tone: 'gold', bar: 'bg-gold', pct: 50 },
  mastered: { label: 'متقن', tone: 'emerald', bar: 'bg-emerald', pct: 100 },
}

interface Row {
  lessonId: string
  lessonTitle: string
  courseTitle: string
  pct: number | null
  level: MasteryLevel
  derivedLevel: MasteryLevel
  has: boolean
}

export function MasterySection({ studentId }: { studentId: string }) {
  const { data, setData, notify } = usePlatform()

  const rows = useMemo<Row[]>(() => {
    return data.courses.flatMap((course) =>
      course.lessons.map((lesson) => {
        const existing = (data.mastery ?? []).find((m) => m.studentId === studentId && m.lessonId === lesson.id)
        const scored = data.assignments
          .filter((a) => a.lessonId === lesson.id)
          .map((a) => {
            const sub = data.submissions.find(
              (s) => s.assignmentId === a.id && s.studentId === studentId && s.score != null,
            )
            return sub && sub.score != null ? Math.round((sub.score / a.maxScore) * 100) : -1
          })
          .filter((v) => v >= 0)
        const pct = scored.length ? Math.max(...scored) : null
        const derivedLevel: MasteryLevel = pct == null ? 'not-started' : pct >= 80 ? 'mastered' : 'learning'
        return {
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          courseTitle: course.title,
          pct,
          level: existing?.level ?? derivedLevel,
          derivedLevel,
          has: Boolean(existing),
        }
      }),
    )
  }, [data, studentId])

  const rowsKey = rows.map((r) => `${r.lessonId}:${r.derivedLevel}:${r.has ? 1 : 0}`).join('|')

  useEffect(() => {
    const missing = rows.filter((r) => !r.has)
    if (missing.length === 0) return
    setData((prev) => {
      const existing = prev.mastery ?? []
      const additions: MasteryRecord[] = missing
        .filter((r) => !existing.some((m) => m.studentId === studentId && m.lessonId === r.lessonId))
        .map((r) => ({
          id: uid('mst'),
          studentId,
          lessonId: r.lessonId,
          level: r.derivedLevel,
          updatedAt: new Date().toISOString(),
        }))
      if (additions.length === 0) return prev
      return { ...prev, mastery: [...existing, ...additions] }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, rowsKey, setData])

  const total = rows.length
  const masteredCount = rows.filter((r) => r.level === 'mastered').length
  const overall = total ? Math.round((masteredCount / total) * 100) : 0
  const hasAnyGrade = rows.some((r) => r.pct != null)
  const weakest = [...rows].sort((a, b) => (a.pct ?? -1) - (b.pct ?? -1)).slice(0, 3)

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading title="خريطة الإتقان" subtitle="تتبّع مستواك في كل درس: لم يبدأ، قيد التعلم، أو متقن" />

      <Card className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold text-navy">
            <Target className="size-4 text-gold" /> الإتقان الكلي
          </span>
          <span className="font-serif text-2xl font-bold text-navy">
            <AnimatedNumber value={overall} suffix="٪" />
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold to-emerald transition-[width] duration-500"
            style={{ width: `${overall}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          أتقنت {masteredCount.toLocaleString('ar-EG')} من {total.toLocaleString('ar-EG')} درس
        </p>
      </Card>

      <Card className="flex items-center gap-3 border-gold/40 bg-gold/5 p-4 text-sm text-navy">
        <Sparkles className="size-5 shrink-0 text-gold" />
        <p>كل درس تُتقنه يرفع مستواك خطوة — استمر، أنت في الطريق الصحيح.</p>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r) => {
          const meta = levelMeta[r.level]
          const fill = r.pct != null ? r.pct : meta.pct
          return (
            <Card key={r.lessonId} className="flex flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-navy">{r.lessonTitle}</span>
                  <span className="text-xs text-muted-foreground">{r.courseTitle}</span>
                </div>
                <Pill tone={meta.tone}>{meta.label}</Pill>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full transition-[width] duration-500 ${meta.bar}`} style={{ width: `${fill}%` }} />
              </div>
            </Card>
          )
        })}
      </div>

      {hasAnyGrade ? (
        <Card className="flex flex-col gap-3 p-5">
          <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
            <Flame className="size-5 text-crimson" /> أضعف ٣ دروس
          </h3>
          <div className="flex flex-col gap-2">
            {weakest.map((r) => (
              <div
                key={r.lessonId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-ivory/60 p-3"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-navy">{r.lessonTitle}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.pct != null ? `درجتك ${r.pct.toLocaleString('ar-EG')}٪` : 'لم تختبر هذا الدرس بعد'}
                  </span>
                </div>
                <RButton
                  variant="outline"
                  size="sm"
                  onClick={() => notify(`أنت ضعيف في الدرس ${r.lessonTitle}، شاهد هذا الفيديو`)}
                >
                  <Play /> راجع الآن
                </RButton>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <EmptyState text="لا توجد درجات بعد — ابدأ بحل الواجبات وستظهر لك خريطة الإتقان وأضعف الدروس. أنت قادر." />
      )}
    </FadeUp>
  )
}
