'use client'

import { useState } from 'react'
import { Eye, EyeOff, GraduationCap, KeyRound, Phone, ShieldCheck, User, Users } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import type { Role } from '@/lib/types'
import { PasswordReset } from './password-reset'
import { RButton, RInput, TabBar } from './ui'
import { StudentSignUpForm } from './student-signup-form'

const roleTitle: Record<Role, string> = {
  student: 'دخول الطالب',
  parent: 'دخول ولي الأمر',
  admin: 'دخول الإدارة',
}

const identifierHint: Record<Role, string> = {
  student: 'البريد الإلكتروني أو كود الطالب (ROY-XXXX) أو رقم الهاتف',
  parent: 'البريد الإلكتروني أو رقم هاتف ولي الأمر',
  admin: 'البريد الإلكتروني أو رقم هاتف الإدارة',
}

export function LoginPanel() {
  const { login, notify } = usePlatform()
  const [role, setRole] = useState<Role>('student')
  const [signingUp, setSigningUp] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const res = login(role, identifier, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setPassword('')
    notify('أهلاً بك في الأكاديمية الملكية')
  }

  return (
    <div className="relative rounded-3xl border border-gold/40 bg-navy/70 p-5 shadow-2xl shadow-navy backdrop-blur-xl md:p-7">
      <div className="mb-5 flex flex-col gap-1">
        <h2 className="font-serif text-3xl font-bold text-ivory">البوابة الملكية</h2>
        <p className="text-sm text-ivory/60">
          {signingUp
            ? 'أنشئ حسابك وستظهر بطاقتك الطلابية فوراً'
            : resetting
              ? 'استعد كلمة المرور عبر كود الواتساب'
              : 'اختر نوع الحساب لتسجيل الدخول'}
        </p>
      </div>

      {signingUp ? (
        <StudentSignUpForm onBack={() => setSigningUp(false)} />
      ) : resetting ? (
        <PasswordReset role={role} onBack={() => setResetting(false)} />
      ) : (
        <>
          <TabBar<Role>
            dark
            value={role}
            onChange={(r) => {
              setRole(r)
              setError(null)
            }}
            tabs={[
              { id: 'student', label: 'دخول الطالب', icon: <GraduationCap /> },
              { id: 'parent', label: 'دخول ولي الأمر', icon: <Users /> },
              { id: 'admin', label: 'دخول الإدارة', icon: <ShieldCheck /> },
            ]}
          />
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-id" className="text-sm font-semibold text-ivory/90">
                {role === 'student' ? 'البريد أو كود الطالب' : 'البريد الإلكتروني'}
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 start-0 flex w-10 items-center justify-center text-ivory/40">
                  {role === 'student' ? <User className="size-4" /> : <Phone className="size-4" />}
                </span>
                <RInput
                  id="login-id"
                  type="text"
                  dir="ltr"
                  required
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder=""
                  className="border-ivory/15 bg-ivory/5 ps-10 text-ivory placeholder:text-ivory/35"
                />
              </div>
              <p className="text-xs text-ivory/45">{identifierHint[role]}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-pass" className="text-sm font-semibold text-ivory/90">
                كلمة المرور
              </label>
              <div className="relative">
                <RInput
                  id="login-pass"
                  type={show ? 'text' : 'password'}
                  dir="ltr"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="border-ivory/15 bg-ivory/5 pe-10 text-ivory placeholder:text-ivory/35"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-ivory/50 hover:text-gold"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-crimson/60 bg-crimson/20 px-3 py-2 text-sm text-ivory">
                {error}
              </p>
            )}
            <RButton type="submit" variant="gold" size="lg">
              <KeyRound /> {roleTitle[role]}
            </RButton>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setResetting(true)
              }}
              className="self-center text-xs font-semibold text-gold underline-offset-4 hover:underline"
            >
              نسيت كلمة المرور؟
            </button>
            {role === 'parent' && (
              <p className="text-center text-xs leading-relaxed text-ivory/50">
                ولي الأمر يدخل بنفس بيانات حساب ابنه لفتح بوابته.
              </p>
            )}
          </form>
          <p className="mt-5 text-center text-sm text-ivory/70">
            ليس لديك حساب طالب؟{' '}
            <button
              type="button"
              onClick={() => {
                setRole('student')
                setError(null)
                setSigningUp(true)
              }}
              className="font-semibold text-gold underline-offset-4 hover:underline"
            >
              إنشاء حساب جديد
            </button>
          </p>
        </>
      )}
    </div>
  )
}
