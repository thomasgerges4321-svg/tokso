'use client'

import { useMemo, useState } from 'react'
import { CalendarPlus, CreditCard, Download } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { downloadCSV, fmtDateTime, fmtMoney, fmtMonth, paymentLabel, uid } from '@/lib/platform'
import type { Payment, PaymentMethod } from '@/lib/types'
import { CheckoutModal } from '@/components/royal/checkout-modal'
import { AnimatedNumber, Card, EmptyState, PayBadge, RButton, RSelect, SectionHeading } from '@/components/royal/ui'

const methodLabel: Record<PaymentMethod, string> = {
  card: 'بطاقة بنكية',
  vodafone: 'فودافون كاش',
  fawry: 'فوري',
  cash: 'نقدي',
}

function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function BillingTab() {
  const { data, setData, notify } = usePlatform()
  const months = useMemo(
    () => Array.from(new Set([monthKey(), ...data.payments.map((p) => p.month)])).sort().reverse(),
    [data.payments],
  )
  const [month, setMonth] = useState(months[0])
  const [checkout, setCheckout] = useState<Payment | null>(null)

  const rows = data.payments
    .filter((p) => p.month === month)
    .map((p) => ({ p, s: data.students.find((s) => s.id === p.studentId) }))
    .filter((r) => r.s)
  const collected = rows.filter((r) => r.p.status === 'paid').reduce((n, r) => n + r.p.amount, 0)
  const outstanding = rows.filter((r) => r.p.status === 'overdue').reduce((n, r) => n + r.p.amount, 0)
  const missing = data.students.filter((s) => !data.payments.some((p) => p.studentId === s.id && p.month === month))

  function generate() {
    setData((prev) => ({
      ...prev,
      payments: [
        ...prev.payments,
        ...missing.map((s) => ({
          id: uid('pay'),
          studentId: s.id,
          month,
          amount: s.monthlyFee,
          status: 'overdue' as const,
          paidAt: null,
          method: null,
        })),
      ],
    }))
    notify(`تم إصدار ${missing.length.toLocaleString('ar-EG')} فاتورة لشهر ${fmtMonth(month)}`)
  }

  function toggle(p: Payment) {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((x) =>
        x.id === p.id
          ? x.status === 'paid'
            ? { ...x, status: 'overdue', paidAt: null, method: null }
            : { ...x, status: 'paid', paidAt: new Date().toISOString(), method: 'cash' }
          : x,
      ),
    }))
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="إدارة الدفع الشهري"
        subtitle="تحصيل الاشتراكات، إصدار الفواتير، وتسجيل الدفع النقدي"
        action={
          <>
            <label htmlFor="bill-month" className="sr-only">
              الشهر
            </label>
            <RSelect id="bill-month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44">
              {months.map((m) => (
                <option key={m} value={m}>
                  {fmtMonth(m)}
                </option>
              ))}
            </RSelect>
            <RButton
              variant="outline"
              onClick={() =>
                downloadCSV(
                  `royal-billing-${month}.csv`,
                  ['الكود', 'الطالب', 'المبلغ', 'الحالة', 'الطريقة', 'تاريخ الدفع'],
                  rows.map(({ p, s }) => [
                    s!.code,
                    s!.name,
                    p.amount,
                    paymentLabel[p.status],
                    p.method ? methodLabel[p.method] : '',
                    p.paidAt ?? '',
                  ]),
                )
              }
            >
              <Download /> CSV
            </RButton>
            {missing.length > 0 && (
              <RButton variant="gold" onClick={generate}>
                <CalendarPlus /> إصدار {missing.length.toLocaleString('ar-EG')} فاتورة
              </RButton>
            )}
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">المحصَّل</p>
          <p className="font-serif text-3xl font-bold text-emerald">
            <AnimatedNumber value={collected} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">المتأخرات</p>
          <p className="font-serif text-3xl font-bold text-crimson">
            <AnimatedNumber value={outstanding} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">نسبة التحصيل</p>
          <p className="font-serif text-3xl font-bold text-navy">
            <AnimatedNumber
              value={collected + outstanding === 0 ? 0 : Math.round((collected / (collected + outstanding)) * 100)}
              suffix="٪"
            />
          </p>
        </Card>
      </div>

      {rows.length === 0 ? (
        <EmptyState text="لا توجد فواتير لهذا الشهر. استخدم زر إصدار الفواتير." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-navy">
                <tr>
                  {['الطالب', 'المبلغ', 'الحالة', 'الطريقة', 'تاريخ الدفع', 'إجراءات'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ p, s }) => (
                  <tr key={p.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{s!.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{s!.code}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-navy">{fmtMoney(p.amount)}</td>
                    <td className="px-4 py-3">
                      <PayBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{p.method ? methodLabel[p.method] : '—'}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{p.paidAt ? fmtDateTime(p.paidAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <RButton size="sm" variant={p.status === 'paid' ? 'outline' : 'emerald'} onClick={() => toggle(p)}>
                          {p.status === 'paid' ? 'إلغاء الدفع' : 'تسجيل نقدي'}
                        </RButton>
                        {p.status === 'overdue' && (
                          <RButton size="sm" variant="gold" onClick={() => setCheckout(p)} aria-label={`دفع إلكتروني لـ ${s!.name}`}>
                            <CreditCard />
                          </RButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <CheckoutModal payment={checkout} onClose={() => setCheckout(null)} />
    </div>
  )
}
