'use client'

import { useState } from 'react'
import { Eye, Plus, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { Course } from '@/lib/types'
import { LessonPlayer } from '@/components/royal/lesson-player'
import { Card, Field, Modal, Pill, RButton, RInput, RSelect, RTextarea, SectionHeading } from '@/components/royal/ui'

const httpUrl = (v: string) => /^https?:\/\/\S+$/i.test(v.trim())

export function CoursesTab() {
  const { data, setData, notify } = usePlatform()
  const [creating, setCreating] = useState(false)
  const [managing, setManaging] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [form, setForm] = useState({ title: '', description: '', instructor: '', level: '' })

  const managed = data.courses.find((c) => c.id === managing) ?? null
  const previewed = data.courses.find((c) => c.id === preview) ?? null

  function create(e: React.FormEvent) {
    e.preventDefault()
    if (form.title.trim().length < 3) return notify('عنوان الكورس قصير', 'error')
    setData((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          id: uid('c'),
          title: form.title.trim().slice(0, 100),
          description: form.description.trim().slice(0, 600),
          instructor: form.instructor.trim().slice(0, 80) || 'فريق الأكاديمية',
          level: form.level.trim().slice(0, 60) || 'عام',
          lessons: [],
        },
      ],
    }))
    setForm({ title: '', description: '', instructor: '', level: '' })
    setCreating(false)
    notify('تم إنشاء الكورس')
  }

  function removeCourse(c: Course) {
    setData((prev) => {
      const assignmentIds = new Set(prev.assignments.filter((a) => a.courseId === c.id).map((a) => a.id))
      return {
        ...prev,
        courses: prev.courses.filter((x) => x.id !== c.id),
        students: prev.students.map((s) => ({ ...s, courseIds: s.courseIds.filter((id) => id !== c.id) })),
        assignments: prev.assignments.filter((a) => a.courseId !== c.id),
        submissions: prev.submissions.filter((s) => !assignmentIds.has(s.assignmentId)),
        grades: prev.grades.filter((g) => g.courseId !== c.id),
      }
    })
    notify(`تم حذف ${c.title}`, 'info')
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="الكورسات والدروس"
        subtitle="إدارة المحتوى، الفيديوهات، المرفقات، والاختبارات التفاعلية"
        action={
          <RButton variant="gold" onClick={() => setCreating(true)}>
            <Plus /> كورس جديد
          </RButton>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.courses.map((c) => {
          const enrolled = data.students.filter((s) => s.courseIds.includes(c.id)).length
          return (
            <Card key={c.id} lift className="flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <Pill>{c.level}</Pill>
                <span className="text-xs text-muted-foreground">{enrolled.toLocaleString('ar-EG')} طالب</span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-navy">{c.title}</h3>
              <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
              <p className="text-xs text-muted-foreground">
                {c.lessons.length.toLocaleString('ar-EG')} دروس · {c.instructor}
              </p>
              <div className="flex flex-wrap gap-2">
                <RButton size="sm" variant="navy" onClick={() => setManaging(c.id)}>
                  إدارة الدروس
                </RButton>
                <RButton size="sm" variant="outline" onClick={() => setPreview(c.id)} disabled={c.lessons.length === 0}>
                  <Eye /> معاينة
                </RButton>
                <RButton size="sm" variant="ghost" className="hover:text-crimson" aria-label={`حذف ${c.title}`} onClick={() => removeCourse(c)}>
                  <Trash2 />
                </RButton>
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="كورس جديد">
        <form onSubmit={create} className="flex flex-col gap-4">
          <Field label="العنوان">{(id) => <RInput id={id} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />}</Field>
          <Field label="الوصف">{(id) => <RTextarea id={id} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="المحاضر">{(id) => <RInput id={id} value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })} />}</Field>
            <Field label="المرحلة">{(id) => <RInput id={id} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />}</Field>
          </div>
          <RButton type="submit" variant="gold" className="self-start">
            <Plus /> إنشاء
          </RButton>
        </form>
      </Modal>

      <Modal open={!!managed} onClose={() => setManaging(null)} title={managed ? `دروس: ${managed.title}` : ''} size="lg">
        {managed && <LessonManager course={managed} />}
      </Modal>

      <Modal open={!!previewed} onClose={() => setPreview(null)} title="معاينة مسرح الدروس" size="xl">
        {previewed && <LessonPlayer course={previewed} studentId={null} />}
      </Modal>
    </div>
  )
}

function LessonManager({ course }: { course: Course }) {
  const { setData, notify } = usePlatform()
  const [lesson, setLesson] = useState({ title: '', duration: '', videoUrl: '', attName: '', attUrl: '' })
  const [q, setQ] = useState({ lessonId: course.lessons[0]?.id ?? '', question: '', options: ['', '', '', ''], correct: 0 })

  const update = (fn: (c: Course) => Course) =>
    setData((prev) => ({ ...prev, courses: prev.courses.map((c) => (c.id === course.id ? fn(c) : c)) }))

  function addLesson(e: React.FormEvent) {
    e.preventDefault()
    if (lesson.title.trim().length < 3) return notify('عنوان الدرس قصير', 'error')
    if (!httpUrl(lesson.videoUrl)) return notify('رابط الفيديو يجب أن يبدأ بـ https://', 'error')
    if (lesson.attUrl && !httpUrl(lesson.attUrl)) return notify('رابط المرفق غير صالح', 'error')
    const id = uid('l')
    update((c) => ({
      ...c,
      lessons: [
        ...c.lessons,
        {
          id,
          title: lesson.title.trim().slice(0, 120),
          duration: lesson.duration.trim().slice(0, 20) || '—',
          videoUrl: lesson.videoUrl.trim(),
          attachments: lesson.attUrl ? [{ id: uid('at'), name: lesson.attName.trim() || 'مرفق', url: lesson.attUrl.trim() }] : [],
          quiz: [],
        },
      ],
    }))
    if (!q.lessonId) setQ((s) => ({ ...s, lessonId: id }))
    setLesson({ title: '', duration: '', videoUrl: '', attName: '', attUrl: '' })
    notify('تمت إضافة الدرس')
  }

  function addQuestion(e: React.FormEvent) {
    e.preventDefault()
    const options = q.options.map((o) => o.trim()).filter(Boolean)
    if (!q.question.trim()) return notify('اكتب نص السؤال', 'error')
    if (options.length < 2) return notify('أدخل خيارين على الأقل', 'error')
    if (!q.options[q.correct]?.trim()) return notify('الإجابة الصحيحة يجب أن تكون خياراً مكتوباً', 'error')
    const correctIndex = options.indexOf(q.options[q.correct].trim())
    update((c) => ({
      ...c,
      lessons: c.lessons.map((l) =>
        l.id === q.lessonId
          ? { ...l, quiz: [...l.quiz, { id: uid('q'), question: q.question.trim().slice(0, 300), options, correctIndex }] }
          : l,
      ),
    }))
    setQ({ ...q, question: '', options: ['', '', '', ''], correct: 0 })
    notify('تمت إضافة السؤال')
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {course.lessons.length === 0 && <li className="p-4 text-sm text-muted-foreground">لا توجد دروس بعد.</li>}
        {course.lessons.map((l, i) => (
          <li key={l.id} className="flex items-center justify-between gap-3 p-3">
            <div>
              <p className="text-sm font-semibold text-navy">
                {(i + 1).toLocaleString('ar-EG')}. {l.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {l.duration} · {l.attachments.length.toLocaleString('ar-EG')} مرفقات · {l.quiz.length.toLocaleString('ar-EG')} أسئلة
              </p>
            </div>
            <RButton
              variant="ghost"
              size="icon"
              aria-label={`حذف ${l.title}`}
              className="hover:text-crimson"
              onClick={() => update((c) => ({ ...c, lessons: c.lessons.filter((x) => x.id !== l.id) }))}
            >
              <Trash2 />
            </RButton>
          </li>
        ))}
      </ol>

      <form onSubmit={addLesson} className="grid gap-3 rounded-xl bg-ivory p-4 sm:grid-cols-2">
        <p className="font-serif text-lg font-bold text-navy sm:col-span-2">إضافة درس</p>
        <Field label="عنوان الدرس">{(id) => <RInput id={id} value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} />}</Field>
        <Field label="المدة">{(id) => <RInput id={id} value={lesson.duration} onChange={(e) => setLesson({ ...lesson, duration: e.target.value })} placeholder="٤٥ دقيقة" />}</Field>
        <Field label="رابط الفيديو (MP4)" className="sm:col-span-2">
          {(id) => <RInput id={id} dir="ltr" value={lesson.videoUrl} onChange={(e) => setLesson({ ...lesson, videoUrl: e.target.value })} placeholder="https://…/video.mp4" />}
        </Field>
        <Field label="اسم المرفق (اختياري)">{(id) => <RInput id={id} value={lesson.attName} onChange={(e) => setLesson({ ...lesson, attName: e.target.value })} />}</Field>
        <Field label="رابط المرفق">{(id) => <RInput id={id} dir="ltr" value={lesson.attUrl} onChange={(e) => setLesson({ ...lesson, attUrl: e.target.value })} placeholder="https://" />}</Field>
        <RButton type="submit" variant="gold" className="sm:justify-self-start">
          <Plus /> إضافة الدرس
        </RButton>
      </form>

      {course.lessons.length > 0 && (
        <form onSubmit={addQuestion} className="flex flex-col gap-3 rounded-xl bg-ivory p-4">
          <p className="font-serif text-lg font-bold text-navy">إضافة سؤال اختبار</p>
          <Field label="الدرس">
            {(id) => (
              <RSelect id={id} value={q.lessonId} onChange={(e) => setQ({ ...q, lessonId: e.target.value })}>
                {course.lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
          <Field label="السؤال">{(id) => <RInput id={id} value={q.question} onChange={(e) => setQ({ ...q, question: e.target.value })} />}</Field>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-semibold text-navy">الخيارات (حدد الصحيح)</legend>
            {q.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correct"
                  aria-label={`الخيار ${i + 1} صحيح`}
                  checked={q.correct === i}
                  onChange={() => setQ({ ...q, correct: i })}
                  className="accent-gold"
                />
                <RInput
                  aria-label={`الخيار ${i + 1}`}
                  value={o}
                  onChange={(e) => setQ({ ...q, options: q.options.map((x, j) => (j === i ? e.target.value : x)) })}
                />
              </div>
            ))}
          </fieldset>
          <RButton type="submit" variant="navy" className="self-start">
            <Plus /> إضافة السؤال
          </RButton>
        </form>
      )}
    </div>
  )
}
