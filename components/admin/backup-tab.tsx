'use client'

import { useRef, useState } from 'react'
import { Download, Upload, Users } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { downloadCSV, downloadJSON, nextStudentCode, studentsInGroup, uid } from '@/lib/platform'
import type { Student } from '@/lib/types'
import { Card, EmptyState, Pill, RButton, SectionHeading } from '@/components/royal/ui'

interface ImportRow {
  name: string
  email: string
  password: string
  phone: string
  parentPhone: string
  level: string
}

function parseStudentsCSV(text: string): ImportRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const rows: ImportRow[] = []
  lines.forEach((line, index) => {
    const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
    if (index === 0 && cells[0]?.toLowerCase() === 'name') return
    if (!cells[0]) return
    rows.push({
      name: cells[0] ?? '',
      email: cells[1] ?? '',
      password: cells[2] ?? '',
      phone: cells[3] ?? '',
      parentPhone: cells[4] ?? '',
      level: cells[5] ?? '',
    })
  })
  return rows
}

export function BackupTab() {
  const { data, setData, notify, restore, audit } = usePlatform()
  const restoreRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ImportRow[] | null>(null)

  function handleRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const res = restore(parsed)
        if (res.ok) {
          audit('استعادة نسخة احتياطية', file.name)
          notify('تمت استعادة النسخة الاحتياطية بنجاح')
        } else {
          notify(res.error, 'error')
        }
      } catch {
        notify('ملف النسخة الاحتياطية غير صالح', 'error')
      }
    }
    reader.readAsText(file)
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const rows = parseStudentsCSV(String(reader.result))
      if (rows.length === 0) {
        notify('لم يتم العثور على صفوف صالحة في الملف', 'error')
        return
      }
      setPreview(rows)
    }
    reader.readAsText(file)
  }

  function confirmImport() {
    if (!preview || preview.length === 0) return
    const startNumber = Number(nextStudentCode(data).replace(/\D/g, '')) || 1001
    const now = new Date().toISOString()
    const newStudents: Student[] = preview.map((r, i) => ({
      id: uid('s'),
      code: `ROY-${startNumber + i}`,
      name: r.name,
      email: r.email,
      password: r.password || 'roy12345',
      phone: r.phone,
      parentPhone: r.parentPhone,
      parentId: null,
      level: r.level || 'غير محدد',
      courseIds: [],
      monthlyFee: 0,
      joinedAt: now,
      customFields: {},
      xp: 0,
      points: 0,
      streak: 0,
      frozen: false,
      hideInLeaderboard: false,
    }))
    setData((prev) => ({ ...prev, students: [...prev.students, ...newStudents] }))
    audit('استيراد طلاب جماعي', `${newStudents.length} طالب`)
    notify(`تم استيراد ${newStudents.length.toLocaleString('ar-EG')} طالب`)
    setPreview(null)
  }

  function exportStudents() {
    downloadCSV(
      'royal-students.csv',
      ['الكود', 'الاسم', 'البريد', 'الهاتف', 'هاتف ولي الأمر', 'المستوى'],
      data.students.map((s) => [s.code, s.name, s.email, s.phone, s.parentPhone ?? '', s.level]),
    )
  }

  function exportGroup(groupId: string, name: string) {
    const members = studentsInGroup(data, groupId)
    downloadCSV(
      `royal-group-${name}.csv`,
      ['الكود', 'الاسم', 'البريد', 'الهاتف'],
      members.map((s) => [s.code, s.name, s.email, s.phone]),
    )
  }

  const groups = data.classGroups ?? []

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="النسخ الاحتياطي والاستيراد" subtitle="نزّل بياناتك أو استعدها، واستورد الطلاب دفعة واحدة من ملف CSV" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">النسخ الاحتياطي والاستعادة</h3>
          <p className="text-sm text-muted-foreground">نزّل نسخة كاملة من بيانات المنصة، أو استعدها من ملف JSON محفوظ مسبقاً.</p>
          <div className="flex flex-wrap gap-2">
            <RButton variant="navy" onClick={() => downloadJSON(`royal-backup-${Date.now()}.json`, data)}>
              <Download /> تنزيل نسخة احتياطية
            </RButton>
            <RButton variant="outline" onClick={() => restoreRef.current?.click()}>
              <Upload /> استعادة من ملف
            </RButton>
            <input ref={restoreRef} type="file" accept="application/json" className="sr-only" onChange={handleRestore} />
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">استيراد طلاب جماعي</h3>
          <p className="text-sm text-muted-foreground">
            أعمدة الملف بالترتيب: name, email, password, phone, parentPhone, level.
          </p>
          <RButton variant="outline" className="self-start" onClick={() => importRef.current?.click()}>
            <Upload /> اختيار ملف CSV
          </RButton>
          <input ref={importRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={handleImportFile} />

          {preview && (
            <div className="flex flex-col gap-3 rounded-xl border border-gold/30 bg-gold/5 p-4">
              <div className="flex items-center gap-2">
                <Pill tone="gold">
                  <Users className="size-3.5" /> {preview.length} صف
                </Pill>
                <span className="text-sm text-navy">جاهز للاستيراد</span>
              </div>
              <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto text-xs text-muted-foreground">
                {preview.slice(0, 20).map((r, i) => (
                  <li key={i}>
                    {r.name} — {r.email}
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <RButton variant="emerald" onClick={confirmImport}>
                  تأكيد استيراد {preview.length} طالب
                </RButton>
                <RButton variant="ghost" onClick={() => setPreview(null)}>
                  إلغاء
                </RButton>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-bold text-navy">تصدير CSV</h3>
          <RButton variant="outline" size="sm" onClick={exportStudents}>
            <Download /> كل الطلاب
          </RButton>
        </div>
        {groups.length === 0 ? (
          <EmptyState text="لا توجد مجموعات لتصديرها." />
        ) : (
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <RButton key={g.id} variant="ghost" size="sm" onClick={() => exportGroup(g.id, g.name)}>
                <Download /> {g.name} ({studentsInGroup(data, g.id).length})
              </RButton>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
