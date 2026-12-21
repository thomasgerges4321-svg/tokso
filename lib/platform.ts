import { currentMonthKey, defaultSettings } from './seed'
import type {
  Admin,
  ClassGroup,
  Enrollment,
  GradeLevel,
  PaymentStatus,
  PermissionKey,
  PlatformData,
  Student,
} from './types'

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function currentPayment(data: PlatformData, studentId: string) {
  const month = currentMonthKey()
  return data.payments.find((p) => p.studentId === studentId && p.month === month) ?? null
}

export function paymentStatus(data: PlatformData, studentId: string): PaymentStatus {
  const p = currentPayment(data, studentId)
  return p && p.status === 'paid' ? 'paid' : 'overdue'
}

export const paymentLabel: Record<PaymentStatus, string> = {
  paid: 'مدفوع',
  overdue: 'متأخر',
  pending: 'قيد المراجعة',
}

export function sortedSessions(data: PlatformData) {
  return [...data.sessions].sort((a, b) => a.date.localeCompare(b.date))
}

export function attendancePct(data: PlatformData, studentId: string) {
  const sessions = data.sessions
  if (sessions.length === 0) return 0
  const attended = new Set(
    data.attendance.filter((a) => a.studentId === studentId).map((a) => a.sessionId),
  )
  const count = sessions.filter((s) => attended.has(s.id)).length
  return Math.round((count / sessions.length) * 100)
}

export function consecutiveAbsences(data: PlatformData, studentId: string) {
  const sessions = sortedSessions(data)
  const attended = new Set(
    data.attendance.filter((a) => a.studentId === studentId).map((a) => a.sessionId),
  )
  let streak = 0
  for (let i = sessions.length - 1; i >= 0; i--) {
    if (attended.has(sessions[i].id)) break
    streak++
  }
  return streak
}

export function gradesAverage(data: PlatformData, studentId: string) {
  const grades = data.grades.filter((g) => g.studentId === studentId)
  if (grades.length === 0) return null
  const pct = grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) / grades.length
  return Math.round(pct)
}

export function parentOf(data: PlatformData, student: Student) {
  return data.parents.find((p) => p.id === student.parentId) ?? null
}

export function studentByCode(data: PlatformData, code: string) {
  const normalized = code.trim().toUpperCase()
  return (
    data.students.find((s) => s.code.toUpperCase() === normalized) ??
    data.students.find((s) => (s.alternateCode ?? '').toUpperCase() === normalized) ??
    null
  )
}

export function nextStudentCode(data: PlatformData) {
  const max = data.students.reduce((m, s) => {
    const n = Number.parseInt(s.code.replace(/\D/g, ''), 10)
    return Number.isFinite(n) ? Math.max(m, n) : m
  }, 1000)
  return `ROY-${max + 1}`
}

export function waLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function downloadCSV(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, filename)
}

export function downloadJSON(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  triggerDownload(blob, filename)
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const dateFmt = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
const monthFmt = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' })

export const fmtDate = (iso: string) => dateFmt.format(new Date(iso))
export const fmtDateTime = (iso: string) => dateTimeFmt.format(new Date(iso))
export const fmtMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return monthFmt.format(new Date(y, m - 1, 1))
}
export const fmtMoney = (n: number, currency = 'EGP') =>
  currency === 'USD' ? `${n.toLocaleString('en-US')} $` : `${n.toLocaleString('ar-EG')} ج.م`
export const fmtNum = (n: number) => n.toLocaleString('ar-EG')

export function isValidPlatformData(value: unknown): value is PlatformData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  const keys = [
    'students',
    'parents',
    'admins',
    'courses',
    'grades',
    'assignments',
    'submissions',
    'sessions',
    'attendance',
    'payments',
  ]
  if (!keys.every((k) => Array.isArray(v[k]))) return false
  const admins = v.admins as Array<Record<string, unknown>>
  return admins.some((a) => a.isRootAdmin === true && typeof a.email === 'string')
}

function asArray<T>(value: T[] | undefined, fallback: T[]): T[] {
  return Array.isArray(value) ? value : fallback
}

/** يضمن وجود قيمة افتراضية آمنة لكل حقل جديد حتى لا تتعطل البيانات القديمة */
export function normalizeData(raw: PlatformData): PlatformData {
  const groups = raw.settings?.groups?.length ? raw.settings.groups : defaultSettings.groups
  return {
    ...raw,
    notes: raw.notes ?? [],
    settings: {
      ...defaultSettings,
      ...raw.settings,
      groups,
      waTemplates: { ...defaultSettings.waTemplates, ...raw.settings?.waTemplates },
      payments: { ...defaultSettings.payments!, ...raw.settings?.payments },
      features: { ...defaultSettings.features, ...raw.settings?.features },
      sectionsOrder: raw.settings?.sectionsOrder?.length
        ? raw.settings.sectionsOrder
        : defaultSettings.sectionsOrder,
      absenceAlertThreshold: raw.settings?.absenceAlertThreshold ?? defaultSettings.absenceAlertThreshold,
    },
    sections: raw.sections ?? [],
    notifications: raw.notifications ?? [],
    students: raw.students.map((s) => ({
      ...s,
      group: s.group ?? '',
      parentPhone: s.parentPhone ?? '',
      customFields: s.customFields ?? {},
      xp: s.xp ?? 0,
      points: s.points ?? 0,
      streak: s.streak ?? 0,
      frozen: s.frozen ?? false,
      hideInLeaderboard: s.hideInLeaderboard ?? false,
      englishName: s.englishName ?? '',
    })),
    admins: raw.admins.map((a) => ({
      ...a,
      phone: a.phone ?? '',
      isSuperAdmin: a.isSuperAdmin ?? a.isRootAdmin,
      role: a.role ?? (a.isRootAdmin ? 'root' : 'admin'),
      permissions: a.permissions ?? [],
      active: a.active ?? true,
    })),
    // ترحيل طرق الدفع القديمة إلى فودافون/إنستاباي فقط
    payments: raw.payments.map((p) => ({
      ...p,
      method: (p.method as string) === 'card' || (p.method as string) === 'fawry' ? 'vodafone' : p.method,
      kind: p.kind ?? 'subscription',
    })),
    gradeLevels: asArray(raw.gradeLevels, []),
    classGroups: asArray(raw.classGroups, []),
    packages: asArray(raw.packages, []),
    courseCards: asArray(raw.courseCards, []),
    enrollments: asArray(raw.enrollments, []),
    activationCodes: asArray(raw.activationCodes, []),
    coupons: asArray(raw.coupons, []),
    waQueue: asArray(raw.waQueue, []),
    auditLog: asArray(raw.auditLog, []),
    otpRequests: asArray(raw.otpRequests, []),
    loginAttempts: asArray(raw.loginAttempts, []),
    ticker: asArray(raw.ticker, []),
    testimonials: asArray(raw.testimonials, []),
    faqs: asArray(raw.faqs, []),
    landingSections: asArray(raw.landingSections, []),
    customLinks: asArray(raw.customLinks, []),
    diagnosticQuestions: asArray(raw.diagnosticQuestions, []),
    flashcards: asArray(raw.flashcards, []),
    flashcardDecks: asArray(raw.flashcardDecks, []),
    mistakeBank: asArray(raw.mistakeBank, []),
    rewards: asArray(raw.rewards, []),
    redemptions: asArray(raw.redemptions, []),
    lessonQuestions: asArray(raw.lessonQuestions, []),
    studyPlans: asArray(raw.studyPlans, []),
    tickets: asArray(raw.tickets, []),
    expenses: asArray(raw.expenses, []),
    attempts: asArray(raw.attempts, []),
    mastery: asArray(raw.mastery, []),
  }
}

export function hasPaidAccess(data: PlatformData, studentId: string) {
  const student = data.students.find((s) => s.id === studentId)
  if (student?.subscriptionOverride !== undefined) return student.subscriptionOverride
  return paymentStatus(data, studentId) === 'paid'
}

export function fillTemplate(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match))
}

/* ══════════════ مساعدات الهيكل الأكاديمي ══════════════ */

export function gradeLevels(data: PlatformData): GradeLevel[] {
  return [...(data.gradeLevels ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

export function gradeById(data: PlatformData, id?: string): GradeLevel | null {
  if (!id) return null
  return (data.gradeLevels ?? []).find((g) => g.id === id) ?? null
}

export function groupsForGrade(data: PlatformData, gradeId?: string): ClassGroup[] {
  return [...(data.classGroups ?? [])]
    .filter((g) => !gradeId || g.gradeId === gradeId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

export function groupById(data: PlatformData, id?: string): ClassGroup | null {
  if (!id) return null
  return (data.classGroups ?? []).find((g) => g.id === id) ?? null
}

export function studentsInGroup(data: PlatformData, groupId: string): Student[] {
  return data.students.filter((s) => s.groupId === groupId)
}

export function gradeNameOfStudent(data: PlatformData, student: Student): string {
  return gradeById(data, student.gradeId)?.name ?? student.level ?? '—'
}

export function groupNameOfStudent(data: PlatformData, student: Student): string {
  return groupById(data, student.groupId)?.name ?? student.group ?? '—'
}

/* ══════════════ مساعدات الاشتراكات ══════════════ */

export function enrollmentFor(data: PlatformData, studentId: string, cardId: string): Enrollment | null {
  return (
    (data.enrollments ?? []).find((e) => e.studentId === studentId && e.cardId === cardId) ?? null
  )
}

export function isEnrollmentActive(enrollment: Enrollment | null): boolean {
  if (!enrollment || enrollment.status !== 'active') return false
  return new Date(enrollment.expiresAt).getTime() > Date.now()
}

/* ══════════════ مساعدات الصلاحيات (RBAC) ══════════════ */

export function adminPermissions(admin: Admin | null): PermissionKey[] {
  if (!admin) return []
  if (admin.isRootAdmin) {
    return ['attendance', 'scan', 'gradeEssay', 'answerStudents', 'finance', 'settings', 'students', 'content', 'delete', 'reports']
  }
  return admin.permissions ?? []
}

export function canAdmin(admin: Admin | null, permission: PermissionKey): boolean {
  if (!admin) return false
  return admin.isRootAdmin || adminPermissions(admin).includes(permission)
}

export function roleLabel(role?: string): string {
  const map: Record<string, string> = {
    root: 'المدير العام المؤسس',
    super: 'سوبر أدمن',
    admin: 'أدمن',
    assistant: 'مساعد تصحيح',
    accountant: 'محاسب',
    reception: 'موظف استقبال',
    content: 'مشرف محتوى',
    support: 'دعم فني',
  }
  return map[role ?? 'admin'] ?? 'أدمن'
}

/* ══════════════ سجل النشاط ══════════════ */

export function makeAuditEntry(actorName: string, action: string, detail?: string, actorId?: string) {
  return {
    id: uid('log'),
    actorName,
    actorId,
    action,
    detail,
    createdAt: new Date().toISOString(),
  }
}
