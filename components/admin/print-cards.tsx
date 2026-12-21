'use client'

import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { gradeLevels, gradeNameOfStudent, parentOf, paymentStatus } from '@/lib/platform'
import type { Student } from '@/lib/types'
import { QRCode } from '@/components/royal/qr-code'
import { downloadStudentCardPng } from '@/components/royal/student-pass'
import { RButton, RSelect } from '@/components/royal/ui'

export function PrintCards() {
  const { data, notify } = usePlatform()
  const [gradeId, setGradeId] = useState('all')
  const [busy, setBusy] = useState(false)

  const levels = gradeLevels(data)
  const filtered =
    gradeId === 'all' ? data.students : data.students.filter((s) => s.gradeId === gradeId)

  // تجميع البطاقات حسب اسم الصف ليقرأ الطباعة بشكل مرتب
  const groups = new Map<string, Student[]>()
  for (const s of filtered) {
    const name = gradeNameOfStudent(data, s)
    const list = groups.get(name)
    if (list) list.push(s)
    else groups.set(name, [s])
  }

  const handleDownloadAll = async () => {
    if (filtered.length === 0) return
    setBusy(true)
    try {
      for (const s of filtered) {
        await downloadStudentCardPng(s, data.settings, paymentStatus(data, s.id))
        // مهلة بسيطة بين التنزيلات لتجنّب حجب المتصفح
        await new Promise((r) => setTimeout(r, 350))
      }
      notify(`تم تصدير ${filtered.length.toLocaleString('ar-EG')} بطاقة PNG`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="print-cards-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h4 id="print-cards-heading" className="font-serif text-lg font-bold text-navy">
          {`${filtered.length.toLocaleString('ar-EG')} كرت جاهز للطباعة`}
        </h4>
        <div className="flex flex-wrap items-center gap-2">
          <RSelect
            aria-label="تصفية حسب الصف"
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value)}
            className="w-44"
          >
            <option value="all">كل الصفوف</option>
            {levels.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </RSelect>
          <RButton variant="navy" onClick={handleDownloadAll} disabled={busy || filtered.length === 0}>
            <Download /> {busy ? 'جارٍ التصدير…' : 'تحميل كل البطاقات PNG'}
          </RButton>
          <RButton variant="gold" onClick={() => window.print()}>
            <Printer /> طباعة الكل
          </RButton>
        </div>
      </div>
      <div className="print-area flex flex-col gap-6">
        {[...groups.entries()].map(([gradeName, students]) => (
          <div key={gradeName} className="flex flex-col gap-3">
            <h5 className="font-serif text-base font-bold text-navy">{gradeName}</h5>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {students.map((s) => {
                const parent = parentOf(data, s)
                return (
                  <article
                    key={s.id}
                    className="flex break-inside-avoid flex-col items-center gap-2 rounded-xl border border-navy/30 bg-card p-4 text-center text-navy"
                  >
                    <p className="font-serif text-sm font-bold text-[#7a5f2a]">{data.settings.platformName}</p>
                    <QRCode value={s.code} size={120} label={`رمز QR للطالب ${s.name}`} />
                    <p className="font-bold">{s.name}</p>
                    <p className="font-mono text-sm">{s.code}</p>
                    <p className="text-xs text-muted-foreground">المجموعة: {s.group || '—'}</p>
                    <p dir="ltr" className="text-xs text-muted-foreground">
                      ولي الأمر: {parent?.phone ?? '—'}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
