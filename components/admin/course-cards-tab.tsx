'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Pencil, Plus, Trash2, Upload, X } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtMoney, gradeLevels, uid } from '@/lib/platform'
import type { CardMode, CourseCardItem, Currency, Enrollment } from '@/lib/types'
import {
  Card,
  EmptyState,
  Field,
  Modal,
  Pill,
  RButton,
  RInput,
  RSelect,
  RTextarea,
  SectionHeading,
} from '@/components/royal/ui'

const MAX_IMAGE_BYTES = 300 * 1024
const CATEGORY_SUGGESTIONS = ['شهري', 'باقة', 'معسكر', 'مجاني']

interface CardForm {
  id?: string
  title: string
  description: string
  coverImage: string
  gradeId: string
  groupIds: string[]
  category: string
  teacherName: string
  teacherAvatar: string
  price: string
  oldPrice: string
  currency: Currency
  durationDays: string
  badgesText: string
  opensAt: string
  closesAt: string
  mode: CardMode
  countdownTo: string
  linkedSessionIds: string[]
  linkedLessonIds: string[]
  previewVideoUrl: string
  order: string
  visible: boolean
}

function emptyForm(): CardForm {
  return {
    title: '',
    description: '',
    coverImage: '',
    gradeId: '',
    groupIds: [],
    category: '',
    teacherName: '',
    teacherAvatar: '',
    price: '',
    oldPrice: '',
    currency: 'EGP',
    durationDays: '30',
    badgesText: '',
    opensAt: '',
    closesAt: '',
    mode: 'flexible',
    countdownTo: '',
    linkedSessionIds: [],
    linkedLessonIds: [],
    previewVideoUrl: '',
    order: '0',
    visible: true,
  }
}

function toForm(card: CourseCardItem): CardForm {
  return {
    id: card.id,
    title: card.title,
    description: card.description ?? '',
    coverImage: card.coverImage ?? '',
    gradeId: card.gradeId ?? '',
    groupIds: card.groupIds ?? [],
    category: card.category ?? '',
    teacherName: card.teacherName ?? '',
    teacherAvatar: card.teacherAvatar ?? '',
    price: card.price != null ? String(card.price) : '',
    oldPrice: card.oldPrice != null ? String(card.oldPrice) : '',
    currency: card.currency ?? 'EGP',
    durationDays: card.durationDays != null ? String(card.durationDays) : '30',
    badgesText: (card.badges ?? []).join('، '),
    opensAt: card.opensAt ?? '',
    closesAt: card.closesAt ?? '',
    mode: card.mode ?? 'flexible',
    countdownTo: card.countdownTo ?? '',
    linkedSessionIds: card.linkedSessionIds ?? [],
    linkedLessonIds: card.linkedLessonIds ?? [],
    previewVideoUrl: card.previewVideoUrl ?? '',
    order: String(card.order ?? 0),
    visible: card.visible ?? true,
  }
}

function parseBadges(text: string): string[] {
  return text
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function CourseCardsTab() {
  const { data, setData, notify, audit } = usePlatform()
  const [form, setForm] = useState<CardForm | null>(null)

  const grades = useMemo(() => gradeLevels(data), [data])
  const groups = data.classGroups ?? []
  const cards = useMemo(
    () => [...(data.courseCards ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [data.courseCards],
  )
  const lessons = useMemo(
    () => data.courses.flatMap((c) => c.lessons.map((l) => ({ id: l.id, label: `${c.title} — ${l.title}` }))),
    [data.courses],
  )
  const enrollments = data.enrollments ?? []

  function save(f: CardForm) {
    if (!f.title.trim()) {
      notify('عنوان البطاقة مطلوب', 'error')
      return
    }
    const payload: CourseCardItem = {
      id: f.id ?? uid('card'),
      title: f.title.trim(),
      description: f.description.trim() || undefined,
      coverImage: f.coverImage || undefined,
      gradeId: f.gradeId || undefined,
      groupIds: f.groupIds,
      category: f.category.trim() || undefined,
      teacherName: f.teacherName.trim() || undefined,
      teacherAvatar: f.teacherAvatar || undefined,
      price: f.price.trim() === '' ? undefined : Number(f.price),
      oldPrice: f.oldPrice.trim() === '' ? undefined : Number(f.oldPrice),
      currency: f.currency,
      durationDays: f.durationDays.trim() === '' ? undefined : Number(f.durationDays),
      badges: parseBadges(f.badgesText),
      opensAt: f.opensAt || undefined,
      closesAt: f.closesAt || undefined,
      mode: f.mode,
      countdownTo: f.countdownTo || undefined,
      linkedSessionIds: f.linkedSessionIds,
      linkedLessonIds: f.linkedLessonIds,
      previewVideoUrl: f.previewVideoUrl.trim() || undefined,
      order: Number(f.order) || 0,
      visible: f.visible,
    }
    setData((prev) => {
      const list = prev.courseCards ?? []
      const exists = f.id && list.some((c) => c.id === f.id)
      return {
        ...prev,
        courseCards: exists ? list.map((c) => (c.id === f.id ? payload : c)) : [...list, payload],
      }
    })
    audit(f.id ? 'تعديل بطاقة كورس' : 'إضافة بطاقة كورس', payload.title)
    notify(f.id ? 'تم حفظ تعديلات البطاقة' : 'تمت إضافة البطاقة')
    setForm(null)
  }

  function duplicate(card: CourseCardItem) {
    const copy: CourseCardItem = { ...card, id: uid('card'), title: `${card.title} (نسخة)`, order: (card.order ?? 0) + 1 }
    setData((prev) => ({ ...prev, courseCards: [...(prev.courseCards ?? []), copy] }))
    notify('تم نسخ البطاقة')
  }

  function remove(id: string) {
    setData((prev) => ({ ...prev, courseCards: (prev.courseCards ?? []).filter((c) => c.id !== id) }))
    notify('تم حذف البطاقة', 'info')
  }

  function toggleVisible(card: CourseCardItem) {
    setData((prev) => ({
      ...prev,
      courseCards: (prev.courseCards ?? []).map((c) => (c.id === card.id ? { ...c, visible: !(c.visible ?? true) } : c)),
    }))
  }

  function move(card: CourseCardItem, dir: -1 | 1) {
    const idx = cards.findIndex((c) => c.id === card.id)
    const target = cards[idx + dir]
    if (!target) return
    const a = card.order ?? 0
    const b = target.order ?? 0
    setData((prev) => ({
      ...prev,
      courseCards: (prev.courseCards ?? []).map((c) => {
        if (c.id === card.id) return { ...c, order: b }
        if (c.id === target.id) return { ...c, order: a }
        return c
      }),
    }))
  }

  function acceptEnrollment(en: Enrollment) {
    const card = cards.find((c) => c.id === en.cardId)
    const days = card?.durationDays ?? 30
    const now = new Date()
    setData((prev) => ({
      ...prev,
      enrollments: (prev.enrollments ?? []).map((e) =>
        e.id === en.id
          ? {
              ...e,
              status: 'active',
              startedAt: now.toISOString(),
              expiresAt: new Date(now.getTime() + days * 86_400_000).toISOString(),
            }
          : e,
      ),
    }))
    audit('تفعيل اشتراك بطاقة', `${en.studentId} — ${days} يوم`)
    notify('تم تفعيل الاشتراك')
  }

  function rejectEnrollment(en: Enrollment) {
    setData((prev) => ({
      ...prev,
      enrollments: (prev.enrollments ?? []).map((e) => (e.id === en.id ? { ...e, status: 'expired' } : e)),
    }))
    notify('تم رفض طلب الاشتراك', 'info')
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="بطاقات الكورسات"
        subtitle="أنشئ بطاقات اشتراك غير محدودة، أدر الجرافيك والأسعار، وراجع طلبات الاشتراك"
        action={
          <RButton variant="gold" onClick={() => setForm(emptyForm())}>
            <Plus /> بطاقة جديدة
          </RButton>
        }
      />

      {cards.length === 0 ? (
        <EmptyState text="لا توجد بطاقات بعد. ابدأ بإنشاء أول بطاقة كورس." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cards.map((card) => {
            const cardEnrolls = enrollments.filter((e) => e.cardId === card.id)
            const pending = cardEnrolls.filter((e) => e.status === 'pending')
            const active = cardEnrolls.filter((e) => e.status === 'active')
            const paid = data.payments.filter((p) => p.cardId === card.id && p.status === 'paid').reduce((s, p) => s + p.amount, 0)
            const revenue = paid > 0 ? paid : (card.price ?? 0) * active.length
            return (
              <Card key={card.id} lift className="flex flex-col gap-4 p-5">
                <div className="flex items-start gap-4">
                  <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gold/30 bg-ivory">
                    {card.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL / remote URL
                      <img src={card.coverImage} alt={card.title} className="size-full object-cover" />
                    ) : (
                      <EyeOff className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-serif text-lg font-bold text-navy">{card.title}</h3>
                      <Pill tone={card.visible ?? true ? 'emerald' : 'muted'}>{card.visible ?? true ? 'ظاهرة' : 'مخفية'}</Pill>
                    </div>
                    {card.category && <Pill tone="gold">{card.category}</Pill>}
                    <p className="text-sm text-muted-foreground">
                      {fmtMoney(card.price ?? 0, card.currency ?? 'EGP')}
                      {card.oldPrice ? <span className="ms-2 text-xs line-through">{fmtMoney(card.oldPrice, card.currency ?? 'EGP')}</span> : null}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-muted/60 p-2">
                    <p className="text-xs text-muted-foreground">طلبات معلّقة</p>
                    <p className="font-bold text-navy">{pending.length}</p>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-2">
                    <p className="text-xs text-muted-foreground">المشتركون</p>
                    <p className="font-bold text-navy">{active.length}</p>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-2">
                    <p className="text-xs text-muted-foreground">الإيراد</p>
                    <p className="font-bold text-emerald">{fmtMoney(revenue, card.currency ?? 'EGP')}</p>
                  </div>
                </div>

                {pending.length > 0 && (
                  <div className="flex flex-col gap-2 rounded-xl border border-gold/30 bg-gold/5 p-3">
                    <p className="text-xs font-bold text-navy">طلبات بانتظار الموافقة</p>
                    {pending.map((en) => {
                      const student = data.students.find((s) => s.id === en.studentId)
                      return (
                        <div key={en.id} className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm text-navy">{student?.name ?? en.studentId}</span>
                          <span className="flex gap-1">
                            <RButton size="sm" variant="emerald" onClick={() => acceptEnrollment(en)}>
                              قبول
                            </RButton>
                            <RButton size="sm" variant="outline" onClick={() => rejectEnrollment(en)}>
                              رفض
                            </RButton>
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <RButton size="sm" variant="outline" onClick={() => setForm(toForm(card))}>
                    <Pencil /> تعديل
                  </RButton>
                  <RButton size="sm" variant="ghost" onClick={() => duplicate(card)}>
                    <Copy /> نسخ
                  </RButton>
                  <RButton size="sm" variant="ghost" onClick={() => toggleVisible(card)}>
                    {card.visible ?? true ? <EyeOff /> : <Eye />}
                    {card.visible ?? true ? 'إخفاء' : 'إظهار'}
                  </RButton>
                  <span className="flex gap-1">
                    <RButton size="icon" variant="ghost" aria-label="تحريك لأعلى" onClick={() => move(card, -1)}>
                      <ArrowUp />
                    </RButton>
                    <RButton size="icon" variant="ghost" aria-label="تحريك لأسفل" onClick={() => move(card, 1)}>
                      <ArrowDown />
                    </RButton>
                  </span>
                  <RButton
                    size="icon"
                    variant="ghost"
                    aria-label={`حذف ${card.title}`}
                    className="ms-auto hover:bg-crimson/10 hover:text-crimson"
                    onClick={() => remove(card.id)}
                  >
                    <Trash2 />
                  </RButton>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={form !== null} onClose={() => setForm(null)} title={form?.id ? 'تعديل البطاقة' : 'بطاقة جديدة'} size="xl">
        {form && (
          <CardFormView
            form={form}
            onChange={setForm}
            onSave={save}
            onCancel={() => setForm(null)}
            grades={grades}
            groups={groups}
            sessions={data.sessions}
            lessons={lessons}
            notify={notify}
          />
        )}
      </Modal>
    </div>
  )
}

function CardFormView({
  form,
  onChange,
  onSave,
  onCancel,
  grades,
  groups,
  sessions,
  lessons,
  notify,
}: {
  form: CardForm
  onChange: (f: CardForm) => void
  onSave: (f: CardForm) => void
  onCancel: () => void
  grades: ReturnType<typeof gradeLevels>
  groups: NonNullable<ReturnType<typeof usePlatform>['data']['classGroups']>
  sessions: NonNullable<ReturnType<typeof usePlatform>['data']['sessions']>
  lessons: Array<{ id: string; label: string }>
  notify: ReturnType<typeof usePlatform>['notify']
}) {
  const set = <K extends keyof CardForm>(key: K, value: CardForm[K]) => onChange({ ...form, [key]: value })

  function toggleArray(key: 'groupIds' | 'linkedSessionIds' | 'linkedLessonIds', id: string) {
    const list = form[key]
    set(key, list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  }

  function pickCover(e: React.ChangeEvent<HTMLInputElement>) {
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
    reader.onload = () => set('coverImage', String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
      <div className="flex flex-col gap-4">
        <Field label="عنوان البطاقة">
          {(id) => <RInput id={id} value={form.title} onChange={(e) => set('title', e.target.value)} />}
        </Field>
        <Field label="الوصف">
          {(id) => <RTextarea id={id} value={form.description} onChange={(e) => set('description', e.target.value)} />}
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-navy">صورة الغلاف</span>
          <div className="flex items-center gap-3">
            <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gold/50 bg-ivory">
              {form.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL / remote URL
                <img src={form.coverImage} alt="غلاف البطاقة" className="size-full object-cover" />
              ) : (
                <Upload className="size-5 text-muted-foreground" aria-hidden />
              )}
            </span>
            <div className="flex flex-1 flex-col gap-2">
              <RInput
                value={form.coverImage.startsWith('data:') ? '' : form.coverImage}
                onChange={(e) => set('coverImage', e.target.value)}
                placeholder="أو الصق رابط صورة"
                dir="ltr"
              />
              <label className="inline-flex h-8 w-fit cursor-pointer items-center rounded-lg border border-gold/50 bg-card px-3 text-xs font-semibold text-navy transition hover:bg-gold/10">
                رفع من الجهاز
                <input type="file" accept="image/*" className="sr-only" onChange={pickCover} />
              </label>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الصف">
            {(id) => (
              <RSelect id={id} value={form.gradeId} onChange={(e) => set('gradeId', e.target.value)}>
                <option value="">— بدون —</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
          <Field label="التصنيف" hint={`مقترحات: ${CATEGORY_SUGGESTIONS.join(' / ')}`}>
            {(id) => <RInput id={id} value={form.category} onChange={(e) => set('category', e.target.value)} />}
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-navy">المجموعات</span>
          {groups.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد مجموعات معرّفة.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const on = form.groupIds.includes(g.id)
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleArray('groupIds', g.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      on ? 'border-gold bg-gold/15 text-navy' : 'border-border text-muted-foreground hover:border-gold/50'
                    }`}
                  >
                    {g.name}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="اسم المعلم">
            {(id) => <RInput id={id} value={form.teacherName} onChange={(e) => set('teacherName', e.target.value)} />}
          </Field>
          <Field label="رابط صورة المعلم">
            {(id) => <RInput id={id} value={form.teacherAvatar} onChange={(e) => set('teacherAvatar', e.target.value)} dir="ltr" />}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="السعر">
            {(id) => <RInput id={id} dir="ltr" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} />}
          </Field>
          <Field label="السعر قبل الخصم">
            {(id) => <RInput id={id} dir="ltr" inputMode="decimal" value={form.oldPrice} onChange={(e) => set('oldPrice', e.target.value)} />}
          </Field>
          <Field label="العملة">
            {(id) => (
              <RSelect id={id} value={form.currency} onChange={(e) => set('currency', e.target.value as Currency)}>
                <option value="EGP">جنيه مصري</option>
                <option value="USD">دولار</option>
              </RSelect>
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="المدة (أيام)">
            {(id) => <RInput id={id} dir="ltr" inputMode="numeric" value={form.durationDays} onChange={(e) => set('durationDays', e.target.value)} />}
          </Field>
          <Field label="النمط">
            {(id) => (
              <RSelect id={id} value={form.mode} onChange={(e) => set('mode', e.target.value as CardMode)}>
                <option value="flexible">مرن</option>
                <option value="strict">صارم</option>
              </RSelect>
            )}
          </Field>
          <Field label="الترتيب">
            {(id) => <RInput id={id} dir="ltr" inputMode="numeric" value={form.order} onChange={(e) => set('order', e.target.value)} />}
          </Field>
        </div>

        <Field label="الشارات" hint="افصل بين الشارات بفاصلة أو '،'">
          {(id) => <RInput id={id} value={form.badgesText} onChange={(e) => set('badgesText', e.target.value)} placeholder="جديد، الأكثر مبيعاً" />}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="يفتح في">
            {(id) => <RInput id={id} type="datetime-local" value={form.opensAt} onChange={(e) => set('opensAt', e.target.value)} />}
          </Field>
          <Field label="يغلق في">
            {(id) => <RInput id={id} type="datetime-local" value={form.closesAt} onChange={(e) => set('closesAt', e.target.value)} />}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="العد التنازلي إلى">
            {(id) => <RInput id={id} type="datetime-local" value={form.countdownTo} onChange={(e) => set('countdownTo', e.target.value)} />}
          </Field>
          <Field label="رابط الفيديو التعريفي">
            {(id) => <RInput id={id} dir="ltr" value={form.previewVideoUrl} onChange={(e) => set('previewVideoUrl', e.target.value)} />}
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-navy">الحصص المرتبطة</span>
          {sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد حصص.</p>
          ) : (
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
              {sessions.map((s) => {
                const on = form.linkedSessionIds.includes(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleArray('linkedSessionIds', s.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      on ? 'border-gold bg-gold/15 text-navy' : 'border-border text-muted-foreground hover:border-gold/50'
                    }`}
                  >
                    {s.title}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-navy">الدروس المرتبطة</span>
          {lessons.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد دروس.</p>
          ) : (
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
              {lessons.map((l) => {
                const on = form.linkedLessonIds.includes(l.id)
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => toggleArray('linkedLessonIds', l.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      on ? 'border-gold bg-gold/15 text-navy' : 'border-border text-muted-foreground hover:border-gold/50'
                    }`}
                  >
                    {l.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-navy">
          <input type="checkbox" checked={form.visible} onChange={(e) => set('visible', e.target.checked)} className="size-4 accent-[var(--gold,currentColor)]" />
          ظاهرة للطلاب
        </label>
      </div>

      <div className="flex flex-col gap-4">
        <CardPreview form={form} />
        <div className="flex gap-2">
          <RButton variant="gold" className="flex-1" onClick={() => onSave(form)}>
            حفظ
          </RButton>
          <RButton variant="ghost" onClick={onCancel}>
            <X /> إلغاء
          </RButton>
        </div>
      </div>
    </div>
  )
}

function CardPreview({ form }: { form: CardForm }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-32 bg-navy">
        {form.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL / remote URL
          <img src={form.coverImage} alt="معاينة" className="size-full object-cover opacity-90" />
        ) : (
          <span className="flex size-full items-center justify-center text-xs text-ivory/50">لا توجد صورة</span>
        )}
        {form.category && <span className="absolute top-2 right-2 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-navy">{form.category}</span>}
      </div>
      <div className="flex flex-col gap-2 p-4">
        <h4 className="font-serif text-lg font-bold text-navy">{form.title || 'عنوان البطاقة'}</h4>
        {form.description && <p className="line-clamp-2 text-xs text-muted-foreground">{form.description}</p>}
        <div className="flex items-center justify-between">
          <span className="font-bold text-navy">{fmtMoney(Number(form.price) || 0, form.currency)}</span>
          {form.oldPrice && <span className="text-xs text-muted-foreground line-through">{fmtMoney(Number(form.oldPrice), form.currency)}</span>}
        </div>
        {parseBadges(form.badgesText).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {parseBadges(form.badgesText).map((b) => (
              <Pill key={b} tone="gold">
                {b}
              </Pill>
            ))}
          </div>
        )}
        {form.teacherName && <p className="text-xs text-muted-foreground">المعلم: {form.teacherName}</p>}
      </div>
    </Card>
  )
}
