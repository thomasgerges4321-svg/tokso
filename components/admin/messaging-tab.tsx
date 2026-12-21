'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { currentMonthKey } from '@/lib/seed'
import {
  attendancePct,
  currentPayment,
  fillTemplate,
  fmtMoney,
  fmtMonth,
  gradesAverage,
  parentOf,
  waLink,
} from '@/lib/platform'
import type { PlatformData, Student, WaTemplates } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Card, RButton, RTextarea, SectionHeading } from '@/components/royal/ui'

const BATCH_SIZE = 50
const TEMPLATE_VARIABLES = '{name} {code} {group} {percent} {attendance} {amount} {month} {parent} {platform}'

type MessageKind = 'grades' | 'subscription'

const templateFields: Array<{ key: keyof WaTemplates; label: string }> = [
  { key: 'studentGrades', label: 'رسالة الدرجات للطالب' },
  { key: 'studentSubscription', label: 'رسالة الاشتراك للطالب' },
  { key: 'parentGrades', label: 'رسالة الدرجات لولي الأمر' },
  { key: 'parentSubscription', label: 'رسالة الاشتراك لولي الأمر' },
  { key: 'attendance', label: 'رسالة الحضور' },
  { key: 'absenceAlert', label: 'تنبيه الغياب' },
  { key: 'subscriptionReminder', label: 'تذكير الاشتراك' },
  { key: 'monthlyReport', label: 'التقرير الشهري لولي الأمر' },
]

function buildMessages(data: PlatformData, student: Student, kind: MessageKind) {
  const parent = parentOf(data, student)
  const pay = currentPayment(data, student.id)
  const vars = {
    name: student.name,
    code: student.code,
    group: student.group || '—',
    percent: gradesAverage(data, student.id) ?? '—',
    attendance: attendancePct(data, student.id),
    amount: fmtMoney(pay?.amount ?? student.monthlyFee),
    month: fmtMonth(currentMonthKey()),
    platform: data.settings.platformName,
  }
  const t = data.settings.waTemplates
  const studentText = fillTemplate(kind === 'grades' ? t.studentGrades : t.studentSubscription, vars)
  const parentText = parent
    ? fillTemplate(kind === 'grades' ? t.parentGrades : t.parentSubscription, { ...vars, parent: parent.name })
    : null
  return {
    student: { phone: student.phone, text: studentText },
    parent: parent && parentText ? { phone: parent.phone, text: parentText } : null,
  }
}

export function MessagingTab() {
  const { data, setData, notify } = usePlatform()
  const [batch, setBatch] = useState(0)
  const batchCount = Math.ceil(data.students.length / BATCH_SIZE)
  const activeBatch = Math.min(batch, Math.max(batchCount - 1, 0))
  const pageStudents = data.students.slice(activeBatch * BATCH_SIZE, (activeBatch + 1) * BATCH_SIZE)

  function saveTemplates(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const read = (key: keyof WaTemplates) => String(form.get(key) ?? '').trim()
    const prev = data.settings.waTemplates
    const waTemplates: WaTemplates = {
      studentGrades: read('studentGrades') || prev.studentGrades,
      studentSubscription: read('studentSubscription') || prev.studentSubscription,
      parentGrades: read('parentGrades') || prev.parentGrades,
      parentSubscription: read('parentSubscription') || prev.parentSubscription,
      attendance: read('attendance') || prev.attendance,
      absenceAlert: read('absenceAlert') || prev.absenceAlert,
      subscriptionReminder: read('subscriptionReminder') || prev.subscriptionReminder,
      monthlyReport: read('monthlyReport') || prev.monthlyReport,
    }
    setData((prevData) => ({ ...prevData, settings: { ...prevData.settings, waTemplates } }))
    notify('تم حفظ قوالب الرسائل')
  }

  function openPair(student: Student, kind: MessageKind) {
    const m = buildMessages(data, student, kind)
    const links = [waLink(m.student.phone, m.student.text), m.parent ? waLink(m.parent.phone, m.parent.text) : null]
    links.forEach((href) => {
      if (href) window.open(href, '_blank', 'noopener,noreferrer')
    })
  }

  async function copyBatch(kind: MessageKind) {
    const lines = pageStudents.flatMap((s) => {
      const m = buildMessages(data, s, kind)
      const out = [`${s.name} (${s.code}) — الطالب: ${waLink(m.student.phone, m.student.text)}`]
      if (m.parent) out.push(`ولي أمر ${s.name}: ${waLink(m.parent.phone, m.parent.text)}`)
      return out
    })
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      notify(`تم نسخ روابط ${pageStudents.length.toLocaleString('ar-EG')} طالباً مع أولياء أمورهم`)
    } catch {
      notify('تعذّر النسخ إلى الحافظة', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        title="الرسائل وإرسال واتساب"
        subtitle="عدّل قوالب الرسائل، ثم أرسل الدرجات أو الاشتراك لكل طالب أو لدفعة من ٥٠ طالباً"
      />

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h3 className="font-serif text-xl font-bold text-navy">قوالب الرسائل</h3>
          <p className="text-xs text-muted-foreground">
            المتغيرات المتاحة: <span dir="ltr" className="font-mono">{TEMPLATE_VARIABLES}</span>
          </p>
        </div>
        <form onSubmit={saveTemplates} className="grid gap-4 md:grid-cols-2">
          {templateFields.map((f) => (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label htmlFor={f.key} className="text-sm font-semibold text-navy">
                {f.label}
              </label>
              <RTextarea id={f.key} name={f.key} defaultValue={data.settings.waTemplates[f.key]} />
            </div>
          ))}
          <RButton type="submit" variant="navy" className="self-start md:col-span-2">
            <Save /> حفظ القوالب
          </RButton>
        </form>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h3 className="font-serif text-xl font-bold text-navy">الطلاب بالدفعات (٥٠ طالباً)</h3>
          <div role="group" aria-label="اختيار الدفعة" className="flex flex-wrap gap-2">
            {Array.from({ length: batchCount }, (_, i) => {
              const from = i * BATCH_SIZE + 1
              const to = Math.min((i + 1) * BATCH_SIZE, data.students.length)
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === activeBatch}
                  onClick={() => setBatch(i)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
                    i === activeBatch ? 'border-gold bg-navy text-gold' : 'border-border bg-card text-navy hover:border-gold',
                  )}
                >
                  {`${from.toLocaleString('ar-EG')}-${to.toLocaleString('ar-EG')}`}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <RButton variant="gold" size="sm" onClick={() => copyBatch('grades')}>
            إرسال الدرجات لهذه الدفعة
          </RButton>
          <RButton variant="gold" size="sm" onClick={() => copyBatch('subscription')}>
            إرسال الاشتراك لهذه الدفعة
          </RButton>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          واتساب لا يسمح بالإرسال الجماعي من المتصفح، لذلك زر الدفعة ينسخ رابط رسالة كل طالب وولي أمره لترسلها واحدة تلو الأخرى.
        </p>

        {pageStudents.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا يوجد طلاب في هذه الدفعة.</p>
        ) : (
          <ul className="divide-y divide-border">
            {pageStudents.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col">
                  <span className="font-semibold text-navy">{s.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {s.code} · {s.group || 'بدون مجموعة'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <RButton variant="outline" size="sm" onClick={() => openPair(s, 'grades')}>
                    إرسال الدرجات (للطالب وولي الأمر)
                  </RButton>
                  <RButton variant="outline" size="sm" onClick={() => openPair(s, 'subscription')}>
                    إرسال الاشتراك (للطالب وولي الأمر)
                  </RButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
