'use client'

import { useId, useState } from 'react'
import { ImagePlus, Plus, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { Admin, PlatformSection } from '@/lib/types'
import { Card, EmptyState, Pill, RButton, RInput, SectionHeading } from '@/components/royal/ui'
import { InlineText } from './inline-text'

export function SettingsTab({ admin }: { admin: Admin }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        title="الإعدادات والأسماء"
        subtitle="غيّر اسم المنصة وأسماء الكورسات وأولياء الأمور، وأدر المجموعات والأقسام المنشورة للطلاب"
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <IdentityForm />
        <AdminPhoneForm admin={admin} />
        <GroupsEditor />
        <NamesEditor />
        <SectionsManager />
      </div>
    </div>
  )
}

const MAX_IMAGE_BYTES = 300 * 1024

type Notify = ReturnType<typeof usePlatform>['notify']

function pickImage(e: React.ChangeEvent<HTMLInputElement>, setImage: (dataUrl: string) => void, notify: Notify) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    notify('اختر ملف صورة صالحاً', 'error')
    return
  }
  if (file.size > MAX_IMAGE_BYTES) {
    notify('حجم الصورة يجب ألا يتجاوز 300 كيلوبايت', 'error')
    return
  }
  const reader = new FileReader()
  reader.onload = () => setImage(String(reader.result))
  reader.readAsDataURL(file)
}

function ImageField({
  id,
  label,
  alt,
  hint,
  value,
  onPick,
  onClear,
}: {
  id: string
  label: string
  alt: string
  hint: string
  value: string
  onPick: (e: React.ChangeEvent<HTMLInputElement>) => void
  onClear: () => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-navy">{label}</span>
      <div className="flex items-center gap-3">
        <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gold/50 bg-ivory">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL, not a static asset
            <img src={value} alt={alt} className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={id}
            className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-gold/50 bg-card px-3 text-xs font-semibold text-navy transition hover:bg-gold/10 focus-within:ring-2 focus-within:ring-gold/40"
          >
            اختيار صورة
            <input id={id} type="file" accept="image/*" className="sr-only" onChange={onPick} />
          </label>
          {value && (
            <RButton variant="ghost" size="sm" onClick={onClear}>
              إزالة
            </RButton>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

function FieldRow({
  label,
  name,
  defaultValue,
  dir,
}: {
  label: string
  name: string
  defaultValue: string
  dir?: 'ltr' | 'rtl'
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      <RInput id={id} name={name} defaultValue={defaultValue} dir={dir} />
    </div>
  )
}

function IdentityForm() {
  const { data, setData, notify } = usePlatform()
  const { platformName, subtitle, teacherName, brandIcon, teacherPhoto } = data.settings
  const [icon, setIcon] = useState(brandIcon ?? '')
  const [photo, setPhoto] = useState(teacherPhoto ?? '')

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const read = (key: string) => String(form.get(key) ?? '').trim()
    const next = { platformName: read('platformName'), subtitle: read('subtitle'), teacherName: read('teacherName') }
    if (!next.platformName) {
      notify('اسم المنصة مطلوب', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next, brandIcon: icon || undefined, teacherPhoto: photo || undefined },
    }))
    notify('تم حفظ هوية المنصة')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <h3 className="font-serif text-xl font-bold text-navy">هوية المنصة</h3>
      <form onSubmit={save} className="flex flex-col gap-4">
        <FieldRow label="اسم المنصة" name="platformName" defaultValue={platformName} />
        <FieldRow label="العنوان الفرعي" name="subtitle" defaultValue={subtitle} />
        <FieldRow label="اسم المعلم" name="teacherName" defaultValue={teacherName} />
        <ImageField
          id="brand-icon-input"
          label="شعار الأكاديمية"
          alt="شعار الأكاديمية"
          hint="يظهر في ترويسة المنصة وبطاقات الطلاب. PNG أو JPG حتى 300 كيلوبايت."
          value={icon}
          onPick={(e) => pickImage(e, setIcon, notify)}
          onClear={() => setIcon('')}
        />
        <ImageField
          id="teacher-photo-input"
          label="صورة المعلم"
          alt={`صورة ${teacherName}`}
          hint="تظهر في الصفحة الرئيسية وبوابة الطالب. PNG أو JPG حتى 300 كيلوبايت."
          value={photo}
          onPick={(e) => pickImage(e, setPhoto, notify)}
          onClear={() => setPhoto('')}
        />
        <RButton type="submit" variant="navy" className="self-start">
          حفظ الهوية
        </RButton>
      </form>
    </Card>
  )
}

function AdminPhoneForm({ admin }: { admin: Admin }) {
  const { setData, notify } = usePlatform()

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const phone = String(new FormData(e.currentTarget).get('phone') ?? '').replace(/[\s+-]/g, '')
    if (!/^\d{10,15}$/.test(phone)) {
      notify('أدخل رقم واتساب صحيحاً بالصيغة الدولية، مثال 2010XXXXXXXX', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      admins: prev.admins.map((a) => (a.id === admin.id ? { ...a, phone } : a)),
    }))
    notify('تم حفظ رقم واتساب الأدمن')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-serif text-xl font-bold text-navy">رقم واتساب الأدمن</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          تصلك على هذا الرقم إشعارات تسجيل الطلاب الجدد والسدادات من جرس الإشعارات.
        </p>
      </div>
      <form onSubmit={save} className="flex flex-col gap-4">
        <FieldRow label="رقم واتساب (بالصيغة الدولية)" name="phone" defaultValue={admin.phone ?? ''} dir="ltr" />
        <RButton type="submit" variant="navy" className="self-start">
          حفظ الرقم
        </RButton>
      </form>
    </Card>
  )
}

function GroupsEditor() {
  const { data, setData, notify } = usePlatform()
  const [draft, setDraft] = useState('')
  const groups = data.settings.groups

  function addGroup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const name = draft.trim()
    if (!name) return
    if (groups.includes(name)) {
      notify('هذه المجموعة موجودة بالفعل', 'error')
      return
    }
    setData((prev) => ({ ...prev, settings: { ...prev.settings, groups: [...prev.settings.groups, name] } }))
    setDraft('')
  }

  function removeGroup(name: string) {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, groups: prev.settings.groups.filter((g) => g !== name) },
      students: prev.students.map((s) => (s.group === name ? { ...s, group: '' } : s)),
    }))
    notify(`تم حذف ${name} وإلغاء تعيين طلابها`, 'info')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <h3 className="font-serif text-xl font-bold text-navy">المجموعات والفصول</h3>
      <ul className="flex flex-wrap gap-2">
        {groups.map((g) => (
          <li
            key={g}
            className="inline-flex items-center gap-1 rounded-full bg-gold/15 py-1 ps-3 pe-1 text-sm font-semibold text-navy"
          >
            {g}
            <button
              type="button"
              aria-label={`حذف ${g}`}
              onClick={() => removeGroup(g)}
              className="rounded-full p-1 text-muted-foreground hover:bg-crimson/10 hover:text-crimson"
            >
              <Trash2 className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={addGroup} className="flex gap-2">
        <label htmlFor="new-group" className="sr-only">
          اسم المجموعة الجديدة
        </label>
        <RInput
          id="new-group"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="اسم مجموعة جديدة"
        />
        <RButton type="submit" variant="navy">
          <Plus /> إضافة
        </RButton>
      </form>
    </Card>
  )
}

function NamesEditor() {
  const { data, setData } = usePlatform()

  function renameCourse(id: string, title: string) {
    setData((prev) => ({ ...prev, courses: prev.courses.map((c) => (c.id === id ? { ...c, title } : c)) }))
  }

  function renameParent(id: string, name: string) {
    setData((prev) => ({ ...prev, parents: prev.parents.map((p) => (p.id === id ? { ...p, name } : p)) }))
  }

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-2">
        <h3 className="font-serif text-xl font-bold text-navy">أسماء الكورسات</h3>
        <ul className="flex flex-col gap-2">
          {data.courses.map((c) => (
            <li key={c.id}>
              <InlineText
                value={c.title}
                label={`اسم الكورس ${c.title}`}
                onSave={(title) => renameCourse(c.id, title)}
                className="font-semibold text-navy"
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-serif text-xl font-bold text-navy">أسماء أولياء الأمور</h3>
        {data.parents.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا يوجد أولياء أمور بعد.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.parents.map((p) => (
              <li key={p.id}>
                <InlineText
                  value={p.name}
                  label={`اسم ولي الأمر ${p.name}`}
                  onSave={(name) => renameParent(p.id, name)}
                  className="font-semibold text-navy"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

function SectionsManager() {
  const { data, setData, notify } = usePlatform()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  function addSection(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!title.trim() || !body.trim()) {
      notify('أكمل عنوان القسم ونصه', 'error')
      return
    }
    const section: PlatformSection = { id: uid('sec'), title: title.trim(), body: body.trim(), active: true }
    setData((prev) => ({ ...prev, sections: [...prev.sections, section] }))
    setTitle('')
    setBody('')
    notify('تمت إضافة القسم وظهر للطلاب')
  }

  function patchSection(id: string, patch: Partial<PlatformSection>) {
    setData((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
  }

  function removeSection(id: string) {
    setData((prev) => ({ ...prev, sections: prev.sections.filter((s) => s.id !== id) }))
  }

  return (
    <Card className="flex flex-col gap-5 p-5 lg:col-span-2">
      <div className="flex flex-col gap-1">
        <h3 className="font-serif text-xl font-bold text-navy">الأقسام والإعلانات</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          الأقسام المنشورة تظهر للطلاب في أعلى بوابتهم. يمكنك إخفاء أي قسم دون حذفه.
        </p>
      </div>
      <form onSubmit={addSection} className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
        <label htmlFor="section-title" className="sr-only">
          عنوان القسم
        </label>
        <RInput
          id="section-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان القسم الجديد"
        />
        <label htmlFor="section-body" className="sr-only">
          نص القسم
        </label>
        <RInput
          id="section-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="نص الإعلان"
        />
        <RButton type="submit" variant="gold">
          <Plus /> إضافة قسم جديد
        </RButton>
      </form>

      {data.sections.length === 0 ? (
        <EmptyState text="لا توجد أقسام بعد. أضف أول إعلان ليظهر للطلاب." />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.sections.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <InlineText
                  value={s.title}
                  label="عنوان القسم"
                  onSave={(next) => patchSection(s.id, { title: next })}
                  className="font-semibold text-navy"
                />
                <InlineText
                  value={s.body}
                  label="نص القسم"
                  onSave={(next) => patchSection(s.id, { body: next })}
                  className="text-sm text-muted-foreground"
                />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Pill tone={s.active ? 'emerald' : 'muted'}>{s.active ? 'منشور' : 'مخفي'}</Pill>
                <RButton variant="outline" size="sm" onClick={() => patchSection(s.id, { active: !s.active })}>
                  {s.active ? 'إخفاء' : 'نشر'}
                </RButton>
                <RButton
                  variant="ghost"
                  size="icon"
                  aria-label={`حذف ${s.title}`}
                  className="hover:bg-crimson/10 hover:text-crimson"
                  onClick={() => removeSection(s.id)}
                >
                  <Trash2 />
                </RButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
