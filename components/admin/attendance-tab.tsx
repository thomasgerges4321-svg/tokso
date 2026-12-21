'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Hash, Keyboard, Search, Users, XCircle } from 'lucide-react'
import { type CheckInResult, usePlatform } from '@/context/PlatformContext'
import { fmtDateTime, paymentStatus } from '@/lib/platform'
import { playTone } from '@/lib/sound'
import type { CheckInMethod } from '@/lib/types'
import { CameraScanner } from '@/components/royal/qr-scanner'
import { Card, PayBadge, Pill, RButton, RInput, SectionHeading } from '@/components/royal/ui'

const methodLabel: Record<CheckInMethod, string> = { qr: 'مسح QR', code: 'كود يدوي', name: 'بحث بالاسم', manual: 'تحضير يدوي' }

export function AttendanceTab() {
  const { data, checkIn, notify } = usePlatform()
  const [result, setResult] = useState<(CheckInResult & { at: string; method: CheckInMethod }) | null>(null)
  const [scan, setScan] = useState('')
  const [code, setCode] = useState('')
  const [query, setQuery] = useState('')
  const scanRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    scanRef.current?.focus()
  }, [])

  function run(value: string, method: CheckInMethod) {
    if (!value.trim()) return
    const res = checkIn(value.trim(), method)
    setResult({ ...res, at: new Date().toISOString(), method })
    playTone(res.status === 'ok' ? 'success' : 'error')
    if (res.status === 'ok') notify(`تم تسجيل حضور ${res.student.name}`)
    else if (res.status === 'duplicate') notify(`${res.student.name} مسجّل حضوره مسبقاً اليوم`, 'info')
    else notify('لم يتم العثور على الطالب', 'error')
  }

  const matches = useMemo(() => {
    const q = query.trim()
    if (!q) return []
    return data.students.filter((s) => s.name.includes(q) || s.code.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
  }, [query, data.students])

  const today = new Date().toISOString().slice(0, 10)
  const todaySession = data.sessions.find((s) => s.date.slice(0, 10) === today)
  const todayLogs = todaySession
    ? data.attendance
        .filter((a) => a.sessionId === todaySession.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    : []

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        title="تسجيل الحضور والـ QR"
        subtitle="ثلاث طرق للتسجيل: مسح الرمز، إدخال الكود، أو البحث بالاسم"
        action={
          <Pill tone="navy" className="border border-gold/30 px-3 py-1 text-sm">
            حاضرون اليوم: {todayLogs.length.toLocaleString('ar-EG')} / {data.students.length.toLocaleString('ar-EG')}
          </Pill>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card lift className="flex flex-col gap-4 p-5 lg:col-span-1">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
            <span className="flex size-8 items-center justify-center rounded-lg bg-navy text-gold">
              <Keyboard className="size-4" />
            </span>
            مسح QR (كاميرا / ماسح USB)
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              run(scan, 'qr')
              setScan('')
              scanRef.current?.focus()
            }}
          >
            <label htmlFor="usb-scan" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              حقل الماسح الضوئي (نشط تلقائياً)
            </label>
            <RInput
              id="usb-scan"
              ref={scanRef}
              dir="ltr"
              autoComplete="off"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
              placeholder="امسح البطاقة الآن…"
              onBlur={(e) => {
                if (!e.relatedTarget) requestAnimationFrame(() => scanRef.current?.focus())
              }}
              className="border-gold/50 font-mono tracking-widest"
            />
          </form>
          <CameraScanner
            onDetected={(text) => run(text, 'qr')}
            onSimulate={() => {
              const pick = data.students[Math.floor(Math.random() * data.students.length)]
              if (pick) run(pick.code, 'qr')
            }}
          />
        </Card>

        <div className="flex flex-col gap-4">
          <Card lift className="flex flex-col gap-3 p-5">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
              <span className="flex size-8 items-center justify-center rounded-lg bg-navy text-gold">
                <Hash className="size-4" />
              </span>
              إدخال كود الطالب
            </h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                run(code, 'code')
                setCode('')
              }}
            >
              <label htmlFor="manual-code" className="sr-only">
                كود الطالب
              </label>
              <RInput
                id="manual-code"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ROY-1001"
                className="font-mono"
              />
              <RButton type="submit" variant="navy">
                تسجيل
              </RButton>
            </form>
          </Card>

          <Card lift className="flex flex-col gap-3 p-5">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
              <span className="flex size-8 items-center justify-center rounded-lg bg-navy text-gold">
                <Search className="size-4" />
              </span>
              البحث بالاسم
            </h3>
            <label htmlFor="name-search" className="sr-only">
              اسم الطالب
            </label>
            <RInput
              id="name-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب اسم الطالب…"
            />
            {matches.length > 0 && (
              <ul className="flex flex-col gap-1">
                {matches.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        run(s.id, 'name')
                        setQuery('')
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm hover:bg-muted"
                    >
                      <span className="font-semibold text-navy">{s.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{s.code}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                key={result.at}
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {result.status === 'not-found' ? (
                  <Card className="flex items-center gap-3 border-crimson/40 bg-crimson/5 p-5">
                    <XCircle className="size-8 text-crimson" />
                    <div>
                      <p className="font-bold text-crimson">الطالب غير مسجّل</p>
                      <p className="text-xs text-muted-foreground">تحقق من الكود أو الرمز الممسوح</p>
                    </div>
                  </Card>
                ) : (
                  <Card className="overflow-hidden border-gold/50">
                    <div className="royal-aurora flex items-center gap-3 p-5">
                      <CheckCircle2 className="size-9 shrink-0 text-gold" />
                      <div>
                        <p className="text-xs text-gold">
                          {result.status === 'ok' ? 'تم تسجيل الحضور' : 'مسجّل مسبقاً اليوم'}
                        </p>
                        <p className="font-serif text-2xl font-bold text-ivory">{result.student.name}</p>
                      </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 p-5 text-sm">
                      <div>
                        <dt className="text-xs text-muted-foreground">الكود</dt>
                        <dd className="font-mono font-bold text-navy">{result.student.code}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">الدفع الشهري</dt>
                        <dd>
                          <PayBadge status={paymentStatus(data, result.student.id)} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">الطريقة</dt>
                        <dd className="text-navy">{methodLabel[result.method]}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">الوقت</dt>
                        <dd className="text-navy">{fmtDateTime(result.at)}</dd>
                      </div>
                    </dl>
                  </Card>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <Card className="flex flex-col overflow-hidden">
            <h3 className="flex items-center gap-2 border-b border-border bg-ivory px-4 py-3 font-serif text-lg font-bold text-navy">
              <Users className="size-4 text-gold" /> سجل حضور اليوم
            </h3>
            {todayLogs.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">لم يُسجَّل أي حضور اليوم بعد.</p>
            ) : (
              <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                {todayLogs.map((log) => {
                  const s = data.students.find((x) => x.id === log.studentId)
                  return (
                    <li key={log.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                      <span className="font-semibold text-navy">{s?.name ?? '—'}</span>
                      <span className="text-xs text-muted-foreground">
                        {fmtDateTime(log.timestamp)} · {methodLabel[log.method]}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
