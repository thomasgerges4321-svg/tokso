'use client'

import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, gradeLevels, groupsForGrade, studentsInGroup, uid } from '@/lib/platform'
import type { ClassGroup, Currency, GradeLevel } from '@/lib/types'
import {
  Card,
  EmptyState,
  Field,
  Modal,
  RButton,
  RInput,
  RSelect,
  RTextarea,
  SectionHeading,
} from '@/components/royal/ui'

interface GradeForm {
  id?: string
  name: string
  order: string
  monthlyFee: string
  currency: Currency
  description: string
}

interface GroupForm {
  id?: string
  name: string
  gradeId: string
  capacity: string
  day: string
  time: string
  price: string
  currency: Currency
  teacherName: string
  notes: string
  order: string
}

function emptyGrade(): GradeForm {
  return { name: '', order: '0', monthlyFee: '', currency: 'EGP', description: '' }
}

function emptyGroup(gradeId = ''): GroupForm {
  return {
    name: '',
    gradeId,
    capacity: '20',
    day: '',
    time: '',
    price: '',
    currency: 'EGP',
    teacherName: '',
    notes: '',
    order: '0',
  }
}

export function GroupsTab() {
  const { data, setData, notify, audit } = usePlatform()
  const [gradeForm, setGradeForm] = useState<GradeForm | null>(null)
  const [groupForm, setGroupForm] = useState<GroupForm | null>(null)

  const grades = useMemo(() => gradeLevels(data), [data])
  const groups = data.classGroups ?? []

  function saveGrade(f: GradeForm) {
    if (!f.name.trim()) {
      notify('اسم الصف مطلوب', 'error')
      return
    }
    const payload: GradeLevel = {
      id: f.id ?? uid('gr'),
      name: f.name.trim(),
      order: Number(f.order) || 0,
      monthlyFee: f.monthlyFee.trim() === '' ? undefined : Number(f.monthlyFee),
      currency: f.currency,
      description: f.description.trim() || undefined,
    }
    setData((prev) => {
      const list = prev.gradeLevels ?? []
      const exists = f.id && list.some((g) => g.id === f.id)
      return { ...prev, gradeLevels: exists ? list.map((g) => (g.id === f.id ? payload : g)) : [...list, payload] }
    })
    audit(f.id ? 'تعديل صف دراسي' : 'إضافة صف دراسي', payload.name)
    notify(f.id ? 'تم حفظ الصف' : 'تمت إضافة الصف')
    setGradeForm(null)
  }

  function removeGrade(id: string) {
    setData((prev) => ({
      ...prev,
      gradeLevels: (prev.gradeLevels ?? []).filter((g) => g.id !== id),
      classGroups: (prev.classGroups ?? []).filter((g) => g.gradeId !== id),
      students: prev.students.map((s) => (s.gradeId === id ? { ...s, gradeId: undefined } : s)),
    }))
    notify('تم حذف الصف ومجموعاته', 'info')
  }

  function saveGroup(f: GroupForm) {
    if (!f.name.trim()) {
      notify('اسم المجموعة مطلوب', 'error')
      return
    }
    const payload: ClassGroup = {
      id: f.id ?? uid('cg'),
      gradeId: f.gradeId,
      name: f.name.trim(),
      capacity: Number(f.capacity) || 0,
      day: f.day.trim() || undefined,
      time: f.time.trim() || undefined,
      price: f.price.trim() === '' ? undefined : Number(f.price),
      currency: f.currency,
      teacherName: f.teacherName.trim() || undefined,
      notes: f.notes.trim() || undefined,
      order: Number(f.order) || 0,
    }
    setData((prev) => {
      const list = prev.classGroups ?? []
      const exists = f.id && list.some((g) => g.id === f.id)
      return { ...prev, classGroups: exists ? list.map((g) => (g.id === f.id ? payload : g)) : [...list, payload] }
    })
    audit(f.id ? 'تعديل مجموعة' : 'إضافة مجموعة', payload.name)
    notify(f.id ? 'تم حفظ المجموعة' : 'تمت إضافة المجموعة')
    setGroupForm(null)
  }

  function removeGroup(id: string) {
    setData((prev) => ({
      ...prev,
      classGroups: (prev.classGroups ?? []).filter((g) => g.id !== id),
      students: prev.students.map((s) => (s.groupId === id ? { ...s, groupId: undefined } : s)),
    }))
    notify('تم حذف المجموعة', 'info')
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading title="الصفوف والمجموعات" subtitle="عرّف الهيكل الأكاديمي: صفوف دراسية تحتوي مجموعات ومواعيد وأسعار" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-bold text-navy">الصفوف الدراسية</h3>
            <RButton size="sm" variant="gold" onClick={() => setGradeForm(emptyGrade())}>
              <Plus /> صف جديد
            </RButton>
          </div>
          {grades.length === 0 ? (
            <EmptyState text="لا توجد صفوف بعد." />
          ) : (
            <ul className="flex flex-col gap-3">
              {grades.map((g) => {
                const count = groupsForGrade(data, g.id).length
                return (
                  <li key={g.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="font-semibold text-navy">{g.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {count} مجموعة • {g.monthlyFee != null ? fmtMoney(g.monthlyFee, g.currency ?? 'EGP') : 'بدون رسوم'}
                      </p>
                      {g.description && <p className="text-xs text-muted-foreground">{g.description}</p>}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <RButton
                        size="icon"
                        variant="ghost"
                        aria-label={`تعديل ${g.name}`}
                        onClick={() =>
                          setGradeForm({
                            id: g.id,
                            name: g.name,
                            order: String(g.order ?? 0),
                            monthlyFee: g.monthlyFee != null ? String(g.monthlyFee) : '',
                            currency: g.currency ?? 'EGP',
                            description: g.description ?? '',
                          })
                        }
                      >
                        <Pencil />
                      </RButton>
                      <RButton
                        size="icon"
                        variant="ghost"
                        aria-label={`حذف ${g.name}`}
                        className="hover:bg-crimson/10 hover:text-crimson"
                        onClick={() => removeGrade(g.id)}
                      >
                        <Trash2 />
                      </RButton>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-bold text-navy">المجموعات</h3>
            <RButton size="sm" variant="gold" onClick={() => setGroupForm(emptyGroup(grades[0]?.id ?? ''))}>
              <Plus /> مجموعة جديدة
            </RButton>
          </div>
          {groups.length === 0 ? (
            <EmptyState text="لا توجد مجموعات بعد." />
          ) : (
            <ul className="flex flex-col gap-3">
              {groups.map((g) => {
                const grade = grades.find((x) => x.id === g.gradeId)
                const students = studentsInGroup(data, g.id).length
                return (
                  <li key={g.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="font-semibold text-navy">{g.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {grade?.name ?? 'بدون صف'}
                        {g.day ? ` • ${g.day}` : ''}
                        {g.time ? ` • ${g.time}` : ''}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users className="size-3.5" /> {students} / {g.capacity}
                        {g.price != null ? ` • ${fmtMoney(g.price, g.currency ?? 'EGP')}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <RButton
                        size="icon"
                        variant="ghost"
                        aria-label={`تعديل ${g.name}`}
                        onClick={() =>
                          setGroupForm({
                            id: g.id,
                            name: g.name,
                            gradeId: g.gradeId,
                            capacity: String(g.capacity ?? 0),
                            day: g.day ?? '',
                            time: g.time ?? '',
                            price: g.price != null ? String(g.price) : '',
                            currency: g.currency ?? 'EGP',
                            teacherName: g.teacherName ?? '',
                            notes: g.notes ?? '',
                            order: String(g.order ?? 0),
                          })
                        }
                      >
                        <Pencil />
                      </RButton>
                      <RButton
                        size="icon"
                        variant="ghost"
                        aria-label={`حذف ${g.name}`}
                        className="hover:bg-crimson/10 hover:text-crimson"
                        onClick={() => removeGroup(g.id)}
                      >
                        <Trash2 />
                      </RButton>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <Modal open={gradeForm !== null} onClose={() => setGradeForm(null)} title={gradeForm?.id ? 'تعديل الصف' : 'صف جديد'}>
        {gradeForm && (
          <div className="flex flex-col gap-4">
            <Field label="اسم الصف">
              {(id) => <RInput id={id} value={gradeForm.name} onChange={(e) => setGradeForm({ ...gradeForm, name: e.target.value })} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="الترتيب">
                {(id) => (
                  <RInput id={id} dir="ltr" inputMode="numeric" value={gradeForm.order} onChange={(e) => setGradeForm({ ...gradeForm, order: e.target.value })} />
                )}
              </Field>
              <Field label="الرسوم الشهرية">
                {(id) => (
                  <RInput id={id} dir="ltr" inputMode="decimal" value={gradeForm.monthlyFee} onChange={(e) => setGradeForm({ ...gradeForm, monthlyFee: e.target.value })} />
                )}
              </Field>
              <Field label="العملة">
                {(id) => (
                  <RSelect id={id} value={gradeForm.currency} onChange={(e) => setGradeForm({ ...gradeForm, currency: e.target.value as Currency })}>
                    <option value="EGP">جنيه مصري</option>
                    <option value="USD">دولار</option>
                  </RSelect>
                )}
              </Field>
            </div>
            <Field label="الوصف">
              {(id) => <RTextarea id={id} value={gradeForm.description} onChange={(e) => setGradeForm({ ...gradeForm, description: e.target.value })} />}
            </Field>
            <div className="flex gap-2">
              <RButton variant="gold" onClick={() => saveGrade(gradeForm)}>
                حفظ
              </RButton>
              <RButton variant="ghost" onClick={() => setGradeForm(null)}>
                إلغاء
              </RButton>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={groupForm !== null} onClose={() => setGroupForm(null)} title={groupForm?.id ? 'تعديل المجموعة' : 'مجموعة جديدة'}>
        {groupForm && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم المجموعة">
                {(id) => <RInput id={id} value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} />}
              </Field>
              <Field label="الصف">
                {(id) => (
                  <RSelect id={id} value={groupForm.gradeId} onChange={(e) => setGroupForm({ ...groupForm, gradeId: e.target.value })}>
                    <option value="">— بدون —</option>
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </RSelect>
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="السعة">
                {(id) => (
                  <RInput id={id} dir="ltr" inputMode="numeric" value={groupForm.capacity} onChange={(e) => setGroupForm({ ...groupForm, capacity: e.target.value })} />
                )}
              </Field>
              <Field label="اليوم">
                {(id) => <RInput id={id} value={groupForm.day} onChange={(e) => setGroupForm({ ...groupForm, day: e.target.value })} placeholder="السبت" />}
              </Field>
              <Field label="الوقت">
                {(id) => <RInput id={id} value={groupForm.time} onChange={(e) => setGroupForm({ ...groupForm, time: e.target.value })} placeholder="5:00 م" />}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="السعر">
                {(id) => (
                  <RInput id={id} dir="ltr" inputMode="decimal" value={groupForm.price} onChange={(e) => setGroupForm({ ...groupForm, price: e.target.value })} />
                )}
              </Field>
              <Field label="العملة">
                {(id) => (
                  <RSelect id={id} value={groupForm.currency} onChange={(e) => setGroupForm({ ...groupForm, currency: e.target.value as Currency })}>
                    <option value="EGP">جنيه مصري</option>
                    <option value="USD">دولار</option>
                  </RSelect>
                )}
              </Field>
              <Field label="الترتيب">
                {(id) => (
                  <RInput id={id} dir="ltr" inputMode="numeric" value={groupForm.order} onChange={(e) => setGroupForm({ ...groupForm, order: e.target.value })} />
                )}
              </Field>
            </div>
            <Field label="اسم المعلم">
              {(id) => <RInput id={id} value={groupForm.teacherName} onChange={(e) => setGroupForm({ ...groupForm, teacherName: e.target.value })} />}
            </Field>
            <Field label="ملاحظات">
              {(id) => <RTextarea id={id} value={groupForm.notes} onChange={(e) => setGroupForm({ ...groupForm, notes: e.target.value })} />}
            </Field>
            <div className="flex gap-2">
              <RButton variant="gold" onClick={() => saveGroup(groupForm)}>
                حفظ
              </RButton>
              <RButton variant="ghost" onClick={() => setGroupForm(null)}>
                إلغاء
              </RButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
