'use client'

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { gradeLevels, groupsForGrade } from '@/lib/platform'
import { RButton, RInput, RSelect } from './ui'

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
  const levels = gradeLevels(data)
  const [gradeId, setGradeId] = useState(levels[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)
  const groups = groupsForGrade(data, gradeId)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const read = (key: string) => String(form.get(key) ?? '')
    const groupId = read('groupId')
    const group = groups.find((g) => g.id === groupId)?.name ?? ''
    const res = registerStudent({
      name: read('name'),
      englishName: read('englishName'),
      parentName: read('parentName'),
      studentPhone: read('studentPhone').replace(/\s/g, ''),
      parentPhone: read('parentPhone').replace(/\s/g, ''),
      level: levels.find((g) => g.id === gradeId)?.name ?? '',
      gradeId,
      groupId,
      group,
      email: read('email'),
      password: read('password'),
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    notify(`تم إنشاء حسابك، كودك ${res.code} وبطاقتك جاهزة`)
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="su-name" label="الاسم الكامل (عربي)">
            <RInput id="su-name" name="name" required autoComplete="off" className={darkField} />
          </Row>
          <Row id="su-english" label="الاسم بالإنجليزية (اختياري)">
            <RInput id="su-english" name="englishName" dir="ltr" autoComplete="off" className={darkField} />
          </Row>
        </div>
        <Row id="su-parent-name" label="اسم ولي الأمر">
          <RInput id="su-parent-name" name="parentName" required autoComplete="off" className={darkField} />
        </Row>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="su-student-phone" label="واتساب الطالب">
            <RInput
              id="su-student-phone"
              name="studentPhone"
              type="tel"
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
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
              autoComplete="off"
              placeholder="01XXXXXXXXX"
              required
              className={darkField}
            />
          </Row>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="su-level" label="الصف الدراسي">
            <RSelect
              id="su-level"
              name="gradeId"
              required
              value={gradeId}
              onChange={(e) => setGradeId(e.target.value)}
              className={darkField}
            >
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </RSelect>
          </Row>
          <Row id="su-group" label="المجموعة">
            <RSelect id="su-group" name="groupId" required defaultValue="" className={darkField}>
              <option value="" disabled>
                اختر المجموعة
              </option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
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
            autoComplete="off"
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
        سيصدر لك كود ROY خاص ويظهر كارتك الطلابي فوراً، ويدخل ولي الأمر بنفس بيانات حسابك.
      </p>
    </div>
  )
}
