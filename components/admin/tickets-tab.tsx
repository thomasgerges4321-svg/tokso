'use client'

import { useMemo, useState } from 'react'
import { MessageCircle, Plus, Send } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { fmtDateTime, uid } from '@/lib/platform'
import type { Role, SupportMessage, SupportTicket, TicketStatus } from '@/lib/types'
import {
  Card,
  EmptyState,
  Field,
  Modal,
  Pill,
  RButton,
  RInput,
  RSelect,
  RTextarea,
  SectionHeading,
} from '@/components/royal/ui'

const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'مفتوحة',
  'in-progress': 'قيد المعالجة',
  closed: 'مغلقة',
}

const STATUS_TONE: Record<TicketStatus, 'gold' | 'navy' | 'muted'> = {
  open: 'gold',
  'in-progress': 'navy',
  closed: 'muted',
}

export function TicketsTab() {
  const { data, setData, currentAdmin, notify, audit } = usePlatform()
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [creating, setCreating] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const [newName, setNewName] = useState('')
  const [newMessage, setNewMessage] = useState('')

  const adminName = currentAdmin?.name ?? 'الإدارة'
  const tickets = data.tickets ?? []

  const filtered = useMemo(
    () =>
      tickets
        .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [tickets, statusFilter],
  )

  const activeTicket = openId ? tickets.find((t) => t.id === openId) ?? null : null

  function patchTicket(id: string, patch: Partial<SupportTicket>) {
    setData((prev) => ({
      ...prev,
      tickets: (prev.tickets ?? []).map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t)),
    }))
  }

  function sendReply() {
    if (!activeTicket || !reply.trim()) return
    const message: SupportMessage = {
      id: uid('msg'),
      author: adminName,
      role: 'admin',
      text: reply.trim(),
      at: new Date().toISOString(),
    }
    patchTicket(activeTicket.id, { messages: [...activeTicket.messages, message], status: activeTicket.status === 'closed' ? 'open' : activeTicket.status })
    setReply('')
    notify('تم إرسال الرد')
  }

  function changeStatus(id: string, status: TicketStatus) {
    patchTicket(id, { status })
    audit('تغيير حالة تذكرة', `${id} → ${STATUS_LABEL[status]}`)
  }

  function createTicket() {
    if (!newSubject.trim()) {
      notify('عنوان التذكرة مطلوب', 'error')
      return
    }
    const now = new Date().toISOString()
    const ticket: SupportTicket = {
      id: uid('tkt'),
      openerId: currentAdmin?.id ?? 'admin',
      openerRole: 'admin' as Role,
      openerName: newName.trim() || adminName,
      subject: newSubject.trim(),
      status: 'open',
      createdAt: now,
      messages: newMessage.trim()
        ? [{ id: uid('msg'), author: newName.trim() || adminName, role: 'admin', text: newMessage.trim(), at: now }]
        : [],
    }
    setData((prev) => ({ ...prev, tickets: [ticket, ...(prev.tickets ?? [])] }))
    audit('إنشاء تذكرة دعم', ticket.subject)
    notify('تم إنشاء التذكرة')
    setCreating(false)
    setNewSubject('')
    setNewName('')
    setNewMessage('')
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeading
        title="تذاكر الدعم الفني"
        subtitle="استقبل وردّ على استفسارات الطلاب وأولياء الأمور وتابع حالتها"
        action={
          <>
            <RSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | TicketStatus)} className="w-40">
              <option value="all">كل الحالات</option>
              <option value="open">مفتوحة</option>
              <option value="in-progress">قيد المعالجة</option>
              <option value="closed">مغلقة</option>
            </RSelect>
            <RButton variant="gold" onClick={() => setCreating(true)}>
              <Plus /> تذكرة جديدة
            </RButton>
          </>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState text="لا توجد تذاكر مطابقة." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((t) => (
            <Card key={t.id} lift className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="truncate font-serif text-lg font-bold text-navy">{t.subject}</h3>
                  <span className="text-xs text-muted-foreground">
                    {t.openerName} • {fmtDateTime(t.createdAt)}
                  </span>
                </div>
                <Pill tone={STATUS_TONE[t.status]}>{STATUS_LABEL[t.status]}</Pill>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MessageCircle className="size-3.5" /> {t.messages.length} رسالة
              </p>
              <div className="flex flex-wrap gap-2">
                <RButton size="sm" variant="navy" onClick={() => setOpenId(t.id)}>
                  فتح ومتابعة
                </RButton>
                <RSelect
                  value={t.status}
                  onChange={(e) => changeStatus(t.id, e.target.value as TicketStatus)}
                  className="h-8 w-36 text-xs"
                >
                  <option value="open">مفتوحة</option>
                  <option value="in-progress">قيد المعالجة</option>
                  <option value="closed">مغلقة</option>
                </RSelect>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={activeTicket !== null} onClose={() => setOpenId(null)} title={activeTicket?.subject ?? 'تذكرة'} size="lg">
        {activeTicket && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                {activeTicket.openerName} • {fmtDateTime(activeTicket.createdAt)}
              </span>
              <RSelect
                value={activeTicket.status}
                onChange={(e) => changeStatus(activeTicket.id, e.target.value as TicketStatus)}
                className="w-40"
              >
                <option value="open">مفتوحة</option>
                <option value="in-progress">قيد المعالجة</option>
                <option value="closed">مغلقة</option>
              </RSelect>
            </div>

            <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto">
              {activeTicket.messages.length === 0 ? (
                <li className="text-sm text-muted-foreground">لا توجد رسائل بعد.</li>
              ) : (
                activeTicket.messages.map((m) => (
                  <li
                    key={m.id}
                    className={`flex flex-col gap-1 rounded-xl p-3 ${
                      m.role === 'admin' ? 'bg-gold/10 ms-auto max-w-[85%]' : 'bg-muted max-w-[85%]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-navy">{m.author}</span>
                    <p className="text-sm text-navy">{m.text}</p>
                    <span className="text-[10px] text-muted-foreground">{fmtDateTime(m.at)}</span>
                  </li>
                ))
              )}
            </ul>

            <div className="flex items-end gap-2">
              <RTextarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="اكتب ردك..." className="min-h-16 flex-1" />
              <RButton variant="gold" onClick={sendReply}>
                <Send /> إرسال
              </RButton>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="تذكرة جديدة (اختبار)">
        <div className="flex flex-col gap-4">
          <Field label="عنوان التذكرة">
            {(id) => <RInput id={id} value={newSubject} onChange={(e) => setNewSubject(e.target.value)} />}
          </Field>
          <Field label="اسم مُنشئ التذكرة (اختياري)" hint="الافتراضي: اسم المشرف الحالي">
            {(id) => <RInput id={id} value={newName} onChange={(e) => setNewName(e.target.value)} />}
          </Field>
          <Field label="الرسالة الأولى (اختياري)">
            {(id) => <RTextarea id={id} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />}
          </Field>
          <div className="flex gap-2">
            <RButton variant="gold" onClick={createTicket}>
              إنشاء
            </RButton>
            <RButton variant="ghost" onClick={() => setCreating(false)}>
              إلغاء
            </RButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
