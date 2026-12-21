'use client'

import { Calendar, FileText, MessageCircle, TrendingUp } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import {
  fillTemplate,
  fmtMoney,
  fmtMonth,
  gradesAverage,
  parentOf,
  paymentLabel,
  studentsInGroup,
  waLink,
} from '@/lib/platform'
import { Card, FadeUp, Pill, RButton, SectionHeading } from '@/components/royal/ui'

export function SmartParentReport({ studentId }: { studentId: string }) {
  const { data, notify } = usePlatform()

  const student = data.students.find((s) => s.id === studentId) ?? null
  if (!student) {
    return <FadeUp className="text-sm text-muted-foreground">لا يمكن العثور على بيانات الطالب.</FadeUp>
  }

  const attended = new Set(data.attendance.filter((a) => a.studentId === studentId).map((a) => a.sessionId))
  const total = data.sessions.length
  const present = data.sessions.filter((s) => attended.has(s.id)).length

  const studentAvg = gradesAverage(data, studentId)
  const peers = student.groupId
    ? studentsInGroup(data, student.groupId)
    : data.students.filter((s) => student.group && s.group === student.group)
  const peerAvgs = peers.map((p) => gradesAverage(data, p.id)).filter((v): v is number => v != null)
  const groupAvg = peerAvgs.length ? Math.round(peerAvgs.reduce((s, v) => s + v, 0) / peerAvgs.length) : null
  const avg = studentAvg ?? 0
  const delta = groupAvg != null ? avg - groupAvg : 0
  const deltaLabel = `${delta >= 0 ? '+' : ''}${delta}`

  const payments = data.payments
    .filter((p) => p.studentId === studentId && p.status !== 'paid')
    .sort((a, b) => a.month.localeCompare(b.month))

  const parent = parentOf(data, student)
  const phone = student.parentPhone || parent?.phone || student.phone

  const summary = `حضر ${student.name} ${present.toLocaleString('ar-EG')} من ${total.toLocaleString('ar-EG')} حصص وتحسّنت درجته ${deltaLabel}٪ (متوسط المجموعة ${(groupAvg ?? 0).toLocaleString('ar-EG')}٪)`

  const waMessage = [
    fillTemplate(data.settings.waTemplates.monthlyReport, {
      name: student.name,
      present,
      total,
      percent: avg,
      platform: data.settings.platformName,
    }),
    `فرق الدرجات عن متوسط المجموعة: ${deltaLabel}٪ (متوسط المجموعة ${(groupAvg ?? 0).toLocaleString('ar-EG')}٪).`,
    payments.length
      ? `مدفوعات قادمة: ${payments
          .map((p) => `${fmtMonth(p.month)} (${fmtMoney(p.amount)} - ${paymentLabel[p.status]})`)
          .join('، ')}.`
      : 'لا توجد مدفوعات متأخرة.',
  ].join('\n')

  const sendViaWhatsApp = () => {
    window.open(waLink(phone, waMessage), '_blank')
  }

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(waMessage)
      notify('تم نسخ التقرير')
    } catch {
      notify('تعذّر النسخ، انسخ النص يدوياً', 'error')
    }
  }

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading
        title="التقرير الذكي لولي الأمر"
        subtitle="ملخّص تلقائي للحضور والدرجات والمدفوعات جاهز للإرسال"
      />

      <Card className="flex flex-col gap-3 border-gold/40 bg-gold/5 p-5">
        <p className="font-serif text-lg font-bold leading-relaxed text-navy">{summary}</p>
        <div className="flex flex-wrap gap-2">
          <Pill tone={studentAvg != null && studentAvg >= 85 ? 'emerald' : studentAvg != null && studentAvg >= 60 ? 'gold' : 'crimson'}>
            متوسط الطالب: {avg.toLocaleString('ar-EG')}٪
          </Pill>
          <Pill tone={delta >= 0 ? 'emerald' : 'crimson'}>
            <TrendingUp className="size-3.5" /> الفرق: {deltaLabel}٪
          </Pill>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex flex-col gap-1 p-4">
          <span className="text-xs text-muted-foreground">الحضور</span>
          <span className="font-serif text-2xl font-bold text-navy">
            {present.toLocaleString('ar-EG')} / {total.toLocaleString('ar-EG')}
          </span>
        </Card>
        <Card className="flex flex-col gap-1 p-4">
          <span className="text-xs text-muted-foreground">متوسط الطالب</span>
          <span className="font-serif text-2xl font-bold text-navy">{avg.toLocaleString('ar-EG')}٪</span>
        </Card>
        <Card className="flex flex-col gap-1 p-4">
          <span className="text-xs text-muted-foreground">متوسط المجموعة</span>
          <span className="font-serif text-2xl font-bold text-navy">{(groupAvg ?? 0).toLocaleString('ar-EG')}٪</span>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 p-5">
        <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-navy">
          <Calendar className="size-5 text-gold" /> المدفوعات القادمة
        </h3>
        {payments.length === 0 ? (
          <p className="text-sm text-emerald">لا توجد مدفوعات متأخرة — شكراً لالتزامكم.</p>
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-navy">{fmtMonth(p.month)}</span>
                <span className="text-muted-foreground">{fmtMoney(p.amount)}</span>
                <Pill tone={p.status === 'overdue' ? 'crimson' : 'muted'}>{paymentLabel[p.status]}</Pill>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex flex-wrap gap-3">
        <RButton variant="emerald" onClick={sendViaWhatsApp} disabled={!phone}>
          <MessageCircle /> إرسال عبر واتساب
        </RButton>
        <RButton variant="outline" onClick={copyReport}>
          <FileText /> نسخ التقرير
        </RButton>
      </div>
    </FadeUp>
  )
}
