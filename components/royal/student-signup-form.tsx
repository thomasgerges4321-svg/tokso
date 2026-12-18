'use client'

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { RButton, RInput, RSelect } from './ui'

const levels = ['الصف الثاني الثانوي', 'الصف الثالث الثانوي']
const darkField = 'border-ivory/15 bg-ivory/5 text-ivory placeholder:text-ivory/35'

function Row({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-ivory/90">
        {label}
      </label>
      {children}
    </div>
  )
}

export function StudentSignUpForm({ onBack }: { onBack: () => void }) {
  const { data, registerStudent, notify } = usePlatform()
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const read = (key: string) => String(form.get(key) ?? '')
    const res = registerStudent({
      name: read('name'),
      parentName: read('parentName'),
      studentPhone: read('studentPhone').replace(/\s/g, ''),
      parentPhone: read('parentPhone').replace(/\s/g, ''),
      level: read('level'),
      group: read('group'),
      email: read('email'),
      password: read('password'),
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    notify('تم إنشاء حسابك، بطاقتك الطلابية جاهزة')
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Row id="su-name" label="الاسم الكامل للطالب">
          <RInput id="su-name" name="name" required autoComplete="name" className={darkField} />
        </Row>
        <Row id="su-parent-name" label="اسم ولي الأمر">
          <RInput id="su-parent-name" name="parentName" required className={darkField} />
        </Row>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="su-student-phone" label="واتساب الطالب">
            <RInput
              id="su-student-phone"
              name="studentPhone"
              type="tel"
              dir="ltr"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              required
              className={darkField}
            />
          </Row>
          <Row id="su-parent-phone" label="واتساب ولي الأمر">
            <RInput
              id="su-parent-phone"
              name="parentPhone"
              type="tel"
              dir="ltr"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              required
              className={darkField}
            />
          </Row>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="su-level" label="المرحلة">
            <RSelect id="su-level" name="level" required defaultValue="" className={darkField}>
              <option value="" disabled>
                اختر المرحلة
              </option>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </RSelect>
          </Row>
          <Row id="su-group" label="المجموعة / الفصل">
            <RSelect id="su-group" name="group" required defaultValue="" className={darkField}>
              <option value="" disabled>
                اختر المجموعة
              </option>
              {data.settings.groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </RSelect>
          </Row>
        </div>
        <Row id="su-email" label="البريد الإلكتروني">
          <RInput
            id="su-email"
            name="email"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
            placeholder="name@royal.edu"
            className={darkField}
          />
        </Row>
        <Row id="su-password" label="كلمة المرور (٨ أحرف على الأقل)">
          <RInput
            id="su-password"
            name="password"
            type="password"
            dir="ltr"
            minLength={8}
            required
            autoComplete="new-password"
            className={darkField}
          />
        </Row>
        {error && (
          <p role="alert" className="rounded-lg border border-crimson/60 bg-crimson/20 px-3 py-2 text-sm text-ivory">
            {error}
          </p>
        )}
        <RButton type="submit" variant="gold" size="lg">
          <UserPlus /> إنشاء الحساب والدخول
        </RButton>
        <RButton variant="ivory" onClick={onBack}>
          رجوع لتسجيل الدخول
        </RButton>
      </form>
      <p className="text-center text-xs leading-relaxed text-ivory/50">
        ولي الأمر يدخل بنفس البريد وكلمة المرور الخاصين بالطالب لفتح بوابة ولي الأمر.
      </p>
    </div>
  )
}
