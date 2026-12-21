'use client'

import { useMemo, useState } from 'react'
import { Check, ClipboardList, Crown, Eye, EyeOff, Save, Shield, User } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { roleLabel } from '@/lib/platform'
import type { Admin, AdminRole, Assignment, PermissionKey, QuizQuestion, Submission } from '@/lib/types'
import {
  Card,
  EmptyState,
  Field,
  Pill,
  RButton,
  RInput,
  RSelect,
  SectionHeading,
} from '@/components/royal/ui'

const ROLES: AdminRole[] = ['root', 'super', 'admin', 'assistant', 'accountant', 'reception', 'content', 'support']

const PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: 'attendance', label: 'الحضور' },
  { key: 'scan', label: 'مسح الأكواد' },
  { key: 'gradeEssay', label: 'تصحيح المقالي' },
  { key: 'answerStudents', label: 'الرد على الطلاب' },
  { key: 'finance', label: 'المالية' },
  { key: 'settings', label: 'الإعدادات' },
  { key: 'students', label: 'الطلاب' },
  { key: 'content', label: 'المحتوى' },
  { key: 'delete', label: 'الحذف' },
  { key: 'reports', label: 'التقارير' },
]

export function RbacTab() {
  const { data, currentAdmin, updateAdmin } = usePlatform()
  const [permTarget, setPermTarget] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading title="الصلاحيات والمشرفون" subtitle="أدر حسابات المشرفين وأدوارهم ومصفوفة الصلاحيات، وصحّح إجابات المقالي" />

      <Card className="flex flex-col gap-4 p-5">
        <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
          <Shield className="size-5" /> المشرفون
        </h3>
        <div className="grid gap-4 lg:grid-cols-2">
          {data.admins.map((admin) => (
            <AdminCard
              key={admin.id}
              admin={admin}
              isRoot={currentAdmin?.isRootAdmin ?? false}
              canPromote={(currentAdmin?.isRootAdmin ?? false) && admin.id !== currentAdmin?.id}
              onManagePerms={() => setPermTarget(admin.id)}
              onPromote={() => updateAdmin(admin.id, { isSuperAdmin: true })}
            />
          ))}
        </div>
      </Card>

      {permTarget && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
              <User className="size-5" /> مصفوفة الصلاحيات — {data.admins.find((a) => a.id === permTarget)?.name}
            </h3>
            <RButton variant="ghost" size="sm" onClick={() => setPermTarget(null)}>
              إغلاق
            </RButton>
          </div>
          <PermissionMatrix admin={data.admins.find((a) => a.id === permTarget) as Admin} />
        </Card>
      )}

      <EssayGradingQueue />
    </div>
  )
}

function AdminCard({
  admin,
  isRoot,
  canPromote,
  onManagePerms,
  onPromote,
}: {
  admin: Admin
  isRoot: boolean
  canPromote: boolean
  onManagePerms: () => void
  onPromote: () => void
}) {
  const { updateAdmin, changeAdminPassword, notify } = usePlatform()
  const [name, setName] = useState(admin.name)
  const [email, setEmail] = useState(admin.email)
  const [phone, setPhone] = useState(admin.phone ?? '')
  const [newPw, setNewPw] = useState('')
  const [reveal, setReveal] = useState(false)

  function save() {
    const res = updateAdmin(admin.id, { name: name.trim(), email: email.trim(), phone: phone.trim() })
    notify(res.ok ? 'تم حفظ بيانات المشرف' : res.error, res.ok ? 'success' : 'error')
  }

  function changeRole(role: AdminRole) {
    const res = updateAdmin(admin.id, { role })
    if (!res.ok) notify(res.error, 'error')
  }

  function toggleActive() {
    const res = updateAdmin(admin.id, { active: !(admin.active ?? true) })
    notify(res.ok ? 'تم تحديث حالة الحساب' : res.error, res.ok ? 'success' : 'error')
  }

  function applyPassword() {
    const res = changeAdminPassword(admin.id, newPw)
    notify(res.ok ? 'تم تغيير كلمة المرور' : res.error, res.ok ? 'success' : 'error')
    if (res.ok) setNewPw('')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h4 className="font-serif text-lg font-bold text-navy">{admin.name}</h4>
          {admin.isRootAdmin && <Pill tone="gold">المدير العام</Pill>}
          {!admin.isRootAdmin && admin.isSuperAdmin && <Pill tone="navy">سوبر</Pill>}
          <Pill tone={admin.active ?? true ? 'emerald' : 'crimson'}>{admin.active ?? true ? 'نشط' : 'موقوف'}</Pill>
        </div>
        <span className="text-xs text-muted-foreground">{roleLabel(admin.role)}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="الاسم">
          {(id) => <RInput id={id} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="البريد">
          {(id) => <RInput id={id} dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="الهاتف">
          {(id) => <RInput id={id} dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <Field label="الدور">
          {(id) => (
            <RSelect id={id} value={admin.role ?? 'admin'} onChange={(e) => changeRole(e.target.value as AdminRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </RSelect>
          )}
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <RButton size="sm" variant="navy" onClick={save}>
          <Save /> حفظ البيانات
        </RButton>
        <RButton size="sm" variant="outline" onClick={onManagePerms}>
          الصلاحيات
        </RButton>
        {!admin.isRootAdmin && (
          <RButton size="sm" variant={admin.active ?? true ? 'outline' : 'emerald'} onClick={toggleActive}>
            {admin.active ?? true ? 'إيقاف' : 'تفعيل'}
          </RButton>
        )}
        {canPromote && !admin.isSuperAdmin && (
          <RButton size="sm" variant="gold" onClick={onPromote}>
            <Crown /> ترقية إلى سوبر
          </RButton>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-navy">كلمة المرور</span>
          {isRoot && (
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-navy"
              aria-label={reveal ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {reveal ? 'إخفاء' : 'إظهار'}
            </button>
          )}
        </div>
        {isRoot && <p className="font-mono text-sm text-navy" dir="ltr">{reveal ? admin.password : '••••••••'}</p>}
        <div className="flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-xs text-muted-foreground">تعيين كلمة مرور جديدة (٨ أحرف على الأقل)</span>
            <RInput dir="ltr" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </label>
          <RButton size="sm" variant="outline" onClick={applyPassword} disabled={newPw.length < 8}>
            تغيير
          </RButton>
        </div>
      </div>
    </Card>
  )
}

function PermissionMatrix({ admin }: { admin: Admin }) {
  const { updateAdmin, notify } = usePlatform()
  const current = admin.permissions ?? []

  function toggle(key: PermissionKey) {
    const next = current.includes(key) ? current.filter((p) => p !== key) : [...current, key]
    const res = updateAdmin(admin.id, { permissions: next })
    if (!res.ok) notify(res.error, 'error')
  }

  if (admin.isRootAdmin) {
    return <EmptyState text="المدير العام يملك كل الصلاحيات تلقائياً." />
  }

  return (
    <div className="flex flex-wrap gap-2">
      {PERMISSIONS.map((p) => {
        const on = current.includes(p.key)
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => toggle(p.key)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
              on ? 'border-emerald bg-emerald/10 text-emerald' : 'border-border text-muted-foreground hover:border-gold/50'
            }`}
            aria-pressed={on}
          >
            {on && <Check className="size-3.5" />}
            {p.label}
          </button>
        )
      })}
    </div>
  )
}

interface EssayItem {
  sub: Submission
  asg: Assignment
  question: QuizQuestion
}

function EssayGradingQueue() {
  const { data } = usePlatform()

  const items = useMemo(() => {
    const essayByAssignment = new Map<string, { asg: Assignment; question: QuizQuestion }>()
    for (const asg of data.assignments) {
      const question = (asg.questions ?? []).find((q) => q.type === 'essay')
      if (question) essayByAssignment.set(asg.id, { asg, question })
    }
    const list: EssayItem[] = []
    for (const sub of data.submissions) {
      if (sub.score !== null) continue
      const found = essayByAssignment.get(sub.assignmentId)
      if (!found) continue
      list.push({ sub, asg: found.asg, question: found.question })
    }
    return list
  }, [data.assignments, data.submissions])

  return (
    <Card className="flex flex-col gap-4 p-5">
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy">
        <ClipboardList className="size-5" /> طابور تصحيح المقالي
      </h3>
      {items.length === 0 ? (
        <EmptyState text="لا توجد إجابات مقالية بانتظار التصحيح." />
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => (
            <EssayCard key={item.sub.id} item={item} />
          ))}
        </div>
      )}
    </Card>
  )
}

function EssayCard({ item }: { item: EssayItem }) {
  const { data, setData, currentAdmin, notify, audit } = usePlatform()
  const { sub, asg, question } = item
  const student = data.students.find((s) => s.id === sub.studentId)
  const max = question.points ?? asg.maxScore
  const studentAnswer = sub.answers?.[question.id] ?? sub.answer
  const [score, setScore] = useState(String(max))
  const [feedback, setFeedback] = useState('')

  function save() {
    const value = Math.max(0, Math.min(max, Number(score) || 0))
    setData((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === sub.id
          ? {
              ...s,
              score: value,
              feedback: feedback.trim(),
              gradedBy: currentAdmin?.name ?? 'الإدارة',
              gradedAt: new Date().toISOString(),
              autoSubmitted: false,
            }
          : s,
      ),
    }))
    audit('تصحيح مقالي', `${student?.name ?? sub.studentId} — ${asg.title}`)
    notify('تم حفظ التصحيح')
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-semibold text-navy">{student?.name ?? sub.studentId}</span>
          <span className="text-xs text-muted-foreground">{asg.title}</span>
        </div>
        <Pill tone="gold">السؤال المقالي</Pill>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-xl bg-muted/60 p-3">
          <span className="text-xs font-bold text-navy">إجابة الطالب</span>
          {studentAnswer ? (
            <p className="text-sm text-navy whitespace-pre-wrap">{String(studentAnswer)}</p>
          ) : (
            <p className="text-sm text-muted-foreground">لا يوجد نص إجابة.</p>
          )}
          {sub.images && sub.images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sub.images.map((img, i) => (
                <a key={i} href={img} target="_blank" rel="noreferrer" className="text-xs text-gold underline">
                  صورة {i + 1}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-gold/5 p-3">
          <span className="text-xs font-bold text-navy">الإجابة النموذجية</span>
          <p className="text-sm text-navy whitespace-pre-wrap">{question.modelAnswer ?? 'لا توجد إجابة نموذجية.'}</p>
          <p className="text-xs text-muted-foreground">الدرجة القصوى: {max}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[120px_1fr_auto]">
        <Field label="الدرجة">
          {(id) => <RInput id={id} dir="ltr" inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} />}
        </Field>
        <Field label="ملاحظة التصحيح">
          {(id) => <RInput id={id} value={feedback} onChange={(e) => setFeedback(e.target.value)} />}
        </Field>
        <div className="flex items-end gap-2">
          <RButton variant="outline" onClick={() => setScore(String(max))}>
            درجة كاملة
          </RButton>
          <RButton variant="gold" onClick={save}>
            <Save /> حفظ
          </RButton>
        </div>
      </div>
    </div>
  )
}
