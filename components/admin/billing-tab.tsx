'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  CalendarPlus,
  Coins,
  CreditCard,
  Download,
  FileDown,
  MessageCircle,
  Percent,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Send,
  Smartphone,
  Square,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import {
  downloadCSV,
  fmtDate,
  fmtDateTime,
  fmtMoney,
  fmtMonth,
  gradeLevels,
  groupById,
  groupsForGrade,
  paymentLabel,
  uid,
} from '@/lib/platform'
import type { Expense, Payment, PaymentMethod, PlatformData, Student, WaTemplates } from '@/lib/types'
import { CheckoutModal } from '@/components/royal/checkout-modal'
import {
  AnimatedNumber,
  Card,
  EmptyState,
  Modal,
  PayBadge,
  Pill,
  RButton,
  RInput,
  RSelect,
  RTextarea,
  SectionHeading,
} from '@/components/royal/ui'

const methodLabel: Record<PaymentMethod, string> = {
  vodafone: 'فودافون كاش',
  instapay: 'إنستا باي',
  cash: 'نقدي',
}

function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** استبدال رموز القالب العربية بالقيم الفعلية للطالب */
function fillTokens(template: string, student: Student, data: PlatformData): string {
  const gradeName =
    (data.gradeLevels ?? []).find((g) => g.id === student.gradeId)?.name ?? student.level ?? '—'
  const groupName = groupById(data, student.groupId)?.name ?? student.group ?? '—'
  const map: Record<string, string> = {
    '{الاسم}': student.name,
    '{الكود}': student.code,
    '{المبلغ}': String(student.monthlyFee),
    '{الصف}': gradeName,
    '{المجموعة}': groupName,
  }
  return template.replace(/\{[^}]+\}/g, (m) => map[m] ?? m)
}

/** معرّفات الطلاب الذين كانت آخر تسجيل حضور لهم «غائب» */
function latestAbsentIds(data: PlatformData): Set<string> {
  type Att = PlatformData['attendance'][number]
  const latest = new Map<string, Att>()
  for (const a of data.attendance) {
    const prev = latest.get(a.studentId)
    if (!prev || a.timestamp > prev.timestamp) latest.set(a.studentId, a)
  }
  const out = new Set<string>()
  latest.forEach((a, id) => {
    if (a.status === 'absent') out.add(id)
  })
  return out
}

function truncate(value: string, max = 22) {
  return value.length > max ? `${value.slice(0, max)}…` : value
}

const templateOptions: Array<[string, keyof WaTemplates]> = [
  ['كشف درجات الطالب', 'studentGrades'],
  ['رسوم الاشتراك', 'studentSubscription'],
  ['درجات ولي الأمر', 'parentGrades'],
  ['اشتراك ولي الأمر', 'parentSubscription'],
  ['الحضور', 'attendance'],
  ['تنبيه الغياب', 'absenceAlert'],
  ['تذكير الاشتراك', 'subscriptionReminder'],
  ['التقرير الشهري', 'monthlyReport'],
]

/* ══════════════ قائمة أعمدة (Bar list) ══════════════ */
function BarList({
  title,
  icon,
  entries,
}: {
  title: string
  icon: ReactNode
  entries: Array<{ label: string; value: number }>
}) {
  const max = Math.max(1, ...entries.map((e) => e.value))
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-navy">
        {icon}
        {title}
      </div>
      {entries.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">لا توجد بيانات</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {entries.map((e) => (
            <div key={e.label}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-navy">{e.label}</span>
                <span className="text-muted-foreground">{fmtMoney(e.value)}</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-gold transition-all"
                  style={{ width: `${(e.value / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/* ══════════════ واجهة الطبع للإيصال ══════════════ */
function ReceiptBody({
  payment,
  student,
  platformName,
}: {
  payment: Payment
  student: Student
  platformName: string
}) {
  const receiptNo = payment.receiptNo ?? `REC-${payment.id}`
  return (
    <div className="flex flex-col gap-3 text-navy">
      <div className="text-center">
        <p className="font-serif text-lg font-bold text-[#7a5f2a]">{platformName}</p>
        <p className="text-sm text-muted-foreground">إيصال دفع مقبوض</p>
      </div>
      <div className="h-px bg-border" />
      <dl className="grid grid-cols-2 gap-y-2 text-sm">
        <dt className="text-muted-foreground">الطالب</dt>
        <dd className="font-semibold">{student.name}</dd>
        <dt className="text-muted-foreground">الكود</dt>
        <dd className="font-mono">{student.code}</dd>
        <dt className="text-muted-foreground">الشهر</dt>
        <dd>{fmtMonth(payment.month)}</dd>
        <dt className="text-muted-foreground">المبلغ</dt>
        <dd className="font-bold text-emerald">{fmtMoney(payment.amount)}</dd>
        <dt className="text-muted-foreground">طريقة الدفع</dt>
        <dd>{payment.method ? methodLabel[payment.method] : '—'}</dd>
        <dt className="text-muted-foreground">رقم الإيصال</dt>
        <dd className="font-mono">{receiptNo}</dd>
        <dt className="text-muted-foreground">التاريخ</dt>
        <dd>{payment.paidAt ? fmtDateTime(payment.paidAt) : fmtDate(new Date().toISOString())}</dd>
      </dl>
    </div>
  )
}

/* ══════════════ A) قفل الجهاز ══════════════ */
function DeviceLockPanel() {
  const { data, setData, notify, audit } = usePlatform()
  const locked = data.students.filter((s) => (s.deviceId ?? '').trim().length > 0)
  const enabled = data.settings.features?.deviceLock ?? false

  function toggleEnabled(next: boolean) {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, features: { ...(prev.settings.features ?? {}), deviceLock: next } },
    }))
    audit('تغيير قفل الجهاز', next ? 'تشغيل' : 'إيقاف')
    notify(next ? 'تم تشغيل قفل الجهاز' : 'تم إيقاف قفل الجهاز', next ? 'success' : 'info')
  }

  function resetOne(s: Student) {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((x) => (x.id === s.id ? { ...x, deviceId: undefined } : x)),
    }))
    audit('تصفير قفل الجهاز', s.name)
    notify(`تم تصفير جهاز ${s.name}`)
  }

  function resetAll() {
    setData((prev) => ({ ...prev, students: prev.students.map((x) => ({ ...x, deviceId: undefined })) }))
    audit('تصفير كل الأجهزة', `${locked.length} جهاز`)
    notify('تم تصفير جميع الأجهزة')
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title="قفل الجهاز (Device Lock)"
        subtitle="ربط كل طالب بجهاز واحد ومنع الدخول من أجهزة أخرى"
        action={
          <>
            <Pill tone={enabled ? 'emerald' : 'muted'}>{enabled ? 'مُفعّل' : 'موقوف'}</Pill>
            <RButton variant={enabled ? 'emerald' : 'outline'} onClick={() => toggleEnabled(!enabled)}>
              <Smartphone /> {enabled ? 'إيقاف القفل' : 'تشغيل القفل'}
            </RButton>
            {locked.length > 0 && (
              <RButton variant="danger" onClick={resetAll}>
                <RotateCcw /> تصفير كل الأجهزة
              </RButton>
            )}
          </>
        }
      />
      {locked.length === 0 ? (
        <EmptyState text="لا يوجد أي طالب مرتبط بجهاز حالياً." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="bg-navy">
                <tr>
                  {['الطالب', 'الجهاز المرتبط', 'إجراء'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {locked.map((s) => (
                  <tr key={s.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{s.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{s.code}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground" title={s.deviceId}>
                      {truncate(s.deviceId ?? '')}
                    </td>
                    <td className="px-4 py-3">
                      <RButton size="sm" variant="outline" onClick={() => resetOne(s)}>
                        <RotateCcw /> تصفير الجهاز
                      </RButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  )
}

/* ══════════════ B) الإرسال الجماعي على واتساب ══════════════ */
function BulkWhatsapp({ month }: { month: string }) {
  const { data, setData, notify, notifyWa, audit } = usePlatform()
  const [target, setTarget] = useState('all')
  const [groupId, setGroupId] = useState('all')
  const [message, setMessage] = useState('')
  const [template, setTemplate] = useState('')
  const [sending, setSending] = useState(false)
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idxRef = useRef(0)
  const queueRef = useRef<Array<{ phone: string; message: string; name: string }>>([])

  const gradeId = target.startsWith('grade:') ? target.slice(6) : ''
  const groupOptions = gradeId ? groupsForGrade(data, gradeId) : []

  const recipients = useMemo(() => {
    let list: Student[] = []
    if (target === 'all') list = data.students
    else if (target === 'overdue') {
      const ids = new Set(
        data.payments.filter((p) => p.month === month && p.status === 'overdue').map((p) => p.studentId),
      )
      list = data.students.filter((s) => ids.has(s.id))
    } else if (target === 'absent') {
      const ids = latestAbsentIds(data)
      list = data.students.filter((s) => ids.has(s.id))
    } else if (gradeId) {
      list = data.students.filter((s) => s.gradeId === gradeId && (groupId === 'all' || s.groupId === groupId))
    }
    return list.filter((s) => (s.phone ?? '').trim().length > 0)
  }, [data, month, target, gradeId, groupId])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function runBatch() {
    const list = queueRef.current
    const batch = list.slice(idxRef.current, idxRef.current + 50)
    batch.forEach((b) => notifyWa(b.phone, b.message, b.name))
    const phones = new Set(batch.map((b) => b.phone))
    const now = new Date().toISOString()
    setData((prev) => ({
      ...prev,
      waQueue: (prev.waQueue ?? []).map((w) =>
        phones.has(w.phone) && w.status === 'pending' ? { ...w, status: 'sent' as const, sentAt: now } : w,
      ),
    }))
    idxRef.current += batch.length
    setProgress(idxRef.current)
    if (idxRef.current >= list.length) {
      setSending(false)
      notify(`تم إرسال ${list.length.toLocaleString('ar-EG')} رسالة`)
      audit('إرسال جماعي واتساب', `${list.length} رسالة`)
      queueRef.current = []
    } else {
      timerRef.current = setTimeout(runBatch, 500)
    }
  }

  function start() {
    if (sending) return
    if (recipients.length === 0) {
      notify('لا يوجد مستلمون للفلتر المحدد', 'error')
      return
    }
    if (message.trim().length === 0) {
      notify('اكتب نص الرسالة أولاً', 'error')
      return
    }
    queueRef.current = recipients.map((s) => ({
      phone: s.phone,
      message: fillTokens(message, s, data),
      name: s.name,
    }))
    idxRef.current = 0
    setTotal(queueRef.current.length)
    setProgress(0)
    setSending(true)
    runBatch()
  }

  function stop() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setSending(false)
    notify(`تم إيقاف الإرسال عند ${progress.toLocaleString('ar-EG')} من ${total.toLocaleString('ar-EG')}`, 'info')
    audit('إيقاف الإرسال الجماعي', `${progress}/${total}`)
    queueRef.current = []
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title="مركز الإرسال الجماعي (واتساب)"
        subtitle="أرسل رسائل مخصصة بالأسماء والمبالغ دفعة واحدة على واتساب"
        action={<Pill tone="navy">{recipients.length.toLocaleString('ar-EG')} مستلم</Pill>}
      />

      <Card className="flex flex-col gap-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bulk-target" className="text-sm font-semibold text-navy">
              الفئة المستهدفة
            </label>
            <RSelect
              id="bulk-target"
              value={target}
              disabled={sending}
              onChange={(e) => {
                setTarget(e.target.value)
                setGroupId('all')
              }}
            >
              <option value="all">كل الطلاب</option>
              {gradeLevels(data).map((g) => (
                <option key={g.id} value={`grade:${g.id}`}>
                  {g.name}
                </option>
              ))}
              <option value="overdue">المتأخرون</option>
              <option value="absent">الغائبون</option>
            </RSelect>
          </div>
          {gradeId && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bulk-group" className="text-sm font-semibold text-navy">
                المجموعة
              </label>
              <RSelect id="bulk-group" value={groupId} disabled={sending} onChange={(e) => setGroupId(e.target.value)}>
                <option value="all">كل المجموعات</option>
                {groupOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </RSelect>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="bulk-template" className="text-sm font-semibold text-navy">
            استخدام قالب
          </label>
          <RSelect
            id="bulk-template"
            value={template}
            onChange={(e) => {
              const key = e.target.value as keyof WaTemplates
              if (e.target.value) setMessage(data.settings.waTemplates[key] ?? '')
              setTemplate('')
            }}
          >
            <option value="">— اختر قالباً جاهزاً —</option>
            {templateOptions.map(([label, key]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </RSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="bulk-message" className="text-sm font-semibold text-navy">
            نص الرسالة
          </label>
          <RTextarea
            id="bulk-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="مرحباً {الاسم}، مبلغ اشتراك شهر ... هو {المبلغ} ..."
          />
          <p className="text-xs text-muted-foreground">
            الرموز المدعومة: <span className="font-mono">{'{الاسم}'}</span>،{' '}
            <span className="font-mono">{'{الكود}'}</span>، <span className="font-mono">{'{المبلغ}'}</span>،{' '}
            <span className="font-mono">{'{الصف}'}</span>، <span className="font-mono">{'{المجموعة}'}</span>
          </p>
        </div>

        {sending && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>قيد الإرسال...</span>
              <span>
                {progress.toLocaleString('ar-EG')} / {total.toLocaleString('ar-EG')}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-gold transition-all"
                style={{ width: `${total ? (progress / total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <RButton variant="emerald" onClick={start} disabled={sending}>
            <Send /> إرسال
          </RButton>
          {sending && (
            <RButton variant="danger" onClick={stop}>
              <Square /> إيقاف
            </RButton>
          )}
          <span className="text-xs text-muted-foreground">يتم الإرسال على دفعات من 50 رسالة كل نصف ثانية.</span>
        </div>
      </Card>
    </section>
  )
}

/* ══════════════ C) المصروفات وصافي الربح ══════════════ */
function ExpensesPanel({ month }: { month: string }) {
  const { data, setData, notify, audit } = usePlatform()
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [formMonth, setFormMonth] = useState(month)

  const expenses = data.expenses ?? []
  const monthExpenses = expenses.filter((e) => e.month === formMonth)
  const collected = data.payments
    .filter((p) => p.month === month && p.status === 'paid')
    .reduce((n, p) => n + p.amount, 0)
  const totalExpenses = monthExpenses.reduce((n, e) => n + e.amount, 0)
  const net = collected - totalExpenses

  const expenseMonths = useMemo(
    () => Array.from(new Set([month, ...expenses.map((e) => e.month)])).sort().reverse(),
    [month, expenses],
  )

  function add() {
    const t = title.trim()
    const amt = Number(amount)
    if (t.length === 0 || !Number.isFinite(amt) || amt <= 0) {
      notify('أدخل عنواناً ومبلغاً صحيحين', 'error')
      return
    }
    setData((prev) => ({
      ...prev,
      expenses: [{ id: uid('exp'), title: t, amount: amt, month: formMonth, at: new Date().toISOString() }, ...(prev.expenses ?? [])],
    }))
    audit('إضافة مصروف', `${t}: ${amt}`)
    notify('تمت إضافة المصروف')
    setTitle('')
    setAmount('')
  }

  function remove(e: Expense) {
    setData((prev) => ({ ...prev, expenses: (prev.expenses ?? []).filter((x) => x.id !== e.id) }))
    audit('حذف مصروف', e.title)
    notify('تم حذف المصروف')
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title="مصروفات السنتر وصافي الربح"
        subtitle="سجّل المصروفات واحسب صافي الربح مقارنةً بالمحصَّل"
        action={
          <RButton
            variant="outline"
            onClick={() =>
              downloadCSV(
                `royal-expenses-${formMonth}.csv`,
                ['العنوان', 'المبلغ', 'الشهر', 'التاريخ'],
                monthExpenses.map((e) => [e.title, e.amount, e.month, e.at]),
              )
            }
          >
            <Download /> CSV
          </RButton>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">إجمالي المحصَّل</p>
          <p className="font-serif text-3xl font-bold text-emerald">
            <AnimatedNumber value={collected} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">إجمالي المصروفات</p>
          <p className="font-serif text-3xl font-bold text-crimson">
            <AnimatedNumber value={totalExpenses} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">صافي الربح</p>
          <p className={`font-serif text-3xl font-bold ${net >= 0 ? 'text-emerald' : 'text-crimson'}`}>
            <AnimatedNumber value={net} suffix=" ج.م" />
          </p>
        </Card>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="exp-title" className="text-sm font-semibold text-navy">
              البيان
            </label>
            <RInput id="exp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: إيجار القاعة" />
          </div>
          <div className="flex w-full flex-col gap-1.5 sm:w-40">
            <label htmlFor="exp-amount" className="text-sm font-semibold text-navy">
              المبلغ
            </label>
            <RInput
              id="exp-amount"
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="flex w-full flex-col gap-1.5 sm:w-40">
            <label htmlFor="exp-month" className="text-sm font-semibold text-navy">
              الشهر
            </label>
            <RSelect id="exp-month" value={formMonth} onChange={(e) => setFormMonth(e.target.value)}>
              {expenseMonths.map((m) => (
                <option key={m} value={m}>
                  {fmtMonth(m)}
                </option>
              ))}
            </RSelect>
          </div>
          <RButton variant="gold" onClick={add}>
            <Plus /> إضافة
          </RButton>
        </div>

        {monthExpenses.length === 0 ? (
          <EmptyState text="لا توجد مصروفات مسجلة لهذا الشهر." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead className="bg-navy">
                <tr>
                  {['البيان', 'المبلغ', 'التاريخ', 'إجراء'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3 text-sm font-semibold text-navy">{e.title}</td>
                    <td className="px-4 py-3 text-sm text-crimson">{fmtMoney(e.amount)}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{fmtDate(e.at)}</td>
                    <td className="px-4 py-3">
                      <RButton size="sm" variant="danger" onClick={() => remove(e)} aria-label={`حذف ${e.title}`}>
                        <Trash2 />
                      </RButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  )
}

/* ══════════════ D) نسب المدرسين والمستحقات ══════════════ */
function TeacherSharesPanel({ month }: { month: string }) {
  const { data, setData } = usePlatform()
  const shares = data.settings.teacherShares ?? {}
  const groups = (data.classGroups ?? []).filter((g) => (g.teacherName ?? '').trim().length > 0)

  const paidByGroup = useMemo(() => {
    const map = new Map<string, number>()
    data.payments.forEach((p) => {
      if (p.month !== month || p.status !== 'paid') return
      const s = data.students.find((x) => x.id === p.studentId)
      if (!s?.groupId) return
      map.set(s.groupId, (map.get(s.groupId) ?? 0) + p.amount)
    })
    return map
  }, [data.payments, data.students, month])

  function setShare(groupId: string, value: number) {
    const pct = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        teacherShares: { ...(prev.settings.teacherShares ?? {}), [groupId]: pct },
      },
    }))
  }

  const byTeacherDue = new Map<string, number>()
  const byTeacherPct = new Map<string, number>()
  groups.forEach((g) => {
    const name = g.teacherName as string
    const rev = paidByGroup.get(g.id) ?? 0
    const pct = shares[g.id] ?? 0
    byTeacherDue.set(name, (byTeacherDue.get(name) ?? 0) + (rev * pct) / 100)
    byTeacherPct.set(name, (byTeacherPct.get(name) ?? 0) + pct)
  })
  const teacherRows = [...byTeacherDue.entries()].sort((a, b) => b[1] - a[1])
  const totalDue = teacherRows.reduce((n, [, v]) => n + v, 0)

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title="نسب المدرسين والمستحقات"
        subtitle="حدد نسبة كل مدرس من محصَّل مجموعته واحسب مستحقاته الشهرية"
        action={<Pill tone="gold">إجمالي المستحقات: {fmtMoney(totalDue)}</Pill>}
      />
      {groups.length === 0 ? (
        <EmptyState text="لا توجد مجموعات مرتبطة بمدرسين." />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-navy">
                  <tr>
                    {['المدرس', 'المجموعة', 'محصَّل المجموعة', 'النسبة', 'المستحقات'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {groups.map((g) => {
                    const rev = paidByGroup.get(g.id) ?? 0
                    const pct = shares[g.id] ?? 0
                    return (
                      <tr key={g.id} className="hover:bg-ivory/70">
                        <td className="px-4 py-3 text-sm font-semibold text-navy">{g.teacherName}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{g.name}</td>
                        <td className="px-4 py-3 text-sm text-navy">{fmtMoney(rev)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <RInput
                              type="number"
                              min={0}
                              max={100}
                              value={pct}
                              onChange={(e) => setShare(g.id, Number(e.target.value))}
                              className="w-20"
                              aria-label={`نسبة ${g.teacherName}`}
                            />
                            <Percent className="size-4 text-muted-foreground" />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-emerald">{fmtMoney((rev * pct) / 100)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-bold text-navy">
              <Users className="size-4" /> الملخص حسب المدرس
            </div>
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  {['المدرس', 'النسبة الإجمالية', 'المستحقات'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2 text-start text-xs font-bold text-navy">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {teacherRows.map(([name, due]) => (
                  <tr key={name} className="hover:bg-ivory/70">
                    <td className="px-4 py-3 text-sm font-semibold text-navy">{name}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {(byTeacherPct.get(name) ?? 0).toLocaleString('ar-EG')}٪
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-emerald">{fmtMoney(due)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </section>
  )
}

/* ══════════════ E) الإيرادات اليومية والشهرية ══════════════ */
function RevenueBreakdown({ month }: { month: string }) {
  const { data } = usePlatform()

  const rows = useMemo(
    () =>
      data.payments
        .filter((p) => p.month === month && p.status === 'paid')
        .map((p) => ({ p, s: data.students.find((x) => x.id === p.studentId) })),
    [data.payments, data.students, month],
  )

  const { courseEntries, groupEntries, teacherEntries, dailyEntries } = useMemo(() => {
    const byCourse = new Map<string, number>()
    const byGroup = new Map<string, number>()
    const byTeacher = new Map<string, number>()
    const byDay = new Map<string, number>()
    rows.forEach(({ p, s }) => {
      const courseId = s?.courseIds?.[0] ?? ''
      const courseTitle = courseId
        ? data.courses.find((c) => c.id === courseId)?.title ?? 'غير محدد'
        : 'غير محدد'
      byCourse.set(courseTitle, (byCourse.get(courseTitle) ?? 0) + p.amount)

      const group = groupById(data, s?.groupId)
      const groupName = group?.name ?? 'غير محدد'
      byGroup.set(groupName, (byGroup.get(groupName) ?? 0) + p.amount)

      const teacherName = group?.teacherName ?? 'غير محدد'
      byTeacher.set(teacherName, (byTeacher.get(teacherName) ?? 0) + p.amount)

      if (p.paidAt) {
        const day = p.paidAt.slice(0, 10)
        byDay.set(day, (byDay.get(day) ?? 0) + p.amount)
      }
    })
    const toEntries = (m: Map<string, number>) =>
      [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
    return {
      courseEntries: toEntries(byCourse),
      groupEntries: toEntries(byGroup),
      teacherEntries: toEntries(byTeacher),
      dailyEntries: [...byDay.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([day, value]) => ({ label: fmtDate(day), value })),
    }
  }, [rows, data])

  function exportCSV() {
    downloadCSV(`royal-revenue-${month}.csv`, ['النوع', 'الاسم', 'المبلغ'], [
      ...courseEntries.map((e) => ['الكورس', e.label, e.value]),
      ...groupEntries.map((e) => ['المجموعة', e.label, e.value]),
      ...teacherEntries.map((e) => ['المدرس', e.label, e.value]),
      ...dailyEntries.map((e) => ['يومي', e.label, e.value]),
    ])
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title="الإيرادات اليومية والشهرية"
        subtitle={`تفصيل إيرادات شهر ${fmtMonth(month)} حسب الكورس والمجموعة والمدرس واليوم`}
        action={
          <RButton variant="outline" onClick={exportCSV}>
            <FileDown /> CSV
          </RButton>
        }
      />
      <div className="grid gap-3 md:grid-cols-3">
        <BarList title="حسب الكورس" icon={<Coins className="size-4 text-gold" />} entries={courseEntries} />
        <BarList title="حسب المجموعة" icon={<Users className="size-4 text-gold" />} entries={groupEntries} />
        <BarList title="حسب المدرس" icon={<TrendingUp className="size-4 text-gold" />} entries={teacherEntries} />
      </div>
      <BarList
        title={`التفصيل اليومي — ${fmtMonth(month)}`}
        icon={<TrendingDown className="size-4 text-emerald" />}
        entries={dailyEntries}
      />
    </section>
  )
}

export function BillingTab() {
  const { data, setData, notify, audit } = usePlatform()
  const months = useMemo(
    () => Array.from(new Set([monthKey(), ...data.payments.map((p) => p.month)])).sort().reverse(),
    [data.payments],
  )
  const [month, setMonth] = useState(months[0])
  const [checkout, setCheckout] = useState<Payment | null>(null)
  const [refundTarget, setRefundTarget] = useState<{ p: Payment; s: Student } | null>(null)
  const [refundReason, setRefundReason] = useState('')
  const [receiptTarget, setReceiptTarget] = useState<{ p: Payment; s: Student } | null>(null)

  const rows = data.payments
    .filter((p) => p.month === month)
    .map((p) => ({ p, s: data.students.find((s) => s.id === p.studentId) }))
    .filter((r) => r.s)
  const collected = rows.filter((r) => r.p.status === 'paid').reduce((n, r) => n + r.p.amount, 0)
  const outstanding = rows.filter((r) => r.p.status === 'overdue').reduce((n, r) => n + r.p.amount, 0)
  const missing = data.students.filter((s) => !data.payments.some((p) => p.studentId === s.id && p.month === month))

  function generate() {
    setData((prev) => ({
      ...prev,
      payments: [
        ...prev.payments,
        ...missing.map((s) => ({
          id: uid('pay'),
          studentId: s.id,
          month,
          amount: s.monthlyFee,
          status: 'overdue' as const,
          paidAt: null,
          method: null,
        })),
      ],
    }))
    notify(`تم إصدار ${missing.length.toLocaleString('ar-EG')} فاتورة لشهر ${fmtMonth(month)}`)
  }

  function toggle(p: Payment) {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((x) =>
        x.id === p.id
          ? x.status === 'paid'
            ? { ...x, status: 'overdue', paidAt: null, method: null }
            : { ...x, status: 'paid', paidAt: new Date().toISOString(), method: 'cash' }
          : x,
      ),
    }))
  }

  function openRefund(p: Payment, s: Student) {
    setRefundReason('')
    setRefundTarget({ p, s })
  }

  function closeRefund() {
    setRefundTarget(null)
    setRefundReason('')
  }

  function confirmRefund() {
    if (!refundTarget) return
    const reason = refundReason.trim()
    const { p, s } = refundTarget
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((x) =>
        x.id === p.id
          ? { ...x, refunded: true, refundReason: reason, status: 'overdue' as const, paidAt: null }
          : x,
      ),
    }))
    audit('استرجاع مبلغ', `${s.name}: ${reason}`)
    notify(`تم تسجيل استرجاع مبلغ ${s.name}`)
    closeRefund()
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="إدارة الدفع الشهري"
        subtitle="تحصيل الاشتراكات، إصدار الفواتير، وتسجيل الدفع النقدي"
        action={
          <>
            <label htmlFor="bill-month" className="sr-only">
              الشهر
            </label>
            <RSelect id="bill-month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44">
              {months.map((m) => (
                <option key={m} value={m}>
                  {fmtMonth(m)}
                </option>
              ))}
            </RSelect>
            <RButton
              variant="outline"
              onClick={() =>
                downloadCSV(
                  `royal-billing-${month}.csv`,
                  ['الكود', 'الطالب', 'المبلغ', 'الحالة', 'الطريقة', 'تاريخ الدفع'],
                  rows.map(({ p, s }) => [
                    s!.code,
                    s!.name,
                    p.amount,
                    paymentLabel[p.status],
                    p.method ? methodLabel[p.method] : '',
                    p.paidAt ?? '',
                  ]),
                )
              }
            >
              <Download /> CSV
            </RButton>
            {missing.length > 0 && (
              <RButton variant="gold" onClick={generate}>
                <CalendarPlus /> إصدار {missing.length.toLocaleString('ar-EG')} فاتورة
              </RButton>
            )}
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">المحصَّل</p>
          <p className="font-serif text-3xl font-bold text-emerald">
            <AnimatedNumber value={collected} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">المتأخرات</p>
          <p className="font-serif text-3xl font-bold text-crimson">
            <AnimatedNumber value={outstanding} suffix=" ج.م" />
          </p>
        </Card>
        <Card lift className="p-5">
          <p className="text-xs text-muted-foreground">نسبة التحصيل</p>
          <p className="font-serif text-3xl font-bold text-navy">
            <AnimatedNumber
              value={collected + outstanding === 0 ? 0 : Math.round((collected / (collected + outstanding)) * 100)}
              suffix="٪"
            />
          </p>
        </Card>
      </div>

      {rows.length === 0 ? (
        <EmptyState text="لا توجد فواتير لهذا الشهر. استخدم زر إصدار الفواتير." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-navy">
                <tr>
                  {['الطالب', 'المبلغ', 'الحالة', 'الطريقة', 'تاريخ الدفع', 'إجراءات'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ p, s }) => (
                  <tr key={p.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{s!.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{s!.code}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-navy">{fmtMoney(p.amount)}</td>
                    <td className="px-4 py-3">
                      <PayBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{p.method ? methodLabel[p.method] : '—'}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{p.paidAt ? fmtDateTime(p.paidAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <RButton size="sm" variant={p.status === 'paid' ? 'outline' : 'emerald'} onClick={() => toggle(p)}>
                          {p.status === 'paid' ? 'إلغاء الدفع' : 'تسجيل نقدي'}
                        </RButton>
                        {p.status === 'overdue' && (
                          <RButton size="sm" variant="gold" onClick={() => setCheckout(p)} aria-label={`دفع إلكتروني لـ ${s!.name}`}>
                            <CreditCard />
                          </RButton>
                        )}
                        {p.status === 'paid' && !p.refunded && (
                          <RButton size="sm" variant="danger" onClick={() => openRefund(p, s!)}>
                            <RotateCcw /> استرجاع
                          </RButton>
                        )}
                        {p.status === 'paid' && (
                          <RButton
                            size="sm"
                            variant="outline"
                            onClick={() => setReceiptTarget({ p, s: s! })}
                            aria-label={`إيصال لـ ${s!.name}`}
                          >
                            <Receipt />
                          </RButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <CheckoutModal payment={checkout} onClose={() => setCheckout(null)} />

      {/* نوافذ الاسترجاع والإيصال */}
      <Modal open={!!refundTarget} onClose={closeRefund} title="استرجاع مبلغ" size="sm">
        {refundTarget && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-ivory p-3 text-sm">
              <p className="font-semibold text-navy">
                {refundTarget.s.name} — {fmtMoney(refundTarget.p.amount)}
              </p>
              <p className="text-muted-foreground">شهر {fmtMonth(refundTarget.p.month)}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-crimson">
              <AlertTriangle className="size-4" /> سيؤدي الاسترجاع إلى إلغاء الدفع وتسجيله كمتأخر.
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="refund-reason" className="text-sm font-semibold text-navy">
                سبب الاسترجاع
              </label>
              <RTextarea
                id="refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="اكتب سبب استرجاع المبلغ..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <RButton variant="ghost" onClick={closeRefund}>
                إلغاء
              </RButton>
              <RButton variant="danger" onClick={confirmRefund}>
                <RotateCcw /> تأكيد الاسترجاع
              </RButton>
            </div>
          </div>
        )}
      </Modal>

      {receiptTarget && (
        <>
          <div
            className="print-area fixed left-[-10000px] top-0 w-[560px] rounded-xl border border-border bg-card p-6"
            aria-hidden
          >
            <ReceiptBody payment={receiptTarget.p} student={receiptTarget.s} platformName={data.settings.platformName} />
          </div>
          <Modal open onClose={() => setReceiptTarget(null)} title={`إيصال — ${receiptTarget.s.name}`} size="sm">
            <ReceiptBody payment={receiptTarget.p} student={receiptTarget.s} platformName={data.settings.platformName} />
            <div className="mt-4 flex justify-end gap-2 print:hidden">
              <RButton variant="gold" onClick={() => window.print()}>
                <Printer /> طباعة
              </RButton>
            </div>
          </Modal>
        </>
      )}

      {/* ══════════════ الأقسام المالية الجديدة ══════════════ */}
      <div className="mt-2 flex items-center gap-2 text-lg font-bold text-navy">
        <Wallet className="size-5 text-gold" /> الحزمة المالية المتقدمة
      </div>
      <DeviceLockPanel />
      <BulkWhatsapp month={month} />
      <ExpensesPanel month={month} />
      <TeacherSharesPanel month={month} />
      <RevenueBreakdown month={month} />

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <MessageCircle className="size-4" /> تذكير: كل التعديلات تُحفظ محلياً وتُسجَّل في سجل النشاط.
      </div>
    </div>
  )
}
