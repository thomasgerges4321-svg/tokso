'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Layers, Plus, RefreshCw, RotateCcw, Sparkles, Timer } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { Flashcard } from '@/lib/types'
import {
  Card,
  EmptyState,
  FadeUp,
  Field,
  Pill,
  RButton,
  RInput,
  RTextarea,
  SectionHeading,
  TabBar,
} from '@/components/royal/ui'

type Tab = 'review' | 'game'
type Rating = 'easy' | 'medium' | 'hard'

const ratingMeta: Record<Rating, { label: string; days: number }> = {
  easy: { label: 'سهل', days: 4 },
  medium: { label: 'متوسط', days: 2 },
  hard: { label: 'صعب', days: 1 },
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function fmtClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function FlashcardsSection({ studentId }: { studentId: string }) {
  const { data, setData, notify } = usePlatform()
  const cards = useMemo(() => data.flashcards ?? [], [data.flashcards])

  const [tab, setTab] = useState<Tab>('review')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')

  /* ── جلسة المراجعة ── */
  const [sessionIds, setSessionIds] = useState<string[]>([])
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  /* ── لعبة المطابقة ── */
  const [gameFronts, setGameFronts] = useState<Flashcard[]>([])
  const [gameBacks, setGameBacks] = useState<Flashcard[]>([])
  const [pickFront, setPickFront] = useState<string | null>(null)
  const [pickBack, setPickBack] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [won, setWon] = useState(false)

  const due = useMemo(() => {
    const now = Date.now()
    return cards.filter((c) => new Date(c.dueAt).getTime() <= now)
  }, [cards])
  const queue = due.length ? due : cards

  const addCard = () => {
    if (!front.trim() || !back.trim()) {
      notify('اكتب وجه البطاقة وظهرها أولاً', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      flashcards: [
        ...(prev.flashcards ?? []),
        {
          id: uid('fc'),
          front: front.trim(),
          back: back.trim(),
          ease: 'medium' as const,
          dueAt: new Date().toISOString(),
          box: 1,
        },
      ],
    }))
    setFront('')
    setBack('')
    notify('أُضيفت البطاقة بنجاح')
  }

  const startReview = () => {
    setSessionIds(queue.map((c) => c.id))
    setIndex(0)
    setFlipped(false)
  }

  const currentCard = cards.find((c) => c.id === sessionIds[index]) ?? null
  const reviewDone = sessionIds.length > 0 && index >= sessionIds.length

  const rate = (card: Flashcard, rating: Rating) => {
    const { days } = ratingMeta[rating]
    const nextBox = rating === 'hard' ? 1 : card.box + 1
    setData((prev) => ({
      ...prev,
      flashcards: (prev.flashcards ?? []).map((c) =>
        c.id === card.id
          ? {
              ...c,
              ease: rating,
              box: nextBox,
              dueAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
            }
          : c,
      ),
    }))
    setFlipped(false)
    setIndex((i) => i + 1)
  }

  const startGame = () => {
    if (cards.length < 2) {
      notify('تحتاج بطاقتين على الأقل للعب', 'error')
      return
    }
    const picked = shuffle(cards).slice(0, Math.min(6, cards.length))
    setGameFronts(shuffle(picked))
    setGameBacks(shuffle(picked))
    setPickFront(null)
    setPickBack(null)
    setMatched([])
    setElapsed(0)
    setWon(false)
    setRunning(true)
  }

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [running])

  useEffect(() => {
    if (gameFronts.length > 0 && matched.length === gameFronts.length) {
      setRunning(false)
      setWon(true)
    }
  }, [matched, gameFronts])

  useEffect(() => {
    if (!pickFront || !pickBack) return
    if (pickFront === pickBack) {
      setMatched((m) => (m.includes(pickFront) ? m : [...m, pickFront]))
      setPickFront(null)
      setPickBack(null)
    } else {
      const t = setTimeout(() => {
        setPickFront(null)
        setPickBack(null)
      }, 600)
      return () => clearTimeout(t)
    }
  }, [pickFront, pickBack])

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading title="البطاقات التعليمية" subtitle="مراجعة متباعدة بالصناديق، ولعبة مطابقة سريعة" />

      <Card className="flex flex-col gap-3 p-5">
        <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
          <Plus className="size-5 text-gold" /> أضف بطاقة جديدة
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="الوجه (السؤال)">
            {(id) => <RInput id={id} value={front} onChange={(e) => setFront(e.target.value)} placeholder="مثال: ما هي عاصمة مصر؟" />}
          </Field>
          <Field label="الظهر (الإجابة)">
            {(id) => (
              <RTextarea id={id} value={back} onChange={(e) => setBack(e.target.value)} placeholder="الإجابة الصحيحة" className="min-h-10" />
            )}
          </Field>
        </div>
        <RButton variant="gold" className="self-start" onClick={addCard}>
          <Plus /> إضافة البطاقة
        </RButton>
      </Card>

      <TabBar<Tab>
        value={tab}
        onChange={setTab}
        className="self-start"
        tabs={[
          { id: 'review', label: 'المراجعة', icon: <Layers /> },
          { id: 'game', label: 'لعبة المطابقة', icon: <Timer /> },
        ]}
      />

      {cards.length === 0 ? (
        <EmptyState text="لا توجد بطاقات بعد — أضف أول بطاقة من الأعلى وابدأ رحلتك." />
      ) : tab === 'review' ? (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <Pill tone="gold">المستحق اليوم: {due.length.toLocaleString('ar-EG')}</Pill>
            <span className="text-xs text-muted-foreground">الإجمالي: {cards.length.toLocaleString('ar-EG')}</span>
          </div>

          {sessionIds.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                لديك {queue.length.toLocaleString('ar-EG')} بطاقة جاهزة للمراجعة.
              </p>
              <RButton variant="gold" onClick={startReview} disabled={queue.length === 0}>
                <Sparkles /> ابدأ المراجعة
              </RButton>
            </div>
          ) : reviewDone ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <Check className="size-10 text-emerald" />
              <p className="font-serif text-xl font-bold text-navy">أحسنت! أنهيت جلسة المراجعة</p>
              <RButton variant="outline" onClick={startReview}>
                <RotateCcw /> جلسة جديدة
              </RButton>
            </div>
          ) : currentCard ? (
            <div className="flex flex-col gap-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gold transition-[width] duration-300"
                  style={{ width: `${Math.round((index / sessionIds.length) * 100)}%` }}
                />
              </div>
              <div className="rounded-2xl border border-gold/40 bg-ivory p-8 text-center">
                <p className="text-xs text-muted-foreground">
                  صندوق {currentCard.box.toLocaleString('ar-EG')} · {flipped ? 'الظهر' : 'الوجه'}
                </p>
                <p className="mt-3 font-serif text-2xl font-bold text-navy">
                  {flipped ? currentCard.back : currentCard.front}
                </p>
              </div>
              {!flipped ? (
                <RButton variant="navy" onClick={() => setFlipped(true)}>
                  <RefreshCw /> اقلب البطاقة
                </RButton>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <RButton variant="emerald" onClick={() => rate(currentCard, 'easy')}>
                    {ratingMeta.easy.label}
                  </RButton>
                  <RButton variant="gold" onClick={() => rate(currentCard, 'medium')}>
                    {ratingMeta.medium.label}
                  </RButton>
                  <RButton variant="danger" onClick={() => rate(currentCard, 'hard')}>
                    {ratingMeta.hard.label}
                  </RButton>
                </div>
              )}
            </div>
          ) : null}
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-bold text-navy">
              <Timer className="size-4 text-gold" /> الوقت: {fmtClock(elapsed)}
            </span>
            <RButton variant="outline" size="sm" onClick={startGame}>
              <RotateCcw /> لعبة جديدة
            </RButton>
          </div>

          {won && (
            <p className="rounded-xl border border-emerald/40 bg-emerald/10 p-3 text-center text-sm font-bold text-emerald">
              مبروك! أكملت كل المطابقات في {fmtClock(elapsed)}
            </p>
          )}

          {gameFronts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <p className="text-sm text-muted-foreground">اختر حتى ٦ بطاقات وطابق بين الوجه والظهر.</p>
              <RButton variant="gold" onClick={startGame}>
                <Sparkles /> ابدأ اللعب
              </RButton>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-muted-foreground">الوجوه</span>
                {gameFronts.map((c) => (
                  <button
                    key={`f-${c.id}`}
                    type="button"
                    disabled={matched.includes(c.id)}
                    onClick={() => setPickFront(c.id)}
                    className={`rounded-xl border p-3 text-start text-sm transition ${
                      matched.includes(c.id)
                        ? 'border-emerald/40 bg-emerald/10 text-emerald line-through'
                        : pickFront === c.id
                          ? 'border-gold bg-gold/15 font-bold text-navy'
                          : 'border-border bg-card text-navy hover:border-gold/50'
                    }`}
                  >
                    {c.front}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-muted-foreground">الظهور</span>
                {gameBacks.map((c) => (
                  <button
                    key={`b-${c.id}`}
                    type="button"
                    disabled={matched.includes(c.id)}
                    onClick={() => setPickBack(c.id)}
                    className={`rounded-xl border p-3 text-start text-sm transition ${
                      matched.includes(c.id)
                        ? 'border-emerald/40 bg-emerald/10 text-emerald line-through'
                        : pickBack === c.id
                          ? 'border-gold bg-gold/15 font-bold text-navy'
                          : 'border-border bg-card text-navy hover:border-gold/50'
                    }`}
                  >
                    {c.back}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}
    </FadeUp>
  )
}
