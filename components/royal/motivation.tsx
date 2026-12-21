'use client'

import { useState } from 'react'
import { Coins, Crown, Flame, Gift, Sparkles, Star, Trophy } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { RewardItem, Student } from '@/lib/types'
import { Card, FadeUp, Pill, RButton, SectionHeading } from '@/components/royal/ui'

const DAILY_GOAL = 100

function leagueOf(xp: number) {
  if (xp >= 1000) return { name: 'الدوري الملكي', tone: 'navy' as const }
  if (xp >= 500) return { name: 'الدوري الذهبي', tone: 'gold' as const }
  if (xp >= 200) return { name: 'الدوري الفضي', tone: 'muted' as const }
  return { name: 'الدوري البرونزي', tone: 'crimson' as const }
}

function rankOf(xp: number) {
  if (xp >= 1000) return 'ملك'
  if (xp >= 500) return 'أمير'
  return 'فارس'
}

export function MotivationHub({ student }: { student: Student }) {
  const { data, setData, notify } = usePlatform()
  const [freezeUsed, setFreezeUsed] = useState(false)

  const xp = student.xp ?? 0
  const points = student.points ?? 0
  const streak = student.streak ?? 0
  const goalXp = Math.min(xp, DAILY_GOAL)
  const progress = xp >= DAILY_GOAL ? 1 : goalXp / DAILY_GOAL
  const r = 64
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - progress)

  const league = leagueOf(xp)
  const rank = rankOf(xp)
  const board = [...data.students].sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0)).slice(0, 10)
  const rewards = (data.rewards ?? []).filter((rw) => rw.active !== false)

  const freezeStreak = () => {
    if (freezeUsed) return
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? { ...s, frozen: true } : s)),
    }))
    setFreezeUsed(true)
    notify('تم تجميد سلسلتك — ستُحفظ حتى لو غِبت مرة واحدة!')
  }

  const redeem = (reward: RewardItem) => {
    if (points < reward.cost) {
      notify('نقاطك غير كافية لاستبدال هذه المكافأة', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? { ...s, points: (s.points ?? 0) - reward.cost } : s)),
      redemptions: [
        { id: uid('rd'), studentId: student.id, rewardId: reward.id, cost: reward.cost, at: new Date().toISOString() },
        ...(prev.redemptions ?? []),
      ],
    }))
    notify(`تم استبدال: ${reward.title}`)
  }

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading title="مركز التحفيز" subtitle="نقاطك، سلسلتك، دوريك، ومكافآتك في مكان واحد" />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex items-center gap-6 p-5">
          <div className="relative grid size-40 shrink-0 place-items-center">
            <svg viewBox="0 0 160 160" className="absolute inset-0 size-40 -rotate-90" aria-hidden>
              <circle cx="80" cy="80" r={r} fill="none" stroke="currentColor" strokeWidth="12" className="text-muted" />
              <circle
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                className="text-gold transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <div className="flex flex-col items-center">
              <span className="font-serif text-3xl font-bold text-navy">{goalXp.toLocaleString('ar-EG')}</span>
              <span className="text-xs text-muted-foreground">من {DAILY_GOAL.toLocaleString('ar-EG')} XP</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-serif text-xl font-bold text-navy">هدفك اليومي</h3>
            <p className="text-sm text-muted-foreground">
              إجمالي نقاط الخبرة: {xp.toLocaleString('ar-EG')} XP
            </p>
            <div className="flex flex-wrap gap-2">
              <Pill tone="gold">
                <Trophy className="size-3.5" /> {league.name}
              </Pill>
              <Pill tone="navy">
                <Crown className="size-3.5" /> رتبتك: {rank}
              </Pill>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <Flame className="size-8 text-crimson" />
            <div className="flex flex-col">
              <span className="font-serif text-3xl font-bold text-navy">{streak.toLocaleString('ar-EG')}</span>
              <span className="text-xs text-muted-foreground">يوم متواصل من الحماس</span>
            </div>
          </div>
          <RButton variant="gold" onClick={freezeStreak} disabled={freezeUsed}>
            <Sparkles /> تجميد السلسلة (Streak Freeze)
          </RButton>
          <p className="text-xs text-muted-foreground">
            {freezeUsed ? 'استخدمت تجميد السلسلة هذا الأسبوع — سلسلتك بأمان.' : 'متاح مرة واحدة أسبوعياً لحماية سلسلتك.'}
          </p>
          <p className="text-xs text-muted-foreground">
            رصيدك الحالي من النقاط: {points.toLocaleString('ar-EG')} نقطة
          </p>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 p-5">
        <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
          <Trophy className="size-5 text-gold" /> لوحة المتصدرين
        </h3>
        <div className="flex flex-col divide-y divide-border">
          {board.map((s, i) => (
            <div key={s.id} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    i === 0 ? 'bg-gold text-navy' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {i + 1}
                </span>
                <span className="text-sm font-semibold text-navy">
                  {s.hideInLeaderboard ? 'مخفي' : s.name}
                  {s.id === student.id && <span className="ms-2 text-xs text-gold">(أنت)</span>}
                </span>
              </div>
              <span className="text-sm text-muted-foreground">{(s.xp ?? 0).toLocaleString('ar-EG')} XP</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">لا يوجد هبوط للخلف — كل مجتهد في مكانه المناسب.</p>
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
          <Gift className="size-5 text-gold" /> متجر المكافآت
        </h3>
        {rewards.length === 0 ? (
          <p className="text-sm text-muted-foreground">لم تُضف مكافآت بعد — عُد قريباً.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {rewards.map((reward) => (
              <div key={reward.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-navy">
                    <Star className="size-4 text-gold" /> {reward.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{reward.description ?? 'مكافأة رائعة'}</span>
                  <span className="mt-1 flex items-center gap-1 text-xs font-bold text-gold">
                    <Coins className="size-3.5" /> {reward.cost.toLocaleString('ar-EG')} نقطة
                  </span>
                </div>
                <RButton variant="emerald" size="sm" onClick={() => redeem(reward)}>
                  استبدال
                </RButton>
              </div>
            ))}
          </div>
        )}
      </Card>
    </FadeUp>
  )
}
