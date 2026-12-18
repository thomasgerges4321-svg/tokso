'use client'

import { Printer } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { parentOf } from '@/lib/platform'
import { QRCode } from '@/components/royal/qr-code'
import { RButton } from '@/components/royal/ui'

export function PrintCards() {
  const { data } = usePlatform()

  return (
    <section aria-labelledby="print-cards-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h4 id="print-cards-heading" className="font-serif text-lg font-bold text-navy">
          {`${data.students.length.toLocaleString('ar-EG')} كرت جاهز للطباعة`}
        </h4>
        <RButton variant="gold" onClick={() => window.print()}>
          <Printer /> طباعة الكل
        </RButton>
      </div>
      <div className="print-area grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {data.students.map((s) => {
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
    </section>
  )
}
