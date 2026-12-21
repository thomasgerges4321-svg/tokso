'use client'

import { useMemo } from 'react'
import { AlertTriangle, BarChart3, Download, Percent, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { attendancePct, downloadCSV, fmtMoney, fmtMonth, gradesAverage, studentsInGroup } from '@/lib/platform'
import { cn } from '@/lib/utils'
import { Card, EmptyState, Pill, RButton, SectionHeading } from '@/components/royal/ui'

function BarRow({
  label,
  value,
  max,
  tone = 'bg-gold',
  suffix = '',
  money = false,
}: {
  label: string
  value: number
  max: number
  tone?: string
  suffix?: string
  money?: boolean
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-muted-foreground">{label}</span>
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${value > 0 ? Math.max(pct, 4) : 0}%` }} />
      </div>
      <span className="w-24 shrink-0 text-end text-xs font-bold text-navy tabular-nums">
        {money ? fmtMoney(value) : `${value.toLocaleString('ar-EG')}${suffix}`}
      </span>
    </div>
  )
}

export function AnalyticsAdvanced() {
  const { data } = usePlatform()

  const groups = data.classGroups ?? []

  const groupAttendance = useMemo(
    () =>
      groups.map((g) => {
        const members = studentsInGroup(data, g.id)
        const avg = members.length ? Math.round(members.reduce((s, st) => s + attendancePct(data, st.id), 0) / members.length) : 0
        return { label: g.name, value: avg }
      }),
    [data, groups],
  )

  const distribution = useMemo(() => {
    const buckets = ['0-20', '20-40', '40-60', '60-80', '80-100']
    const counts = [0, 0, 0, 0, 0]
    for (const gr of data.grades) {
      const pct = gr.maxScore > 0 ? (gr.score / gr.maxScore) * 100 : 0
      counts[Math.min(4, Math.max(0, Math.floor(pct / 20)))]++
    }
    return buckets.map((b, i) => ({ label: b, value: counts[i] }))
  }, [data.grades])

  const finance = useMemo(() => {
    const months = Array.from(new Set(data.payments.map((p) => p.month))).sort().reverse().slice(0, 6)
    return months.map((m) => ({
      month: m,
      collected: data.payments.filter((p) => p.month === m && p.status === 'paid').reduce((s, p) => s + p.amount, 0),
      overdue: data.payments.filter((p) => p.month === m && p.status === 'overdue').reduce((s, p) => s + p.amount, 0),
    }))
  }, [data.payments])

  const atRisk = useMemo(
    () =>
      data.students
        .map((s) => ({ s, att: attendancePct(data, s.id), avg: gradesAverage(data, s.id) }))
        .filter((x) => x.att < 60 || (x.avg != null && x.avg < 50)),
    [data],
  )

  const completionRate = useMemo(() => {
    const active = (data.enrollments ?? []).filter((e) => e.status === 'active')
    return active.length ? Math.round(active.reduce((s, e) => s + (e.progress ?? 0), 0) / active.length) : 0
  }, [data.enrollments])

  const topLessons = useMemo(() => {
    const counts = new Map<string, number>()
    for (const sub of data.submissions) {
      const asg = data.assignments.find((a) => a.id === sub.assignmentId)
      if (asg?.lessonId) counts.set(asg.lessonId, (counts.get(asg.lessonId) ?? 0) + 1)
    }
    const titles = new Map<string, string>()
    data.courses.forEach((c) => c.lessons.forEach((l) => titles.set(l.id, l.title)))
    return [...counts.entries()]
      .map(([id, count]) => ({ label: titles.get(id) ?? id, value: count }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [data.submissions, data.assignments, data.courses])

  const hardest = useMemo(
    () =>
      data.assignments
        .map((a) => {
          const subs = data.submissions.filter((s) => s.assignmentId === a.id && s.score != null)
          const avg = subs.length
            ? Math.round(subs.reduce((sum, sub) => sum + ((sub.score ?? 0) / a.maxScore) * 100, 0) / subs.length)
            : null
          return { label: a.title, avg, count: subs.length }
        })
        .filter((x) => x.avg != null && x.count > 0)
        .sort((a, b) => (a.avg ?? 0) - (b.avg ?? 0))
        .slice(0, 6),
    [data.assignments, data.submissions],
  )

  const ranked = useMemo(
    () =>
      data.students
        .map((s) => ({ s, avg: gradesAverage(data, s.id) }))
        .filter((x) => x.avg != null)
        .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0)),
    [data],
  )
  const top = ranked.slice(0, 5)
  const weakest = [...ranked].slice(-5).reverse()

  function exportAnalytics() {
    const rows: Array<Array<string | number>> = []
    rows.push(['مقارنة الحضور بالمجموعة'])
    groupAttendance.forEach((g) => rows.push([g.label, `${g.value}%`]))
    rows.push([])
    rows.push(['توزيع الدرجات'])
    distribution.forEach((d) => rows.push([d.label, d.value]))
    rows.push([])
    rows.push(['المالية', 'محصّل', 'متأخر'])
    finance.forEach((f) => rows.push([fmtMonth(f.month), f.collected, f.overdue]))
    rows.push([])
    rows.push(['الطلاب المعرضون للخطر', 'الحضور%', 'المتوسط%'])
    atRisk.forEach((x) => rows.push([x.s.name, x.att, x.avg ?? '']))
    downloadCSV('royal-analytics.csv', ['البند', 'القيمة'], rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        title="تحليلات متقدمة"
        subtitle="رسوم بيانية مباشرة لأداء المجموعات والدرجات والمالية والطلاب"
        action={
          <>
            <RButton variant="outline" onClick={exportAnalytics}>
              <Download /> تصدير CSV
            </RButton>
            <RButton variant="navy" onClick={() => window.print()}>
              <BarChart3 /> طباعة
            </RButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card lift className="flex flex-col gap-1 p-5">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-4" /> الطلاب
          </p>
          <p className="font-serif text-3xl font-bold text-navy">{data.students.length.toLocaleString('ar-EG')}</p>
        </Card>
        <Card lift className="flex flex-col gap-1 p-5">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Percent className="size-4" /> متوسط إتمام الكورسات
          </p>
          <p className="font-serif text-3xl font-bold text-emerald">{completionRate}٪</p>
        </Card>
        <Card lift className="flex flex-col gap-1 p-5">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="size-4" /> طلاب معرضون للخطر
          </p>
          <p className="font-serif text-3xl font-bold text-crimson">{atRisk.length.toLocaleString('ar-EG')}</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">مقارنة الحضور بالمجموعات</h3>
          {groupAttendance.length === 0 ? (
            <EmptyState text="لا توجد مجموعات." />
          ) : (
            <div className="flex flex-col gap-3">
              {groupAttendance.map((g) => (
                <BarRow key={g.label} label={g.label} value={g.value} max={100} suffix="٪" tone="bg-emerald" />
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">توزيع الدرجات</h3>
          {data.grades.length === 0 ? (
            <EmptyState text="لا توجد درجات." />
          ) : (
            <div className="flex flex-col gap-3">
              {distribution.map((d) => (
                <BarRow key={d.label} label={d.label} value={d.value} max={Math.max(1, ...distribution.map((x) => x.value))} tone="bg-gold" />
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">المالية: المحصّل مقابل المتأخرات</h3>
          {finance.length === 0 ? (
            <EmptyState text="لا توجد مدفوعات." />
          ) : (
            <div className="flex flex-col gap-4">
              {finance.map((f) => {
                const max = Math.max(1, f.collected, f.overdue)
                return (
                  <div key={f.month} className="flex flex-col gap-1.5">
                    <p className="text-xs font-semibold text-navy">{fmtMonth(f.month)}</p>
                    <BarRow label="محصّل" value={f.collected} max={max} tone="bg-emerald" money />
                    <BarRow label="متأخر" value={f.overdue} max={max} tone="bg-crimson" money />
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <TrendingUp className="size-5 text-emerald" /> الأكثر مشاهدة
          </h3>
          {topLessons.length === 0 ? (
            <EmptyState text="لا توجد بيانات تسليمات." />
          ) : (
            <div className="flex flex-col gap-3">
              {topLessons.map((l) => (
                <BarRow key={l.label} label={l.label} value={l.value} max={Math.max(1, ...topLessons.map((x) => x.value))} tone="bg-navy" />
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <AlertTriangle className="size-5 text-crimson" /> أسئلة / اختبارات صعبة
          </h3>
          {hardest.length === 0 ? (
            <EmptyState text="لا توجد نتائج مسجّلة بعد." />
          ) : (
            <ul className="flex flex-col gap-2">
              {hardest.map((h) => (
                <li key={h.label} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <span className="truncate text-sm text-navy">{h.label}</span>
                  <Pill tone={(h.avg ?? 0) < 50 ? 'crimson' : 'gold'}>{h.avg}٪</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <TrendingDown className="size-5 text-crimson" /> الطلاب المعرضون للخطر
          </h3>
          {atRisk.length === 0 ? (
            <EmptyState text="لا يوجد طلاب معرضون للخطر." />
          ) : (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {atRisk.map((x) => (
                <li key={x.s.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold text-navy">{x.s.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{x.s.code}</span>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Pill tone={x.att < 60 ? 'crimson' : 'muted'}>حضور {x.att}٪</Pill>
                    {x.avg != null && <Pill tone={x.avg < 50 ? 'crimson' : 'muted'}>متوسط {x.avg}٪</Pill>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <TrendingUp className="size-5 text-emerald" /> أفضل الطلاب
          </h3>
          {top.length === 0 ? (
            <EmptyState text="لا توجد درجات كافية." />
          ) : (
            <ol className="flex flex-col gap-2">
              {top.map((x, i) => (
                <li key={x.s.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gold/20 text-xs font-bold text-navy">{i + 1}</span>
                  <span className="flex-1 truncate text-sm text-navy">{x.s.name}</span>
                  <Pill tone="emerald">{x.avg}٪</Pill>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <TrendingDown className="size-5 text-crimson" /> الأضعف
          </h3>
          {weakest.length === 0 ? (
            <EmptyState text="لا توجد درجات كافية." />
          ) : (
            <ol className="flex flex-col gap-2">
              {weakest.map((x) => (
                <li key={x.s.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <span className="flex-1 truncate text-sm text-navy">{x.s.name}</span>
                  <Pill tone="crimson">{x.avg}٪</Pill>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
