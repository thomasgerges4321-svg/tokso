'use client'

import { useRef, useState } from 'react'
import { Crown, DatabaseBackup, KeyRound, RotateCcw, Trash2, Upload, UserPlus } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { downloadJSON } from '@/lib/platform'
import { Card, Field, Modal, Pill, RButton, RInput, RSelect, SectionHeading } from '@/components/royal/ui'

export function SecurityTab() {
  const { data, currentAdmin, addAdmin, removeAdmin, changeAdminPassword, restore, resetDemo, notify } = usePlatform()
  const isRoot = !!currentAdmin?.isRootAdmin
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [pw, setPw] = useState({ id: currentAdmin?.id ?? '', password: '', confirm: '' })
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function submitAdmin(e: React.FormEvent) {
    e.preventDefault()
    const res = addAdmin(form)
    if (!res.ok) return notify(res.error, 'error')
    setForm({ name: '', email: '', password: '' })
    notify('تمت إضافة المشرف')
  }

  function submitPassword(e: React.FormEvent) {
    e.preventDefault()
    if (pw.password !== pw.confirm) return notify('كلمتا المرور غير متطابقتين', 'error')
    const res = changeAdminPassword(pw.id, pw.password)
    if (!res.ok) return notify(res.error, 'error')
    setPw({ ...pw, password: '', confirm: '' })
    notify('تم تحديث كلمة المرور')
  }

  async function onRestore(file: File) {
    if (file.size > 10 * 1024 * 1024) return notify('حجم الملف كبير جداً', 'error')
    try {
      const parsed = JSON.parse(await file.text())
      const res = restore(parsed)
      if (!res.ok) return notify(res.error, 'error')
      notify('تمت استعادة النسخة الاحتياطية')
    } catch {
      notify('ملف غير صالح', 'error')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const editableAdmins = isRoot ? data.admins : data.admins.filter((a) => a.id === currentAdmin?.id)

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="المشرفين والأمان والنسخ الاحتياطي" subtitle="إدارة صلاحيات الفريق وحماية بيانات الأكاديمية" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col overflow-hidden">
          <h3 className="border-b border-border bg-ivory px-4 py-3 font-serif text-lg font-bold text-navy">فريق الإدارة</h3>
          <ul className="divide-y divide-border">
            {data.admins.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-navy">
                    {a.isRootAdmin && <Crown className="size-4 text-gold" aria-label="المدير العام" />}
                    {a.name}
                    {a.id === currentAdmin?.id && <Pill tone="muted">أنت</Pill>}
                  </p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {a.email}
                  </p>
                </div>
                {a.isRootAdmin ? (
                  <Pill tone="navy">محمي</Pill>
                ) : (
                  isRoot && (
                    <RButton
                      variant="ghost"
                      size="icon"
                      aria-label={`حذف ${a.name}`}
                      className="hover:text-crimson"
                      onClick={() => {
                        const res = removeAdmin(a.id)
                        notify(res.ok ? 'تم حذف المشرف' : res.error, res.ok ? 'info' : 'error')
                      }}
                    >
                      <Trash2 />
                    </RButton>
                  )
                )}
              </li>
            ))}
          </ul>
          {isRoot ? (
            <form onSubmit={submitAdmin} className="grid gap-3 border-t border-border p-4 sm:grid-cols-3">
              <Field label="الاسم">{(id) => <RInput id={id} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
              <Field label="البريد">
                {(id) => <RInput id={id} type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
              </Field>
              <Field label="كلمة المرور">
                {(id) => <RInput id={id} type="password" dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
              </Field>
              <RButton type="submit" variant="gold" className="sm:col-span-3 sm:justify-self-start">
                <UserPlus /> إضافة مشرف
              </RButton>
            </form>
          ) : (
            <p className="border-t border-border p-4 text-xs text-muted-foreground">إضافة وحذف المشرفين متاحة للمدير العام فقط.</p>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
            <KeyRound className="size-5 text-gold" /> تغيير كلمة المرور
          </h3>
          <form onSubmit={submitPassword} className="flex flex-col gap-3">
            <Field label="الحساب">
              {(id) => (
                <RSelect id={id} value={pw.id} onChange={(e) => setPw({ ...pw, id: e.target.value })}>
                  {editableAdmins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </RSelect>
              )}
            </Field>
            <Field label="كلمة المرور الجديدة" hint="٨ أحرف على الأقل">
              {(id) => (
                <RInput id={id} type="password" dir="ltr" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
              )}
            </Field>
            <Field label="تأكيد كلمة المرور">
              {(id) => (
                <RInput id={id} type="password" dir="ltr" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              )}
            </Field>
            <RButton type="submit" variant="navy" className="self-start">
              تحديث
            </RButton>
          </form>
        </Card>
      </div>

      <Card className="royal-aurora flex flex-col gap-4 overflow-hidden border-gold/30 p-6 md:flex-row md:items-center md:justify-between">
        <div className="relative flex items-center gap-3">
          <DatabaseBackup className="size-8 text-gold" aria-hidden />
          <div>
            <h3 className="font-serif text-xl font-bold text-ivory">النسخ الاحتياطي</h3>
            <p className="text-sm text-ivory/60">تصدير أو استعادة كامل بيانات المنصة بصيغة JSON</p>
          </div>
        </div>
        <div className="relative flex flex-wrap gap-2">
          <RButton
            variant="gold"
            onClick={() => {
              downloadJSON(`royal-backup-${new Date().toISOString().slice(0, 10)}.json`, data)
              notify('تم تنزيل النسخة الاحتياطية')
            }}
          >
            <DatabaseBackup /> تنزيل نسخة
          </RButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            id="restore-file"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void onRestore(f)
            }}
          />
          <RButton variant="ivory" onClick={() => fileRef.current?.click()} disabled={!isRoot}>
            <Upload /> استعادة
          </RButton>
          {isRoot && (
            <RButton variant="danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw /> بيانات تجريبية
            </RButton>
          )}
        </div>
      </Card>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="إعادة ضبط البيانات" size="sm">
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-navy">سيتم استبدال كل البيانات الحالية بالبيانات التجريبية. ننصح بتنزيل نسخة احتياطية أولاً.</p>
          <div className="flex gap-2">
            <RButton
              variant="danger"
              onClick={() => {
                resetDemo()
                setConfirmReset(false)
                notify('تمت إعادة الضبط', 'info')
              }}
            >
              تأكيد
            </RButton>
            <RButton variant="outline" onClick={() => setConfirmReset(false)}>
              إلغاء
            </RButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
