'use client'

import Image from 'next/image'
import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Award,
  BellRing,
  BookOpen,
  ChevronDown,
  Clapperboard,
  Crown,
  Globe,
  GraduationCap,
  Home,
  ListChecks,
  MessageCircle,
  Moon,
  Play,
  QrCode,
  Send,
  Share2,
  Sparkles,
  Star,
  Sun,
  Users,
  Video,
  Wallet,
} from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, waLink } from '@/lib/platform'
import { cn } from '@/lib/utils'
import { CourseCards } from './course-cards'
import { LoginPanel } from './login-panel'
import { AnimatedNumber, Card, Pill, RButton, SectionHeading } from './ui'

const features = [
  { icon: QrCode, title: 'حضور ذكي بالـ QR', text: 'مسح بالكاميرا أو الماسح أو الكود اليدوي، مع سجل لحظي لكل حصة.' },
  { icon: BellRing, title: 'رادار التنبيهات', text: 'رصد تلقائي للمتأخرين عن السداد والغياب المتكرر مع رسائل واتساب جاهزة.' },
  { icon: Clapperboard, title: 'مسرح الدروس', text: 'مشغّل سينمائي بملاحظات زمنية، تسليم واجبات، واختبارات تفاعلية.' },
  { icon: Wallet, title: 'دفع آمن', text: 'فودافون كاش وإنستا باي مع مراجعة الإدارة، وأكواد تفعيل وكوبونات حصرية.' },
]

function Ticker() {
  const { data } = usePlatform()
  const items = (data.ticker ?? []).filter((t) => t.active)
  if (!data.settings.tickerEnabled || items.length === 0) return null
  const text = items.map((t) => t.text).join('   •   ')
  return (
    <div
      className="overflow-hidden border-b border-gold/30 bg-navy py-2 text-sm font-semibold text-gold"
      style={{ ['--ticker-speed' as string]: `${data.settings.tickerSpeed ?? 22}s` }}
    >
      <div className="animate-ticker whitespace-nowrap">
        <span className="px-4">{text}</span>
        <span className="px-4" aria-hidden>
          {text}
        </span>
      </div>
    </div>
  )
}

export function Landing() {
  const { data, mode, toggleMode } = usePlatform()
  const loginRef = useRef<HTMLDivElement>(null)
  const s = data.settings
  const sections = useMemo(
    () => [...(data.landingSections ?? [])].filter((x) => x.visible).sort((a, b) => a.order - b.order),
    [data.landingSections],
  )
  const enabled = (id: string) => sections.some((x) => x.id === id) && s.features?.[id] !== false

  const stats = [
    { label: 'طالب ملكي', value: data.students.length + 240 },
    { label: 'كورس متميّز', value: data.courses.length + 8 },
    { label: 'درس مسجّل', value: data.courses.reduce((n, c) => n + c.lessons.length, 0) + 120 },
    { label: 'نسبة النجاح', value: 98, suffix: '٪' },
  ]

  const honor = useMemo(
    () => [...data.students].sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0)).slice(0, 5),
    [data.students],
  )

  function scrollToLogin() {
    loginRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const bgStyle = s.backgroundImage
    ? {
        backgroundImage: `url(${s.backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        filter: s.backgroundBlur ? `blur(${s.backgroundBlur}px)` : undefined,
      }
    : undefined

  return (
    <main className="min-h-dvh bg-background pb-20 md:pb-0">
      {enabled('ticker') && <Ticker />}

      {enabled('hero') && (
        <section className="royal-aurora relative overflow-hidden">
          {bgStyle ? (
            <div className="absolute inset-0" style={bgStyle} aria-hidden />
          ) : (
            <Image src="/images/royal-library.png" alt="" fill priority sizes="100vw" className="object-cover opacity-25 mix-blend-luminosity" />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-b from-navy/70 via-navy/60 to-navy"
            style={{ opacity: s.backgroundOverlay ?? 1 }}
            aria-hidden
          />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-6 md:px-8">
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex size-10 items-center justify-center rounded-xl border border-gold/50 bg-gold/10">
                  {s.brandIcon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.brandIcon} alt="" className="size-full rounded-xl object-cover" />
                  ) : (
                    <Crown className="size-5 text-gold" aria-hidden />
                  )}
                </span>
                <span className="font-serif text-2xl font-bold text-ivory">{s.platformName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="gold-shimmer hidden rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-gold sm:inline-flex">
                  {s.englishTagline ?? 'Royal Academy'}
                </span>
                <button
                  type="button"
                  onClick={toggleMode}
                  aria-label="تبديل الوضع الليلي"
                  className="flex size-9 items-center justify-center rounded-lg border border-ivory/20 text-ivory/80 hover:bg-ivory/10"
                >
                  {mode === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </button>
              </div>
            </header>

            <div className="grid items-center gap-10 pb-12 pt-4 lg:grid-cols-[1.1fr_1fr] lg:pb-20 lg:pt-10">
              <div className="flex flex-col gap-6">
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="text-sm font-semibold tracking-[0.3em] text-gold"
                >
                  {s.subtitle}
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="font-serif text-5xl font-bold leading-tight text-ivory text-balance md:text-6xl lg:text-7xl"
                >
                  حيث يُصنع <span className="text-gold">التفوّق</span> بعناية الملوك
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  className="max-w-xl text-lg leading-relaxed text-ivory/70 text-pretty"
                >
                  منظومة متكاملة تجمع الطالب وولي الأمر والإدارة: بطاقة QR ملكية، حضور لحظي، درجات وواجبات، ومدفوعات
                  شهرية — كل ذلك في تجربة راقية واحدة.
                </motion.p>
                <div className="flex flex-wrap gap-3">
                  <RButton variant="gold" size="lg" onClick={scrollToLogin}>
                    <Sparkles /> ابدأ الآن
                  </RButton>
                  <RButton variant="ivory" size="lg" onClick={scrollToLogin}>
                    <Play /> الحصة التجريبية
                  </RButton>
                </div>
              </div>
              <motion.div
                ref={loginRef}
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <LoginPanel />
              </motion.div>
            </div>
          </div>
        </section>
      )}

      {enabled('counters') && (
        <section className="border-y border-border bg-card">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-10 md:grid-cols-4 md:px-8">
            {stats.map((st, i) => (
              <motion.div
                key={st.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span className="font-serif text-4xl font-bold text-gold md:text-5xl">
                  <AnimatedNumber value={st.value} suffix={st.suffix} />
                </span>
                <span className="text-sm text-muted-foreground">{st.label}</span>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {enabled('courseCards') && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
          <CourseCards onRequireLogin={scrollToLogin} />
        </section>
      )}

      {enabled('preview') && <PreviewSection />}

      {enabled('diagnostic') && <DiagnosticSection onStart={scrollToLogin} />}

      {enabled('packages') && <PackagesSection />}

      {enabled('steps') && <StepsSection />}

      {enabled('schedule') && <ScheduleSection />}

      {enabled('honor') && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
          <SectionHeading title="لوحة الشرف" subtitle="أبطال الأكاديمية هذا الشهر — احتفال بالتميّز" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {honor.map((st, i) => (
              <motion.div
                key={st.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.07 }}
              >
                <Card lift className="flex flex-col items-center gap-2 p-5 text-center">
                  <span className="flex size-12 items-center justify-center rounded-full bg-navy font-serif text-xl font-bold text-gold">
                    {i + 1}
                  </span>
                  <p className="font-semibold text-navy">{st.name}</p>
                  <Pill tone="gold">{st.xp ?? 0} XP</Pill>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {enabled('testimonials') && <TestimonialsSection />}

      {enabled('faq') && <FaqSection />}

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <SectionHeading title="كل ما تحتاجه أكاديميتك، بلمسة ذهبية" subtitle="أدوات احترافية مصمّمة للتعليم العربي الحديث" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
            >
              <Card lift className="flex h-full flex-col gap-3 p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-navy">
                  <f.icon className="size-5 text-gold" aria-hidden />
                </span>
                <h3 className="font-serif text-xl font-bold text-navy">{f.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {enabled('whatsapp') && <FloatingWhatsapp />}

      <footer className="border-t border-border bg-navy text-ivory">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3 md:px-8">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <Crown className="size-6 text-gold" />
              <span className="font-serif text-xl font-bold">{s.platformName}</span>
            </div>
            <p className="text-sm text-ivory/60">منصة تعليمية عربية بمعايير ملكية — تعلّم، تابع، وتفوّق.</p>
          </div>
          <div className="flex flex-col gap-3">
            <h4 className="font-serif text-lg font-bold text-gold">روابط سريعة</h4>
            {(data.customLinks ?? []).filter((l) => l.active).map((l) => (
              <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="text-sm text-ivory/70 hover:text-gold">
                {l.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <h4 className="font-serif text-lg font-bold text-gold">تابعنا</h4>
            <div className="flex gap-3">
              <a href="#" aria-label="فيسبوك" className="flex size-9 items-center justify-center rounded-lg border border-ivory/20 hover:bg-ivory/10"><Share2 className="size-4" /></a>
              <a href="#" aria-label="يوتيوب" className="flex size-9 items-center justify-center rounded-lg border border-ivory/20 hover:bg-ivory/10"><Video className="size-4" /></a>
              <a href="#" aria-label="الموقع" className="flex size-9 items-center justify-center rounded-lg border border-ivory/20 hover:bg-ivory/10"><Globe className="size-4" /></a>
              <a href="#" aria-label="تليجرام" className="flex size-9 items-center justify-center rounded-lg border border-ivory/20 hover:bg-ivory/10"><Send className="size-4" /></a>
            </div>
          </div>
        </div>
        <div className="border-t border-ivory/10 py-4 text-center text-xs text-ivory/50">
          © {s.platformName} {new Date().getFullYear().toLocaleString('ar-EG', { useGrouping: false })} — جميع الحقوق محفوظة
        </div>
      </footer>

      {enabled('bottomNav') && <BottomNav onLogin={scrollToLogin} />}
    </main>
  )
}

function PreviewSection() {
  const { data } = usePlatform()
  const course = data.courses[0]
  const lesson = course?.lessons[0]
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
      <SectionHeading title="جرّب قبل ما تشترك" subtitle="حصة تجريبية مجانية بالكامل من داخل مسرح الدروس" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-gold/30 bg-navy shadow-2xl">
          {lesson ? (
            <video src={lesson.videoUrl} controls poster="" className="aspect-video w-full" />
          ) : (
            <div className="flex aspect-video items-center justify-center text-ivory/60">لا توجد حصة تجريبية</div>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="font-serif text-2xl font-bold text-navy">{lesson?.title ?? 'الحصة التجريبية'}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{lesson?.description ?? 'تعرف على أسلوب الشرح والمنصة.'}</p>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><BookOpen className="size-4 text-gold" /> ملخصات أفكار وملازم PDF</li>
            <li className="flex items-center gap-2"><ListChecks className="size-4 text-gold" /> اختبار تفاعلي فوري بعد الحصة</li>
            <li className="flex items-center gap-2"><Users className="size-4 text-gold" /> متابعة لحظية لأولياء الأمور</li>
          </ul>
          <RButton variant="gold" size="lg" className="self-start">شاهد الحصة كاملة</RButton>
        </div>
      </div>
    </section>
  )
}

function DiagnosticSection({ onStart }: { onStart: () => void }) {
  const { data } = usePlatform()
  const questions = data.diagnosticQuestions ?? []
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [done, setDone] = useState(false)
  if (questions.length === 0) return null
  const maxScore = questions.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o.score)), 0)
  const total = questions.reduce((sum, q) => sum + (answers[q.id] ?? 0), 0)
  const pct = Math.round((total / maxScore) * 100)
  const verdict = pct >= 80 ? 'مستوى متقدّم — جاهز للتحديات الكبرى' : pct >= 50 ? 'مستوى متوسّط — نبني معك تدريجياً' : 'نبدأ من التأسيس خطوة بخطوة'

  return (
    <section className="bg-card py-16">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <SectionHeading title="اختبار تحديد المستوى" subtitle="أجب على أسئلة سريعة لنقترح لك المسار الأنسب" />
        <Card className="mt-6 flex flex-col gap-5 p-6">
          {questions.map((q) => (
            <div key={q.id} className="flex flex-col gap-2">
              <p className="font-semibold text-navy">{q.question}</p>
              <div className="flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.score }))}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm transition',
                      answers[q.id] === o.score ? 'border-gold bg-gold/15 font-bold text-navy' : 'border-border text-muted-foreground hover:border-gold/50',
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <RButton variant="gold" size="lg" onClick={() => setDone(true)} disabled={Object.keys(answers).length < questions.length}>
            اعرض نتيجتي
          </RButton>
          {done && (
            <div className="rounded-xl border border-gold/40 bg-gold/5 p-4 text-center">
              <p className="font-serif text-3xl font-bold text-navy">{pct}٪</p>
              <p className="text-sm text-muted-foreground">{verdict}</p>
              <RButton variant="navy" className="mt-3" onClick={onStart}>انشئ حسابك وابدأ</RButton>
            </div>
          )}
        </Card>
      </div>
    </section>
  )
}

function PackagesSection() {
  const { data } = usePlatform()
  const packages = (data.packages ?? []).filter((p) => p.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  if (packages.length === 0) return null
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
      <SectionHeading title="الباكيدجات والعروض" subtitle="اختر الباقة التي تناسب هدفك" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {packages.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.07 }}
          >
            <Card lift className="flex h-full flex-col gap-3 p-6">
              <div className="flex flex-wrap gap-1.5">
                {(p.badges ?? []).map((b) => (
                  <Pill key={b} tone="gold">{b}</Pill>
                ))}
              </div>
              <h3 className="font-serif text-xl font-bold text-navy">{p.title}</h3>
              <p className="flex-1 text-sm text-muted-foreground">{p.description}</p>
              <div className="flex items-baseline gap-2">
                {p.price === 0 ? (
                  <span className="font-serif text-2xl font-bold text-emerald">مجاني</span>
                ) : (
                  <>
                    <span className="font-serif text-2xl font-bold text-navy">{fmtMoney(p.price, p.currency)}</span>
                    {p.oldPrice ? <span className="text-sm text-muted-foreground line-through">{fmtMoney(p.oldPrice, p.currency)}</span> : null}
                  </>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function StepsSection() {
  const steps = [
    { icon: Users, title: 'أنشئ حسابك', text: 'سجّل بياناتك وسيصدر كودك وكارتك الملكي فوراً.' },
    { icon: Wallet, title: 'اختر واشترك', text: 'احجز كورسك وادفع عبر فودافون كاش أو إنستا باي.' },
    { icon: Award, title: 'تعلّم وتفوّق', text: 'شاهد الدروس، حل الاختبارات، وتابع تقدمك لحظة بلحظة.' },
  ]
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
      <SectionHeading title="كيف تبدأ في 3 خطوات" subtitle="انطلاقتك نحو التفوّق لا تستغرق أكثر من دقيقتين" />
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {steps.map((st, i) => (
          <motion.div
            key={st.title}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
          >
            <Card className="relative flex h-full flex-col gap-3 p-6">
              <span className="absolute end-4 top-4 font-serif text-5xl font-bold text-gold/20">{i + 1}</span>
              <span className="flex size-12 items-center justify-center rounded-xl bg-navy">
                <st.icon className="size-6 text-gold" />
              </span>
              <h3 className="font-serif text-xl font-bold text-navy">{st.title}</h3>
              <p className="text-sm text-muted-foreground">{st.text}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function ScheduleSection() {
  const { data } = usePlatform()
  const groups = data.classGroups ?? []
  return (
    <section className="bg-card py-16">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading title="الجدول الأسبوعي" subtitle="مواعيد المجموعات المتاحة" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const gradeName = data.gradeLevels?.find((x) => x.id === g.gradeId)?.name
            return (
              <Card key={g.id} className="flex flex-col gap-2 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-navy">{g.name}</h3>
                  {gradeName && <Pill tone="muted">{gradeName}</Pill>}
                </div>
                <p className="text-sm text-muted-foreground">{g.day} — {g.time}</p>
                <p className="text-xs text-muted-foreground">المدرّس: {g.teacherName} · السعة: {g.capacity}</p>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function TestimonialsSection() {
  const { data } = usePlatform()
  const list = (data.testimonials ?? []).filter((t) => t.active !== false)
  if (list.length === 0) return null
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
      <SectionHeading title="آراء الطلاب وأولياء الأمور" subtitle="قصص نجاح حقيقية من داخل الأكاديمية" />
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {list.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
          >
            <Card className="flex h-full flex-col gap-3 p-6">
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className={cn('size-4', idx < t.rating ? 'fill-gold text-gold' : 'text-muted')} />
                ))}
              </div>
              <p className="flex-1 text-sm leading-relaxed text-muted-foreground">"{t.text}"</p>
              <div>
                <p className="font-semibold text-navy">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function FaqSection() {
  const { data } = usePlatform()
  const faqs = (data.faqs ?? []).filter((f) => f.active !== false)
  const [open, setOpen] = useState<string | null>(null)
  if (faqs.length === 0) return null
  return (
    <section className="bg-card py-16">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <SectionHeading title="الأسئلة الشائعة" subtitle="إجابات سريعة لأكثر ما يهم الطلاب وأولياء الأمور" />
        <div className="mt-6 flex flex-col gap-3">
          {faqs.map((f) => (
            <Card key={f.id} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setOpen((cur) => (cur === f.id ? null : f.id))}
                className="flex w-full items-center justify-between gap-3 p-4 text-start"
              >
                <span className="font-semibold text-navy">{f.question}</span>
                <ChevronDown className={cn('size-5 text-gold transition', open === f.id && 'rotate-180')} />
              </button>
              {open === f.id && <p className="border-t border-border p-4 text-sm leading-relaxed text-muted-foreground">{f.answer}</p>}
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

function FloatingWhatsapp() {
  const { data } = usePlatform()
  const number = data.settings.payments?.whatsappSupport ?? ''
  return (
    <a
      href={waLink(number, 'مرحباً، أرغب في الاستفسار عن كورسات الأكاديمية الملكية')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل واتساب"
      className="fixed bottom-24 end-5 z-40 flex size-14 items-center justify-center rounded-full bg-emerald text-ivory shadow-2xl transition hover:scale-105 md:bottom-6"
    >
      <MessageCircle className="size-6" />
    </a>
  )
}

function BottomNav({ onLogin }: { onLogin: () => void }) {
  const items = [
    { icon: Home, label: 'الرئيسية', onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { icon: GraduationCap, label: 'الكورسات', onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { icon: MessageCircle, label: 'تواصل', onClick: onLogin },
    { icon: Users, label: 'دخول', onClick: onLogin },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-card/95 py-2 backdrop-blur md:hidden">
      {items.map((it) => (
        <button key={it.label} type="button" onClick={it.onClick} className="flex flex-col items-center gap-0.5 text-[11px] text-muted-foreground">
          <it.icon className="size-5 text-gold" />
          {it.label}
        </button>
      ))}
    </nav>
  )
}
