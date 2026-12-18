'use client'

import { useState } from 'react'
import { ExternalLink, Plus, Save, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDate, fmtDateTime, uid } from '@/lib/platform'
import type { Submission } from '@/lib/types'
import { Card, EmptyState, Field, Pill, RButton, RInput, RSelect, RTextarea, SectionHeading } from '@/components/royal/ui'

export function GradesTab() {
  const { data, setData, notify } = usePlatform()
  const [g, setG] = useState({ studentId: '', courseId: data.courses[0]?.id ?? '', title: '', score: '', max: '100' })
  const [a, setA] = useState({ courseId: data.courses[0]?.id ?? '', title: '', description: '', dueDate: '', max: '20' })

  function addGrade(e: React.FormEvent) {
    e.preventDefault()
    const score = Number(g.score)
    const max = Number(g.max)
    if (!data.students.some((s) => s.id === g.studentId)) return notify('اختر الطالب', 'error')
    if (!data.courses.some((c) => c.id === g.courseId)) return notify('اختر الكورس', 'error')
    if (!g.title.trim()) return notify('اكتب اسم الاختبار', 'error')
    if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(score) || score < 0 || score > max)
      return notify('الدرجة يجب أن تكون بين ٠ والدرجة العظمى', 'error')
    setData((prev) => ({
      ...prev,
      grades: [
        ...prev.grades,
        { id: uid('g'), studentId: g.studentId, courseId: g.courseId, title: g.title.trim().slice(0, 120), score, maxScore: max, date: new Date().toISOString() },
      ],
    }))
    setG({ ...g, score: '' })
    notify('تم رصد الدرجة')
  }

  function addAssignment(e: React.FormEvent) {
    e.preventDefault()
    const max = Number(a.max)
    if (!a.title.trim()) return notify('اكتب عنوان الواجب', 'error')
    if (!a.dueDate) return notify('حدد موعد التسليم', 'error')
    if (!Number.isFinite(max) || max <= 0) return notify('الدرجة العظمى غير صالحة', 'error')
    setData((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: uid('as'),
          courseId: a.courseId,
          lessonId: null,
          title: a.title.trim().slice(0, 120),
          description: a.description.trim().slice(0, 2000),
          dueDate: new Date(a.dueDate).toISOString(),
          maxScore: max,
        },
      ],
    }))
    setA({ ...a, title: '', description: '' })
    notify('تم نشر الواجب')
  }

  const pending = data.submissions
    .slice()
    .sort((x, y) => (x.score == null ? -1 : 1) - (y.score == null ? -1 : 1) || y.submittedAt.localeCompare(x.submittedAt))
  const recentGrades = data.grades.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 12)
  const studentName = (id: string) => data.students.find((s) => s.id === id)?.name ?? '—'

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="الدرجات والواجبات" subtitle="رصد درجات الاختبارات، نشر الواجبات، وتصحيح التسليمات" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">رصد درجة اختبار</h3>
          <form onSubmit={addGrade} className="grid gap-3 sm:grid-cols-2">
            <Field label="الطالب">
              {(id) => (
                <RSelect id={id} value={g.studentId} onChange={(e) => setG({ ...g, studentId: e.target.value })}>
                  <option value="">اختر…</option>
                  {data.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </RSelect>
              )}
            </Field>
            <Field label="الكورس">
              {(id) => (
                <RSelect id={id} value={g.courseId} onChange={(e) => setG({ ...g, courseId: e.target.value })}>
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </RSelect>
              )}
            </Field>
            <Field label="اسم الاختبار" className="sm:col-span-2">
              {(id) => <RInput id={id} value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} placeholder="اختبار الشهر الأول" />}
            </Field>
            <Field label="الدرجة">
              {(id) => <RInput id={id} type="number" min={0} dir="ltr" value={g.score} onChange={(e) => setG({ ...g, score: e.target.value })} />}
            </Field>
            <Field label="الدرجة العظمى">
              {(id) => <RInput id={id} type="number" min={1} dir="ltr" value={g.max} onChange={(e) => setG({ ...g, max: e.target.value })} />}
            </Field>
            <RButton type="submit" variant="gold" className="sm:col-span-2 sm:justify-self-start">
              <Plus /> رصد الدرجة
            </RButton>
          </form>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">نشر واجب جديد</h3>
          <form onSubmit={addAssignment} className="grid gap-3 sm:grid-cols-2">
            <Field label="الكورس">
              {(id) => (
                <RSelect id={id} value={a.courseId} onChange={(e) => setA({ ...a, courseId: e.target.value })}>
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </RSelect>
              )}
            </Field>
            <Field label="آخر موعد">
              {(id) => <RInput id={id} type="date" dir="ltr" value={a.dueDate} onChange={(e) => setA({ ...a, dueDate: e.target.value })} />}
            </Field>
            <Field label="العنوان" className="sm:col-span-2">
              {(id) => <RInput id={id} value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} />}
            </Field>
            <Field label="الوصف" className="sm:col-span-2">
              {(id) => <RTextarea id={id} value={a.description} onChange={(e) => setA({ ...a, description: e.target.value })} className="min-h-16" />}
            </Field>
            <Field label="الدرجة العظمى">
              {(id) => <RInput id={id} type="number" min={1} dir="ltr" value={a.max} onChange={(e) => setA({ ...a, max: e.target.value })} />}
            </Field>
            <RButton type="submit" variant="navy" className="self-end">
              <Plus /> نشر الواجب
            </RButton>
          </form>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <h3 className="border-b border-border bg-ivory px-4 py-3 font-serif text-lg font-bold text-navy">تسليمات الطلاب</h3>
        {pending.length === 0 ? (
          <div className="p-4">
            <EmptyState text="لا توجد تسليمات بعد." />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {pending.map((s) => (
              <SubmissionRow key={s.id} submission={s} />
            ))}
          </ul>
        )}
      </Card>

      <Card className="overflow-hidden">
        <h3 className="border-b border-border bg-ivory px-4 py-3 font-serif text-lg font-bold text-navy">آخر الدرجات المرصودة</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <tbody className="divide-y divide-border">
              {recentGrades.map((gr) => (
                <tr key={gr.id}>
                  <td className="px-4 py-3 text-sm font-semibold text-navy">{studentName(gr.studentId)}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{gr.title}</td>
                  <td className="px-4 py-3">
                    <Pill tone="gold">
                      {gr.score.toLocaleString('ar-EG')} / {gr.maxScore.toLocaleString('ar-EG')}
                    </Pill>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(gr.date)}</td>
                  <td className="px-4 py-3 text-end">
                    <RButton
                      variant="ghost"
                      size="icon"
                      aria-label="حذف الدرجة"
                      className="hover:text-crimson"
                      onClick={() => setData((prev) => ({ ...prev, grades: prev.grades.filter((x) => x.id !== gr.id) }))}
                    >
                      <Trash2 />
                    </RButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function SubmissionRow({ submission }: { submission: Submission }) {
  const { data, setData, notify } = usePlatform()
  const assignment = data.assignments.find((a) => a.id === submission.assignmentId)
  const student = data.students.find((s) => s.id === submission.studentId)
  const [score, setScore] = useState(submission.score?.toString() ?? '')
  const [feedback, setFeedback] = useState(submission.feedback)
  if (!assignment || !student) return null

  function save() {
    const n = Number(score)
    if (score === '' || !Number.isFinite(n) || n < 0 || n > assignment!.maxScore)
      return notify(`الدرجة بين ٠ و ${assignment!.maxScore.toLocaleString('ar-EG')}`, 'error')
    setData((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) => (s.id === submission.id ? { ...s, score: n, feedback: feedback.trim().slice(0, 500) } : s)),
    }))
    notify(`تم تصحيح واجب ${student!.name}`)
  }

  const safeLink = /^https?:\/\//i.test(submission.link) ? submission.link : ''

  return (
    <li className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start">
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-navy">{student.name}</p>
          <Pill tone="muted">{assignment.title}</Pill>
          {submission.score == null ? <Pill tone="crimson">بانتظار التصحيح</Pill> : <Pill tone="emerald">مُصحَّح</Pill>}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{submission.answer || '—'}</p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>{fmtDateTime(submission.submittedAt)}</span>
          {safeLink && (
            <a href={safeLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-navy underline">
              <ExternalLink className="size-3" /> المرفق
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`sc-${submission.id}`}>
          الدرجة
        </label>
        <RInput
          id={`sc-${submission.id}`}
          type="number"
          dir="ltr"
          min={0}
          max={assignment.maxScore}
          value={score}
          onChange={(e) => setScore(e.target.value)}
          className="w-20"
          placeholder={`/${assignment.maxScore}`}
        />
        <label className="sr-only" htmlFor={`fb-${submission.id}`}>
          ملاحظة
        </label>
        <RInput id={`fb-${submission.id}`} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="ملاحظة للطالب" className="w-48" />
        <RButton variant="gold" size="sm" onClick={save}>
          <Save /> حفظ
        </RButton>
      </div>
    </li>
  )
}
