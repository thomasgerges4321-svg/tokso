'use client'

import { useState } from 'react'
import { Copy, KeyRound, Smartphone, TicketPercent, Upload, Wallet } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { enrollmentFor, fmtMoney, uid } from '@/lib/platform'
import type { CourseCardItem, Enrollment, PaymentMethod } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Field, Modal, RButton, RInput } from './ui'

const methods: Array<{ id: PaymentMethod; label: string; icon: typeof Smartphone }> = [
  { id: 'vodafone', label: 'فودافون كاش', icon: Smartphone },
  { id: 'instapay', label: 'إنستا باي', icon: Wallet },
]

export function SubscribeModal({
  card,
  studentId,
  onClose,
}: {
  card: CourseCardItem | null
  studentId: string | null
  onClose: () => void
}) {
  const { data, setData, notify, redeemCode, audit, grantEnrollment } = usePlatform()
  const [method, setMethod] = useState<PaymentMethod>('vodafone')
  const [senderPhone, setSenderPhone] = useState('')
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [activation, setActivation] = useState('')
  const [coupon, setCoupon] = useState('')
  const [discount, setDiscount] = useState(0)
  const [processing, setProcessing] = useState(false)

  const price = card?.price ?? 0
  const total = Math.max(price - discount, 0)
  const numbers = data.settings.payments ?? { vodafone: '', instapay: '', whatsappSupport: '' }
  const targetNumber = method === 'vodafone' ? numbers.vodafone : numbers.instapay
  const student = studentId ? data.students.find((s) => s.id === studentId) : null

  function close() {
    setSenderPhone('')
    setScreenshotUrl('')
    setActivation('')
    setCoupon('')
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
    const value = c.kind === 'percent' ? Math.round((price * c.value) / 100) : c.value
    setDiscount(Math.min(value, price))
    notify(`تم تفعيل الكوبون ${c.code}`)
  }

  function useActivation() {
    if (!card || !studentId) return
    const code = activation.trim().toUpperCase()
    const activationCode = (data.activationCodes ?? []).find((c) => c.code.toUpperCase() === code)
    if (activationCode && activationCode.cardId === card.id) {
      const res = redeemCode(activation, studentId)
      if (!res.ok) {
        notify(res.error, 'error')
        return
      }
      grantEnrollment(studentId, card.id, card.durationDays ?? 30)
      notify('تم تفعيل الكورس بالكود بنجاح')
      close()
      return
    }
    const res = redeemCode(activation, studentId)
    if (!res.ok) {
      notify(res.error, 'error')
      return
    }
    grantEnrollment(studentId, card.id, card.durationDays ?? 30)
    notify('تم تفعيل الكورس بنجاح')
    close()
  }

  function submit() {
    if (!card || !studentId) return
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
      const now = new Date()
      const expiresAt = new Date(now.getTime() + (card.durationDays ?? 30) * 86400000).toISOString()
      setData((prev) => {
        const existing = (prev.enrollments ?? []).find((e) => e.studentId === studentId && e.cardId === card.id)
        const enrollment: Enrollment = existing
          ? { ...existing, status: 'pending', progress: existing.progress }
          : { id: uid('en'), studentId, cardId: card.id, status: 'pending', startedAt: now.toISOString(), expiresAt, progress: 0 }
        return {
          ...prev,
          enrollments: existing
            ? (prev.enrollments ?? []).map((e) => (e.id === existing.id ? enrollment : e))
            : [...(prev.enrollments ?? []), enrollment],
          notifications: [
            {
              id: uid('n'),
              kind: 'enrollment',
              message: `طلب اشتراك قيد المراجعة: ${student?.name ?? 'طالب'} — ${card.title} — ${fmtMoney(total)} (${method})`,
              createdAt: now.toISOString(),
              read: false,
              studentId,
            },
            ...prev.notifications,
          ],
        }
      })
      audit('طلب اشتراك في بطاقة كورس', `${student?.name ?? ''} — ${card.title}`)
      notify('تم إرسال طلبك، سيُفتح الكورس بعد موافقة الإدارة')
      close()
    }, 700)
  }

  return (
    <Modal open={!!card} onClose={close} title={card?.title ?? 'الاشتراك'} size="md">
      {card && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between rounded-xl bg-ivory p-4">
            <div>
              <p className="text-xs text-muted-foreground">{card.category ?? 'كورس'}</p>
              <p className="font-semibold text-navy">{card.teacherName ?? data.settings.teacherName}</p>
            </div>
            <p className="font-serif text-2xl font-bold text-navy">{price === 0 ? 'مجاني' : fmtMoney(total)}</p>
          </div>

          {price === 0 ? (
            <RButton
              variant="gold"
              size="lg"
              onClick={() => {
                if (studentId) grantEnrollment(studentId, card.id, card.durationDays ?? 365)
                notify('تم تفعيل الكورس المجاني')
                close()
              }}
            >
              فعّل الكورس المجاني فوراً
            </RButton>
          ) : (
            <>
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
                        name="card-method"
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

              <Field label="رقم المحوّل">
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
                  {(id) => <RInput id={id} dir="ltr" placeholder="كود الكوبون" value={coupon} onChange={(e) => setCoupon(e.target.value)} />}
                </Field>
                <RButton variant="outline" onClick={applyCoupon}>
                  <TicketPercent /> تطبيق
                </RButton>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-sm text-emerald">
                  <span>الخصم المطبّق</span>
                  <span>- {fmtMoney(discount)}</span>
                </div>
              )}

              <RButton variant="gold" size="lg" onClick={submit} disabled={processing}>
                {processing ? 'جارٍ الإرسال…' : 'إرسال الطلب للمراجعة'}
              </RButton>
            </>
          )}

          <div className="flex items-end gap-2 border-t border-border pt-4">
            <Field label="كود تفعيل / كوبون" className="flex-1">
              {(id) => <RInput id={id} dir="ltr" placeholder="ROY-XXXX" value={activation} onChange={(e) => setActivation(e.target.value)} />}
            </Field>
            <RButton variant="outline" onClick={useActivation}>
              <KeyRound /> تفعيل
            </RButton>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            يُفتح الكورس فور موافقة الإدارة على الدفع. لا يوجد دفع فوري داخل المنصة.
          </p>
        </div>
      )}
    </Modal>
  )
}
