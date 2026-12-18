'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Download, Eye, MessageCircle, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import {
  attendancePct,
  consecutiveAbsences,
  currentPayment,
  downloadCSV,
  fmtMoney,
  gradesAverage,
  hasPaidAccess,
  parentOf,
  paymentLabel,
  paymentStatus,
  waLink,
} from '@/lib/platform'
import type { Student } from '@/lib/types'
import { StudentDossier, StudentKpis } from '@/components/royal/student-dossier'
import { Card, EmptyState, Modal, PayBadge, Pill, RButton, RInput, RSelect, SectionHeading } from '@/components/royal/ui'
import { InlineText } from './inline-text'
import { StudentForm } from './student-form'

export type StudentFilter = 'all' | 'overdue' | 'paid' | 'absent'

export function StudentsTab({
  filter,
  onFilterChange,
}: {
  filter: StudentFilter
  onFilterChange: (f: StudentFilter) => void
}) {
  const { data, setData, notify } = usePlatform()
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('all')
  const [group, setGroup] = useState('all')
  const [viewing, setViewing] = useState<Student | null>(null)
  const [editing, setEditing] = useState<Student | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Student | null>(null)

  const levels = useMemo(() => Array.from(new Set(data.students.map((s) => s.level))), [data.students])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.students.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q) && !s.email.toLowerCase().includes(q))
        return false
      if (level !== 'all' && s.level !== level) return false
      if (group !== 'all' && (s.group ?? '') !== group) return false
      if (filter === 'overdue' && paymentStatus(data, s.id) !== 'overdue') return false
      if (filter === 'paid' && paymentStatus(data, s.id) !== 'paid') return false
      if (filter === 'absent' && consecutiveAbsences(data, s.id) < 2) return false
      return true
    })
  }, [data, query, level, group, filter])

  function exportCSV() {
    downloadCSV(
      'royal-students.csv',
      ['الكود', 'الاسم', 'البريد', 'المرحلة', 'هاتف الطالب', 'ولي الأمر', 'هاتف ولي الأمر', 'الحضور %', 'متوسط الدرجات %', 'الدفع الشهري'],
      rows.map((s) => {
        const p = parentOf(data, s)
        return [
          s.code,
          s.name,
          s.email,
          s.level,
          s.phone,
          p?.name ?? '',
          p?.phone ?? '',
          attendancePct(data, s.id),
          gradesAverage(data, s.id) ?? '',
          paymentLabel[paymentStatus(data, s.id)],
        ]
      }),
    )
    notify('تم تصدير الجدول بصيغة CSV')
  }

  function patchStudent(id: string, patch: Partial<Student>) {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  function toggleManualAccess(s: Student) {
    const next = s.subscriptionOverride === undefined ? true : s.subscriptionOverride ? false : undefined
    patchStudent(s.id, { subscriptionOverride: next })
    notify(
      next === true
        ? 'تم فتح المحتوى يدوياً لهذا الطالب'
        : next === false
          ? 'تم قفل المحتوى يدوياً لهذا الطالب'
          : 'عاد الوصول تلقائياً حسب حالة السداد',
      'info',
    )
  }

  function remove(s: Student) {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((x) => x.id !== s.id),
      grades: prev.grades.filter((x) => x.studentId !== s.id),
      submissions: prev.submissions.filter((x) => x.studentId !== s.id),
      attendance: prev.attendance.filter((x) => x.studentId !== s.id),
      payments: prev.payments.filter((x) => x.studentId !== s.id),
      notes: prev.notes.filter((x) => x.studentId !== s.id),
    }))
    setDeleting(null)
    notify(`تم حذف ${s.name}`, 'info')
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="جدول الطلاب الشامل"
        subtitle={`${rows.length.toLocaleString('ar-EG')} من ${data.students.length.toLocaleString('ar-EG')} طالب`}
        action={
          <>
            <RButton variant="outline" onClick={exportCSV}>
              <Download /> تصدير CSV
            </RButton>
            <RButton variant="gold" onClick={() => setEditing('new')}>
              <Plus /> طالب جديد
            </RButton>
          </>
        }
      />

      <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
          <label htmlFor="student-search" className="sr-only">
            بحث
          </label>
          <RInput
            id="student-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو الكود أو البريد…"
            className="ps-9"
          />
        </div>
        <label htmlFor="filter-status" className="sr-only">
          تصفية بالحالة
        </label>
        <RSelect
          id="filter-status"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as StudentFilter)}
          className="md:w-52"
        >
          <option value="all">كل الحالات</option>
          <option value="overdue">متأخر عن السداد</option>
          <option value="paid">تم الدفع</option>
          <option value="absent">غياب متكرر</option>
        </RSelect>
        <label htmlFor="filter-group" className="sr-only">
          تصفية بالمجموعة
        </label>
        <RSelect id="filter-group" value={group} onChange={(e) => setGroup(e.target.value)} className="md:w-52">
          <option value="all">كل المجموعات</option>
          <option value="">بدون مجموعة</option>
          {data.settings.groups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </RSelect>
        <label htmlFor="filter-level" className="sr-only">
          تصفية بالمرحلة
        </label>
        <RSelect id="filter-level" value={level} onChange={(e) => setLevel(e.target.value)} className="md:w-52">
          <option value="all">كل المراحل</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </RSelect>
      </Card>

      {rows.length === 0 ? (
        <EmptyState text="لا يوجد طلاب مطابقون لمعايير البحث." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px]">
              <thead className="bg-navy text-start">
                <tr>
                  {['الطالب', 'المرحلة والمجموعة', 'التواصل', 'الحضور', 'الدرجات', 'الدفع الشهري', 'إجراءات'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start text-xs font-bold text-gold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((s) => {
                  const att = attendancePct(data, s.id)
                  const avg = gradesAverage(data, s.id)
                  const streak = consecutiveAbsences(data, s.id)
                  return (
                    <tr key={s.id} className="transition-colors hover:bg-ivory/70">
                      <td className="px-4 py-3">
                        <div>
                          <InlineText
                            value={s.name}
                            label={`اسم ${s.name}`}
                            onSave={(name) => patchStudent(s.id, { name })}
                            className="font-semibold text-navy"
                          />
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">{s.code}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-navy">
                        <p>{s.level}</p>
                        <RSelect
                          aria-label={`مجموعة ${s.name}`}
                          value={s.group ?? ''}
                          onChange={(e) => patchStudent(s.id, { group: e.target.value })}
                          className="mt-1 h-8 text-xs"
                        >
                          <option value="">بدون مجموعة</option>
                          {data.settings.groups.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </RSelect>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <a
                            href={waLink(s.phone, `مرحباً ${s.name}، معك إدارة الأكاديمية الملكية.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald/10 px-2 py-1 text-xs font-bold text-emerald hover:bg-emerald/20"
                          >
                            <MessageCircle className="size-3.5" /> الطالب
                          </a>
                          <ParentWhatsApp student={s} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Pill tone={att >= 75 ? 'emerald' : att >= 50 ? 'gold' : 'crimson'}>
                            {att.toLocaleString('ar-EG')}٪
                          </Pill>
                          {streak >= 2 && <Pill tone="crimson">غياب {streak.toLocaleString('ar-EG')}</Pill>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-navy">
                        {avg == null ? '—' : `${avg.toLocaleString('ar-EG')}٪`}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <PayBadge status={paymentStatus(data, s.id)} />
                          <button
                            type="button"
                            onClick={() => toggleManualAccess(s)}
                            className="text-xs font-semibold text-gold underline-offset-4 hover:underline"
                          >
                            {manualAccessLabel(s.subscriptionOverride)}
                          </button>
                          <span className="text-xs text-muted-foreground">
                            {hasPaidAccess(data, s.id) ? 'المحتوى مفتوح' : 'المحتوى مقفل'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <RButton variant="ghost" size="icon" aria-label={`عرض ملف ${s.name}`} onClick={() => setViewing(s)}>
                            <Eye />
                          </RButton>
                          <RButton variant="ghost" size="icon" aria-label={`تعديل ${s.name}`} onClick={() => setEditing(s)}>
                            <Pencil />
                          </RButton>
                          <RButton
                            variant="ghost"
                            size="icon"
                            aria-label={`حذف ${s.name}`}
                            className="hover:bg-crimson/10 hover:text-crimson"
                            onClick={() => setDeleting(s)}
                          >
                            <Trash2 />
                          </RButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `ملف الطالب: ${viewing.name}` : ''} size="xl">
        {viewing && (
          <div className="flex flex-col gap-4">
            <StudentKpis student={viewing} />
            <StudentDossier student={viewing} compact />
          </div>
        )}
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'إضافة طالب جديد' : 'تعديل بيانات الطالب'}
        size="lg"
      >
        {editing !== null && (
          <StudentForm student={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="تأكيد الحذف" size="sm">
        {deleting && (
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-navy">
              سيتم حذف الطالب <strong>{deleting.name}</strong> وكل سجلاته (الحضور، الدرجات، المدفوعات). لا يمكن التراجع.
            </p>
            <div className="flex gap-2">
              <RButton variant="danger" onClick={() => remove(deleting)}>
                <Trash2 /> حذف نهائي
              </RButton>
              <RButton variant="outline" onClick={() => setDeleting(null)}>
                إلغاء
              </RButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function manualAccessLabel(override: boolean | undefined) {
  if (override === undefined) return 'تحكم يدوي'
  return override ? 'مفتوح يدوياً · تراجع' : 'مقفل يدوياً · تراجع'
}

function ParentWhatsApp({ student }: { student: Student }) {
  const { data } = usePlatform()
  const [open, setOpen] = useState(false)
  const parent = parentOf(data, student)
  if (!parent) return <span className="text-xs text-muted-foreground">بدون ولي أمر</span>

  const pay = currentPayment(data, student.id)
  const avg = gradesAverage(data, student.id)
  const templates = [
    {
      label: 'تذكير بالسداد',
      text: `السلام عليكم أ. ${parent.name}، نذكّركم باشتراك الطالب ${student.name} لهذا الشهر بقيمة ${fmtMoney(pay?.amount ?? student.monthlyFee)}. شكراً لكم — الأكاديمية الملكية.`,
    },
    {
      label: 'إشعار غياب',
      text: `السلام عليكم أ. ${parent.name}، نحيطكم علماً بغياب الطالب ${student.name} عن حصة اليوم. نرجو المتابعة — الأكاديمية الملكية.`,
    },
    {
      label: 'تقرير المستوى',
      text: `السلام عليكم أ. ${parent.name}، تقرير الطالب ${student.name}: نسبة الحضور ${attendancePct(data, student.id)}٪، متوسط الدرجات ${avg ?? '—'}٪. — الأكاديمية الملكية.`,
    },
  ]

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-2 py-1 text-xs font-bold text-navy hover:bg-gold/25"
      >
        <MessageCircle className="size-3.5" /> ولي الأمر <ChevronDown className="size-3" />
      </button>
      {open && (
        <>
          <button type="button" aria-label="إغلاق القائمة" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" className="absolute end-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-lg border border-border bg-card shadow-xl">
            {templates.map((t) => (
              <a
                key={t.label}
                role="menuitem"
                href={waLink(parent.phone, t.text)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="block px-3 py-2 text-sm text-navy hover:bg-muted"
              >
                {t.label}
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
