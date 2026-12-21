'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeedData, currentMonthKey, DATA_VERSION, MONTHLY_FEE } from '@/lib/seed'
import {
  isValidPlatformData,
  makeAuditEntry,
  nextStudentCode,
  normalizeData,
  studentByCode,
  uid,
  waLink,
} from '@/lib/platform'
import type {
  Admin,
  AppNotification,
  AuthSession,
  CheckInMethod,
  OtpRequest,
  Parent,
  Payment,
  PermissionKey,
  PlatformData,
  PlatformSettings,
  Role,
  Student,
} from '@/lib/types'

const DATA_KEY = 'royal-lms:data'
const AUTH_KEY = 'royal-lms:auth'
const THEME_KEY = 'royal-lms:theme'
const SYNC_GUARD_MS = 15_000

export type ToastTone = 'success' | 'error' | 'info'
export interface Toast {
  id: string
  message: string
  tone: ToastTone
}

export type ActionResult = { ok: true } | { ok: false; error: string }
export type ThemeMode = 'light' | 'dark'
export type SyncState = 'local' | 'cloud' | 'error'

export type CheckInResult =
  | { status: 'ok'; student: Student }
  | { status: 'duplicate'; student: Student }
  | { status: 'not-found' }

export interface OtpResult {
  ok: boolean
  error?: string
  phone?: string
  waHref?: string
}

export interface StudentSignUpInput {
  name: string
  englishName?: string
  parentName: string
  studentPhone: string
  parentPhone: string
  level: string
  gradeId?: string
  groupId?: string
  group: string
  email: string
  password: string
}

export type SignUpResult = { ok: true; studentId: string; code: string } | { ok: false; error: string }

const PHONE_PATTERN = /^01\d{9}$/

interface PlatformContextValue {
  ready: boolean
  data: PlatformData
  auth: AuthSession | null
  currentStudent: Student | null
  currentParent: Parent | null
  currentAdmin: Admin | null
  mode: ThemeMode
  toggleMode: () => void
  syncState: SyncState
  syncConfigured: boolean
  setData: (updater: (prev: PlatformData) => PlatformData) => void
  patchSettings: (patch: Partial<PlatformSettings>) => void
  login: (role: Role, identifier: string, password: string) => ActionResult
  logout: () => void
  checkIn: (studentIdOrCode: string, method: CheckInMethod, sessionId?: string) => CheckInResult
  addAdmin: (input: { name: string; email: string; password: string; role?: Admin['role']; permissions?: PermissionKey[] }) => ActionResult
  removeAdmin: (id: string) => ActionResult
  updateAdmin: (id: string, patch: Partial<Admin>) => ActionResult
  changeAdminPassword: (id: string, password: string) => ActionResult
  registerStudent: (input: StudentSignUpInput) => SignUpResult
  restore: (raw: unknown) => ActionResult
  resetDemo: () => void
  audit: (action: string, detail?: string) => void
  notifyWa: (phone: string, message: string, targetName?: string) => void
  requestPasswordOtp: (identifier: string, role: Role) => OtpResult
  verifyPasswordOtp: (identifier: string, code: string) => ActionResult
  completePasswordReset: (identifier: string, newPassword: string) => ActionResult
  impersonate: (studentId: string) => void
  stopImpersonating: () => void
  grantEnrollment: (studentId: string, cardId: string, days: number) => void
  redeemCode: (code: string, studentId: string) => ActionResult
  toasts: Toast[]
  notify: (message: string, tone?: ToastTone) => void
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10)
}

function sixDigits() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [data, setDataState] = useState<PlatformData | null>(null)
  const [auth, setAuth] = useState<AuthSession | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [mode, setMode] = useState<ThemeMode>('light')
  const [syncConfigured, setSyncConfigured] = useState(false)
  const [syncState, setSyncState] = useState<SyncState>('local')
  const dataRef = useRef<PlatformData | null>(null)
  const lastMutationAtRef = useRef<number>(0)
  const didPullRef = useRef(false)

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = uid('t')
    setToasts((prev) => [...prev, { id, message, tone }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800)
  }, [])

  /* ── التحميل الأولي: localStorage ── */
  useEffect(() => {
    let loaded: PlatformData | null = null
    try {
      const raw = window.localStorage.getItem(DATA_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isValidPlatformData(parsed) && parsed.version === DATA_VERSION) {
          loaded = normalizeData(parsed)
        }
      }
      const rawAuth = window.localStorage.getItem(AUTH_KEY)
      if (rawAuth) setAuth(JSON.parse(rawAuth) as AuthSession)
      const savedTheme = window.localStorage.getItem(THEME_KEY)
      if (savedTheme === 'dark' || savedTheme === 'light') setMode(savedTheme)
    } catch {
      loaded = null
    }
    const initial = loaded ?? createSeedData()
    dataRef.current = initial
    setDataState(initial)
  }, [])

  /* ── المزامنة السحابية: سحب أولي ── */
  useEffect(() => {
    if (didPullRef.current) return
    didPullRef.current = true
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/platform', { cache: 'no-store' })
        const json = (await res.json()) as { configured?: boolean; data?: unknown }
        if (cancelled) return
        setSyncConfigured(Boolean(json.configured))
        if (json.configured) setSyncState('cloud')
        if (json.configured && json.data && isValidPlatformData(json.data)) {
          const cloud = normalizeData(json.data as PlatformData)
          // لا نستبدل بيانات المستخدم المحلية إن كانت موجودة ومحدّثة
          const localRaw = window.localStorage.getItem(DATA_KEY)
          if (!localRaw) {
            dataRef.current = cloud
            setDataState(cloud)
          }
        }
      } catch {
        if (!cancelled) setSyncConfigured(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  /* ── حفظ دائم في localStorage ── */
  useEffect(() => {
    if (!data) return
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(data))
    } catch {
      /* التخزين ممتلئ أو معطّل — نستمر في الذاكرة */
    }
  }, [data])

  useEffect(() => {
    try {
      if (auth) window.localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
      else window.localStorage.removeItem(AUTH_KEY)
    } catch {
      /* ignore */
    }
  }, [auth])

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_KEY, mode)
    } catch {
      /* ignore */
    }
    const root = document.documentElement
    root.classList.toggle('dark', mode === 'dark')
    root.style.colorScheme = mode
  }, [mode])

  /* ── المزامنة السحابية: إرسال بعد كل تعديل (خارج setDataState) ── */
  useEffect(() => {
    if (!data || !syncConfigured) return
    if (Date.now() - lastMutationAtRef.current > SYNC_GUARD_MS) return
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/platform', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data }),
        })
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean }
        if (!res.ok || !json.ok) throw new Error('sync failed')
        setSyncState('cloud')
      } catch {
        setSyncState('error')
        notify('تعذّر الاتصال بالسحابة، تم الحفظ محلياً وستُعاد المزامنة تلقائياً.', 'error')
      }
    }, 900)
    return () => clearTimeout(timer)
  }, [data, syncConfigured, notify])

  const setData = useCallback((updater: (prev: PlatformData) => PlatformData) => {
    lastMutationAtRef.current = Date.now()
    setDataState((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      dataRef.current = next
      return next
    })
  }, [])

  const patchSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
    },
    [setData],
  )

  const audit = useCallback(
    (action: string, detail?: string) => {
      const actor = dataRef.current
      const currentAdminId = auth?.role === 'admin' ? auth.id : undefined
      const actorName =
        (currentAdminId && actor?.admins.find((a) => a.id === currentAdminId)?.name) || 'النظام'
      setData((prev) => ({
        ...prev,
        auditLog: [makeAuditEntry(actorName, action, detail, currentAdminId), ...(prev.auditLog ?? [])].slice(0, 500),
      }))
    },
    [auth, setData],
  )

  const notifyWa = useCallback(
    (phone: string, message: string, targetName?: string) => {
      setData((prev) => ({
        ...prev,
        waQueue: [
          {
            id: uid('wa'),
            phone,
            message,
            createdAt: new Date().toISOString(),
            status: 'pending' as const,
            targetName,
          },
          ...(prev.waQueue ?? []),
        ].slice(0, 800),
      }))
    },
    [setData],
  )

  const findAccount = useCallback((role: Role, identifier: string) => {
    const d = dataRef.current
    if (!d) return null
    const key = identifier.trim().toLowerCase()
    const digits = identifier.replace(/\D/g, '')
    if (role === 'student') {
      return (
        d.students.find((s) => s.email.toLowerCase() === key || s.code.toLowerCase() === key) ??
        d.students.find((s) => s.phone === digits || s.phone === identifier) ??
        null
      )
    }
    if (role === 'parent') {
      return d.parents.find((p) => p.email.toLowerCase() === key) ?? d.parents.find((p) => p.phone === digits) ?? null
    }
    return d.admins.find((a) => a.email.toLowerCase() === key) ?? d.admins.find((a) => a.phone === digits) ?? null
  }, [])

  const login = useCallback(
    (role: Role, identifier: string, password: string): ActionResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const key = identifier.trim().toLowerCase()

      // حماية Brute-force: قفل بعد 5 محاولات فاشلة متتالية خلال 15 دقيقة
      const recent = (d.loginAttempts ?? []).filter(
        (a) => a.identifier.toLowerCase() === key && a.role === role,
      )
      const fails = recent.slice(-5)
      if (fails.length === 5 && fails.every((f) => !f.success)) {
        const lastFail = new Date(fails[fails.length - 1].at).getTime()
        if (Date.now() - lastFail < 5 * 60 * 1000) {
          return { ok: false, error: 'تم قفل الدخول مؤقتاً لتكرار المحاولات الفاشلة. حاول بعد ٥ دقائق.' }
        }
      }

      const match = findAccount(role, identifier)
      const success = Boolean(match && match.password === password)
      const attempt = {
        id: uid('att'),
        identifier: key,
        role,
        success,
        at: new Date().toISOString(),
        device: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : undefined,
      }
      setData((prev) => ({ ...prev, loginAttempts: [...(prev.loginAttempts ?? []), attempt].slice(-500) }))

      if (!success || !match) {
        return { ok: false, error: 'بيانات الدخول غير صحيحة. تحقق من البريد أو الهاتف أو الكود.' }
      }

      if (role === 'admin') {
        const admin = match as Admin
        if (admin.active === false) return { ok: false, error: 'هذا الحساب موقوف حالياً، تواصل مع المدير العام.' }
        setData((prev) => ({
          ...prev,
          admins: prev.admins.map((a) =>
            a.id === admin.id
              ? {
                  ...a,
                  lastLoginAt: new Date().toISOString(),
                  lastLoginDevice: attempt.device,
                }
              : a,
          ),
          auditLog: [
            makeAuditEntry(admin.name, 'تسجيل دخول الإدارة', attempt.device ?? '', admin.id),
            ...(prev.auditLog ?? []),
          ].slice(0, 500),
        }))
      }

      setAuth({ role, id: match.id })
      return { ok: true }
    },
    [findAccount, setData],
  )

  const logout = useCallback(() => setAuth(null), [])

  const currentAdmin = useMemo(
    () => (auth?.role === 'admin' && data ? data.admins.find((a) => a.id === auth.id) ?? null : null),
    [auth, data],
  )

  const checkIn = useCallback(
    (studentIdOrCode: string, method: CheckInMethod, sessionId?: string): CheckInResult => {
      const d = dataRef.current
      if (!d) return { status: 'not-found' }
      const student =
        d.students.find((s) => s.id === studentIdOrCode) ?? studentByCode(d, studentIdOrCode)
      if (!student) return { status: 'not-found' }

      const today = todayKey()
      let session = sessionId
        ? d.sessions.find((s) => s.id === sessionId)
        : d.sessions.find((s) => todayKey(new Date(s.date)) === today)
      const newSession = !session
      if (!session) {
        session = { id: uid('ses'), date: new Date().toISOString(), title: `حصة رقم ${d.sessions.length + 1}` }
      }
      const already = d.attendance.some((a) => a.studentId === student.id && a.sessionId === session!.id)
      if (already) return { status: 'duplicate', student }

      const s = session
      setData((prev) => ({
        ...prev,
        sessions: newSession ? [...prev.sessions, s] : prev.sessions,
        attendance: [
          ...prev.attendance,
          {
            id: uid('att'),
            studentId: student.id,
            sessionId: s.id,
            timestamp: new Date().toISOString(),
            method,
            status: 'present',
            groupId: student.groupId,
          },
        ],
      }))
      return { status: 'ok', student }
    },
    [setData],
  )

  const addAdmin = useCallback(
    (input: { name: string; email: string; password: string; role?: Admin['role']; permissions?: PermissionKey[] }): ActionResult => {
      const d = dataRef.current
      if (!d || !currentAdmin?.isRootAdmin) return { ok: false, error: 'هذه الصلاحية للمدير العام فقط' }
      const email = input.email.trim().toLowerCase()
      if (!input.name.trim() || !email || input.password.length < 8)
        return { ok: false, error: 'أكمل البيانات (كلمة المرور ٨ أحرف على الأقل)' }
      if (d.admins.some((a) => a.email.toLowerCase() === email))
        return { ok: false, error: 'هذا البريد مسجّل بالفعل' }
      const newId = uid('adm')
      setData((prev) => ({
        ...prev,
        admins: [
          ...prev.admins,
          {
            id: newId,
            name: input.name.trim(),
            email,
            password: input.password,
            isRootAdmin: false,
            isSuperAdmin: false,
            role: input.role ?? 'admin',
            permissions: input.permissions ?? [],
            active: true,
            createdAt: new Date().toISOString(),
          },
        ],
      }))
      audit('إضافة مشرف جديد', `${input.name.trim()} (${email})`)
      return { ok: true }
    },
    [audit, currentAdmin, setData],
  )

  const removeAdmin = useCallback(
    (id: string): ActionResult => {
      const d = dataRef.current
      const target = d?.admins.find((a) => a.id === id)
      if (!target) return { ok: false, error: 'المشرف غير موجود' }
      if (target.isRootAdmin) return { ok: false, error: 'المدير العام محمي ولا يمكن حذفه' }
      if (!currentAdmin?.isRootAdmin) return { ok: false, error: 'هذه الصلاحية للمدير العام فقط' }
      setData((prev) => ({ ...prev, admins: prev.admins.filter((a) => a.id !== id || a.isRootAdmin) }))
      audit('حذف مشرف', target.name)
      return { ok: true }
    },
    [audit, currentAdmin, setData],
  )

  const updateAdmin = useCallback(
    (id: string, patch: Partial<Admin>): ActionResult => {
      const d = dataRef.current
      const target = d?.admins.find((a) => a.id === id)
      if (!target || !currentAdmin) return { ok: false, error: 'المشرف غير موجود' }
      const isSelf = target.id === currentAdmin.id
      if (target.isRootAdmin && !isSelf) return { ok: false, error: 'لا يمكن تعديل حساب المدير العام' }
      if (!isSelf && !currentAdmin.isRootAdmin) return { ok: false, error: 'يمكنك تعديل حسابك فقط' }
      // لا نسمح بإلغاء صفة المدير العام أو إيقافه
      const safe: Partial<Admin> = { ...patch }
      if (target.isRootAdmin) {
        delete safe.isRootAdmin
        delete safe.active
        delete safe.role
      }
      setData((prev) => ({ ...prev, admins: prev.admins.map((a) => (a.id === id ? { ...a, ...safe } : a)) }))
      audit('تعديل بيانات مشرف', target.name)
      return { ok: true }
    },
    [audit, currentAdmin, setData],
  )

  const changeAdminPassword = useCallback(
    (id: string, password: string): ActionResult => {
      const d = dataRef.current
      const target = d?.admins.find((a) => a.id === id)
      if (!target || !currentAdmin) return { ok: false, error: 'المشرف غير موجود' }
      if (password.length < 8) return { ok: false, error: 'كلمة المرور يجب أن تكون ٨ أحرف على الأقل' }
      const isSelf = target.id === currentAdmin.id
      if (target.isRootAdmin && !currentAdmin.isRootAdmin)
        return { ok: false, error: 'لا يمكن لمشرف فرعي تعديل حساب المدير العام' }
      if (!isSelf && !currentAdmin.isRootAdmin) return { ok: false, error: 'يمكنك تغيير كلمة مرورك فقط' }
      setData((prev) => ({ ...prev, admins: prev.admins.map((a) => (a.id === id ? { ...a, password } : a)) }))
      audit('تغيير كلمة مرور مشرف', target.name)
      return { ok: true }
    },
    [audit, currentAdmin, setData],
  )

  const registerStudent = useCallback(
    (input: StudentSignUpInput): SignUpResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const name = input.name.trim()
      const parentName = input.parentName.trim()
      const email = input.email.trim().toLowerCase()
      if (!name || !parentName || !email || !input.level)
        return { ok: false, error: 'أكمل جميع البيانات المطلوبة' }
      if (input.password.length < 8) return { ok: false, error: 'كلمة المرور يجب أن تكون ٨ أحرف على الأقل' }
      if (!PHONE_PATTERN.test(input.studentPhone) || !PHONE_PATTERN.test(input.parentPhone))
        return { ok: false, error: 'أدخل رقم واتساب صحيح (١١ رقماً يبدأ بـ 01)' }
      const taken = [...d.students, ...d.parents, ...d.admins].some((u) => u.email.toLowerCase() === email)
      if (taken) return { ok: false, error: 'هذا البريد مسجّل بالفعل' }

      const now = new Date().toISOString()
      const studentId = uid('s')
      const parentId = uid('p')
      const code = nextStudentCode(d)
      const month = currentMonthKey()
      const student: Student = {
        id: studentId,
        code,
        name,
        englishName: input.englishName?.trim() || '',
        email,
        password: input.password,
        phone: input.studentPhone,
        parentPhone: input.parentPhone,
        parentId,
        level: input.level,
        gradeId: input.gradeId,
        groupId: input.groupId,
        group: input.group || '',
        courseIds: d.courses.filter((c) => c.level === input.level).map((c) => c.id),
        monthlyFee: MONTHLY_FEE,
        joinedAt: now,
        codeIssuedAt: now,
        customFields: {},
        xp: 0,
        points: 0,
        streak: 0,
        frozen: false,
        hideInLeaderboard: false,
      }
      const parent: Parent = {
        id: parentId,
        name: parentName,
        email,
        password: input.password,
        phone: input.parentPhone,
        joinedAt: now,
      }
      const payment: Payment = {
        id: `pay-${studentId}-${month}`,
        studentId,
        month,
        amount: MONTHLY_FEE,
        status: 'overdue',
        paidAt: null,
        method: null,
        kind: 'subscription',
      }
      const alert: AppNotification = {
        id: uid('n'),
        kind: 'signup',
        message: `تسجيل طالب جديد: ${name} (${code}) — ولي الأمر: ${parentName} ${input.parentPhone}`,
        createdAt: now,
        read: false,
        studentId,
      }
      setData((prev) => ({
        ...prev,
        students: [...prev.students, student],
        parents: [...prev.parents, parent],
        payments: [...prev.payments, payment],
        notifications: [alert, ...prev.notifications],
      }))
      setAuth({ role: 'student', id: studentId })
      return { ok: true, studentId, code }
    },
    [setData],
  )

  const restore = useCallback(
    (raw: unknown): ActionResult => {
      if (!isValidPlatformData(raw)) return { ok: false, error: 'ملف النسخة الاحتياطية غير صالح' }
      const current = dataRef.current
      const currentRoot = current?.admins.find((a) => a.isRootAdmin)
      const admins = raw.admins.filter((a) => !a.isRootAdmin).map((a) => ({ ...a, isRootAdmin: false }))
      const root = currentRoot ?? raw.admins.find((a) => a.isRootAdmin)!
      setData(() => normalizeData({ ...raw, version: DATA_VERSION, admins: [root, ...admins] }))
      audit('استعادة نسخة احتياطية')
      return { ok: true }
    },
    [audit, setData],
  )

  const resetDemo = useCallback(() => {
    const fresh = createSeedData()
    lastMutationAtRef.current = Date.now()
    dataRef.current = fresh
    setDataState(fresh)
  }, [])

  /* ── استعادة كلمة المرور عبر OTP (مجاني 100٪) ── */
  const requestPasswordOtp = useCallback(
    (identifier: string, role: Role): OtpResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const account = findAccount(role, identifier)
      if (!account) return { ok: false, error: 'لا يوجد حساب مطابق لهذه البيانات.' }
      const phone =
        role === 'student'
          ? (account as Student).phone
          : (account as Parent | Admin).phone ?? ''
      if (!phone) return { ok: false, error: 'لا يوجد رقم هاتف مسجّل لهذا الحساب.' }

      const existing = (d.otpRequests ?? []).find(
        (o) => o.accountId === account.id && !o.used && new Date(o.expiresAt).getTime() > Date.now(),
      )
      if (existing && Date.now() - new Date(existing.createdAt).getTime() < 60_000) {
        return { ok: false, error: 'تم إرسال كود حديثاً، انتظر ٦٠ ثانية قبل إعادة المحاولة.' }
      }

      const code = sixDigits()
      const now = new Date()
      const otp: OtpRequest = {
        id: uid('otp'),
        accountId: account.id,
        role,
        phone,
        code,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
        attempts: 0,
        used: false,
      }
      const message = `كود استعادة كلمة المرور للأكاديمية الملكية هو: ${code} (صالح ١٠ دقائق).`
      const waHref = waLink(phone, message)
      const notification: AppNotification = {
        id: uid('n'),
        kind: 'otp',
        message: `طلب استعادة كلمة مرور — ${account.name ?? ''} (${role}). كود: ${code} — أرسله عبر واتساب: ${phone}`,
        createdAt: now.toISOString(),
        read: false,
        actionType: 'otp',
        actionPayload: waHref,
      }
      setData((prev) => ({
        ...prev,
        otpRequests: [...(prev.otpRequests ?? []).filter((o) => o.accountId !== account.id || o.used), otp],
        notifications: [notification, ...prev.notifications],
        waQueue: [
          { id: uid('wa'), phone, message, createdAt: now.toISOString(), status: 'pending', targetName: account.name },
          ...(prev.waQueue ?? []),
        ],
      }))
      return { ok: true, phone, waHref }
    },
    [findAccount, setData],
  )

  const verifyPasswordOtp = useCallback(
    (identifier: string, code: string): ActionResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const target = [...d.students, ...d.parents, ...d.admins].find((u) =>
        identifier.includes('@')
          ? u.email.toLowerCase() === identifier.trim().toLowerCase()
          : u.phone === identifier.replace(/\D/g, ''),
      )
      const accountId = target?.id ?? findAccount('student', identifier)?.id
      const otp = (d.otpRequests ?? [])
        .filter((o) => o.accountId === accountId && !o.used)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      if (!otp) return { ok: false, error: 'لا يوجد كود فعّال لهذا الحساب.' }
      if (new Date(otp.expiresAt).getTime() < Date.now()) return { ok: false, error: 'انتهت صلاحية الكود، اطلب كوداً جديداً.' }
      if (otp.attempts >= 5) return { ok: false, error: 'تجاوزت عدد المحاولات، اطلب كوداً جديداً.' }
      if (otp.code !== code.trim()) {
        setData((prev) => ({
          ...prev,
          otpRequests: (prev.otpRequests ?? []).map((o) => (o.id === otp.id ? { ...o, attempts: o.attempts + 1 } : o)),
        }))
        return { ok: false, error: 'الكود غير صحيح.' }
      }
      setData((prev) => ({
        ...prev,
        otpRequests: (prev.otpRequests ?? []).map((o) => (o.id === otp.id ? { ...o, used: true } : o)),
      }))
      return { ok: true }
    },
    [findAccount, setData],
  )

  const completePasswordReset = useCallback(
    (identifier: string, newPassword: string): ActionResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      if (newPassword.length < 8) return { ok: false, error: 'كلمة المرور يجب أن تكون ٨ أحرف على الأقل.' }
      const key = identifier.trim().toLowerCase()
      const digits = identifier.replace(/\D/g, '')
      const account =
        [...d.students, ...d.parents, ...d.admins].find(
          (u) => u.email.toLowerCase() === key || u.phone === digits,
        ) ?? null
      if (!account) return { ok: false, error: 'الحساب غير موجود.' }
      const verified = (d.otpRequests ?? []).some(
        (o) => o.accountId === account.id && o.used && Date.now() - new Date(o.createdAt).getTime() < 15 * 60_000,
      )
      if (!verified) return { ok: false, error: 'يجب التحقق من الكود أولاً.' }
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === account.id ? { ...s, password: newPassword } : s)),
        parents: prev.parents.map((p) => (p.id === account.id ? { ...p, password: newPassword } : p)),
        admins: prev.admins.map((a) => (a.id === account.id ? { ...a, password: newPassword } : a)),
        auditLog: [
          makeAuditEntry('النظام', 'إعادة تعيين كلمة مرور عبر OTP', account.name ?? account.email, account.id),
          ...(prev.auditLog ?? []),
        ].slice(0, 500),
      }))
      return { ok: true }
    },
    [setData],
  )

  const impersonate = useCallback(
    (studentId: string) => {
      if (!currentAdmin) return
      setData((prev) => ({
        ...prev,
        auditLog: [
          makeAuditEntry(currentAdmin.name, 'الدخول بحساب طالب (Impersonate)', studentId, currentAdmin.id),
          ...(prev.auditLog ?? []),
        ].slice(0, 500),
      }))
      setAuth({ role: 'student', id: studentId, impersonatedBy: currentAdmin.id })
    },
    [currentAdmin, setData],
  )

  const stopImpersonating = useCallback(() => {
    if (auth?.impersonatedBy) setAuth({ role: 'admin', id: auth.impersonatedBy })
  }, [auth])

  const grantEnrollment = useCallback(
    (studentId: string, cardId: string, days: number) => {
      const now = new Date()
      setData((prev) => {
        const existing = (prev.enrollments ?? []).find((e) => e.studentId === studentId && e.cardId === cardId)
        const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString()
        if (existing) {
          return {
            ...prev,
            enrollments: (prev.enrollments ?? []).map((e) =>
              e.id === existing.id ? { ...e, status: 'active', startedAt: now.toISOString(), expiresAt } : e,
            ),
          }
        }
        return {
          ...prev,
          enrollments: [
            { id: uid('en'), studentId, cardId, status: 'active', startedAt: now.toISOString(), expiresAt, progress: 0 },
            ...(prev.enrollments ?? []),
          ],
        }
      })
    },
    [setData],
  )

  const redeemCode = useCallback(
    (code: string, studentId: string): ActionResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const normalized = code.trim().toUpperCase()
      const activation = (d.activationCodes ?? []).find((c) => c.code.toUpperCase() === normalized)
      if (activation) {
        if (activation.status !== 'available') return { ok: false, error: 'هذا الكود مستخدم أو ملغى.' }
        if (activation.expiresAt && new Date(activation.expiresAt).getTime() < Date.now())
          return { ok: false, error: 'انتهت صلاحية هذا الكود.' }
        const student = d.students.find((s) => s.id === studentId)
        setData((prev) => ({
          ...prev,
          activationCodes: (prev.activationCodes ?? []).map((c) =>
            c.id === activation.id
              ? {
                  ...c,
                  status: 'used',
                  usedByStudentId: studentId,
                  usedByStudentName: student?.name,
                  usedAt: new Date().toISOString(),
                }
              : c,
          ),
          auditLog: [
            makeAuditEntry(student?.name ?? 'طالب', 'استخدام كود تفعيل', activation.code, studentId),
            ...(prev.auditLog ?? []),
          ].slice(0, 500),
        }))
        if (activation.cardId) grantEnrollment(studentId, activation.cardId, 30)
        return { ok: true }
      }
      const coupon = (d.coupons ?? []).find((c) => c.code.toUpperCase() === normalized)
      if (coupon) {
        if (!coupon.active) return { ok: false, error: 'هذا الكوبون غير فعّال.' }
        if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now())
          return { ok: false, error: 'انتهت صلاحية الكوبون.' }
        if (coupon.maxUses && (coupon.usedCount ?? 0) >= coupon.maxUses)
          return { ok: false, error: 'تم استهلاك هذا الكوبون.' }
        setData((prev) => ({
          ...prev,
          coupons: (prev.coupons ?? []).map((c) =>
            c.id === coupon.id ? { ...c, usedCount: (c.usedCount ?? 0) + 1 } : c,
          ),
        }))
        return { ok: true }
      }
      return { ok: false, error: 'الكود غير صحيح.' }
    },
    [grantEnrollment, setData],
  )

  const value = useMemo<PlatformContextValue | null>(() => {
    if (!data) return null
    return {
      ready: true,
      data,
      auth,
      currentStudent: auth?.role === 'student' ? data.students.find((s) => s.id === auth.id) ?? null : null,
      currentParent: auth?.role === 'parent' ? data.parents.find((p) => p.id === auth.id) ?? null : null,
      currentAdmin,
      mode,
      toggleMode: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')),
      syncState,
      syncConfigured,
      setData,
      patchSettings,
      login,
      logout,
      checkIn,
      addAdmin,
      removeAdmin,
      updateAdmin,
      changeAdminPassword,
      registerStudent,
      restore,
      resetDemo,
      audit,
      notifyWa,
      requestPasswordOtp,
      verifyPasswordOtp,
      completePasswordReset,
      impersonate,
      stopImpersonating,
      grantEnrollment,
      redeemCode,
      toasts,
      notify,
    }
  }, [
    data,
    auth,
    currentAdmin,
    mode,
    syncState,
    syncConfigured,
    setData,
    patchSettings,
    login,
    logout,
    checkIn,
    addAdmin,
    removeAdmin,
    updateAdmin,
    changeAdminPassword,
    registerStudent,
    restore,
    resetDemo,
    audit,
    notifyWa,
    requestPasswordOtp,
    verifyPasswordOtp,
    completePasswordReset,
    impersonate,
    stopImpersonating,
    grantEnrollment,
    redeemCode,
    toasts,
    notify,
  ])

  if (!value) {
    return <PlatformSkeleton />
  }

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
}

/** هيكل تحميل سريع بدل شاشة انتظار طويلة */
function PlatformSkeleton() {
  return (
    <div className="min-h-dvh bg-navy p-6" aria-busy="true" aria-label="جارٍ تحميل المنصة">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="size-10 animate-pulse rounded-xl bg-ivory/10" />
          <div className="h-6 w-48 animate-pulse rounded-lg bg-ivory/10" />
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-ivory/5" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-ivory/5" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function usePlatform() {
  const ctx = useContext(PlatformContext)
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider')
  return ctx
}
