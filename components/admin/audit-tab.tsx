'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Search, Shield, User } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDateTime } from '@/lib/platform'
import type { LoginAttempt } from '@/lib/types'
import { Card, EmptyState, Pill, RButton, RInput, RSelect, SectionHeading } from '@/components/royal/ui'

const KIND_FILTERS = ['all', 'دخول', 'دفع', 'درجات', 'حذف', 'إعدادات'] as const
type KindFilter = (typeof KIND_FILTERS)[number]

const KIND_LABEL: Record<KindFilter, string> = {
  all: 'كل الأحداث',
  'دخول': 'دخول',
  'دفع': 'دفع',
  'درجات': 'درجات',
  'حذف': 'حذف',
  'إعدادات': 'إعدادات',
}

export function AuditTab() {
  const { data, impersonate, notify } = usePlatform()
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<KindFilter>('all')
  const [studentSearch, setStudentSearch] = useState('')

  const logs = useMemo(() => {
    const term = search.trim()
    return (data.auditLog ?? [])
      .filter((l) => (kind === 'all' ? true : l.action.includes(kind)))
      .filter((l) => !term || l.action.includes(term) || (l.detail ?? '').includes(term) || l.actorName.includes(term))
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [data.auditLog, search, kind])

  const suspicious = useMemo(() => {
    const byIdentifier = new Map<string, LoginAttempt[]>()
    for (const a of data.loginAttempts ?? []) {
      if (!a.success) continue
      const arr = byIdentifier.get(a.identifier) ?? []
      arr.push(a)
      byIdentifier.set(a.identifier, arr)
    }
    const flags: Array<{ identifier: string; devices: string[] }> = []
    const WINDOW = 30 * 60 * 1000
    for (const [identifier, attempts] of byIdentifier) {
      const sorted = [...attempts].sort((x, y) => x.at.localeCompare(y.at))
      for (let i = 0; i < sorted.length; i++) {
        const start = new Date(sorted[i].at).getTime()
        const devices = new Set<string>()
        for (let j = i; j < sorted.length; j++) {
          const t = new Date(sorted[j].at).getTime()
          if (t - start > WINDOW) break
          if (sorted[j].device) devices.add(sorted[j].device as string)
        }
        if (devices.size >= 3) {
          flags.push({ identifier, devices: [...devices] })
          break
        }
      }
    }
    return flags
  }, [data.loginAttempts])

  const students = useMemo(() => {
    const term = studentSearch.trim()
    return data.students
      .filter((s) => !term || s.name.includes(term) || s.code.toUpperCase().includes(term.toUpperCase()))
      .slice(0, 30)
  }, [data.students, studentSearch])

  function enterAs(studentId: string, name: string) {
    impersonate(studentId)
    notify(`تم الدخول بحساب ${name}`, 'info')
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="سجل النشاط والأمان" subtitle="تتبّع كل عمليات الإدارة، مَن دخل ومتى، واكتشاف الحسابات المشتركة" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-serif text-xl font-bold text-navy">سجل النشاط</h3>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <RInput className="ps-9" placeholder="بحث في السجل..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <RSelect value={kind} onChange={(e) => setKind(e.target.value as KindFilter)} className="w-40">
              {KIND_FILTERS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </RSelect>
          </div>
          {logs.length === 0 ? (
            <EmptyState text="لا توجد أحداث مطابقة." />
          ) : (
            <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
              {logs.map((l) => (
                <li key={l.id} className="flex flex-col gap-1 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-navy">{l.action}</span>
                    <span className="text-xs text-muted-foreground">{fmtDateTime(l.createdAt)}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {l.actorName}
                    {l.detail ? ` — ${l.detail}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4 p-5">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
              <Shield className="size-5" /> سجل دخول المشرفين
            </h3>
            <ul className="flex flex-col gap-2">
              {data.admins.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-semibold text-navy">{a.name}</span>
                    <span className="truncate text-xs text-muted-foreground" dir="ltr">
                      {a.lastLoginDevice ?? 'لا يوجد جهاز مسجّل'}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : 'لم يدخل بعد'}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
              <AlertTriangle className="size-5 text-crimson" /> اكتشاف الحسابات المشتركة
            </h3>
            {suspicious.length === 0 ? (
              <EmptyState text="لا توجد مؤشرات على مشاركة الحسابات." />
            ) : (
              <ul className="flex flex-col gap-3">
                {suspicious.map((s) => (
                  <li key={s.identifier} className="flex flex-col gap-2 rounded-xl border border-crimson/30 bg-crimson/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm text-navy" dir="ltr">
                        {s.identifier}
                      </span>
                      <Pill tone="crimson">{s.devices.length} أجهزة</Pill>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {s.devices.map((d, i) => (
                        <li key={i} className="truncate text-xs text-muted-foreground" dir="ltr">
                          {d}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
          <User className="size-5" /> الدخول كطالب (Impersonate)
        </h3>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <RInput className="ps-9" placeholder="ابحث باسم الطالب أو الكود" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} />
        </div>
        {students.length === 0 ? (
          <EmptyState text="لا يوجد طلاب مطابقون." />
        ) : (
          <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold text-navy">{s.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.code}</span>
                </div>
                <RButton size="sm" variant="outline" onClick={() => enterAs(s.id, s.name)}>
                  الدخول كطالب
                </RButton>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
