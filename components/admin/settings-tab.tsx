'use client'

import { useId, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Link, ListChecks, Megaphone, Palette, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { uid } from '@/lib/platform'
import type { Admin, CustomLink, LandingSectionConfig, PlatformSection, TickerItem } from '@/lib/types'
import { Card, EmptyState, Pill, RButton, RInput, SectionHeading } from '@/components/royal/ui'
import { cn } from '@/lib/utils'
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
        <BrandStudio />
        <TickerControl />
        <FeaturesToggles />
        <CustomLinksManager />
        <LandingSectionsManager />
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

function CardTitle({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 text-gold">
        {icon}
      </span>
      <div className="flex flex-col gap-0.5">
        <h3 className="font-serif text-xl font-bold text-navy">{title}</h3>
        {hint && <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
    </div>
  )
}

function BrandStudio() {
  const { data, patchSettings, notify } = usePlatform()
  const s = data.settings
  const [bg, setBg] = useState(s.backgroundImage ?? '')
  const [overlay, setOverlay] = useState(s.backgroundOverlay ?? 1)
  const [blur, setBlur] = useState(s.backgroundBlur ?? 0)
  const [gold, setGold] = useState(s.themeGold ?? '#c5a059')
  const [navy, setNavy] = useState(s.themeNavy ?? '#0b132b')
  const [favicon, setFavicon] = useState(s.faviconUrl ?? '')
  const [browserTitle, setBrowserTitle] = useState(s.browserTitle ?? '')

  function save() {
    patchSettings({
      backgroundImage: bg || undefined,
      backgroundOverlay: overlay,
      backgroundBlur: blur,
      themeGold: gold || undefined,
      themeNavy: navy || undefined,
      faviconUrl: favicon.trim() || undefined,
      browserTitle: browserTitle.trim() || undefined,
    })
    notify('تم حفظ هوية الواجهة والخلفية')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardTitle
        icon={<Palette className="size-4" />}
        title="استوديو الهوية والخلفية"
        hint="اضبط خلفية المنصة والألوان الأساسية واسم التبويب وأيقونته."
      />
      <ImageField
        id="brand-background-input"
        label="صورة الخلفية"
        alt="خلفية المنصة"
        hint="تظهر خلف الواجهة الرئيسية. PNG أو JPG حتى 300 كيلوبايت، أو ألصق رابطاً مباشراً بالأسفل."
        value={bg}
        onPick={(e) => pickImage(e, setBg, notify)}
        onClear={() => setBg('')}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="brand-background-url" className="text-sm font-semibold text-navy">
          رابط صورة الخلفية
        </label>
        <RInput
          id="brand-background-url"
          dir="ltr"
          value={bg}
          onChange={(e) => setBg(e.target.value)}
          placeholder="https://example.com/background.jpg"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="brand-overlay" className="text-sm font-semibold text-navy">
            شفافية الطبقة العلوية
          </label>
          <span className="tabular-nums text-xs font-bold text-muted-foreground">{overlay.toFixed(2)}</span>
        </div>
        <input
          id="brand-overlay"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={overlay}
          onChange={(e) => setOverlay(Number(e.target.value))}
          className="w-full cursor-pointer accent-gold"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="brand-blur" className="text-sm font-semibold text-navy">
            ضبابية الخلفية
          </label>
          <span className="tabular-nums text-xs font-bold text-muted-foreground">{blur}px</span>
        </div>
        <input
          id="brand-blur"
          type="range"
          min={0}
          max={20}
          step={1}
          value={blur}
          onChange={(e) => setBlur(Number(e.target.value))}
          className="w-full cursor-pointer accent-gold"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-gold" className="text-sm font-semibold text-navy">
            اللون الذهبي
          </label>
          <input
            id="brand-gold"
            type="color"
            value={gold}
            onChange={(e) => setGold(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg border border-input bg-card p-1"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-navy" className="text-sm font-semibold text-navy">
            اللون الكحلي
          </label>
          <input
            id="brand-navy"
            type="color"
            value={navy}
            onChange={(e) => setNavy(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg border border-input bg-card p-1"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="brand-favicon" className="text-sm font-semibold text-navy">
          رابط أيقونة التبويب (Favicon)
        </label>
        <RInput
          id="brand-favicon"
          dir="ltr"
          value={favicon}
          onChange={(e) => setFavicon(e.target.value)}
          placeholder="https://example.com/favicon.png"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="brand-browser-title" className="text-sm font-semibold text-navy">
          اسم تبويب المتصفح
        </label>
        <RInput
          id="brand-browser-title"
          value={browserTitle}
          onChange={(e) => setBrowserTitle(e.target.value)}
          placeholder={s.platformName}
        />
      </div>
      <RButton type="button" variant="navy" className="self-start" onClick={save}>
        حفظ الهوية
      </RButton>
    </Card>
  )
}

function TickerControl() {
  const { data, setData, patchSettings, notify } = usePlatform()
  const s = data.settings
  const items = data.ticker ?? []
  const [draft, setDraft] = useState('')

  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setData((prev) => ({ ...prev, ticker: [...(prev.ticker ?? []), { id: uid('tk'), text, active: true }] }))
    setDraft('')
    notify('تمت إضافة عنصر للشريط')
  }

  function patchItem(id: string, patch: Partial<TickerItem>) {
    setData((prev) => ({ ...prev, ticker: (prev.ticker ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  }

  function removeItem(id: string) {
    setData((prev) => ({ ...prev, ticker: (prev.ticker ?? []).filter((t) => t.id !== id) }))
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardTitle
        icon={<Megaphone className="size-4" />}
        title="شريط الإعلان (Ticker)"
        hint="نص متحرك يظهر أعلى الواجهة الرئيسية. أضف عدة عبارات لتتبدّل باستمرار."
      />
      <label className="flex items-center gap-2 text-sm font-semibold text-navy">
        <input
          type="checkbox"
          checked={s.tickerEnabled ?? true}
          onChange={(e) => patchSettings({ tickerEnabled: e.target.checked })}
          className="size-4 cursor-pointer accent-gold"
        />
        تشغيل شريط الإعلان
      </label>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ticker-speed" className="text-sm font-semibold text-navy">
            السرعة (بالثواني)
          </label>
          <RInput
            id="ticker-speed"
            type="number"
            min={5}
            max={120}
            value={s.tickerSpeed ?? 22}
            onChange={(e) => patchSettings({ tickerSpeed: Number(e.target.value) || 22 })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ticker-colors" className="text-sm font-semibold text-navy">
            الألوان
          </label>
          <RInput
            id="ticker-colors"
            dir="ltr"
            value={s.tickerColors ?? ''}
            onChange={(e) => patchSettings({ tickerColors: e.target.value })}
            placeholder="#C5A059"
          />
        </div>
      </div>
      {items.length === 0 ? (
        <EmptyState text="لا توجد عناصر في الشريط بعد. أضف أول عبارة ليظهر الشريط أعلى الصفحة." />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((t) => (
            <li key={t.id} className="flex items-center gap-2 rounded-xl border border-border p-2">
              <RInput
                value={t.text}
                onChange={(e) => patchItem(t.id, { text: e.target.value })}
                aria-label="نص العنصر"
              />
              <RButton
                variant="ghost"
                size="icon"
                aria-label={t.active ? 'إخفاء العنصر' : 'إظهار العنصر'}
                className={t.active ? 'text-emerald' : 'text-muted-foreground'}
                onClick={() => patchItem(t.id, { active: !t.active })}
              >
                {t.active ? <Eye /> : <EyeOff />}
              </RButton>
              <RButton
                variant="ghost"
                size="icon"
                aria-label="حذف العنصر"
                className="hover:bg-crimson/10 hover:text-crimson"
                onClick={() => removeItem(t.id)}
              >
                <Trash2 />
              </RButton>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={addItem} className="flex gap-2">
        <label htmlFor="ticker-new" className="sr-only">
          عنصر جديد للشريط
        </label>
        <RInput
          id="ticker-new"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="عبارة جديدة تظهر في الشريط"
        />
        <RButton type="submit" variant="gold">
          <Plus /> إضافة
        </RButton>
      </form>
    </Card>
  )
}

const FEATURES: Array<{ id: string; label: string }> = [
  { id: 'ticker', label: 'شريط الإعلان' },
  { id: 'hero', label: 'الواجهة الرئيسية' },
  { id: 'counters', label: 'الأرقام' },
  { id: 'courseCards', label: 'بطاقات الكورسات' },
  { id: 'preview', label: 'المعاينة' },
  { id: 'diagnostic', label: 'اختبار التحديد' },
  { id: 'packages', label: 'الباقات' },
  { id: 'steps', label: 'الخطوات' },
  { id: 'schedule', label: 'المواعيد' },
  { id: 'honor', label: 'لوحة الشرف' },
  { id: 'testimonials', label: 'آراء الطلاب' },
  { id: 'faq', label: 'الأسئلة الشائعة' },
  { id: 'whatsapp', label: 'زر واتساب العائم' },
  { id: 'bottomNav', label: 'شريط التنقل السفلي' },
]

function FeaturesToggles() {
  const { data, patchSettings } = usePlatform()
  const features = data.settings.features ?? {}

  function toggle(id: string) {
    const enabled = features[id] !== false
    patchSettings({ features: { ...features, [id]: !enabled } })
  }

  return (
    <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
      <CardTitle
        icon={<SlidersHorizontal className="size-4" />}
        title="مفاتيح المزايا"
        hint="شغّل أو أطفئ أي قسم في الواجهة الرئيسية. يظهر القسم عند تفعيله هنا ووجوده ضمن منشئ الأقسام بالأسفل."
      />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const on = features[f.id] !== false
          return (
            <button
              key={f.id}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => toggle(f.id)}
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                on ? 'border-emerald/40 bg-emerald/10 text-navy' : 'border-border bg-muted text-muted-foreground',
              )}
            >
              <span>{f.label}</span>
              <span
                className={cn(
                  'inline-flex h-5 w-9 shrink-0 items-center rounded-full px-0.5 transition',
                  on ? 'justify-end bg-emerald' : 'justify-start bg-border',
                )}
              >
                <span className="size-4 rounded-full bg-ivory shadow" />
              </span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

function CustomLinksManager() {
  const { data, setData, notify } = usePlatform()
  const links = data.customLinks ?? []
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState('')

  function addLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nextLabel = label.trim()
    const nextUrl = url.trim()
    if (!nextLabel || !nextUrl) {
      notify('أكمل اسم الرابط وعنوانه', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      customLinks: [...(prev.customLinks ?? []), { id: uid('link'), label: nextLabel, url: nextUrl, active: true }],
    }))
    setLabel('')
    setUrl('')
    notify('تمت إضافة الرابط')
  }

  function patchLink(id: string, patch: Partial<CustomLink>) {
    setData((prev) => ({
      ...prev,
      customLinks: (prev.customLinks ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }))
  }

  function removeLink(id: string) {
    setData((prev) => ({ ...prev, customLinks: (prev.customLinks ?? []).filter((x) => x.id !== id) }))
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardTitle
        icon={<Link className="size-4" />}
        title="روابط منطقة تسجيل الدخول"
        hint="روابط سريعة (تليجرام، يوتيوب، إعلان) تظهر قرب منطقة الدخول."
      />
      <form onSubmit={addLink} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <label htmlFor="link-label" className="sr-only">
          اسم الرابط
        </label>
        <RInput id="link-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="اسم الرابط" />
        <label htmlFor="link-url" className="sr-only">
          عنوان الرابط
        </label>
        <RInput
          id="link-url"
          dir="ltr"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://t.me/..."
        />
        <RButton type="submit" variant="gold">
          <Plus /> إضافة
        </RButton>
      </form>
      {links.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد روابط بعد.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {links.map((l) => (
            <li key={l.id} className="flex items-center gap-2 rounded-xl border border-border p-2">
              <RInput
                value={l.label}
                onChange={(e) => patchLink(l.id, { label: e.target.value })}
                aria-label="اسم الرابط"
              />
              <RInput
                dir="ltr"
                value={l.url}
                onChange={(e) => patchLink(l.id, { url: e.target.value })}
                aria-label="عنوان الرابط"
              />
              <RButton
                variant="ghost"
                size="icon"
                aria-label={l.active === false ? 'تفعيل الرابط' : 'تعطيل الرابط'}
                className={l.active === false ? 'text-muted-foreground' : 'text-emerald'}
                onClick={() => patchLink(l.id, { active: l.active === false })}
              >
                {l.active === false ? <EyeOff /> : <Eye />}
              </RButton>
              <RButton
                variant="ghost"
                size="icon"
                aria-label="حذف الرابط"
                className="hover:bg-crimson/10 hover:text-crimson"
                onClick={() => removeLink(l.id)}
              >
                <Trash2 />
              </RButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LandingSectionsManager() {
  const { data, setData, notify } = usePlatform()
  const sections = [...(data.landingSections ?? [])].sort((a, b) => a.order - b.order)

  function addSection() {
    const maxOrder = sections.reduce((m, x) => Math.max(m, x.order), 0)
    setData((prev) => ({
      ...prev,
      landingSections: [...(prev.landingSections ?? []), { id: uid('ls'), title: 'قسم جديد', visible: true, order: maxOrder + 1 }],
    }))
    notify('تمت إضافة قسم جديد')
  }

  function patchSection(id: string, patch: Partial<LandingSectionConfig>) {
    setData((prev) => ({
      ...prev,
      landingSections: (prev.landingSections ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }))
  }

  function removeSection(id: string) {
    setData((prev) => ({ ...prev, landingSections: (prev.landingSections ?? []).filter((x) => x.id !== id) }))
  }

  function move(id: string, dir: -1 | 1) {
    setData((prev) => {
      const list = [...(prev.landingSections ?? [])].sort((a, b) => a.order - b.order)
      const i = list.findIndex((x) => x.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return prev
      const a = list[i]
      const b = list[j]
      return {
        ...prev,
        landingSections: (prev.landingSections ?? []).map((x) =>
          x.id === a.id ? { ...x, order: b.order } : x.id === b.id ? { ...x, order: a.order } : x,
        ),
      }
    })
  }

  return (
    <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
      <div className="flex items-start justify-between gap-3">
        <CardTitle
          icon={<ListChecks className="size-4" />}
          title="منشئ الأقسام والواجهة"
          hint="رتّب أقسام الصفحة الرئيسية وأظهرها أو أخفِها."
        />
        <RButton type="button" variant="gold" onClick={addSection}>
          <Plus /> إضافة قسم
        </RButton>
      </div>
      {sections.length === 0 ? (
        <EmptyState text="لا توجد أقسام بعد. أضف أول قسم لتنظيم الواجهة الرئيسية." />
      ) : (
        <ul className="flex flex-col gap-3">
          {sections.map((s, idx) => (
            <li key={s.id} className="flex flex-col gap-3 rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground tabular-nums">#{s.order}</span>
                <RInput
                  value={s.title}
                  onChange={(e) => patchSection(s.id, { title: e.target.value })}
                  aria-label="عنوان القسم"
                />
                <Pill tone={s.visible ? 'emerald' : 'muted'}>{s.visible ? 'ظاهر' : 'مخفي'}</Pill>
                <RButton
                  variant="ghost"
                  size="icon"
                  aria-label="تحريك للأعلى"
                  disabled={idx === 0}
                  onClick={() => move(s.id, -1)}
                >
                  <ArrowUp />
                </RButton>
                <RButton
                  variant="ghost"
                  size="icon"
                  aria-label="تحريك للأسفل"
                  disabled={idx === sections.length - 1}
                  onClick={() => move(s.id, 1)}
                >
                  <ArrowDown />
                </RButton>
                <RButton
                  variant="ghost"
                  size="icon"
                  aria-label={s.visible ? 'إخفاء القسم' : 'إظهار القسم'}
                  className={s.visible ? 'text-emerald' : 'text-muted-foreground'}
                  onClick={() => patchSection(s.id, { visible: !s.visible })}
                >
                  {s.visible ? <Eye /> : <EyeOff />}
                </RButton>
                <RButton
                  variant="ghost"
                  size="icon"
                  aria-label="حذف القسم"
                  className="hover:bg-crimson/10 hover:text-crimson"
                  onClick={() => removeSection(s.id)}
                >
                  <Trash2 />
                </RButton>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-navy">
                  الوصف
                  <RInput
                    value={s.body ?? ''}
                    onChange={(e) => patchSection(s.id, { body: e.target.value })}
                    placeholder="نص اختياري"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-navy">
                  نص الرابط
                  <RInput
                    value={s.linkLabel ?? ''}
                    onChange={(e) => patchSection(s.id, { linkLabel: e.target.value })}
                    placeholder="مثال: اعرف المزيد"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-navy">
                  عنوان الرابط
                  <RInput
                    dir="ltr"
                    value={s.linkUrl ?? ''}
                    onChange={(e) => patchSection(s.id, { linkUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
