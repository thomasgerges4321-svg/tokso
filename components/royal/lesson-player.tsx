'use client'

import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { BookmarkPlus, CheckCircle2, CreditCard, FileText, Lock, Paperclip, PlayCircle, Send, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDate, uid } from '@/lib/platform'
import type { Course } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Card, EmptyState, Pill, RButton, RInput, RTextarea, TabBar } from './ui'

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

type Panel = 'notes' | 'assignment' | 'quiz'

export function LessonPlayer({
  course,
  studentId,
  unlocked = true,
  onPay,
}: {
  course: Course
  studentId: string | null
  unlocked?: boolean
  onPay?: () => void
}) {
  const { setData, notify } = usePlatform()
  const [lessonId, setLessonId] = useState(course.lessons[0]?.id ?? '')
  const [panel, setPanel] = useState<Panel>('notes')
  const videoRef = useRef<HTMLVideoElement>(null)
  const lesson = course.lessons.find((l) => l.id === lessonId) ?? course.lessons[0]

  if (!lesson) return <EmptyState text="لا توجد دروس في هذا الكورس بعد." />
  if (studentId && !unlocked) return <LockedContent onPay={onPay} />

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-gold/40 bg-navy shadow-2xl shadow-navy/40">
          <div className="flex items-center justify-between gap-3 border-b border-gold/20 px-4 py-2.5">
            <p className="truncate font-serif text-lg text-gold">{lesson.title}</p>
            <Pill tone="navy" className="border border-gold/30">
              مسرح الدروس
            </Pill>
          </div>
          <video
            key={lesson.id}
            ref={videoRef}
            src={lesson.videoUrl}
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full bg-navy"
          >
            <track kind="captions" />
          </video>
        </div>

        {lesson.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {lesson.attachments.map((a) => (
              <a
                key={a.id}
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-navy hover:border-gold"
              >
                <Paperclip className="size-3.5 text-gold" /> {a.name}
              </a>
            ))}
          </div>
        )}

        <TabBar<Panel>
          value={panel}
          onChange={setPanel}
          tabs={[
            { id: 'notes', label: 'ملاحظاتي', icon: <BookmarkPlus /> },
            { id: 'assignment', label: 'الواجب', icon: <FileText /> },
            { id: 'quiz', label: 'الاختبار التفاعلي', icon: <CheckCircle2 /> },
          ]}
        />

        {studentId ? (
          <>
            {panel === 'notes' && <NotesPanel lessonId={lesson.id} studentId={studentId} videoRef={videoRef} />}
            {panel === 'assignment' && <AssignmentPanel lessonId={lesson.id} studentId={studentId} />}
            {panel === 'quiz' && (
              <QuizPanel
                key={lesson.id}
                lesson={lesson}
                courseId={course.id}
                studentId={studentId}
                onSaved={(score, max) => {
                  setData((prev) => {
                    const id = `quiz-${studentId}-${lesson.id}`
                    const grade = {
                      id,
                      studentId,
                      courseId: course.id,
                      title: `اختبار: ${lesson.title}`,
                      score,
                      maxScore: max,
                      date: new Date().toISOString(),
                    }
                    const exists = prev.grades.some((g) => g.id === id)
                    return {
                      ...prev,
                      grades: exists ? prev.grades.map((g) => (g.id === id ? grade : g)) : [...prev.grades, grade],
                    }
                  })
                  notify(`نتيجتك: ${score.toLocaleString('ar-EG')} من ${max.toLocaleString('ar-EG')} — تم حفظها في سجل الدرجات`)
                }}
              />
            )}
          </>
        ) : (
          <Card className="p-4 text-sm leading-relaxed text-muted-foreground">
            وضع المعاينة للإدارة: الملاحظات والتسليم والاختبارات متاحة للطلاب. عدد أسئلة الاختبار:{' '}
            {lesson.quiz.length.toLocaleString('ar-EG')}
          </Card>
        )}
      </div>

      <Card className="h-fit overflow-hidden">
        <div className="border-b border-border bg-ivory px-4 py-3">
          <p className="font-serif text-lg font-bold text-navy">{course.title}</p>
          <p className="text-xs text-muted-foreground">{course.instructor}</p>
        </div>
        <ol className="flex flex-col p-2">
          {course.lessons.map((l, i) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setLessonId(l.id)}
                aria-current={l.id === lesson.id}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition',
                  l.id === lesson.id ? 'bg-navy text-ivory' : 'text-navy hover:bg-muted',
                )}
              >
                <PlayCircle className={cn('size-5 shrink-0', l.id === lesson.id ? 'text-gold' : 'text-muted-foreground')} />
                <span className="flex-1 leading-snug">
                  <span className="block text-xs opacity-60">الدرس {(i + 1).toLocaleString('ar-EG')}</span>
                  {l.title}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}

function LockedContent({ onPay }: { onPay?: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-navy text-gold">
        <Lock className="size-6" />
      </span>
      <h3 className="font-serif text-2xl font-bold text-navy">المحتوى مغلق للمشتركين</h3>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        الفيديوهات والواجبات والاختبارات متاحة بعد سداد اشتراك الشهر الحالي.
      </p>
      {onPay && (
        <RButton variant="gold" size="lg" onClick={onPay}>
          <CreditCard /> ادفع الاشتراك الآن
        </RButton>
      )}
    </Card>
  )
}

function NotesPanel({
  lessonId,
  studentId,
  videoRef,
}: {
  lessonId: string
  studentId: string
  videoRef: React.RefObject<HTMLVideoElement | null>
}) {
  const { data, setData } = usePlatform()
  const [text, setText] = useState('')
  const notes = data.notes
    .filter((n) => n.lessonId === lessonId && n.studentId === studentId)
    .sort((a, b) => a.time - b.time)

  function add(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    const time = videoRef.current?.currentTime ?? 0
    setData((prev) => ({
      ...prev,
      notes: [...prev.notes, { id: uid('n'), lessonId, studentId, time, text: text.trim().slice(0, 500) }],
    }))
    setText('')
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="note-input" className="sr-only">
          ملاحظة جديدة
        </label>
        <RInput
          id="note-input"
          placeholder="اكتب ملاحظة عند اللحظة الحالية من الفيديو…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <RButton type="submit" variant="gold">
          <BookmarkPlus /> حفظ
        </RButton>
      </form>
      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">لم تُضف ملاحظات لهذا الدرس بعد.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-3 rounded-lg bg-ivory p-3">
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = n.time
                    void videoRef.current.play().catch(() => {})
                  }
                }}
                className="shrink-0 rounded-md bg-navy px-2 py-1 font-mono text-xs text-gold hover:bg-navy-soft"
                aria-label={`الانتقال إلى ${fmtTime(n.time)}`}
                dir="ltr"
              >
                {fmtTime(n.time)}
              </button>
              <p className="flex-1 text-sm leading-relaxed text-navy">{n.text}</p>
              <button
                type="button"
                aria-label="حذف الملاحظة"
                onClick={() => setData((prev) => ({ ...prev, notes: prev.notes.filter((x) => x.id !== n.id) }))}
                className="text-muted-foreground hover:text-crimson"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function AssignmentPanel({ lessonId, studentId }: { lessonId: string; studentId: string }) {
  const { data, setData, notify } = usePlatform()
  const assignment = data.assignments.find((a) => a.lessonId === lessonId)
  const existing = assignment
    ? data.submissions.find((s) => s.assignmentId === assignment.id && s.studentId === studentId)
    : undefined
  const [answer, setAnswer] = useState(existing?.answer ?? '')
  const [link, setLink] = useState(existing?.link ?? '')

  if (!assignment) return <EmptyState text="لا يوجد واجب مرتبط بهذا الدرس." />

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!assignment) return
    if (!answer.trim() && !link.trim()) {
      notify('اكتب إجابتك أو أرفق رابطاً', 'error')
      return
    }
    if (link && !/^https?:\/\//i.test(link.trim())) {
      notify('الرابط يجب أن يبدأ بـ https://', 'error')
      return
    }
    setData((prev) => {
      const others = prev.submissions.filter((s) => !(s.assignmentId === assignment.id && s.studentId === studentId))
      return {
        ...prev,
        submissions: [
          ...others,
          {
            id: existing?.id ?? uid('sub'),
            assignmentId: assignment.id,
            studentId,
            answer: answer.trim().slice(0, 4000),
            link: link.trim(),
            submittedAt: new Date().toISOString(),
            score: null,
            feedback: '',
          },
        ],
      }
    })
    notify('تم تسليم الواجب بنجاح')
  }

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-xl font-bold text-navy">{assignment.title}</h3>
          <Pill>آخر موعد: {fmtDate(assignment.dueDate)}</Pill>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{assignment.description}</p>
      </div>
      {existing?.score != null && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-emerald/30 bg-emerald/5 p-3 text-sm text-emerald"
        >
          الدرجة: {existing.score.toLocaleString('ar-EG')} / {assignment.maxScore.toLocaleString('ar-EG')}
          {existing.feedback && <span className="block text-navy">ملاحظة المعلم: {existing.feedback}</span>}
        </motion.div>
      )}
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label htmlFor="answer" className="text-sm font-semibold text-navy">
          إجابتك
        </label>
        <RTextarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="اكتب الحل هنا…" />
        <label htmlFor="answer-link" className="text-sm font-semibold text-navy">
          رابط مرفق (اختياري)
        </label>
        <RInput id="answer-link" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        <RButton type="submit" variant="gold" className="self-start">
          <Send /> {existing ? 'تحديث التسليم' : 'تسليم الواجب'}
        </RButton>
      </form>
    </Card>
  )
}

function QuizPanel({
  lesson,
  onSaved,
}: {
  lesson: Course['lessons'][number]
  courseId: string
  studentId: string
  onSaved: (score: number, max: number) => void
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)

  if (lesson.quiz.length === 0) return <EmptyState text="لا يوجد اختبار لهذا الدرس." />

  const score = lesson.quiz.filter((q) => answers[q.id] === q.correctIndex).length

  return (
    <Card className="flex flex-col gap-4 p-4">
      {lesson.quiz.map((q, qi) => (
        <fieldset key={q.id} className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-bold text-navy">
            {(qi + 1).toLocaleString('ar-EG')}. {q.question}
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((opt, oi) => {
              const chosen = answers[q.id] === oi
              const correct = submitted && oi === q.correctIndex
              const wrong = submitted && chosen && oi !== q.correctIndex
              return (
                <label
                  key={oi}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition',
                    correct && 'border-emerald bg-emerald/10 text-emerald',
                    wrong && 'border-crimson bg-crimson/10 text-crimson',
                    !correct && !wrong && (chosen ? 'border-gold bg-gold/10' : 'border-border hover:border-gold/50'),
                  )}
                >
                  <input
                    type="radio"
                    name={q.id}
                    disabled={submitted}
                    checked={chosen}
                    onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                    className="accent-gold"
                  />
                  {opt}
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      {submitted ? (
        <div className="flex flex-wrap items-center gap-3">
          <Pill tone={score === lesson.quiz.length ? 'emerald' : 'gold'} className="text-sm">
            النتيجة: {score.toLocaleString('ar-EG')} / {lesson.quiz.length.toLocaleString('ar-EG')}
          </Pill>
          <RButton
            variant="outline"
            size="sm"
            onClick={() => {
              setAnswers({})
              setSubmitted(false)
            }}
          >
            إعادة المحاولة
          </RButton>
        </div>
      ) : (
        <RButton
          variant="gold"
          className="self-start"
          disabled={Object.keys(answers).length < lesson.quiz.length}
          onClick={() => {
            setSubmitted(true)
            onSaved(score, lesson.quiz.length)
          }}
        >
          تسليم الإجابات
        </RButton>
      )}
    </Card>
  )
}
