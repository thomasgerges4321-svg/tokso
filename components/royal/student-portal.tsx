'use client'

import { useState } from 'react'
import { BookOpen, Brain, CreditCard, IdCard, PlayCircle, Trophy, Wrench } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, fmtMonth, hasPaidAccess } from '@/lib/platform'
import type { Payment, Student } from '@/lib/types'
import { AiAssistant } from './ai-assistant'
import { CheckoutModal } from './checkout-modal'
import { CourseCards } from './course-cards'
import { FlashcardsSection } from './flashcards'
import { LessonPlayer } from './lesson-player'
import { MasterySection } from './mastery'
import { MistakeBank } from './mistake-bank'
import { MotivationHub } from './motivation'
import { SmartParentReport } from './parent-report'
import { PortalHeader } from './portal-header'
import { StudentDossier, StudentKpis } from './student-dossier'
import { StudentPass } from './student-pass'
import { StudyPlanner } from './study-planner'
import { Card, FadeUp, PayBadge, RButton, SectionHeading, TabBar } from './ui'

type Tab = 'pass' | 'courses' | 'learn' | 'motivation' | 'billing' | 'tools'

export function StudentPortal({ student }: { student: Student }) {
  const { data } = usePlatform()
  const [tab, setTab] = useState<Tab>('pass')
  const [courseId, setCourseId] = useState<string | null>(null)
  const [checkout, setCheckout] = useState<Payment | null>(null)
  const courses = data.courses.filter((c) => student.courseIds.includes(c.id))
  const unlocked = hasPaidAccess(data, student.id)
  const sections = data.sections.filter((s) => s.active)
  const active = courses.find((c) => c.id === courseId) ?? null
  const payments = data.payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.month.localeCompare(a.month))

  return (
    <div className="isolate min-h-dvh bg-background">
      <div aria-hidden className="royal-dust pointer-events-none fixed inset-0 -z-10 opacity-50" />
      <PortalHeader name={student.name} roleLabel={`طالب · ${student.code}`} />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
        {sections.length > 0 && (
          <section aria-label="إعلانات الأكاديمية" className="grid gap-3 md:grid-cols-2">
            {sections.map((s) => (
              <Card key={s.id} className="flex flex-col gap-1.5 border-gold/40 p-5">
                <h2 className="font-serif text-xl font-bold text-navy">{s.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </Card>
            ))}
          </section>
        )}
        <TabBar<Tab>
          value={tab}
          onChange={setTab}
          className="self-start"
          tabs={[
            { id: 'pass', label: 'بطاقتي وبياناتي', icon: <IdCard /> },
            { id: 'courses', label: 'كورساتي', icon: <BookOpen /> },
            { id: 'learn', label: 'الإتقان والمراجعة', icon: <Brain /> },
            { id: 'motivation', label: 'التحفيز والمتجر', icon: <Trophy /> },
            { id: 'billing', label: 'المدفوعات', icon: <CreditCard /> },
            { id: 'tools', label: 'أدواتي', icon: <Wrench /> },
          ]}
        />

        {tab === 'pass' && (
          <>
            <FadeUp>
              <StudentPass student={student} />
            </FadeUp>
            <FadeUp delay={0.1}>
              <StudentKpis student={student} />
            </FadeUp>
            <FadeUp delay={0.2}>
              <StudentDossier student={student} />
            </FadeUp>
          </>
        )}

        {tab === 'courses' && (
          <FadeUp className="flex flex-col gap-6">
            {active ? (
              <>
                <SectionHeading
                  title={active.title}
                  subtitle={active.description}
                  action={
                    <RButton variant="outline" onClick={() => setCourseId(null)}>
                      العودة للكورسات
                    </RButton>
                  }
                />
                <LessonPlayer
                  course={active}
                  studentId={student.id}
                  unlocked={unlocked}
                  onPay={() => setTab('billing')}
                />
              </>
            ) : (
              <>
                <SectionHeading title="كورساتي" subtitle="اختر كورساً لدخول مسرح الدروس" />
                {courses.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {courses.map((c) => (
                      <Card key={c.id} lift className="flex flex-col gap-3 p-6">
                        <p className="text-xs font-semibold text-gold">{c.level}</p>
                        <h3 className="font-serif text-2xl font-bold text-navy">{c.title}</h3>
                        <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-xs text-muted-foreground">
                            {c.lessons.length.toLocaleString('ar-EG')} دروس · {c.instructor}
                          </span>
                          <RButton variant="gold" size="sm" onClick={() => setCourseId(c.id)}>
                            <PlayCircle /> ابدأ
                          </RButton>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : null}
                <CourseCards studentId={student.id} showHeading />
              </>
            )}
          </FadeUp>
        )}

        {tab === 'learn' && (
          <FadeUp className="flex flex-col gap-6">
            <MasterySection studentId={student.id} />
            <FlashcardsSection studentId={student.id} />
            <MistakeBank studentId={student.id} />
          </FadeUp>
        )}

        {tab === 'motivation' && (
          <FadeUp>
            <MotivationHub student={student} />
          </FadeUp>
        )}

        {tab === 'billing' && (
          <FadeUp className="flex flex-col gap-4">
            <SectionHeading
              title="الاشتراكات الشهرية"
              subtitle="ادفع اشتراكك بأمان عبر فودافون كاش أو إنستا باي، ثم يفتح الاشتراك فور موافقة الإدارة"
            />
            <div className="grid gap-3 md:grid-cols-2">
              {payments.map((p) => (
                <Card key={p.id} lift className="flex items-center justify-between gap-4 p-5">
                  <div className="flex flex-col gap-1">
                    <p className="font-serif text-xl font-bold text-navy">{fmtMonth(p.month)}</p>
                    <p className="text-sm text-muted-foreground">{fmtMoney(p.amount)}</p>
                  </div>
                  {p.status === 'paid' ? (
                    <PayBadge status="paid" />
                  ) : (
                    <RButton variant="gold" onClick={() => setCheckout(p)}>
                      ادفع الآن
                    </RButton>
                  )}
                </Card>
              ))}
            </div>
          </FadeUp>
        )}

        {tab === 'tools' && (
          <FadeUp className="flex flex-col gap-6">
            <StudyPlanner studentId={student.id} />
            <SmartParentReport studentId={student.id} />
            <AiAssistant studentId={student.id} />
          </FadeUp>
        )}
      </main>
      <CheckoutModal payment={checkout} onClose={() => setCheckout(null)} />
    </div>
  )
}
