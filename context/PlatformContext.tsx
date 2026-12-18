'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeedData, currentMonthKey, DATA_VERSION, MONTHLY_FEE } from '@/lib/seed'
import { isValidPlatformData, nextStudentCode, normalizeData, studentByCode, uid } from '@/lib/platform'
import type {
  Admin,
  AppNotification,
  AuthSession,
  CheckInMethod,
  Parent,
  Payment,
  PlatformData,
  Role,
  Student,
} from '@/lib/types'

const DATA_KEY = 'royal-lms:data'
const AUTH_KEY = 'royal-lms:auth'

export type ToastTone = 'success' | 'error' | 'info'
export interface Toast {
  id: string
  message: string
  tone: ToastTone
}

export type ActionResult = { ok: true } | { ok: false; error: string }

export type CheckInResult =
  | { status: 'ok'; student: Student }
  | { status: 'duplicate'; student: Student }
  | { status: 'not-found' }

export interface StudentSignUpInput {
  name: string
  parentName: string
  studentPhone: string
  parentPhone: string
  level: string
  group: string
  email: string
  password: string
}

export type SignUpResult = { ok: true; studentId: string } | { ok: false; error: string }

const PHONE_PATTERN = /^01\d{9}$/

interface PlatformContextValue {
  ready: boolean
  data: PlatformData
  auth: AuthSession | null
  currentStudent: Student | null
  currentParent: Parent | null
  currentAdmin: Admin | null
  setData: (updater: (prev: PlatformData) => PlatformData) => void
  login: (role: Role, email: string, password: string) => ActionResult
  logout: () => void
  checkIn: (studentIdOrCode: string, method: CheckInMethod) => CheckInResult
  addAdmin: (input: { name: string; email: string; password: string }) => ActionResult
  removeAdmin: (id: string) => ActionResult
  changeAdminPassword: (id: string, password: string) => ActionResult
  registerStudent: (input: StudentSignUpInput) => SignUpResult
  restore: (raw: unknown) => ActionResult
  resetDemo: () => void
  toasts: Toast[]
  notify: (message: string, tone?: ToastTone) => void
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10)
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [data, setDataState] = useState<PlatformData | null>(null)
  const [auth, setAuth] = useState<AuthSession | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const dataRef = useRef<PlatformData | null>(null)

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
    } catch {
      loaded = null
    }
    const initial = loaded ?? createSeedData()
    dataRef.current = initial
    setDataState(initial)
  }, [])

  useEffect(() => {
    if (!data) return
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(data))
    } catch {
      // Storage may be full or disabled; the session keeps working in memory.
    }
  }, [data])

  useEffect(() => {
    try {
      if (auth) window.localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
      else window.localStorage.removeItem(AUTH_KEY)
    } catch {
      // ignore
    }
  }, [auth])

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = uid('t')
    setToasts((prev) => [...prev, { id, message, tone }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800)
  }, [])

  const setData = useCallback((updater: (prev: PlatformData) => PlatformData) => {
    setDataState((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      dataRef.current = next
      return next
    })
  }, [])

  const login = useCallback(
    (role: Role, email: string, password: string): ActionResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const e = email.trim().toLowerCase()
      const list: Array<{ id: string; email: string; password: string }> =
        role === 'student' ? d.students : role === 'parent' ? d.parents : d.admins
      const match = list.find((u) => u.email.toLowerCase() === e && u.password === password)
      if (!match) return { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' }
      setAuth({ role, id: match.id })
      return { ok: true }
    },
    [],
  )

  const logout = useCallback(() => setAuth(null), [])

  const currentAdmin = useMemo(
    () => (auth?.role === 'admin' && data ? data.admins.find((a) => a.id === auth.id) ?? null : null),
    [auth, data],
  )

  const checkIn = useCallback(
    (studentIdOrCode: string, method: CheckInMethod): CheckInResult => {
      const d = dataRef.current
      if (!d) return { status: 'not-found' }
      const student =
        d.students.find((s) => s.id === studentIdOrCode) ?? studentByCode(d, studentIdOrCode)
      if (!student) return { status: 'not-found' }

      const today = todayKey()
      let session = d.sessions.find((s) => todayKey(new Date(s.date)) === today)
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
          { id: uid('att'), studentId: student.id, sessionId: s.id, timestamp: new Date().toISOString(), method },
        ],
      }))
      return { status: 'ok', student }
    },
    [setData],
  )

  const addAdmin = useCallback(
    (input: { name: string; email: string; password: string }): ActionResult => {
      const d = dataRef.current
      if (!d || !currentAdmin?.isRootAdmin) return { ok: false, error: 'هذه الصلاحية للمدير العام فقط' }
      const email = input.email.trim().toLowerCase()
      if (!input.name.trim() || !email || input.password.length < 8)
        return { ok: false, error: 'أكمل البيانات (كلمة المرور ٨ أحرف على الأقل)' }
      if (d.admins.some((a) => a.email.toLowerCase() === email))
        return { ok: false, error: 'هذا البريد مسجّل بالفعل' }
      setData((prev) => ({
        ...prev,
        admins: [...prev.admins, { id: uid('adm'), name: input.name.trim(), email, password: input.password, isRootAdmin: false }],
      }))
      return { ok: true }
    },
    [currentAdmin, setData],
  )

  const removeAdmin = useCallback(
    (id: string): ActionResult => {
      const d = dataRef.current
      const target = d?.admins.find((a) => a.id === id)
      if (!target) return { ok: false, error: 'المشرف غير موجود' }
      if (target.isRootAdmin) return { ok: false, error: 'المدير العام محمي ولا يمكن حذفه' }
      if (!currentAdmin?.isRootAdmin) return { ok: false, error: 'هذه الصلاحية للمدير العام فقط' }
      setData((prev) => ({ ...prev, admins: prev.admins.filter((a) => a.id !== id || a.isRootAdmin) }))
      return { ok: true }
    },
    [currentAdmin, setData],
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
      if (!isSelf && !currentAdmin.isRootAdmin)
        return { ok: false, error: 'يمكنك تغيير كلمة مرورك فقط' }
      setData((prev) => ({
        ...prev,
        admins: prev.admins.map((a) => (a.id === id ? { ...a, password } : a)),
      }))
      return { ok: true }
    },
    [currentAdmin, setData],
  )

  const registerStudent = useCallback(
    (input: StudentSignUpInput): SignUpResult => {
      const d = dataRef.current
      if (!d) return { ok: false, error: 'المنصة قيد التحميل' }
      const name = input.name.trim()
      const parentName = input.parentName.trim()
      const email = input.email.trim().toLowerCase()
      if (!name || !parentName || !email || !input.level || !input.group)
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
        email,
        password: input.password,
        phone: input.studentPhone,
        parentId,
        level: input.level,
        courseIds: d.courses.filter((c) => c.level === input.level).map((c) => c.id),
        monthlyFee: MONTHLY_FEE,
        joinedAt: now,
        group: input.group,
      }
      const parent: Parent = {
        id: parentId,
        name: parentName,
        email,
        password: input.password,
        phone: input.parentPhone,
      }
      const payment: Payment = {
        id: `pay-${studentId}-${month}`,
        studentId,
        month,
        amount: MONTHLY_FEE,
        status: 'overdue',
        paidAt: null,
        method: null,
      }
      const alert: AppNotification = {
        id: uid('n'),
        kind: 'signup',
        message: `تسجيل طالب جديد: ${name} (${code}) — ولي الأمر: ${parentName} ${input.parentPhone}`,
        createdAt: now,
        read: false,
      }
      setData((prev) => ({
        ...prev,
        students: [...prev.students, student],
        parents: [...prev.parents, parent],
        payments: [...prev.payments, payment],
        notifications: [alert, ...prev.notifications],
      }))
      setAuth({ role: 'student', id: studentId })
      return { ok: true, studentId }
    },
    [setData],
  )

  const restore = useCallback(
    (raw: unknown): ActionResult => {
      if (!isValidPlatformData(raw)) return { ok: false, error: 'ملف النسخة الاحتياطية غير صالح' }
      const current = dataRef.current
      const currentRoot = current?.admins.find((a) => a.isRootAdmin)
      // Never let a restored file replace or demote the root account
      const admins = raw.admins.filter((a) => !a.isRootAdmin).map((a) => ({ ...a, isRootAdmin: false }))
      const root = currentRoot ?? raw.admins.find((a) => a.isRootAdmin)!
      setData(() => normalizeData({ ...raw, version: DATA_VERSION, admins: [root, ...admins] }))
      return { ok: true }
    },
    [setData],
  )

  const resetDemo = useCallback(() => {
    const fresh = createSeedData()
    dataRef.current = fresh
    setDataState(fresh)
  }, [])

  const value = useMemo<PlatformContextValue | null>(() => {
    if (!data) return null
    return {
      ready: true,
      data,
      auth,
      currentStudent: auth?.role === 'student' ? data.students.find((s) => s.id === auth.id) ?? null : null,
      currentParent: auth?.role === 'parent' ? data.parents.find((p) => p.id === auth.id) ?? null : null,
      currentAdmin,
      setData,
      login,
      logout,
      checkIn,
      addAdmin,
      removeAdmin,
      changeAdminPassword,
      registerStudent,
      restore,
      resetDemo,
      toasts,
      notify,
    }
  }, [data, auth, currentAdmin, setData, login, logout, checkIn, addAdmin, removeAdmin, changeAdminPassword, registerStudent, restore, resetDemo, toasts, notify])

  if (!value) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-navy">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
          <p className="font-serif text-xl text-gold">جارٍ تجهيز المنصة الملكية…</p>
        </div>
      </div>
    )
  }

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
}

export function usePlatform() {
  const ctx = useContext(PlatformContext)
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider')
  return ctx
}
