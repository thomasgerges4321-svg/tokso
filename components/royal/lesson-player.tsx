'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Gauge,
  ImagePlus,
  Lock,
  Paperclip,
  PlayCircle,
  RotateCw,
  Send,
  ShieldAlert,
  Shuffle,
  Timer,
  Trash2,
} from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDate, uid } from '@/lib/platform'
import type { Assignment, Course, Lesson, QuestionType, QuizQuestion, Submission } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Card, EmptyState, Pill, RButton, RInput, RTextarea, TabBar } from './ui'

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** بذرة ثابتة من نص — تضمن ترتيباً عشوائياً ثابتاً لنفس الطالب/الدرس */
function seedFrom(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Fisher–Yates ببذرة رقمية (mulberry32) */
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr]
  let s = seed >>> 0
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const

type Panel = 'notes' | 'assignment' | 'quiz'

export function LessonPlayer({
  course,
  studentId,
  unlocked = true,
  onPay,
  studentCode,
}: {
  course: Course
  studentId: string | null
  unlocked?: boolean
  onPay?: () => void
  studentCode?: string
}) {
  const { data, setData, notify } = usePlatform()
  const [lessonId, setLessonId] = useState(course.lessons[0]?.id ?? '')
  const [panel, setPanel] = useState<Panel>('notes')
  const videoRef = useRef<HTMLVideoElement>(null)
  const lesson = course.lessons.find((l) => l.id === lessonId) ?? course.lessons[0]

  const resolvedCode = studentCode ?? (studentId ? data.students.find((s) => s.id === studentId)?.code ?? studentId : '')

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
          <VideoStage
            key={lesson.id}
            lesson={lesson}
            videoRef={videoRef}
            studentId={studentId}
            studentCode={resolvedCode}
          />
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

function VideoStage({
  lesson,
  videoRef,
  studentId,
  studentCode,
}: {
  lesson: Lesson
  videoRef: React.RefObject<HTMLVideoElement | null>
  studentId: string | null
  studentCode: string
}) {
  const [shielded, setShielded] = useState(false)
  const [wmPos, setWmPos] = useState({ top: 10, left: 10 })
  const [speed, setSpeed] = useState(1)
  const [views, setViews] = useState(0)
  const [maxed, setMaxed] = useState(false)
  const [resumedAt, setResumedAt] = useState<number | null>(null)
  const speedRef = useRef(1)
  const lastSavedRef = useRef(0)
  const countedRef = useRef<Set<string>>(new Set())

  /* ── 1) العلامة المائية المتحركة ── */
  useEffect(() => {
    if (!studentId) return
    const place = () => setWmPos({ top: 6 + Math.random() * 72, left: 4 + Math.random() * 68 })
    place()
    let timer: ReturnType<typeof setTimeout>
    const loop = () => {
      timer = setTimeout(() => {
        place()
        loop()
      }, 3000 + Math.random() * 2000)
    }
    loop()
    return () => clearTimeout(timer)
  }, [studentId, lesson.id])

  /* ── 2) حماية أمام النسخ/التصوير: طمس عند فقدان التركيز ── */
  useEffect(() => {
    const show = () => setShielded(true)
    const restore = () => setShielded(false)
    const onVisibility = () => (document.hidden ? show() : restore())
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') show()
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) show()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', show)
    window.addEventListener('focus', restore)
    window.addEventListener('keyup', onKey)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', show)
      window.removeEventListener('focus', restore)
      window.removeEventListener('keyup', onKey)
    }
  }, [])

  useEffect(() => {
    if (shielded) videoRef.current?.pause()
  }, [shielded, videoRef])

  /* ── 3) استئناف التشغيل + ثبات السرعة ── */
  useEffect(() => {
    if (!studentId) return
    const v = videoRef.current
    if (!v) return
    const key = `royal-lms:video:${studentId}:${lesson.id}`
    const onLoaded = () => {
      if (v.playbackRate !== speedRef.current) v.playbackRate = speedRef.current
      try {
        const pos = Number(window.localStorage.getItem(key) ?? '0')
        if (Number.isFinite(pos) && pos > 1 && (!Number.isFinite(v.duration) || pos < v.duration - 2)) {
          v.currentTime = pos
          setResumedAt(pos)
        }
      } catch {
        /* لا يتوفر تخزين محلي */
      }
    }
    const onTime = () => {
      if (!Number.isFinite(v.currentTime)) return
      if (Math.abs(v.currentTime - lastSavedRef.current) < 5) return
      lastSavedRef.current = v.currentTime
      try {
        window.localStorage.setItem(key, String(Math.floor(v.currentTime)))
      } catch {
        /* لا يتوفر تخزين محلي */
      }
    }
    v.addEventListener('loadedmetadata', onLoaded)
    v.addEventListener('timeupdate', onTime)
    return () => {
      v.removeEventListener('loadedmetadata', onLoaded)
      v.removeEventListener('timeupdate', onTime)
    }
  }, [studentId, lesson.id, videoRef])

  /* ── 5) الحد الأقصى للمشاهدات ── */
  useEffect(() => {
    if (!studentId) {
      setMaxed(false)
      setViews(0)
      return
    }
    const max = lesson.maxViews
    if (!max || max <= 0) {
      setMaxed(false)
      setViews(0)
      return
    }
    const key = `royal-lms:views:${studentId}:${lesson.id}`
    let stored = 0
    try {
      stored = Number(window.localStorage.getItem(key) ?? '0') || 0
    } catch {
      stored = 0
    }
    if (stored >= max) {
      setViews(stored)
      setMaxed(true)
      return
    }
    if (!countedRef.current.has(lesson.id)) {
      countedRef.current.add(lesson.id)
      stored += 1
      try {
        window.localStorage.setItem(key, String(stored))
      } catch {
        /* لا يتوفر تخزين محلي */
      }
    }
    setViews(stored)
    setMaxed(false)
  }, [studentId, lesson.id, lesson.maxViews])

  function changeSpeed(s: number) {
    setSpeed(s)
    speedRef.current = s
    if (videoRef.current) videoRef.current.playbackRate = s
  }

  return (
    <>
      {maxed ? (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 border-b border-gold/20 bg-navy p-6 text-center">
          <Lock className="size-9 text-gold" />
          <p className="text-sm font-semibold text-ivory">وصلت للحد الأقصى لعدد المشاهدات لهذا الدرس</p>
          <p className="text-xs text-ivory/60">
            المشاهدات: {views.toLocaleString('ar-EG')} من {(lesson.maxViews ?? 0).toLocaleString('ar-EG')}
          </p>
        </div>
      ) : (
        <div className="relative" onContextMenu={(e) => e.preventDefault()}>
          <video
            key={lesson.id}
            ref={videoRef}
            src={lesson.videoUrl}
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload"
            disablePictureInPicture
            className={cn('aspect-video w-full bg-navy transition', shielded && 'pointer-events-none blur-lg')}
          >
            <track kind="captions" />
          </video>

          {studentId && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute select-none font-mono text-[10px] tracking-widest text-ivory"
              style={{ top: `${wmPos.top}%`, left: `${wmPos.left}%`, opacity: 0.18 }}
              dir="ltr"
            >
              {studentCode}
            </div>
          )}

          {shielded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy/85 p-6 text-center backdrop-blur-sm">
              <ShieldAlert className="size-10 text-gold" />
              <p className="text-sm font-semibold text-ivory">المحتوى محمي — عد إلى الصفحة</p>
            </div>
          )}
        </div>
      )}

      {!maxed && (
        <div className="flex flex-wrap items-center gap-2 border-t border-gold/20 px-4 py-2">
          <span className="flex items-center gap-1 text-xs text-ivory/70">
            <Gauge className="size-3.5 text-gold" /> السرعة
          </span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeSpeed(s)}
              aria-pressed={speed === s}
              className={cn(
                'rounded-md px-2 py-0.5 font-mono text-xs transition',
                speed === s ? 'bg-gold text-navy' : 'bg-ivory/10 text-ivory hover:bg-ivory/20',
              )}
              dir="ltr"
            >
              {s}×
            </button>
          ))}
          {resumedAt != null && (
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = 0
                setResumedAt(null)
              }}
              className="flex items-center gap-1 rounded-md bg-ivory/10 px-2 py-0.5 text-xs text-ivory hover:bg-ivory/20"
            >
              <RotateCw className="size-3.5 text-gold" /> من البداية ({fmtTime(resumedAt)})
            </button>
          )}
          {studentId && lesson.maxViews && lesson.maxViews > 0 && (
            <span className="ms-auto flex items-center gap-1 text-xs text-ivory/70">
              <Eye className="size-3.5 text-gold" />
              المشاهدات {views.toLocaleString('ar-EG')} / {lesson.maxViews.toLocaleString('ar-EG')}
            </span>
          )}
        </div>
      )}
    </>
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

/* ══════════════ الواجب ══════════════ */

function AssignmentPanel({ lessonId, studentId }: { lessonId: string; studentId: string }) {
  const { data } = usePlatform()
  const assignment = data.assignments.find((a) => a.lessonId === lessonId)
  if (!assignment) return <EmptyState text="لا يوجد واجب مرتبط بهذا الدرس." />
  return <AssignmentBody key={assignment.id} assignment={assignment} studentId={studentId} />
}

function AssignmentBody({ assignment, studentId }: { assignment: Assignment; studentId: string }) {
  const { data, setData, notify } = usePlatform()
  const existing = data.submissions.find((s) => s.assignmentId === assignment.id && s.studentId === studentId)
  const draftKey = `royal-lms:assign:${assignment.id}:${studentId}`
  const timerSeconds = assignment.timerMinutes && assignment.timerMinutes > 0 ? assignment.timerMinutes * 60 : null

  const [answer, setAnswer] = useState(existing?.answer ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [images, setImages] = useState<string[]>(existing?.images ?? [])
  const [tabSwitches, setTabSwitches] = useState(existing?.tabSwitches ?? 0)
  const [remaining, setRemaining] = useState<number | null>(existing ? null : timerSeconds)
  const [expired, setExpired] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const submittedRef = useRef(Boolean(existing))
  const submitRef = useRef<(auto: boolean) => void>(() => {})

  /* ── استعادة المسودة ── */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey)
      if (!raw) return
      const parsed = JSON.parse(raw) as { answer?: string; link?: string }
      if (typeof parsed.answer === 'string') setAnswer(parsed.answer)
      if (typeof parsed.link === 'string') setLink(parsed.link)
    } catch {
      /* مسودة تالفة — تجاهل */
    }
  }, [draftKey])

  /* ── الحفظ التلقائي للمسودة ── */
  useEffect(() => {
    if (submittedRef.current) return
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ answer, link }))
      } catch {
        /* لا يتوفر تخزين محلي */
      }
    }, 400)
    return () => clearTimeout(t)
  }, [answer, link, draftKey])

  /* ── العدّاد التنازلي ── */
  useEffect(() => {
    if (remaining === null || expired) return
    if (remaining <= 0) {
      setExpired(true)
      return
    }
    const t = setTimeout(() => setRemaining((r) => (r === null ? r : r - 1)), 1000)
    return () => clearTimeout(t)
  }, [remaining, expired])

  /* ── كشف تبديل النافذة أثناء سريان الوقت ── */
  const timerActive = remaining !== null && !expired
  useEffect(() => {
    if (!timerActive) return
    const onVisibility = () => {
      if (document.hidden) setTabSwitches((n) => n + 1)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [timerActive])

  /* ── حفظ عدد تبديلات النافذة على التسليم للإدارة ── */
  const existingId = existing?.id
  useEffect(() => {
    if (!existingId) return
    setData((prev) => {
      const sub = prev.submissions.find((s) => s.id === existingId)
      if (!sub || sub.tabSwitches === tabSwitches) return prev
      return {
        ...prev,
        submissions: prev.submissions.map((s) => (s.id === existingId ? { ...s, tabSwitches } : s)),
      }
    })
  }, [tabSwitches, existingId, setData])

  submitRef.current = (auto: boolean) => {
    if (submittedRef.current) return
    const cleanAnswer = answer.trim().slice(0, 4000)
    const cleanLink = /^https?:\/\//i.test(link.trim()) ? link.trim() : ''
    if (!auto && !cleanAnswer && !cleanLink && images.length === 0) {
      notify('اكتب إجابتك أو أرفق رابطاً/صورة', 'error')
      return
    }
    if (!auto && link.trim() && !cleanLink) {
      notify('الرابط يجب أن يبدأ بـ https://', 'error')
      return
    }
    submittedRef.current = true
    setData((prev) => {
      const others = prev.submissions.filter((s) => !(s.assignmentId === assignment.id && s.studentId === studentId))
      const submission: Submission = {
        id: existing?.id ?? uid('sub'),
        assignmentId: assignment.id,
        studentId,
        answer: cleanAnswer,
        link: cleanLink,
        submittedAt: new Date().toISOString(),
        score: existing?.score ?? null,
        feedback: existing?.feedback ?? '',
        images: images.length ? images : undefined,
        autoSubmitted: auto || undefined,
        tabSwitches: tabSwitches || undefined,
      }
      return { ...prev, submissions: [...others, submission] }
    })
    try {
      window.localStorage.removeItem(draftKey)
    } catch {
      /* لا يتوفر تخزين محلي */
    }
    notify(auto ? 'انتهى الوقت — تم تسليم إجاباتك تلقائياً' : 'تم تسليم الواجب بنجاح')
  }

  /* ── معالجة انتهاء الوقت ── */
  useEffect(() => {
    if (!expired) return
    if (assignment.timerMode === 'hard-close') {
      setBlocked(true)
      notify('انتهى الوقت — مُنع التسليم', 'error')
      return
    }
    submitRef.current(true)
  }, [expired, assignment.timerMode, notify])

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return
      if (file.size > 300 * 1024) {
        notify('حجم الصورة يجب أن يكون أقل من 300KB', 'error')
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') setImages((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }

  const pct = timerSeconds && remaining !== null ? Math.max(0, (remaining / timerSeconds) * 100) : 0

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-xl font-bold text-navy">{assignment.title}</h3>
          <Pill>
            <Clock className="size-3" /> آخر موعد: {fmtDate(assignment.dueDate)}
          </Pill>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{assignment.description}</p>
      </div>

      {timerSeconds !== null && remaining !== null && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-semibold text-navy">
              <Timer className="size-4 text-gold" /> الوقت المتبقي
            </span>
            <span
              className={cn('font-mono font-bold', remaining <= 30 ? 'text-crimson' : 'text-navy')}
              dir="ltr"
            >
              {fmtTime(Math.max(0, remaining))}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full rounded-full transition-all', remaining <= 30 ? 'bg-crimson' : 'bg-gold')}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {tabSwitches > 0 && (
        <div className="flex items-center gap-2 text-xs text-crimson">
          <AlertTriangle className="size-4" /> تم رصد {tabSwitches.toLocaleString('ar-EG')} تبديل للنافذة أثناء الواجب
        </div>
      )}

      {blocked && (
        <div className="flex items-center gap-2 rounded-lg border border-crimson/30 bg-crimson/5 p-3 text-sm font-semibold text-crimson">
          <AlertTriangle className="size-4" /> انتهى الوقت — مُنع التسليم
        </div>
      )}

      {existing && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-emerald/30 bg-emerald/5 p-3 text-sm"
        >
          <p className="flex items-center gap-1.5 font-semibold text-emerald">
            <CheckCircle2 className="size-4" /> تم التسليم{existing.autoSubmitted ? ' (تلقائي)' : ''}
          </p>
          {existing.score != null ? (
            <p className="mt-1 text-navy">
              الدرجة: {existing.score.toLocaleString('ar-EG')} / {assignment.maxScore.toLocaleString('ar-EG')}
              {existing.feedback && <span className="block text-muted-foreground">ملاحظة المعلم: {existing.feedback}</span>}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">قيد التصحيح من المعلم</p>
          )}
        </motion.div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submitRef.current(false)
        }}
        className="flex flex-col gap-3"
      >
        <label htmlFor="answer" className="text-sm font-semibold text-navy">
          إجابتك
        </label>
        <RTextarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="اكتب الحل هنا…" />
        <label htmlFor="answer-link" className="text-sm font-semibold text-navy">
          رابط مرفق (اختياري)
        </label>
        <RInput id="answer-link" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />

        <div className="flex flex-col gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-navy hover:border-gold">
            <ImagePlus className="size-4 text-gold" /> إضافة صور الحل
            <input type="file" accept="image/*" multiple className="sr-only" onChange={onFiles} />
          </label>
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative">
                  <img src={src} alt="" className="size-16 rounded-lg border border-border object-cover" />
                  <button
                    type="button"
                    aria-label="حذف الصورة"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-1.5 -end-1.5 rounded-full bg-crimson p-0.5 text-ivory"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <RButton type="submit" variant="gold" className="self-start" disabled={blocked}>
          <Send /> {existing ? 'تحديث التسليم' : 'تسليم الواجب'}
        </RButton>
      </form>
    </Card>
  )
}

/* ══════════════ الاختبار التفاعلي ══════════════ */

type PreparedQuestion = { q: QuizQuestion; type: QuestionType; optionOrder: number[] }

function isAnswerCorrect(p: PreparedQuestion, val: number | string | undefined): boolean {
  if (p.type === 'fillblank') {
    const target = (p.q.options[p.q.correctIndex] ?? '').trim().toLowerCase()
    return target.length > 0 && typeof val === 'string' && val.trim().toLowerCase() === target
  }
  return typeof val === 'number' && val === p.q.correctIndex
}

function QuizPanel({
  lesson,
  studentId,
  onSaved,
}: {
  lesson: Lesson
  courseId: string
  studentId: string
  onSaved: (score: number, max: number) => void
}) {
  const { notify } = usePlatform()
  const [answers, setAnswers] = useState<Record<string, number | string>>({})
  const [submitted, setSubmitted] = useState(false)

  const prepared = useMemo<PreparedQuestion[]>(() => {
    const seed = seedFrom(`${studentId}:${lesson.id}`)
    return seededShuffle(lesson.quiz, seed).map((q, i) => {
      const type = q.type ?? 'mcq'
      const base = q.options.map((_, idx) => idx)
      const optionOrder = type === 'mcq' ? seededShuffle(base, seed + (i + 1) * 131) : base
      return { q, type, optionOrder }
    })
  }, [lesson.quiz, lesson.id, studentId])

  if (lesson.quiz.length === 0) return <EmptyState text="لا يوجد اختبار لهذا الدرس." />

  const autoQuestions = prepared.filter((p) => p.type !== 'essay')
  const essayQuestions = prepared.filter((p) => p.type === 'essay')
  const max = autoQuestions.length
  const score = autoQuestions.filter((p) => isAnswerCorrect(p, answers[p.q.id])).length
  const allAutoAnswered = autoQuestions.every((p) => {
    const v = answers[p.q.id]
    return p.type === 'fillblank' ? typeof v === 'string' && v.trim().length > 0 : typeof v === 'number'
  })

  function submit() {
    setSubmitted(true)
    if (max > 0) onSaved(score, max)
    else notify('تم تسليم إجاباتك — الأسئلة المقالية قيد التصحيح')
  }

  return (
    <Card className="flex flex-col gap-4 p-4">
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        <Shuffle className="size-3.5 text-gold" /> ترتيب الأسئلة والاختيارات عشوائي ثابت لكل طالب.
      </p>

      {prepared.map((p, qi) => {
        const q = p.q
        const val = answers[q.id]
        return (
          <fieldset key={q.id} className="flex flex-col gap-2">
            <legend className="mb-1 flex flex-wrap items-center gap-2 text-sm font-bold text-navy">
              <span>
                {(qi + 1).toLocaleString('ar-EG')}. {q.question}
              </span>
              {p.type === 'essay' && <Pill tone="muted">مقالي</Pill>}
            </legend>

            {q.imageUrl && (
              <img src={q.imageUrl} alt="" className="max-h-48 w-fit rounded-lg border border-border object-contain" />
            )}

            {p.type === 'mcq' && (
              <div className="grid gap-2 sm:grid-cols-2">
                {p.optionOrder.map((oi) => {
                  const chosen = val === oi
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
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                        className="accent-gold"
                      />
                      {q.optionImages?.[oi] && (
                        <img src={q.optionImages[oi]} alt="" className="size-8 rounded object-cover" />
                      )}
                      <span>{q.options[oi]}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {p.type === 'truefalse' && (
              <div className="grid grid-cols-2 gap-2">
                {['صح', 'غلط'].map((label, oi) => {
                  const chosen = val === oi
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
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                        className="accent-gold"
                      />
                      {label}
                    </label>
                  )
                })}
              </div>
            )}

            {p.type === 'fillblank' && (
              <RInput
                value={typeof val === 'string' ? val : ''}
                disabled={submitted}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                placeholder="اكتب الإجابة…"
              />
            )}

            {p.type === 'essay' && (
              <RTextarea
                value={typeof val === 'string' ? val : ''}
                disabled={submitted}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                placeholder="اكتب إجابتك هنا…"
              />
            )}

            {submitted && p.type === 'fillblank' && !isAnswerCorrect(p, val) && (
              <p className="text-xs text-crimson">الإجابة الصحيحة: {q.options[q.correctIndex]}</p>
            )}

            {submitted && p.type === 'essay' && (
              <div className="rounded-lg border border-gold/30 bg-gold/5 p-3 text-sm">
                <Pill tone="muted">قيد التصحيح</Pill>
                {q.modelAnswer && <p className="mt-2 leading-relaxed text-navy">الإجابة النموذجية: {q.modelAnswer}</p>}
              </div>
            )}
          </fieldset>
        )
      })}

      {submitted ? (
        <div className="flex flex-wrap items-center gap-3">
          <Pill tone={max > 0 && score === max ? 'emerald' : 'gold'} className="text-sm">
            النتيجة: {score.toLocaleString('ar-EG')} / {max.toLocaleString('ar-EG')}
          </Pill>
          {essayQuestions.length > 0 && (
            <Pill tone="muted" className="text-sm">
              {essayQuestions.length.toLocaleString('ar-EG')} سؤال مقالي قيد التصحيح
            </Pill>
          )}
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
        <RButton variant="gold" className="self-start" disabled={!allAutoAnswered} onClick={submit}>
          تسليم الإجابات
        </RButton>
      )}
    </Card>
  )
}
