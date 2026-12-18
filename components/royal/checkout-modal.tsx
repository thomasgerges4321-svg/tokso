'use client'

import { useState } from 'react'
import { CreditCard, Smartphone, Store, TicketPercent } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, fmtMonth, uid } from '@/lib/platform'
import type { Payment, PaymentMethod } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Field, Modal, RButton, RInput } from './ui'

const PROMO = 'ROYAL20'
const methods: Array<{ id: PaymentMethod; label: string; icon: typeof CreditCard }> = [
  { id: 'card', label: 'بطاقة بنكية', icon: CreditCard },
  { id: 'vodafone', label: 'فودافون كاش', icon: Smartphone },
  { id: 'fawry', label: 'فوري', icon: Store },
]

export function CheckoutModal({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const { data, setData, notify } = usePlatform()
  const [method, setMethod] = useState<PaymentMethod>('card')
  const [promo, setPromo] = useState('')
  const [applied, setApplied] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [fields, setFields] = useState({ card: '', expiry: '', cvv: '', phone: '' })

  const student = payment ? data.students.find((s) => s.id === payment.studentId) : null
  const discount = applied && payment ? Math.round(payment.amount * 0.2) : 0
  const total = payment ? payment.amount - discount : 0
  const fawryRef = payment ? `FWR-${payment.id.replace(/\W/g, '').slice(-8).toUpperCase()}` : ''

  function close() {
    setPromo('')
    setApplied(false)
    setProcessing(false)
    setFields({ card: '', expiry: '', cvv: '', phone: '' })
    onClose()
  }

  function applyPromo() {
    if (promo.trim().toUpperCase() === PROMO) {
      setApplied(true)
      notify('تم تفعيل كود الخصم ROYAL20 — خصم ٢٠٪')
    } else {
      setApplied(false)
      notify('كود الخصم غير صالح', 'error')
    }
  }

  function validate() {
    if (method === 'card') {
      const digits = fields.card.replace(/\s/g, '')
      if (!/^\d{16}$/.test(digits)) return 'رقم البطاقة يجب أن يتكون من ١٦ رقماً'
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(fields.expiry)) return 'تاريخ الانتهاء بصيغة MM/YY'
      if (!/^\d{3,4}$/.test(fields.cvv)) return 'رمز CVV غير صالح'
    }
    if (method === 'vodafone' && !/^01[0-9]{9}$/.test(fields.phone)) return 'أدخل رقم محفظة صحيح (١١ رقماً يبدأ بـ 01)'
    return null
  }

  function pay() {
    if (!payment) return
    const err = validate()
    if (err) {
      notify(err, 'error')
      return
    }
    setProcessing(true)
    setTimeout(() => {
      setData((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === payment.id
            ? { ...p, status: 'paid', amount: total, paidAt: new Date().toISOString(), method }
            : p,
        ),
      }))
      setData((prev) => ({
        ...prev,
        notifications: [
          {
            id: uid('n'),
            kind: 'payment',
            message: `سداد جديد: ${student?.name ?? 'طالب'} — ${fmtMonth(payment.month)} — ${fmtMoney(total)} (${method})`,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }))
      notify(`تم سداد اشتراك ${fmtMonth(payment.month)} بنجاح`)
      close()
    }, 1100)
  }

  return (
    <Modal open={!!payment} onClose={close} title="الدفع الملكي الآمن" size="md">
      {payment && student && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between rounded-xl bg-ivory p-4">
            <div>
              <p className="text-xs text-muted-foreground">اشتراك شهر {fmtMonth(payment.month)}</p>
              <p className="font-semibold text-navy">{student.name}</p>
            </div>
            <p className="font-serif text-2xl font-bold text-navy">{fmtMoney(payment.amount)}</p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-navy">طريقة الدفع</legend>
            <div className="grid grid-cols-3 gap-2">
              {methods.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    'flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-bold transition',
                    method === m.id ? 'border-gold bg-gold/10 text-navy' : 'border-border text-muted-foreground hover:border-gold/50',
                  )}
                >
                  <input
                    type="radio"
                    name="method"
                    value={m.id}
                    checked={method === m.id}
                    onChange={() => setMethod(m.id)}
                    className="sr-only"
                  />
                  <m.icon className="size-5 text-gold" aria-hidden />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>

          {method === 'card' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="رقم البطاقة" className="col-span-2">
                {(id) => (
                  <RInput
                    id={id}
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242"
                    value={fields.card}
                    onChange={(e) => setFields({ ...fields, card: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })}
                  />
                )}
              </Field>
              <Field label="تاريخ الانتهاء">
                {(id) => (
                  <RInput
                    id={id}
                    dir="ltr"
                    placeholder="MM/YY"
                    autoComplete="cc-exp"
                    value={fields.expiry}
                    onChange={(e) => setFields({ ...fields, expiry: e.target.value.slice(0, 5) })}
                  />
                )}
              </Field>
              <Field label="CVV">
                {(id) => (
                  <RInput
                    id={id}
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    value={fields.cvv}
                    onChange={(e) => setFields({ ...fields, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  />
                )}
              </Field>
            </div>
          )}
          {method === 'vodafone' && (
            <Field label="رقم محفظة فودافون كاش" hint="سيصلك طلب تأكيد على هاتفك">
              {(id) => (
                <RInput
                  id={id}
                  dir="ltr"
                  inputMode="tel"
                  placeholder="010XXXXXXXX"
                  value={fields.phone}
                  onChange={(e) => setFields({ ...fields, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                />
              )}
            </Field>
          )}
          {method === 'fawry' && (
            <div className="rounded-xl border border-gold/40 bg-gold/5 p-4 text-center">
              <p className="text-xs text-muted-foreground">رقم مرجعي للدفع في أي منفذ فوري</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-navy" dir="ltr">
                {fawryRef}
              </p>
            </div>
          )}

          <div className="flex items-end gap-2">
            <Field label="كود الخصم" className="flex-1">
              {(id) => (
                <RInput
                  id={id}
                  dir="ltr"
                  placeholder="ROYAL20"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                />
              )}
            </Field>
            <RButton variant="outline" onClick={applyPromo}>
              <TicketPercent /> تطبيق
            </RButton>
          </div>

          <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>قيمة الاشتراك</span>
              <span>{fmtMoney(payment.amount)}</span>
            </div>
            {applied && (
              <div className="flex justify-between text-emerald">
                <span>خصم ROYAL20</span>
                <span>- {fmtMoney(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-navy">
              <span>الإجمالي</span>
              <span>{fmtMoney(total)}</span>
            </div>
          </div>

          <RButton variant="gold" size="lg" onClick={pay} disabled={processing}>
            {processing ? 'جارٍ تأكيد الدفع…' : `تأكيد دفع ${fmtMoney(total)}`}
          </RButton>
          <p className="text-center text-xs text-muted-foreground">بيئة دفع تجريبية — لا يتم خصم أي مبالغ حقيقية.</p>
        </div>
      )}
    </Modal>
  )
}
