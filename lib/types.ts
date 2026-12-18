export type Role = 'student' | 'parent' | 'admin'
export type PaymentStatus = 'paid' | 'overdue'
export type CheckInMethod = 'qr' | 'code' | 'name'
export type PaymentMethod = 'card' | 'vodafone' | 'fawry' | 'cash'

export interface Student {
  id: string
  code: string
  name: string
  email: string
  password: string
  phone: string
  parentId: string | null
  level: string
  courseIds: string[]
  monthlyFee: number
  joinedAt: string
  group?: string
  subscriptionOverride?: boolean
}

export interface Parent {
  id: string
  name: string
  email: string
  password: string
  phone: string
}

export interface Admin {
  id: string
  name: string
  email: string
  password: string
  isRootAdmin: boolean
  phone?: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
}

export interface Attachment {
  id: string
  name: string
  url: string
}

export interface Lesson {
  id: string
  title: string
  duration: string
  videoUrl: string
  attachments: Attachment[]
  quiz: QuizQuestion[]
}

export interface Course {
  id: string
  title: string
  description: string
  instructor: string
  level: string
  lessons: Lesson[]
}

export interface Grade {
  id: string
  studentId: string
  courseId: string
  title: string
  score: number
  maxScore: number
  date: string
}

export interface Assignment {
  id: string
  courseId: string
  lessonId: string | null
  title: string
  description: string
  dueDate: string
  maxScore: number
}

export interface Submission {
  id: string
  assignmentId: string
  studentId: string
  answer: string
  link: string
  submittedAt: string
  score: number | null
  feedback: string
}

export interface Session {
  id: string
  date: string
  title: string
}

export interface AttendanceLog {
  id: string
  studentId: string
  sessionId: string
  timestamp: string
  method: CheckInMethod
}

export interface Payment {
  id: string
  studentId: string
  month: string
  amount: number
  status: PaymentStatus
  paidAt: string | null
  method: PaymentMethod | null
}

export interface LessonNote {
  id: string
  studentId: string
  lessonId: string
  time: number
  text: string
}

export interface PlatformData {
  version: number
  students: Student[]
  parents: Parent[]
  admins: Admin[]
  courses: Course[]
  grades: Grade[]
  assignments: Assignment[]
  submissions: Submission[]
  sessions: Session[]
  attendance: AttendanceLog[]
  payments: Payment[]
  notes: LessonNote[]
  settings: PlatformSettings
  sections: PlatformSection[]
  notifications: AppNotification[]
}

export interface WaTemplates {
  studentGrades: string
  studentSubscription: string
  parentGrades: string
  parentSubscription: string
}

export interface PlatformSettings {
  platformName: string
  subtitle: string
  teacherName: string
  groups: string[]
  waTemplates: WaTemplates
  brandIcon?: string
  teacherPhoto?: string
}

export interface PlatformSection {
  id: string
  title: string
  body: string
  active: boolean
}

export interface AppNotification {
  id: string
  kind: 'signup' | 'payment'
  message: string
  createdAt: string
  read: boolean
}

export interface AuthSession {
  role: Role
  id: string
}
