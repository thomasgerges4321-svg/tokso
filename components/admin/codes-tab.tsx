'use client'

import { useMemo, useState } from 'react'
import { Copy, Download, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { downloadCSV, fmtDateTime, gradeLevels, uid } from '@/lib/platform'
import type { ActivationCode, Coupon } from '@/lib/types'
import {
  Card,
  EmptyState,
  Field,
  Modal,
  Pill,
  RButton,
  RInput,
  RSelect,
  SectionHeading,
} from '@/components/royal/ui'

const CODE_STATUS_LABEL: Record<ActivationCode['status'], string> = {
  available: 'متاح',
  used: 'مستخدم',
  cancelled: 'ملغى',
}

function randomCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let body = ''
  for (let i = 0; i < 6; i++) body += chars[Math.floor(Math.random() * chars.length)]
  return `${prefix || 'ROY'}-${body}`
}

interface CouponForm {
  id?: string
  code: string
  kind: Coupon['kind']
  value: string
  scopeId: string
  expiresAt: string
  maxUses: string
  active: boolean
}

function emptyCoupon(): CouponForm {
  return { code: '', kind: 'percent', value: '', scopeId: '', expiresAt: '', maxUses: '', active: true }
}

export function CodesTab() {
  const { data, setData, notify, audit } = usePlatform()

  const [count, setCount] = useState('10')
  const [prefix, setPrefix] = useState('ROY')
  const [bindGrade, setBindGrade] = useState('')
  const [bindGroup, setBindGroup] = useState('')
  const [bindCard, setBindCard] = useState('')
  const [bindPackage, setBindPackage] = useState('')
  const [expiry, setExpiry] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ActivationCode['status']>('all')
  const [couponForm, setCouponForm] = useState<CouponForm | null>(null)

  const grades = useMemo(() => gradeLevels(data), [data])
  const groups = data.classGroups ?? []
  const cards = data.courseCards ?? []
  const packages = data.packages ?? []
  const coupons = data.coupons ?? []

  const codes = useMemo(() => {
    const term = search.trim().toUpperCase()
    return (data.activationCodes ?? [])
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => !term || c.code.toUpperCase().includes(term) || (c.usedByStudentName ?? '').toUpperCase().includes(term))
      .slice()
      .reverse()
  }, [data.activationCodes, search, statusFilter])

  function generate() {
    const n = Math.min(1000, Math.max(1, Number(count) || 1))
    const upperPrefix = prefix.trim().toUpperCase()
    const now = new Date().toISOString()
    const list: ActivationCode[] = Array.from({ length: n }, () => ({
      id: uid('code'),
      code: randomCode(upperPrefix),
      gradeId: bindGrade || undefined,
      groupId: bindGroup || undefined,
      cardId: bindCard || undefined,
      packageId: bindPackage || undefined,
      prefix: upperPrefix || undefined,
      status: 'available' as const,
      expiresAt: expiry || undefined,
      createdAt: now,
    }))
    setData((prev) => ({ ...prev, activationCodes: [...list, ...(prev.activationCodes ?? [])] }))
    audit('توليد أكواد تفعيل', `${n} كود`)
    notify(`تم توليد ${n.toLocaleString('ar-EG')} كود`)
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      notify('تم نسخ الكود')
    } catch {
      notify('تعذّر النسخ', 'error')
    }
  }

  function cancelCode(codeObj: ActivationCode) {
    setData((prev) => ({
      ...prev,
      activationCodes: (prev.activationCodes ?? []).map((c) => (c.id === codeObj.id ? { ...c, status: 'cancelled' } : c)),
    }))
    notify('تم إلغاء الكود', 'info')
  }

  function removeCode(id: string) {
    setData((prev) => ({ ...prev, activationCodes: (prev.activationCodes ?? []).filter((c) => c.id !== id) }))
    notify('تم حذف الكود', 'info')
  }

  function exportCodes() {
    downloadCSV(
      'royal-activation-codes.csv',
      ['الكود', 'الحالة', 'الطالب', 'تاريخ الاستخدام', 'الانتهاء', 'البادئة'],
      codes.map((c) => [c.code, CODE_STATUS_LABEL[c.status], c.usedByStudentName ?? '', c.usedAt ?? '', c.expiresAt ?? '', c.prefix ?? '']),
    )
  }

  function saveCoupon(f: CouponForm) {
    if (!f.code.trim()) {
      notify('رمز الكوبون مطلوب', 'error')
      return
    }
    const payload: Coupon = {
      id: f.id ?? uid('cpn'),
      code: f.code.trim().toUpperCase(),
      kind: f.kind,
      value: Number(f.value) || 0,
      scopeId: f.scopeId || undefined,
      expiresAt: f.expiresAt || undefined,
      maxUses: f.maxUses.trim() === '' ? undefined : Number(f.maxUses),
      usedCount: coupons.find((c) => c.id === f.id)?.usedCount ?? 0,
      active: f.active,
    }
    setData((prev) => {
      const list = prev.coupons ?? []
      const exists = f.id && list.some((c) => c.id === f.id)
      return { ...prev, coupons: exists ? list.map((c) => (c.id === f.id ? payload : c)) : [...list, payload] }
    })
    notify(f.id ? 'تم حفظ الكوبون' : 'تمت إضافة الكوبون')
    setCouponForm(null)
  }

  function removeCoupon(id: string) {
    setData((prev) => ({ ...prev, coupons: (prev.coupons ?? []).filter((c) => c.id !== id) }))
    notify('تم حذف الكوبون', 'info')
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="أكواد التفعيل والكوبونات" subtitle="ولّد أكواد اشتراك دفعة واحدة، تابع استخدامها، وأدر كوبونات الخصم" />

      <Card className="flex flex-col gap-4 p-5">
        <h3 className="font-serif text-xl font-bold text-navy">مولّد الأكواد</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="عدد الأكواد (1 - 1000)">
            {(id) => <RInput id={id} dir="ltr" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />}
          </Field>
          <Field label="بادئة مخصصة">
            {(id) => <RInput id={id} dir="ltr" value={prefix} onChange={(e) => setPrefix(e.target.value)} />}
          </Field>
          <Field label="تاريخ الانتهاء (اختياري)">
            {(id) => <RInput id={id} type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="ربط بصف">
            {(id) => (
              <RSelect id={id} value={bindGrade} onChange={(e) => setBindGrade(e.target.value)}>
                <option value="">— بدون —</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
          <Field label="ربط بمجموعة">
            {(id) => (
              <RSelect id={id} value={bindGroup} onChange={(e) => setBindGroup(e.target.value)}>
                <option value="">— بدون —</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
          <Field label="ربط ببطاقة">
            {(id) => (
              <RSelect id={id} value={bindCard} onChange={(e) => setBindCard(e.target.value)}>
                <option value="">— بدون —</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
          <Field label="ربط بباقة">
            {(id) => (
              <RSelect id={id} value={bindPackage} onChange={(e) => setBindPackage(e.target.value)}>
                <option value="">— بدون —</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </RSelect>
            )}
          </Field>
        </div>
        <RButton variant="gold" className="self-start" onClick={generate}>
          <Plus /> توليد الأكواد
        </RButton>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-serif text-xl font-bold text-navy">سجل الأكواد</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <RInput className="ps-9" placeholder="بحث بالكود أو الطالب" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <RSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | ActivationCode['status'])} className="w-40">
              <option value="all">كل الحالات</option>
              <option value="available">متاح</option>
              <option value="used">مستخدم</option>
              <option value="cancelled">ملغى</option>
            </RSelect>
            <RButton variant="outline" onClick={exportCodes}>
              <Download /> CSV
            </RButton>
          </div>
        </div>

        {codes.length === 0 ? (
          <EmptyState text="لا توجد أكواد مطابقة." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-navy">
                <tr>
                  {['الكود', 'الحالة', 'المستخدم', 'تاريخ الاستخدام', 'إجراءات'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {codes.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3 font-mono text-sm text-navy" dir="ltr">
                      {c.code}
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={c.status === 'available' ? 'emerald' : c.status === 'used' ? 'gold' : 'muted'}>{CODE_STATUS_LABEL[c.status]}</Pill>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{c.usedByStudentName ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{c.usedAt ? fmtDateTime(c.usedAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <RButton size="icon" variant="ghost" aria-label="نسخ" onClick={() => copyCode(c.code)}>
                          <Copy />
                        </RButton>
                        {c.status === 'available' && (
                          <RButton size="sm" variant="outline" onClick={() => cancelCode(c)}>
                            إلغاء
                          </RButton>
                        )}
                        <RButton
                          size="icon"
                          variant="ghost"
                          aria-label="حذف"
                          className="hover:bg-crimson/10 hover:text-crimson"
                          onClick={() => removeCode(c.id)}
                        >
                          <Trash2 />
                        </RButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-bold text-navy">كوبونات الخصم</h3>
          <RButton size="sm" variant="gold" onClick={() => setCouponForm(emptyCoupon())}>
            <Plus /> كوبون جديد
          </RButton>
        </div>
        {coupons.length === 0 ? (
          <EmptyState text="لا توجد كوبونات بعد." />
        ) : (
          <ul className="flex flex-col gap-3">
            {coupons.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-mono font-semibold text-navy" dir="ltr">
                    {c.code}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {c.kind === 'percent' ? `خصم ${c.value}٪` : `خصم ${c.value}`} • استُخدم {c.usedCount ?? 0}
                    {c.maxUses ? ` / ${c.maxUses}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Pill tone={c.active ? 'emerald' : 'muted'}>{c.active ? 'فعّال' : 'موقوف'}</Pill>
                  <RButton
                    size="icon"
                    variant="ghost"
                    aria-label={`تعديل ${c.code}`}
                    onClick={() =>
                      setCouponForm({
                        id: c.id,
                        code: c.code,
                        kind: c.kind,
                        value: String(c.value),
                        scopeId: c.scopeId ?? '',
                        expiresAt: c.expiresAt ?? '',
                        maxUses: c.maxUses != null ? String(c.maxUses) : '',
                        active: c.active ?? true,
                      })
                    }
                  >
                    <Pencil />
                  </RButton>
                  <RButton
                    size="icon"
                    variant="ghost"
                    aria-label={`حذف ${c.code}`}
                    className="hover:bg-crimson/10 hover:text-crimson"
                    onClick={() => removeCoupon(c.id)}
                  >
                    <Trash2 />
                  </RButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={couponForm !== null} onClose={() => setCouponForm(null)} title={couponForm?.id ? 'تعديل كوبون' : 'كوبون جديد'}>
        {couponForm && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="رمز الكوبون">
                {(id) => <RInput id={id} dir="ltr" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} />}
              </Field>
              <Field label="النوع">
                {(id) => (
                  <RSelect id={id} value={couponForm.kind} onChange={(e) => setCouponForm({ ...couponForm, kind: e.target.value as Coupon['kind'] })}>
                    <option value="percent">نسبة مئوية</option>
                    <option value="amount">مبلغ ثابت</option>
                  </RSelect>
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="القيمة">
                {(id) => <RInput id={id} dir="ltr" inputMode="decimal" value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })} />}
              </Field>
              <Field label="أقصى عدد استخدامات">
                {(id) => <RInput id={id} dir="ltr" inputMode="numeric" value={couponForm.maxUses} onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })} />}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="نطاق الكوبون (اختياري)">
                {(id) => <RInput id={id} dir="ltr" value={couponForm.scopeId} onChange={(e) => setCouponForm({ ...couponForm, scopeId: e.target.value })} placeholder="معرّف البطاقة أو الباقة" />}
              </Field>
              <Field label="تاريخ الانتهاء (اختياري)">
                {(id) => <RInput id={id} type="date" value={couponForm.expiresAt} onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })} />}
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-navy">
              <input type="checkbox" checked={couponForm.active} onChange={(e) => setCouponForm({ ...couponForm, active: e.target.checked })} className="size-4" />
              فعّال
            </label>
            <div className="flex gap-2">
              <RButton variant="gold" onClick={() => saveCoupon(couponForm)}>
                حفظ
              </RButton>
              <RButton variant="ghost" onClick={() => setCouponForm(null)}>
                إلغاء
              </RButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
