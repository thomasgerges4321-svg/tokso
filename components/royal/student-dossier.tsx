'use client'

import { CalendarCheck, ClipboardList, GraduationCap, MessageCircle, Wallet } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import {
  attendancePct,
  consecutiveAbsences,
  fmtDate,
  fmtDateTime,
  fmtMoney,
  fmtMonth,
  gradesAverage,
  parentOf,
  paymentStatus,
  sortedSessions,
  waLink,
} from '@/lib/platform'
import type { CheckInMethod, Student } from '@/lib/types'
import { AnimatedNumber, Card, PayBadge, Pill } from './ui'

const methodLabel: Record<CheckInMethod, string> = { qr: 'مسح QR', code: 'كود يدوي', name: 'بحث بالاسم', manual: 'تحضير يدوي' }

export function StudentKpis({ student }: { student: Student }) {
  const { data } = usePlatform()
  const avg = gradesAverage(data, student.id)
  const att = attendancePct(data, student.id)
  const status = paymentStatus(data, student.id)
  const submitted = data.submissions.filter((s) => s.studentId === student.id).length
  const totalAssignments = data.assignments.filter((a) => student.courseIds.includes(a.courseId)).length

  const items = [
    { label: 'متوسط الدرجات', value: avg ?? 0, suffix: '٪', icon: GraduationCap },
    { label: 'نسبة الحضور', value: att, suffix: '٪', icon: CalendarCheck },
    { label: 'الواجبات المسلّمة', value: submitted, suffix: ` / ${totalAssignments.toLocaleString('ar-EG')}`, icon: ClipboardList },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((it) => (
        <Card key={it.label} lift className="flex flex-col gap-2 p-4">
          <it.icon className="size-5 text-gold" aria-hidden />
          <p className="text-xs text-muted-foreground">{it.label}</p>
          <p className="font-serif text-3xl font-bold text-navy">
            <AnimatedNumber value={it.value} suffix={it.suffix} />
          </p>
        </Card>
      ))}
      <Card lift className="flex flex-col gap-2 p-4">
        <Wallet className="size-5 text-gold" aria-hidden />
        <p className="text-xs text-muted-foreground">اشتراك الشهر الحالي</p>
        <div className="flex h-9 items-center">
          <PayBadge status={status} className="text-sm" />
        </div>
      </Card>
    </div>
  )
}

function TableShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <h3 className="border-b border-border bg-ivory px-4 py-3 font-serif text-lg font-bold text-navy">{title}</h3>
      <div className="overflow-x-auto">{children}</div>
    </Card>
  )
}

const th = 'px-4 py-2.5 text-start text-xs font-bold text-muted-foreground whitespace-nowrap'
const td = 'px-4 py-3 text-sm text-navy whitespace-nowrap'

export function StudentDossier({ student, compact }: { student: Student; compact?: boolean }) {
  const { data } = usePlatform()
  const parent = parentOf(data, student)
  const courses = data.courses.filter((c) => student.courseIds.includes(c.id))
  const grades = data.grades.filter((g) => g.studentId === student.id)
  const assignments = data.assignments.filter((a) => student.courseIds.includes(a.courseId))
  const payments = data.payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.month.localeCompare(a.month))
  const attended = new Map(
    data.attendance.filter((a) => a.studentId === student.id).map((a) => [a.sessionId, a]),
  )
  const sessions = sortedSessions(data).reverse()
  const streak = consecutiveAbsences(data, student.id)
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.title ?? '—'

  return (
    <div className="flex flex-col gap-4">
      <TableShell title="البيانات الشخصية">
        <table className="w-full">
          <tbody className="divide-y divide-border">
            {[
              ['كود الطالب', <span key="c" className="font-mono font-bold tracking-wider">{student.code}</span>],
              ['الاسم الكامل', student.name],
              ['البريد الإلكتروني', <span key="e" dir="ltr">{student.email}</span>],
              ['المرحلة الدراسية', student.level],
              ['الكورسات', courses.map((c) => c.title).join('، ') || '—'],
              ['واتساب الطالب', <span key="p" dir="ltr">+{student.phone}</span>],
              [
                'ولي الأمر',
                parent ? (
                  <div key="pa" className="flex flex-wrap items-center gap-2">
                    <span>{parent.name}</span>
                    <a
                      href={waLink(parent.phone, `السلام عليكم أ. ${parent.name}، بخصوص الطالب ${student.name}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-bold text-emerald hover:bg-emerald/20"
                    >
                      <MessageCircle className="size-3.5" />
                      <span dir="ltr">+{parent.phone}</span>
                    </a>
                  </div>
                ) : (
                  '—'
                ),
              ],
              ['تاريخ الالتحاق', fmtDate(student.joinedAt)],
            ].map(([k, v]) => (
              <tr key={String(k)}>
                <th scope="row" className="w-40 bg-ivory/60 px-4 py-3 text-start text-xs font-bold text-muted-foreground">
                  {k}
                </th>
                <td className="px-4 py-3 text-sm text-navy">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>

      <div className={compact ? 'flex flex-col gap-4' : 'grid gap-4 lg:grid-cols-2'}>
        <TableShell title="سجل الدرجات">
          {grades.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">لا توجد درجات مسجّلة بعد.</p>
          ) : (
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>الاختبار</th>
                  <th className={th}>الكورس</th>
                  <th className={th}>الدرجة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {grades.map((g) => {
                  const pct = Math.round((g.score / g.maxScore) * 100)
                  return (
                    <tr key={g.id}>
                      <td className={td}>{g.title}</td>
                      <td className={`${td} text-muted-foreground`}>{courseName(g.courseId)}</td>
                      <td className={td}>
                        <Pill tone={pct >= 85 ? 'emerald' : pct >= 60 ? 'gold' : 'crimson'}>
                          {g.score.toLocaleString('ar-EG')} / {g.maxScore.toLocaleString('ar-EG')}
                        </Pill>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </TableShell>

        <TableShell title="حالة الواجبات">
          {assignments.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">لا توجد واجبات.</p>
          ) : (
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>الواجب</th>
                  <th className={th}>التسليم</th>
                  <th className={th}>التقييم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignments.map((a) => {
                  const sub = data.submissions.find((s) => s.assignmentId === a.id && s.studentId === student.id)
                  return (
                    <tr key={a.id}>
                      <td className={td}>{a.title}</td>
                      <td className={td}>
                        {sub ? <Pill tone="emerald">تم التسليم</Pill> : <Pill tone="crimson">لم يُسلَّم</Pill>}
                      </td>
                      <td className={td}>
                        {sub?.score != null ? (
                          <Pill tone="gold">
                            {sub.score.toLocaleString('ar-EG')} / {a.maxScore.toLocaleString('ar-EG')}
                          </Pill>
                        ) : sub ? (
                          <Pill tone="muted">قيد التصحيح</Pill>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </TableShell>

        <TableShell title="سجل الحضور">
          {streak >= 2 && (
            <p className="border-b border-border bg-crimson/5 px-4 py-2 text-xs font-bold text-crimson">
              تنبيه: غياب {streak.toLocaleString('ar-EG')} حصص متتالية
            </p>
          )}
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className={th}>الحصة</th>
                <th className={th}>الحالة</th>
                <th className={th}>وقت الحضور</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sessions.map((s) => {
                const log = attended.get(s.id)
                return (
                  <tr key={s.id}>
                    <td className={td}>
                      {s.title}
                      <span className="ms-2 text-xs text-muted-foreground">{fmtDate(s.date)}</span>
                    </td>
                    <td className={td}>{log ? <Pill tone="emerald">حاضر</Pill> : <Pill tone="crimson">غائب</Pill>}</td>
                    <td className={`${td} text-muted-foreground`}>
                      {log ? `${fmtDateTime(log.timestamp)} · ${methodLabel[log.method]}` : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </TableShell>

        <TableShell title="الفواتير الشهرية">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className={th}>الشهر</th>
                <th className={th}>المبلغ</th>
                <th className={th}>الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{fmtMonth(p.month)}</td>
                  <td className={td}>{fmtMoney(p.amount)}</td>
                  <td className={td}>
                    <PayBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      </div>
    </div>
  )
}
