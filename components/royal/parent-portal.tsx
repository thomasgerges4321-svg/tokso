'use client'

import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, fmtMonth, waLink } from '@/lib/platform'
import type { Parent, Payment } from '@/lib/types'
import { cn } from '@/lib/utils'
import { CheckoutModal } from './checkout-modal'
import { PortalHeader } from './portal-header'
import { StudentDossier, StudentKpis } from './student-dossier'
import { Card, EmptyState, FadeUp, PayBadge, RButton, RLinkButton, SectionHeading } from './ui'

const ACADEMY_WHATSAPP = '201000000000'

export function ParentPortal({ parent }: { parent: Parent }) {
  const { data } = usePlatform()
  const children = data.students.filter((s) => s.parentId === parent.id)
  const [selectedId, setSelectedId] = useState(children[0]?.id ?? '')
  const [checkout, setCheckout] = useState<Payment | null>(null)
  const student = children.find((c) => c.id === selectedId) ?? children[0]

  const pending = student
    ? data.payments.filter((p) => p.studentId === student.id && p.status === 'overdue')
    : []

  return (
    <div className="isolate min-h-dvh bg-background">
      <div aria-hidden className="royal-dust pointer-events-none fixed inset-0 -z-10 opacity-50" />
      <PortalHeader name={parent.name} roleLabel="بوابة ولي الأمر" />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
        <FadeUp>
          <SectionHeading
            title={`مرحباً، ${parent.name}`}
            subtitle="متابعة لحظية لمستوى أبنائكم الدراسي وحضورهم ومدفوعاتهم"
            action={
              student && (
                <RLinkButton
                    variant="emerald"
                    href={waLink(ACADEMY_WHATSAPP, `السلام عليكم، أنا ${parent.name} ولي أمر الطالب ${student.name} (${student.code}).`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle /> تواصل مع الإدارة
                </RLinkButton>
              )
            }
          />
        </FadeUp>

        {children.length === 0 || !student ? (
          <EmptyState text="لا يوجد طلاب مرتبطون بحسابك حالياً. يُرجى التواصل مع الإدارة." />
        ) : (
          <>
            {children.length > 1 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="اختيار الابن">
                {children.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    aria-pressed={c.id === student.id}
                    className={cn(
                      'rounded-full border px-4 py-1.5 text-sm font-semibold transition',
                      c.id === student.id ? 'border-navy bg-navy text-gold' : 'border-border bg-card text-navy hover:border-gold',
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            {pending.length > 0 && (
              <FadeUp>
                <Card className="flex flex-col gap-3 border-crimson/30 bg-crimson/5 p-5">
                  <p className="font-serif text-lg font-bold text-crimson">فواتير مستحقة السداد</p>
                  {pending.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PayBadge status="overdue" />
                        <span className="text-sm text-navy">
                          {fmtMonth(p.month)} — {fmtMoney(p.amount)}
                        </span>
                      </div>
                      <RButton variant="gold" size="sm" onClick={() => setCheckout(p)}>
                        سداد الآن
                      </RButton>
                    </div>
                  ))}
                </Card>
              </FadeUp>
            )}

            <FadeUp delay={0.1}>
              <StudentKpis student={student} />
            </FadeUp>
            <FadeUp delay={0.2}>
              <StudentDossier student={student} />
            </FadeUp>
          </>
        )}
      </main>
      <CheckoutModal payment={checkout} onClose={() => setCheckout(null)} />
    </div>
  )
}
