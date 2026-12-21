'use client'

import { useEffect, useMemo, useState } from 'react'
import { Command, Search } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { cn } from '@/lib/utils'

export interface CommandItem {
  id: string
  label: string
  hint?: string
  group: string
  onRun: () => void
}

export function CommandPalette({ items }: { items: CommandItem[] }) {
  const { notify } = usePlatform()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim()
    if (!q) return items.slice(0, 40)
    return items.filter((it) => it.label.includes(q) || it.group.includes(q) || (it.hint ?? '').includes(q)).slice(0, 40)
  }, [items, query])

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 end-5 z-40 hidden items-center gap-2 rounded-full border border-gold/40 bg-navy px-4 py-2 text-xs font-bold text-gold shadow-2xl md:flex"
      >
        <Command className="size-4" /> لوحة الأوامر (Ctrl+K)
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-24" role="dialog" aria-modal="true">
      <button type="button" aria-label="إغلاق" className="absolute inset-0 cursor-default bg-navy/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-gold/30 bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="size-4 text-gold" />
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن طالب، صف، مجموعة، كورس، أو إجراء…"
            className="w-full bg-transparent text-sm text-navy outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">لا نتائج مطابقة</li>}
          {filtered.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => {
                  it.onRun()
                  setOpen(false)
                  setQuery('')
                  notify(`تم الانتقال إلى: ${it.label}`)
                }}
                className={cn('flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start hover:bg-muted')}
              >
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-navy">{it.label}</span>
                  {it.hint && <span className="text-xs text-muted-foreground">{it.hint}</span>}
                </span>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{it.group}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
