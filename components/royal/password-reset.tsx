'use client'

import { useState } from 'react'
import { ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import type { Role } from '@/lib/types'
import { RButton, RInput } from './ui'

const darkField = 'border-ivory/15 bg-ivory/5 text-ivory placeholder:text-ivory/35'

type Step = 'request' | 'verify' | 'reset' | 'done'

export function PasswordReset({ role, onBack }: { role: Role; onBack: () => void }) {
  const { requestPasswordOtp, verifyPasswordOtp, completePasswordReset, notify } = usePlatform()
  const [step, setStep] = useState<Step>('request')
  const [identifier, setIdentifier] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [waHref, setWaHref] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function sendOtp() {
    setError(null)
    const res = requestPasswordOtp(identifier, role)
    if (!res.ok) {
      setError(res.error ?? 'تعذّر إرسال الكود')
      return
    }
    setWaHref(res.waHref ?? null)
    setStep('verify')
    notify('تم إنشاء كود الاستعادة، أرسله عبر واتساب')
  }

  function verify() {
    setError(null)
    const res = verifyPasswordOtp(identifier, code)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setStep('reset')
  }

  function reset() {
    setError(null)
    const res = completePasswordReset(identifier, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setStep('done')
    notify('تم تغيير كلمة المرور بنجاح')
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 self-start text-sm font-semibold text-gold hover:underline"
      >
        <ArrowRight className="size-4 rotate-180" /> رجوع لتسجيل الدخول
      </button>

      <div className="flex items-center gap-2 text-ivory">
        <ShieldCheck className="size-5 text-gold" />
        <h3 className="font-serif text-xl font-bold">استعادة كلمة المرور</h3>
      </div>

      {step === 'request' && (
        <>
          <p className="text-sm text-ivory/60">
            أدخل بريدك أو رقم هاتفك، وسننشئ كود تحقق نرسله عبر واتساب إلى رقمك المسجّل.
          </p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="otp-id" className="text-sm font-semibold text-ivory/90">
              البريد الإلكتروني أو رقم الواتساب
            </label>
            <RInput
              id="otp-id"
              dir="ltr"
              autoComplete="off"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={darkField}
            />
          </div>
          {error && <p role="alert" className="rounded-lg bg-crimson/20 px-3 py-2 text-sm text-ivory">{error}</p>}
          <RButton variant="gold" size="lg" onClick={sendOtp} disabled={!identifier.trim()}>
            إنشاء كود التحقق
          </RButton>
        </>
      )}

      {step === 'verify' && (
        <>
          <p className="text-sm text-ivory/60">
            اضغط الزر لإرسال الكود عبر واتساب، ثم أدخله بالأسفل. الكود صالح ١٠ دقائق.
          </p>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-3 text-sm font-bold text-ivory"
            >
              <MessageCircle className="size-4" /> إرسال الكود على واتساب
            </a>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="otp-code" className="text-sm font-semibold text-ivory/90">
              كود التحقق (٦ أرقام)
            </label>
            <RInput
              id="otp-code"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className={darkField}
            />
          </div>
          {error && <p role="alert" className="rounded-lg bg-crimson/20 px-3 py-2 text-sm text-ivory">{error}</p>}
          <RButton variant="gold" size="lg" onClick={verify} disabled={code.length !== 6}>
            تأكيد الكود
          </RButton>
        </>
      )}

      {step === 'reset' && (
        <>
          <p className="text-sm text-ivory/60">تم التحقق بنجاح، اختر كلمة مرور جديدة (٨ أحرف على الأقل).</p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="otp-new" className="text-sm font-semibold text-ivory/90">
              كلمة المرور الجديدة
            </label>
            <RInput
              id="otp-new"
              type="password"
              dir="ltr"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={darkField}
            />
          </div>
          {error && <p role="alert" className="rounded-lg bg-crimson/20 px-3 py-2 text-sm text-ivory">{error}</p>}
          <RButton variant="gold" size="lg" onClick={reset} disabled={password.length < 8}>
            حفظ كلمة المرور
          </RButton>
        </>
      )}

      {step === 'done' && (
        <div className="flex flex-col gap-4">
          <p className="rounded-lg border border-emerald/50 bg-emerald/10 px-3 py-3 text-sm text-ivory">
            تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.
          </p>
          <RButton variant="gold" size="lg" onClick={onBack}>
            العودة لتسجيل الدخول
          </RButton>
        </div>
      )}
    </div>
  )
}
