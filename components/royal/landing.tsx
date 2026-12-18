'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'
import { BellRing, Clapperboard, Crown, QrCode, ShieldCheck, Wallet } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { LoginPanel } from './login-panel'
import { AnimatedNumber, Card } from './ui'

const features = [
  { icon: QrCode, title: 'حضور ذكي بالـ QR', text: 'مسح بالكاميرا أو الماسح الضوئي أو الكود اليدوي، مع سجل لحظي لكل حصة.' },
  { icon: BellRing, title: 'رادار التنبيهات', text: 'رصد تلقائي للمتأخرين عن السداد والغياب المتكرر مع رسائل واتساب جاهزة.' },
  { icon: Clapperboard, title: 'مسرح الدروس', text: 'مشغّل سينمائي بملاحظات زمنية، تسليم واجبات، واختبارات تفاعلية.' },
  { icon: Wallet, title: 'الدفع الشهري', text: 'بطاقة بنكية، فودافون كاش، فوري، وأكواد خصم حصرية لأعضاء الأكاديمية.' },
]

export function Landing() {
  const { data } = usePlatform()
  const stats = [
    { label: 'طالب ملكي', value: data.students.length },
    { label: 'كورس متميّز', value: data.courses.length },
    { label: 'درس مسجّل', value: data.courses.reduce((n, c) => n + c.lessons.length, 0) },
  ]

  return (
    <main className="min-h-dvh bg-background">
      <section className="royal-aurora relative overflow-hidden">
        <Image
          src="/images/royal-library.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-navy/60 to-navy" aria-hidden />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-6 md:px-8">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl border border-gold/50 bg-gold/10">
                <Crown className="size-5 text-gold" aria-hidden />
              </span>
              <span className="font-serif text-2xl font-bold text-ivory">الأكاديمية الملكية</span>
            </div>
            <span className="gold-shimmer hidden rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-gold sm:inline-flex">
              عضوية VIP
            </span>
          </header>

          <div className="grid items-center gap-10 pb-12 pt-4 lg:grid-cols-[1.1fr_1fr] lg:pb-20 lg:pt-10">
            <div className="flex flex-col gap-6">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-sm font-semibold tracking-[0.3em] text-gold"
              >
                منصة تعليمية بمعايير ملكية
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
              <motion.dl
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3 }}
                className="flex flex-wrap gap-8 pt-2"
              >
                {stats.map((s) => (
                  <div key={s.label} className="flex flex-col gap-1 border-s-2 border-gold/50 ps-4">
                    <dt className="text-xs text-ivory/60">{s.label}</dt>
                    <dd className="font-serif text-4xl font-bold text-gold">
                      <AnimatedNumber value={s.value} />
                    </dd>
                  </div>
                ))}
              </motion.dl>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <LoginPanel />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="mb-10 flex flex-col gap-2 text-center">
          <h2 className="font-serif text-4xl font-bold text-navy text-balance">كل ما تحتاجه أكاديميتك، بلمسة ذهبية</h2>
          <p className="text-muted-foreground">أدوات احترافية مصمّمة للتعليم العربي الحديث</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row md:px-8">
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-gold" /> بياناتك محفوظة على هذا الجهاز
          </p>
          <p>© الأكاديمية الملكية {new Date().getFullYear().toLocaleString('ar-EG', { useGrouping: false })}</p>
        </div>
      </footer>
    </main>
  )
}
