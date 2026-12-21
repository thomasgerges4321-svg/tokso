'use client'

import { useState } from 'react'
import { Copy, KeyRound, Smartphone, TicketPercent, Upload, Wallet } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, fmtMonth, uid } from '@/lib/platform'
import type { Payment, PaymentMethod } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Field, Modal, RButton, RInput } from './ui'

const methods: Array<{ id: PaymentMethod; label: string; icon: typeof Smartphone }> = [
  { id: 'vodafone', label: 'فودافون كاش', icon: Smartphone },
  { id: 'instapay', label: 'إنستا باي', icon: Wallet },
]

export function CheckoutModal({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const { data, setData, notify, redeemCode, audit } = usePlatform()
  const [method, setMethod] = useState<PaymentMethod>('vodafone')
  const [senderPhone, setSenderPhone] = useState('')
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [coupon, setCoupon] = useState('')
  const [activation, setActivation] = useState('')
  const [discount, setDiscount] = useState(0)
  const [processing, setProcessing] = useState(false)

  const student = payment ? data.students.find((s) => s.id === payment.studentId) : null
  const total = payment ? Math.max(payment.amount - discount, 0) : 0
  const numbers = data.settings.payments ?? { vodafone: '', instapay: '', whatsappSupport: '' }
  const targetNumber = method === 'vodafone' ? numbers.vodafone : numbers.instapay

  function close() {
    setSenderPhone('')
    setScreenshotUrl('')
    setCoupon('')
    setActivation('')
    setDiscount(0)
    setProcessing(false)
    onClose()
  }

  async function copyNumber() {
    if (!targetNumber) return
    try {
      await navigator.clipboard.writeText(targetNumber)
      notify('تم نسخ رقم التحويل')
    } catch {
      notify('تعذّر النسخ، انسخ الرقم يدوياً', 'error')
    }
  }

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) {
      notify('حجم الصورة كبير، اختر صورة أقل من ٣ ميجابايت', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setScreenshotUrl(String(reader.result))
    reader.readAsDataURL(file)
  }

  function applyCoupon() {
    const c = (data.coupons ?? []).find((x) => x.code.toUpperCase() === coupon.trim().toUpperCase())
    if (!c) {
      notify('كود الخصم غير صالح', 'error')
      setDiscount(0)
      return
    }
    if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) {
      notify('انتهت صلاحية الكوبون', 'error')
      return
    }
    if (!payment) return
    const value = c.kind === 'percent' ? Math.round((payment.amount * c.value) / 100) : c.value
    setDiscount(Math.min(value, payment.amount))
    notify(`تم تفعيل الكوبون ${c.code}`)
  }

  function useActivation() {
    if (!student) return
    const res = redeemCode(activation, student.id)
    if (!res.ok) {
      notify(res.error, 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === payment?.id
          ? { ...p, status: 'paid', paidAt: new Date().toISOString(), method: 'cash', amount: 0 }
          : p,
      ),
    }))
    notify('تم تفعيل الاشتراك بالكود بنجاح')
    close()
  }

  function submit() {
    if (!payment) return
    if (!/^01[0-9]{9}$/.test(senderPhone)) {
      notify('أدخل رقم المحوّل الصحيح (١١ رقماً يبدأ بـ 01)', 'error')
      return
    }
    if (!screenshotUrl) {
      notify('ارفع سكرين شوت التحويل', 'error')
      return
    }
    setProcessing(true)
    setTimeout(() => {
      setData((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === payment.id
            ? {
                ...p,
                status: 'pending',
                method,
                amount: total,
                screenshotUrl,
                senderPhone,
              }
            : p,
        ),
        notifications: [
          {
            id: uid('n'),
            kind: 'payment',
            message: `طلب اشتراك قيد المراجعة: ${student?.name ?? 'طالب'} — ${fmtMonth(payment.month)} — ${fmtMoney(total)} (${method})`,
            createdAt: new Date().toISOString(),
            read: false,
            studentId: payment.studentId,
          },
          ...prev.notifications,
        ],
      }))
      audit('إرسال طلب اشتراك قيد المراجعة', `${student?.name ?? ''} — ${fmtMonth(payment.month)}`)
      notify('تم إرسال طلبك، سيُفتح الاشتراك بعد موافقة الإدارة')
      close()
    }, 700)
  }

  return (
    <Modal open={!!payment} onClose={close} title="الاشتراك والدفع" size="md">
      {payment && student && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between rounded-xl bg-ivory p-4">
            <div>
              <p className="text-xs text-muted-foreground">اشتراك شهر {fmtMonth(payment.month)}</p>
              <p className="font-semibold text-navy">{student.name}</p>
            </div>
            <p className="font-serif text-2xl font-bold text-navy">{fmtMoney(total)}</p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-navy">اختر طريقة الدفع</legend>
            <div className="grid grid-cols-2 gap-2">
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

          <div className="rounded-xl border border-gold/40 bg-gold/5 p-4">
            <p className="text-xs text-muted-foreground">حوّل المبلغ إلى الرقم التالي ثم ارفع سكرين شوت التحويل</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="font-mono text-xl font-bold tracking-widest text-navy" dir="ltr">
                {targetNumber || 'لم يُضبط الرقم بعد'}
              </span>
              <RButton variant="outline" onClick={copyNumber} disabled={!targetNumber}>
                <Copy /> نسخ
              </RButton>
            </div>
          </div>

          <Field label="رقم المحوّل" hint="رقم المحفظة الذي قمت بالتحويل منه">
            {(id) => (
              <RInput
                id={id}
                dir="ltr"
                inputMode="tel"
                placeholder="010XXXXXXXX"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
              />
            )}
          </Field>

          <Field label="سكرين شوت التحويل">
            {(id) => (
              <div className="flex flex-col gap-2">
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gold/50 bg-gold/5 p-4 text-sm text-navy"
                >
                  <Upload className="size-4 text-gold" />
                  {screenshotUrl ? 'تم إرفاق الصورة — اضغط للتبديل' : 'اختر صورة من الجهاز'}
                </label>
                <input id={id} type="file" accept="image/*" className="sr-only" onChange={onPickFile} />
                {screenshotUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={screenshotUrl} alt="سكرين شوت التحويل" className="max-h-40 rounded-xl border border-border object-contain" />
                )}
              </div>
            )}
          </Field>

          <div className="flex items-end gap-2">
            <Field label="كود خصم" className="flex-1">
              {(id) => (
                <RInput id={id} dir="ltr" placeholder="كود الكوبون" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
              )}
            </Field>
            <RButton variant="outline" onClick={applyCoupon}>
              <TicketPercent /> تطبيق
            </RButton>
          </div>

          <div className="flex items-end gap-2">
            <Field label="كود تفعيل / كوبون مباشر" className="flex-1">
              {(id) => (
                <RInput id={id} dir="ltr" placeholder="ROY-XXXX" value={activation} onChange={(e) => setActivation(e.target.value)} />
              )}
            </Field>
            <RButton variant="outline" onClick={useActivation}>
              <KeyRound /> تفعيل
            </RButton>
          </div>

          <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>قيمة الاشتراك</span>
              <span>{fmtMoney(payment.amount)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald">
                <span>الخصم</span>
                <span>- {fmtMoney(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-navy">
              <span>الإجمالي</span>
              <span>{fmtMoney(total)}</span>
            </div>
          </div>

          <RButton variant="gold" size="lg" onClick={submit} disabled={processing}>
            {processing ? 'جارٍ الإرسال…' : 'إرسال الطلب للمراجعة'}
          </RButton>
          <p className="text-center text-xs text-muted-foreground">
            يُفتح الاشتراك فور موافقة الإدارة على الدفع. لا يوجد دفع فوري داخل المنصة.
          </p>
        </div>
      )}
    </Modal>
  )
}
