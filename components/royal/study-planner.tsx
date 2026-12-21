'use client'

import { useEffect, useMemo, useState } from 'react'
import { Calendar, Check, ListChecks, Pause, Play, Plus, RotateCcw, Sparkles, Target, Timer, X } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDate, uid } from '@/lib/platform'
import type { QuizQuestion, StudyPlanBlock } from '@/lib/types'
import { Card, EmptyState, FadeUp, Pill, RButton, SectionHeading, TabBar } from '@/components/royal/ui'

type Tab = 'plan' | 'pomodoro' | 'exam'
type Phase = 'work' | 'break'

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
const WORK_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

function fmtClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function StudyPlanner({ studentId }: { studentId: string }) {
  const { data, setData, notify } = usePlatform()
  const [tab, setTab] = useState<Tab>('plan')

  const student = data.students.find((s) => s.id === studentId)
  const courseIds = student?.courseIds ?? []

  /* ── الخطة الأسبوعية ── */
  const blocks = (data.studyPlans ?? []).filter((b) => b.studentId === studentId)
  const doneCount = blocks.filter((b) => b.done).length

  const generate = () => {
    const tasks: string[] = []
    const weak = [...data.grades.filter((g) => g.studentId === studentId)]
      .sort((a, b) => a.score / a.maxScore - b.score / b.maxScore)
      .slice(0, 3)
    weak.forEach((g) => tasks.push(`راجع الدرس: ${g.title}`))

    const submitted = new Set(data.submissions.filter((s) => s.studentId === studentId).map((s) => s.assignmentId))
    const upcoming = data.assignments
      .filter(
        (a) =>
          courseIds.includes(a.courseId) && !submitted.has(a.id) && new Date(a.dueDate).getTime() >= Date.now(),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3)
    upcoming.forEach((a) => tasks.push(`حل واجب: ${a.title} (تسليم قبل ${fmtDate(a.dueDate)})`))

    if (tasks.length === 0) {
      notify('لا توجد بيانات كافية لتوليد خطة، حاول لاحقاً', 'error')
      return
    }
    const newBlocks: StudyPlanBlock[] = tasks.map((t, idx) => ({
      id: uid('sp'),
      studentId,
      day: DAYS[idx % DAYS.length],
      task: t,
      done: false,
    }))
    setData((prev) => ({ ...prev, studyPlans: [...(prev.studyPlans ?? []), ...newBlocks] }))
    notify('تم توليد خطة أسبوعية جديدة')
  }

  const toggleBlock = (id: string) => {
    setData((prev) => ({
      ...prev,
      studyPlans: (prev.studyPlans ?? []).map((b) => (b.id === id ? { ...b, done: !b.done } : b)),
    }))
  }

  /* ── بومودورو ── */
  const [secondsLeft, setSecondsLeft] = useState(WORK_SECONDS)
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState<Phase>('work')
  const [focusMode, setFocusMode] = useState(false)

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [running])

  useEffect(() => {
    if (secondsLeft > 0) return
    setRunning(false)
    if (phase === 'work') {
      setPhase('break')
      setSecondsLeft(BREAK_SECONDS)
      notify('انتهت جلسة التركيز! خذ راحة ٥ دقائق')
    } else {
      setPhase('work')
      setSecondsLeft(WORK_SECONDS)
      notify('انتهت الراحة، لنعد للتركيز!')
    }
  }, [secondsLeft, phase, notify])

  const resetTimer = () => {
    setRunning(false)
    setPhase('work')
    setSecondsLeft(WORK_SECONDS)
  }

  /* ── الامتحان التجريبي ── */
  const examQuestions = useMemo(() => {
    const list: Array<{ q: QuizQuestion; lesson: string }> = []
    data.courses
      .filter((c) => courseIds.includes(c.id))
      .forEach((c) => c.lessons.forEach((l) => l.quiz.forEach((q) => list.push({ q, lesson: l.title }))))
    return list.slice(0, 10)
  }, [data.courses, courseIds])

  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [examSubmitted, setExamSubmitted] = useState(false)

  const examScore = examQuestions.filter((e) => answers[e.q.id] === e.q.correctIndex).length

  const pomodoroControls = (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {running ? (
        <RButton variant="outline" onClick={() => setRunning(false)}>
          <Pause /> إيقاف مؤقت
        </RButton>
      ) : (
        <RButton variant="emerald" onClick={() => setRunning(true)}>
          <Play /> تشغيل
        </RButton>
      )}
      <RButton variant="ghost" onClick={resetTimer}>
        <RotateCcw /> إعادة
      </RButton>
      <RButton variant="navy" onClick={() => setFocusMode(true)}>
        <Target /> وضع التركيز الكامل
      </RButton>
    </div>
  )

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading title="مخطّط الدراسة" subtitle="خطتك الأسبوعية، مؤقّت بومودورو، وامتحان تجريبي" />

      <TabBar<Tab>
        value={tab}
        onChange={setTab}
        className="self-start"
        tabs={[
          { id: 'plan', label: 'خطتي', icon: <Calendar /> },
          { id: 'pomodoro', label: 'التركيز', icon: <Timer /> },
          { id: 'exam', label: 'امتحان تجريبي', icon: <ListChecks /> },
        ]}
      />

      {tab === 'plan' && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              أُنجز {doneCount.toLocaleString('ar-EG')} من {blocks.length.toLocaleString('ar-EG')} مهمة
            </span>
            <RButton variant="gold" onClick={generate}>
              <Sparkles /> توليد خطة ذكية
            </RButton>
          </div>

          {blocks.length === 0 ? (
            <EmptyState text="لا توجد خطة بعد — اضغط «توليد خطة ذكية» ليبني لك المساعد جدولاً بناءً على أضعف دروسك وأقرب الواجبات." />
          ) : (
            <div className="flex flex-col gap-4">
              {DAYS.map((day) => {
                const dayBlocks = blocks.filter((b) => b.day === day)
                if (dayBlocks.length === 0) return null
                return (
                  <div key={day} className="flex flex-col gap-2">
                    <h4 className="font-serif text-base font-bold text-navy">{day}</h4>
                    {dayBlocks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleBlock(b.id)}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-start text-sm transition ${
                          b.done ? 'border-emerald/40 bg-emerald/10 text-muted-foreground' : 'border-border bg-card text-navy hover:border-gold/50'
                        }`}
                      >
                        <span
                          className={`grid size-5 shrink-0 place-items-center rounded-md border ${
                            b.done ? 'border-emerald bg-emerald text-ivory' : 'border-gold/60'
                          }`}
                        >
                          {b.done && <Check className="size-3.5" />}
                        </span>
                        <span className={b.done ? 'line-through' : ''}>{b.task}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'pomodoro' && (
        <Card className="flex flex-col items-center gap-5 p-6">
          <Pill tone={phase === 'work' ? 'gold' : 'emerald'}>
            {phase === 'work' ? 'جلسة تركيز ٢٥ دقيقة' : 'راحة ٥ دقائق'}
          </Pill>
          <span className="font-serif text-6xl font-bold tabular-nums text-navy">{fmtClock(secondsLeft)}</span>
          {pomodoroControls}
        </Card>
      )}

      {tab === 'exam' && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-2">
            <ListChecks className="size-5 text-gold" />
            <h3 className="font-serif text-lg font-bold text-navy">امتحان تجريبي سريع</h3>
          </div>

          {examQuestions.length === 0 ? (
            <EmptyState text="لا توجد أسئلة متاحة في كورساتك حالياً." />
          ) : (
            <div className="flex flex-col gap-5">
              {examQuestions.map((e, idx) => (
                <div key={e.q.id} className="flex flex-col gap-2 rounded-xl border border-border p-4">
                  <p className="text-sm font-semibold text-navy">
                    {idx + 1}. {e.q.question}
                  </p>
                  <span className="text-xs text-muted-foreground">{e.lesson}</span>
                  <div className="grid gap-2">
                    {e.q.options.map((opt, oi) => {
                      const chosen = answers[e.q.id] === oi
                      const correct = examSubmitted && oi === e.q.correctIndex
                      const wrong = examSubmitted && chosen && oi !== e.q.correctIndex
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={examSubmitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [e.q.id]: oi }))}
                          className={`rounded-lg border px-3 py-2 text-start text-sm transition ${
                            correct
                              ? 'border-emerald bg-emerald/10 text-emerald'
                              : wrong
                                ? 'border-crimson bg-crimson/10 text-crimson'
                                : chosen
                                  ? 'border-gold bg-gold/15 font-bold text-navy'
                                  : 'border-border bg-card text-navy hover:border-gold/50'
                          }`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}

              {examSubmitted ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-gold/40 bg-gold/5 p-4 text-center">
                  <p className="font-serif text-2xl font-bold text-navy">
                    نتيجتك: {examScore.toLocaleString('ar-EG')} / {examQuestions.length.toLocaleString('ar-EG')}
                  </p>
                  <RButton
                    variant="outline"
                    onClick={() => {
                      setAnswers({})
                      setExamSubmitted(false)
                    }}
                  >
                    <RotateCcw /> إعادة المحاولة
                  </RButton>
                </div>
              ) : (
                <RButton variant="gold" className="self-start" onClick={() => setExamSubmitted(true)}>
                  <Check /> تصحيح فوري
                </RButton>
              )}
            </div>
          )}
        </Card>
      )}

      {focusMode && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-navy p-6">
          <button
            type="button"
            aria-label="إغلاق وضع التركيز"
            onClick={() => setFocusMode(false)}
            className="absolute end-4 top-4 rounded-lg p-2 text-ivory/70 transition hover:bg-ivory/10 hover:text-ivory"
          >
            <X className="size-6" />
          </button>
          <Pill tone="gold">{phase === 'work' ? 'وقت التركيز' : 'وقت الراحة'}</Pill>
          <span className="font-serif text-8xl font-bold tabular-nums text-gold">{fmtClock(secondsLeft)}</span>
          <p className="text-sm text-ivory/70">ابقَ مركّزاً — أبقِ الهاتف بعيداً حتى ينتهي الوقت.</p>
          {pomodoroControls}
        </div>
      )}
    </FadeUp>
  )
}
