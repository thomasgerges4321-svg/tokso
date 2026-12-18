'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { nextStudentCode, uid } from '@/lib/platform'
import type { Student } from '@/lib/types'
import { Field, RButton, RInput, RSelect } from '@/components/royal/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\d{10,15}$/

function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function StudentForm({ student, onDone }: { student: Student | null; onDone: () => void }) {
  const { data, setData, notify } = usePlatform()
  const [form, setForm] = useState({
    name: student?.name ?? '',
    email: student?.email ?? '',
    password: student?.password ?? '',
    phone: student?.phone ?? '',
    level: student?.level ?? 'الصف الثالث الثانوي',
    monthlyFee: String(student?.monthlyFee ?? 450),
    courseIds: student?.courseIds ?? [],
    parentId: student?.parentId ?? '',
  })
  const [newParent, setNewParent] = useState({ name: '', email: '', password: '', phone: '' })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const phone = form.phone.replace(/\D/g, '')
    const fee = Number(form.monthlyFee)

    if (name.length < 3) return notify('الاسم قصير جداً', 'error')
    if (!EMAIL_RE.test(email)) return notify('البريد الإلكتروني غير صالح', 'error')
    if (form.password.length < 6) return notify('كلمة المرور ٦ أحرف على الأقل', 'error')
    if (!PHONE_RE.test(phone)) return notify('رقم الواتساب بصيغة دولية بدون + (مثال 2010…)', 'error')
    if (!Number.isFinite(fee) || fee < 0 || fee > 100000) return notify('قيمة الاشتراك غير صالحة', 'error')
    if (data.students.some((s) => s.email.toLowerCase() === email && s.id !== student?.id))
      return notify('البريد مستخدم لطالب آخر', 'error')

    let parentId: string | null = form.parentId || null
    let parentToAdd = null
    if (form.parentId === '__new') {
      const pEmail = newParent.email.trim().toLowerCase()
      const pPhone = newParent.phone.replace(/\D/g, '')
      if (newParent.name.trim().length < 3) return notify('اسم ولي الأمر قصير', 'error')
      if (!EMAIL_RE.test(pEmail)) return notify('بريد ولي الأمر غير صالح', 'error')
      if (data.parents.some((p) => p.email.toLowerCase() === pEmail)) return notify('بريد ولي الأمر مستخدم', 'error')
      if (newParent.password.length < 6) return notify('كلمة مرور ولي الأمر ٦ أحرف على الأقل', 'error')
      if (!PHONE_RE.test(pPhone)) return notify('رقم ولي الأمر غير صالح', 'error')
      parentToAdd = { id: uid('p'), name: newParent.name.trim(), email: pEmail, password: newParent.password, phone: pPhone }
      parentId = parentToAdd.id
    }

    const validCourses = form.courseIds.filter((id) => data.courses.some((c) => c.id === id))

    setData((prev) => {
      const parents = parentToAdd ? [...prev.parents, parentToAdd] : prev.parents
      if (student) {
        return {
          ...prev,
          parents,
          students: prev.students.map((s) =>
            s.id === student.id
              ? { ...s, name, email, password: form.password, phone, level: form.level.trim(), monthlyFee: fee, courseIds: validCourses, parentId }
              : s,
          ),
        }
      }
      const id = uid('s')
      const created: Student = {
        id,
        code: nextStudentCode(prev),
        name,
        email,
        password: form.password,
        phone,
        parentId,
        level: form.level.trim() || 'غير محدد',
        courseIds: validCourses,
        monthlyFee: fee,
        joinedAt: new Date().toISOString(),
      }
      return {
        ...prev,
        parents,
        students: [...prev.students, created],
        payments: [
          ...prev.payments,
          { id: uid('pay'), studentId: id, month: monthKey(), amount: fee, status: 'overdue', paidAt: null, method: null },
        ],
      }
    })
    notify(student ? 'تم حفظ التعديلات' : 'تمت إضافة الطالب وإنشاء بطاقته الملكية')
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم الكامل">{(id) => <RInput id={id} value={form.name} onChange={(e) => set('name', e.target.value)} required />}</Field>
        <Field label="المرحلة الدراسية">{(id) => <RInput id={id} value={form.level} onChange={(e) => set('level', e.target.value)} />}</Field>
        <Field label="البريد الإلكتروني (للدخول)">
          {(id) => <RInput id={id} type="email" dir="ltr" value={form.email} onChange={(e) => set('email', e.target.value)} required />}
        </Field>
        <Field label="كلمة المرور">
          {(id) => <RInput id={id} dir="ltr" value={form.password} onChange={(e) => set('password', e.target.value)} required />}
        </Field>
        <Field label="واتساب الطالب" hint="بالصيغة الدولية، مثال: 201012345678">
          {(id) => <RInput id={id} dir="ltr" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} required />}
        </Field>
        <Field label="الاشتراك الشهري (ج.م)">
          {(id) => (
            <RInput id={id} type="number" min={0} dir="ltr" value={form.monthlyFee} onChange={(e) => set('monthlyFee', e.target.value)} />
          )}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-navy">الكورسات</legend>
        <div className="flex flex-wrap gap-2">
          {data.courses.map((c) => {
            const checked = form.courseIds.includes(c.id)
            return (
              <label
                key={c.id}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${checked ? 'border-gold bg-gold/10 text-navy' : 'border-border text-muted-foreground'}`}
              >
                <input
                  type="checkbox"
                  className="accent-gold"
                  checked={checked}
                  onChange={() =>
                    set('courseIds', checked ? form.courseIds.filter((x) => x !== c.id) : [...form.courseIds, c.id])
                  }
                />
                {c.title}
              </label>
            )
          })}
        </div>
      </fieldset>

      <Field label="ولي الأمر">
        {(id) => (
          <RSelect id={id} value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
            <option value="">بدون ولي أمر</option>
            {data.parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.email}
              </option>
            ))}
            <option value="__new">+ إنشاء حساب ولي أمر جديد</option>
          </RSelect>
        )}
      </Field>

      {form.parentId === '__new' && (
        <div className="grid gap-4 rounded-xl border border-gold/30 bg-ivory p-4 sm:grid-cols-2">
          <Field label="اسم ولي الأمر">
            {(id) => <RInput id={id} value={newParent.name} onChange={(e) => setNewParent({ ...newParent, name: e.target.value })} />}
          </Field>
          <Field label="واتساب ولي الأمر">
            {(id) => (
              <RInput id={id} dir="ltr" inputMode="tel" value={newParent.phone} onChange={(e) => setNewParent({ ...newParent, phone: e.target.value })} />
            )}
          </Field>
          <Field label="بريد ولي الأمر">
            {(id) => (
              <RInput id={id} type="email" dir="ltr" value={newParent.email} onChange={(e) => setNewParent({ ...newParent, email: e.target.value })} />
            )}
          </Field>
          <Field label="كلمة مرور ولي الأمر">
            {(id) => (
              <RInput id={id} dir="ltr" value={newParent.password} onChange={(e) => setNewParent({ ...newParent, password: e.target.value })} />
            )}
          </Field>
        </div>
      )}

      <RButton type="submit" variant="gold" size="lg" className="self-start">
        <Save /> {student ? 'حفظ التعديلات' : 'إضافة الطالب'}
      </RButton>
    </form>
  )
}
