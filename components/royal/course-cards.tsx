'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BadgeCheck,
  BookOpen,
  Clock,
  FileText,
  GraduationCap,
  Lock,
  Play,
  Search,
  Sparkles,
  Users,
  Video,
} from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { enrollmentFor, fmtMoney, gradeLevels, isEnrollmentActive } from '@/lib/platform'
import type { CourseCardItem } from '@/lib/types'
import { cn } from '@/lib/utils'
import { SubscribeModal } from './subscribe-modal'
import { Card, EmptyState, Modal, Pill, RButton, RInput, RSelect, SectionHeading } from './ui'

const DEFAULT_COVER =
  'https://core-normal.trae.ai/api/ide/v1/text_to_image?prompt=royal%20academy%20classroom%20gold%20navy%20elegant%20mathematics%20chalkboard%20cinematic&image_size=landscape_16_9'

const badgeTone = (badge: string): 'gold' | 'emerald' | 'crimson' | 'navy' | 'muted' => {
  if (badge.includes('مبيع')) return 'crimson'
  if (badge.includes('جديد')) return 'emerald'
  if (badge.includes('مجاني')) return 'emerald'
  if (badge.includes('محدود')) return 'gold'
  if (badge.includes('قريب')) return 'navy'
  return 'gold'
}

export function CourseCards({
  studentId = null,
  onRequireLogin,
  showHeading = true,
}: {
  studentId?: string | null
  onRequireLogin?: () => void
  showHeading?: boolean
}) {
  const { data } = usePlatform()
  const [grade, setGrade] = useState('')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const [details, setDetails] = useState<CourseCardItem | null>(null)
  const [subscribe, setSubscribe] = useState<CourseCardItem | null>(null)

  const cards = useMemo(
    () => [...(data.courseCards ?? [])].filter((c) => c.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [data.courseCards],
  )

  const categories = useMemo(() => Array.from(new Set(cards.map((c) => c.category).filter(Boolean))) as string[], [cards])
  const levels = gradeLevels(data)

  const filtered = cards.filter((c) => {
    if (grade && c.gradeId !== grade) return false
    if (category && c.category !== category) return false
    if (query && !c.title.includes(query.trim())) return false
    if (mineOnly) {
      if (!studentId) return false
      const e = enrollmentFor(data, studentId, c.id)
      if (!e) return false
    }
    return true
  })

  const grouped = useMemo(() => {
    const byCat = new Map<string, CourseCardItem[]>()
    filtered.forEach((c) => {
      const key = c.category ?? 'كورسات'
      byCat.set(key, [...(byCat.get(key) ?? []), c])
    })
    return Array.from(byCat.entries())
  }, [filtered])

  return (
    <section className="flex flex-col gap-5">
      {showHeading && (
        <SectionHeading
          title="الكورسات والباقات"
          subtitle="اختر كورسك وابدأ رحلتك الملكية — كل بطاقة قابلة للاشتراك مباشرة"
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <RSelect value={grade} onChange={(e) => setGrade(e.target.value)} className="h-9 w-auto min-w-40">
          <option value="">كل الصفوف</option>
          {levels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </RSelect>
        <RSelect value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-auto min-w-36">
          <option value="">كل الفئات</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </RSelect>
        <div className="relative flex-1 min-w-44">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
          <RInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالاسم" className="h-9 ps-9" />
        </div>
        {studentId && (
          <button
            type="button"
            onClick={() => setMineOnly((m) => !m)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition',
              mineOnly ? 'border-gold bg-gold/15 text-navy' : 'border-border text-muted-foreground hover:border-gold/50',
            )}
          >
            <BadgeCheck className="size-4" /> كورساتي فقط
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState text="لا توجد كورسات مطابقة للفلاتر الحالية." />
      ) : (
        grouped.map(([cat, items]) => (
          <div key={cat} className="flex flex-col gap-4">
            <h3 className="font-serif text-xl font-bold text-navy">{cat}</h3>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((card, i) => (
                <CourseCard
                  key={card.id}
                  card={card}
                  index={i}
                  studentId={studentId}
                  onDetails={() => setDetails(card)}
                  onSubscribe={() => setSubscribe(card)}
                  onRequireLogin={onRequireLogin}
                />
              ))}
            </div>
          </div>
        ))
      )}

      <SubscribeModal card={subscribe} studentId={studentId} onClose={() => setSubscribe(null)} />
      <DetailsModal
        card={details}
        studentId={studentId}
        onClose={() => setDetails(null)}
        onSubscribe={(c) => {
          setDetails(null)
          setSubscribe(c)
        }}
        onRequireLogin={onRequireLogin}
      />
    </section>
  )
}

function CourseCard({
  card,
  index,
  studentId,
  onDetails,
  onSubscribe,
  onRequireLogin,
}: {
  card: CourseCardItem
  index: number
  studentId: string | null
  onDetails: () => void
  onSubscribe: () => void
  onRequireLogin?: () => void
}) {
  const { data } = usePlatform()
  const enrollment = studentId ? enrollmentFor(data, studentId, card.id) : null
  const active = isEnrollmentActive(enrollment)
  const lessonCount = card.linkedLessonIds?.length ?? 0
  const sessionCount = card.linkedSessionIds?.length ?? 0
  const assignmentCount = data.assignments.filter((a) => card.linkedLessonIds?.includes(a.lessonId ?? '')).length
  const gradeName = data.gradeLevels?.find((g) => g.id === card.gradeId)?.name
  const now = Date.now()
  const opensAt = card.opensAt ? new Date(card.opensAt).getTime() : null
  const closesAt = card.closesAt ? new Date(card.closesAt).getTime() : null
  const closed = (closesAt && now > closesAt) || (opensAt && now < opensAt)
  const pending = enrollment?.status === 'pending'
  const expired = enrollment?.status === 'expired' || (enrollment?.status === 'active' && !active)

  let cta = 'اشترك الآن'
  let disabled = false
  if (!studentId) cta = 'الاشتراك في الدورة'
  else if (pending) {
    cta = 'قيد المراجعة'
    disabled = true
  } else if (closed) {
    cta = 'مغلق'
    disabled = true
  } else if (active) cta = 'ادخل الكورس'
  else if (expired) cta = 'جدد اشتراكك'

  function primary() {
    if (closed) return
    if (!studentId) {
      onRequireLogin?.()
      return
    }
    if (pending) return
    onSubscribe()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.07 }}
      whileHover={{ y: -6 }}
    >
      <Card lift className="flex h-full flex-col overflow-hidden">
        <div className="relative aspect-video w-full overflow-hidden bg-navy">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.coverImage || DEFAULT_COVER} alt="" loading="lazy" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-transparent" aria-hidden />
          <div className="absolute inset-x-2 top-2 flex flex-wrap items-center gap-1.5">
            {gradeName && <Pill tone="gold" className="bg-gold text-navy">{gradeName}</Pill>}
            {(card.badges ?? []).map((b) => (
              <Pill key={b} tone={badgeTone(b)}>
                {b}
              </Pill>
            ))}
          </div>
          {(closed || pending) && (
            <div className="absolute inset-0 flex items-center justify-center bg-navy/70 backdrop-blur-sm">
              <Lock className="size-8 text-gold" />
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-serif text-lg font-bold leading-snug text-navy">{card.title}</h3>
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-navy text-[10px] font-bold text-gold">
                {card.teacherAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.teacherAvatar} alt="" className="size-full object-cover" />
                ) : (
                  <GraduationCap className="size-3.5" />
                )}
              </span>
              <span className="text-xs text-muted-foreground">{card.teacherName ?? data.settings.teacherName}</span>
            </div>
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{card.description}</p>
          </div>

          <ul className="grid grid-cols-2 gap-1.5 text-xs text-muted-foreground">
            <QuickInfo icon={<BookOpen />} label={`${lessonCount} درس`} />
            <QuickInfo icon={<Video />} label={`${sessionCount} حصة`} />
            <QuickInfo icon={<FileText />} label={`${assignmentCount} واجب`} />
            <QuickInfo icon={<Clock />} label={card.durationDays ? `${card.durationDays} يوم` : 'مرن'} />
          </ul>

          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <div>
              {card.price === 0 ? (
                <span className="font-serif text-xl font-bold text-emerald">مجاني</span>
              ) : (
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-xl font-bold text-navy">{fmtMoney(card.price ?? 0, card.currency)}</span>
                  {card.oldPrice ? (
                    <span className="text-xs text-muted-foreground line-through">{fmtMoney(card.oldPrice, card.currency)}</span>
                  ) : null}
                </div>
              )}
            </div>
            <RButton variant="ghost" size="sm" onClick={onDetails}>
              تفاصيل
            </RButton>
          </div>

          {active && (
            <div className="flex flex-col gap-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gold" style={{ width: `${enrollment?.progress ?? 0}%` }} />
              </div>
              <p className="text-[11px] text-muted-foreground">أنجزت {enrollment?.progress ?? 0}٪ من الكورس</p>
            </div>
          )}
          {expired && enrollment?.expiresAt && (
            <p className="text-[11px] text-crimson">انتهى في {new Date(enrollment.expiresAt).toLocaleDateString('ar-EG')}</p>
          )}

          <RButton variant={active ? 'navy' : 'gold'} size="md" className="w-full" onClick={primary} disabled={disabled}>
            {closed ? <Lock /> : active ? <Play /> : pending ? <Clock /> : <Sparkles />}
            {cta}
          </RButton>
        </div>
      </Card>
    </motion.div>
  )
}

function QuickInfo({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <li className="flex items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:text-gold">
      {icon}
      {label}
    </li>
  )
}

function DetailsModal({
  card,
  studentId,
  onClose,
  onSubscribe,
  onRequireLogin,
}: {
  card: CourseCardItem | null
  studentId: string | null
  onClose: () => void
  onSubscribe: (c: CourseCardItem) => void
  onRequireLogin?: () => void
}) {
  const { data } = usePlatform()
  const [openLesson, setOpenLesson] = useState<string | null>(null)
  if (!card) return null
  const enrollment = studentId ? enrollmentFor(data, studentId, card.id) : null
  const active = isEnrollmentActive(enrollment)
  const lessons = card.linkedLessonIds?.length
    ? data.courses.flatMap((c) => c.lessons).filter((l) => card.linkedLessonIds?.includes(l.id))
    : []

  return (
    <Modal open={!!card} onClose={onClose} title={card.title} size="lg">
      <div className="flex flex-col gap-4">
        {card.previewVideoUrl && (
          <div className="aspect-video overflow-hidden rounded-xl border border-gold/30 bg-navy">
            <video src={card.previewVideoUrl} controls className="size-full" />
          </div>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">{card.description}</p>

        <div className="flex flex-wrap gap-2">
          {card.durationDays ? <Pill tone="muted">مدة الاشتراك: {card.durationDays} يوم</Pill> : null}
          <Pill tone="muted">{card.mode === 'strict' ? 'فتح إلزامي' : 'فتح مرن'}</Pill>
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-bold text-navy">محتوى الكورس</h4>
          {lessons.length === 0 ? (
            <EmptyState text="سيُعلن محتوى الكورس قريباً." />
          ) : (
            lessons.map((l) => (
              <div key={l.id} className="rounded-xl border border-border">
                <button
                  type="button"
                  onClick={() => setOpenLesson((cur) => (cur === l.id ? null : l.id))}
                  className="flex w-full items-center justify-between gap-2 p-3 text-start"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                    {active ? <Play className="size-4 text-gold" /> : <Lock className="size-4 text-muted-foreground" />}
                    {l.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{l.duration}</span>
                </button>
                {openLesson === l.id && (
                  <div className="border-t border-border p-3 text-sm text-muted-foreground">
                    {active ? l.description ?? 'لا يوجد وصف.' : 'هذا الدرس متاح للمشتركين فقط.'}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <p className="rounded-xl bg-ivory p-3 text-xs text-muted-foreground">
          شروط الاشتراك: الدفع عبر فودافون كاش أو إنستا باي مع رفع سكرين شوت التحويل، ويُفتح الكورس بعد موافقة الإدارة.
        </p>

        <RButton
          variant="gold"
          size="lg"
          onClick={() => (studentId ? onSubscribe(card) : onRequireLogin?.())}
          disabled={active}
        >
          {active ? 'أنت مشترك بالفعل' : studentId ? 'اشترك الآن' : 'الاشتراك في الدورة'}
        </RButton>
      </div>
    </Modal>
  )
}
