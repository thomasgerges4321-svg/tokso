'use client'

import { useState } from 'react'
import { Bell } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDateTime, waLink } from '@/lib/platform'
import type { Admin } from '@/lib/types'

export function NotificationsBell({ admin }: { admin: Admin }) {
  const { data, setData } = usePlatform()
  const [open, setOpen] = useState(false)
  const unread = data.notifications.filter((n) => !n.read).length
  const items = [...data.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)

  function markAllRead() {
    setData((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }))
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`الإشعارات${unread ? `، ${unread} غير مقروءة` : ''}`}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex size-9 items-center justify-center rounded-lg border border-ivory/20 text-ivory transition hover:bg-ivory/10"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -end-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-navy">
            {unread.toLocaleString('ar-EG')}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="إغلاق الإشعارات"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label="الإشعارات"
            className="absolute end-0 top-full z-50 mt-2 flex max-h-96 w-80 flex-col overflow-hidden rounded-xl border border-gold/30 bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <p className="font-serif text-lg font-bold text-navy">الإشعارات</p>
              <button type="button" onClick={markAllRead} className="text-xs font-semibold text-[#7a5f2a] hover:underline">
                تحديد الكل كمقروء
              </button>
            </div>
            {items.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">لا توجد إشعارات بعد.</p>
            ) : (
              <ul className="divide-y divide-border overflow-y-auto">
                {items.map((n) => (
                  <li key={n.id} className="flex flex-col gap-2 p-4">
                    <p className="text-sm leading-relaxed text-navy">{n.message}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">{fmtDateTime(n.createdAt)}</span>
                      {admin.phone ? (
                        <a
                          href={waLink(admin.phone, n.message)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-md bg-emerald/10 px-2.5 py-1 text-xs font-bold text-emerald hover:bg-emerald/20"
                        >
                          إبلاغ الأدمن واتساب
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">أضف رقم واتساب الأدمن في الإعدادات</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
