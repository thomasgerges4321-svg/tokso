'use client'

import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import {
  attendancePct,
  downloadCSV,
  fmtDate,
  fmtMonth,
  gradesAverage,
  parentOf,
  paymentLabel,
  paymentStatus,
  sortedSessions,
} from '@/lib/platform'
import type { PlatformData } from '@/lib/types'
import { Card, RButton, SectionHeading } from '@/components/royal/ui'
import { PrintCards } from './print-cards'

type Sheet = {
  label: string
  file: string
  headers: string[]
  rows: Array<Array<string | number>>
}

function buildSheets(data: PlatformData): Sheet[] {
  const sessions = sortedSessions(data)
  const studentById = new Map(data.students.map((s) => [s.id, s]))
  const courseTitle = new Map(data.courses.map((c) => [c.id, c.title]))

  return [
    {
      label: 'ورقة الطلاب والـ QR',
      file: 'royal-1-students-qr.csv',
      headers: ['الكود', 'الاسم', 'البريد', 'المرحلة', 'المجموعة', 'هاتف الطالب', 'ولي الأمر', 'هاتف ولي الأمر', 'محتوى QR'],
      rows: data.students.map((s) => {
        const parent = parentOf(data, s)
        return [s.code, s.name, s.email, s.level, s.group ?? '', s.phone, parent?.name ?? '', parent?.phone ?? '', s.code]
      }),
    },
    {
      label: 'ورقة الحضور (✓ / ✗)',
      file: 'royal-2-attendance.csv',
      headers: ['الاسم', 'الكود', ...sessions.map((x) => `${x.title} · ${fmtDate(x.date)}`)],
      rows: data.students.map((s) => {
        const attended = new Set(data.attendance.filter((a) => a.studentId === s.id).map((a) => a.sessionId))
        return [s.name, s.code, ...sessions.map((x) => (attended.has(x.id) ? '✓' : '✗'))]
      }),
    },
    {
      label: 'ورقة الدرجات والنسبة %',
      file: 'royal-3-grades.csv',
      headers: ['الاسم', 'الكود', 'المادة', 'الاختبار', 'الدرجة', 'من', 'النسبة %', 'التاريخ'],
      rows: data.grades.map((g) => {
        const s = studentById.get(g.studentId)
        return [
          s?.name ?? '—',
          s?.code ?? '',
          courseTitle.get(g.courseId) ?? '',
          g.title,
          g.score,
          g.maxScore,
          `${Math.round((g.score / g.maxScore) * 100)}%`,
          fmtDate(g.date),
        ]
      }),
    },
    {
      label: 'ورقة المدفوعات الشهرية',
      file: 'royal-4-payments.csv',
      headers: ['الاسم', 'الكود', 'الشهر', 'المبلغ', 'الحالة', 'طريقة الدفع', 'تاريخ السداد'],
      rows: data.payments.map((p) => {
        const s = studentById.get(p.studentId)
        return [
          s?.name ?? '—',
          s?.code ?? '',
          fmtMonth(p.month),
          p.amount,
          paymentLabel[p.status],
          p.method ?? '',
          p.paidAt ? fmtDate(p.paidAt) : '',
        ]
      }),
    },
    {
      label: 'الجدول الرئيسي الكامل',
      file: 'royal-5-master.csv',
      headers: [
        'الكود',
        'الاسم',
        'البريد',
        'هاتف الطالب',
        'المرحلة',
        'المجموعة',
        'ولي الأمر',
        'هاتف ولي الأمر',
        'نسبة الحضور %',
        'متوسط الدرجات %',
        'حالة الدفع الشهري',
        'إجمالي المدفوع (ج.م)',
      ],
      rows: data.students.map((s) => {
        const parent = parentOf(data, s)
        const avg = gradesAverage(data, s.id)
        const paid = data.payments
          .filter((p) => p.studentId === s.id && p.status === 'paid')
          .reduce((sum, p) => sum + p.amount, 0)
        return [
          s.code,
          s.name,
          s.email,
          s.phone,
          s.level,
          s.group ?? '',
          parent?.name ?? '',
          parent?.phone ?? '',
          `${attendancePct(data, s.id)}%`,
          avg == null ? '' : `${avg}%`,
          paymentLabel[paymentStatus(data, s.id)],
          paid,
        ]
      }),
    },
  ]
}

export function ExportsPanel() {
  const { data, notify } = usePlatform()
  const [showCards, setShowCards] = useState(false)
  const sheets = buildSheets(data)

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        title="التصدير وطباعة الكروت"
        subtitle="خمسة ملفات Excel منفصلة بترميز UTF-8 يدعم العربية، وكروت QR جاهزة للطباعة"
      />

      <Card className="flex flex-col gap-4 p-5">
        <h3 className="font-serif text-xl font-bold text-navy">ملفات Excel (CSV)</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sheets.map((sheet) => (
            <RButton
              key={sheet.file}
              variant="outline"
              className="justify-start"
              onClick={() => {
                downloadCSV(sheet.file, sheet.headers, sheet.rows)
                notify(`تم تصدير ${sheet.label}`)
              }}
            >
              <Download /> {sheet.label}
            </RButton>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-bold text-navy">كروت الطلاب (QR)</h3>
          <RButton variant="navy" aria-expanded={showCards} onClick={() => setShowCards((v) => !v)}>
            <Printer /> {showCards ? 'إخفاء الكروت' : 'عرض كروت الطلاب للطباعة'}
          </RButton>
        </div>
        {showCards && <PrintCards />}
      </Card>
    </div>
  )
}
