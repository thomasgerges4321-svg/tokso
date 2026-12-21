export type Role = 'student' | 'parent' | 'admin'
export type PaymentStatus = 'paid' | 'overdue' | 'pending'
export type CheckInMethod = 'qr' | 'code' | 'name' | 'manual'
export type PaymentMethod = 'vodafone' | 'instapay' | 'cash'
export type Currency = 'EGP' | 'USD'

/** أدوار الإدارة المرنة (RBAC) */
export type AdminRole =
  | 'root'
  | 'super'
  | 'admin'
  | 'assistant'
  | 'accountant'
  | 'reception'
  | 'content'
  | 'support'

/** مفاتيح الصلاحيات القابلة للتعديل من المدير العام */
export type PermissionKey =
  | 'attendance'
  | 'scan'
  | 'gradeEssay'
  | 'answerStudents'
  | 'finance'
  | 'settings'
  | 'students'
  | 'content'
  | 'delete'
  | 'reports'

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type SessionType = 'center' | 'online' | 'review' | 'exam' | 'camp'
export type SessionStatus = 'upcoming' | 'live' | 'completed' | 'cancelled' | 'postponed'
export type EnrollmentStatus = 'pending' | 'active' | 'expired'
export type CardMode = 'flexible' | 'strict'
export type MasteryLevel = 'not-started' | 'learning' | 'mastered'
export type QuestionType = 'mcq' | 'essay' | 'truefalse' | 'fillblank'
export type TicketStatus = 'open' | 'in-progress' | 'closed'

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
  englishName?: string
  gender?: 'male' | 'female'
  gradeId?: string
  groupId?: string
  parentPhone?: string
  avatar?: string
  deviceId?: string
  frozen?: boolean
  xp?: number
  points?: number
  streak?: number
  lastActiveAt?: string
  hideInLeaderboard?: boolean
  customFields?: Record<string, string>
  frozenUntil?: string | null
  alternateCode?: string | null
  codeIssuedAt?: string
  showAvatarOnCard?: boolean
  notes?: string
}

export interface Parent {
  id: string
  name: string
  email: string
  password: string
  phone: string
  joinedAt?: string
}

export interface Admin {
  id: string
  name: string
  email: string
  password: string
  isRootAdmin: boolean
  phone?: string
  isSuperAdmin?: boolean
  role?: AdminRole
  permissions?: PermissionKey[]
  lastLoginAt?: string
  lastLoginDevice?: string
  totpEnabled?: boolean
  totpSecret?: string
  active?: boolean
  createdAt?: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
  type?: QuestionType
  modelAnswer?: string
  points?: number
  difficulty?: 'easy' | 'medium' | 'hard'
  imageUrl?: string
  optionImages?: string[]
  bankId?: string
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
  description?: string
  ideasSheetUrl?: string
  teacherName?: string
  teacherAvatar?: string
  maxViews?: number
  order?: number
}

export interface Course {
  id: string
  title: string
  description: string
  instructor: string
  level: string
  lessons: Lesson[]
  coverImage?: string
  gradeId?: string
  price?: number
  visible?: boolean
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
  questions?: QuizQuestion[]
  timerMinutes?: number
  timerMode?: 'auto-submit' | 'hard-close'
  attemptLimit?: number
  showAnswersAfter?: boolean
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
  images?: string[]
  answers?: Record<string, string | number>
  autoSubmitted?: boolean
  tabSwitches?: number
  gradedBy?: string
  gradedAt?: string
}

export interface Session {
  id: string
  date: string
  title: string
  gradeId?: string
  groupId?: string
  startAt?: string
  endAt?: string
  type?: SessionType
  link?: string
  roomName?: string
  lessonId?: string
  assignmentId?: string
  handoutUrl?: string
  ideasUrl?: string
  status?: SessionStatus
  compensatingFor?: string
}

export interface AttendanceLog {
  id: string
  studentId: string
  sessionId: string
  timestamp: string
  method: CheckInMethod
  status?: AttendanceStatus
  groupId?: string
  note?: string
}

export interface Payment {
  id: string
  studentId: string
  month: string
  amount: number
  status: PaymentStatus
  paidAt: string | null
  method: PaymentMethod | null
  cardId?: string
  receiptNo?: string
  screenshotUrl?: string
  senderPhone?: string
  reviewedBy?: string
  reviewedAt?: string
  kind?: 'subscription' | 'card' | 'other'
  refunded?: boolean
  refundReason?: string
}

export interface LessonNote {
  id: string
  studentId: string
  lessonId: string
  time: number
  text: string
}

/* ══════════════ الهيكل الأكاديمي: صفوف ← مجموعات ══════════════ */

export interface ClassGroup {
  id: string
  gradeId: string
  name: string
  capacity: number
  day?: string
  time?: string
  price?: number
  currency?: Currency
  teacherName?: string
  notes?: string
  order?: number
}

export interface GradeLevel {
  id: string
  name: string
  order: number
  monthlyFee?: number
  currency?: Currency
  description?: string
}

/* ══════════════ الباكيدجات وبطاقات الكورسات ══════════════ */

export interface PackageOffer {
  id: string
  title: string
  description?: string
  gradeId?: string
  groupId?: string
  category?: string
  price: number
  oldPrice?: number
  currency?: Currency
  badges?: string[]
  countdownTo?: string
  visible?: boolean
  order?: number
}

export interface CourseCardItem {
  id: string
  title: string
  description?: string
  coverImage?: string
  gradeId?: string
  groupIds?: string[]
  category?: string
  teacherName?: string
  teacherAvatar?: string
  price?: number
  oldPrice?: number
  currency?: Currency
  durationDays?: number
  badges?: string[]
  opensAt?: string
  closesAt?: string
  mode?: CardMode
  countdownTo?: string
  linkedSessionIds?: string[]
  linkedLessonIds?: string[]
  previewVideoUrl?: string
  order?: number
  visible?: boolean
}

export interface Enrollment {
  id: string
  studentId: string
  cardId: string
  status: EnrollmentStatus
  startedAt: string
  expiresAt: string
  progress: number
}

/* ══════════════ أكواد التفعيل والكوبونات ══════════════ */

export interface ActivationCode {
  id: string
  code: string
  gradeId?: string
  groupId?: string
  cardId?: string
  packageId?: string
  month?: string
  prefix?: string
  value?: number
  currency?: Currency
  status: 'available' | 'used' | 'cancelled'
  usedByStudentId?: string
  usedByStudentName?: string
  usedAt?: string
  expiresAt?: string
  createdAt: string
}

export interface Coupon {
  id: string
  code: string
  kind: 'percent' | 'amount'
  value: number
  scopeId?: string
  expiresAt?: string
  maxUses?: number
  usedCount?: number
  active?: boolean
}

/* ══════════════ التنبيهات والرسائل والسجل ══════════════ */

export type NotificationKind =
  | 'signup'
  | 'payment'
  | 'otp'
  | 'absence'
  | 'enrollment'
  | 'system'
  | 'ticket'
  | 'message'

export interface AppNotification {
  id: string
  kind: NotificationKind
  message: string
  createdAt: string
  read: boolean
  studentId?: string
  actionType?: string
  actionPayload?: string
}

export interface WaQueueItem {
  id: string
  phone: string
  message: string
  createdAt: string
  status: 'pending' | 'sent'
  sentAt?: string
  targetName?: string
}

export interface AuditLogEntry {
  id: string
  actorName: string
  actorId?: string
  action: string
  detail?: string
  createdAt: string
}

export interface OtpRequest {
  id: string
  accountId: string
  role: Role
  phone: string
  code: string
  createdAt: string
  expiresAt: string
  attempts: number
  used: boolean
}

export interface LoginAttempt {
  id: string
  identifier: string
  role: Role
  success: boolean
  at: string
  device?: string
}

/* ══════════════ واجهة الاستقبال (Landing) ══════════════ */

export interface TickerItem {
  id: string
  text: string
  active: boolean
}

export interface Testimonial {
  id: string
  name: string
  role: string
  text: string
  rating: number
  avatar?: string
  active?: boolean
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  active?: boolean
}

export interface LandingSectionConfig {
  id: string
  title: string
  visible: boolean
  order: number
  body?: string
  linkUrl?: string
  linkLabel?: string
  fields?: string[]
}

export interface DiagnosticOption {
  label: string
  score: number
}

export interface DiagnosticQuestion {
  id: string
  question: string
  options: DiagnosticOption[]
}

export interface CustomLink {
  id: string
  label: string
  url: string
  icon?: string
  active?: boolean
}

/* ══════════════ المحتوى التعليمي التفاعلي ══════════════ */

export interface Flashcard {
  id: string
  front: string
  back: string
  ease: 'easy' | 'medium' | 'hard'
  dueAt: string
  box: number
}

export interface FlashcardDeck {
  id: string
  title: string
  cardIds: string[]
}

export interface MistakeBankItem {
  id: string
  studentId: string
  questionId: string
  questionText: string
  courseId?: string
  lessonId?: string
  addedAt: string
  resolved?: boolean
}

export interface RewardItem {
  id: string
  title: string
  cost: number
  description?: string
  active?: boolean
}

export interface RedemptionRecord {
  id: string
  studentId: string
  rewardId: string
  cost: number
  at: string
}

export interface LessonQuestion {
  id: string
  lessonId: string
  courseId?: string
  studentId: string
  studentName: string
  text: string
  createdAt: string
  answer?: string
  answeredBy?: string
  pinned?: boolean
  hidden?: boolean
}

export interface StudyPlanBlock {
  id: string
  studentId: string
  day: string
  task: string
  done?: boolean
}

export interface SupportTicket {
  id: string
  openerId: string
  openerRole: Role
  openerName: string
  subject: string
  status: TicketStatus
  createdAt: string
  updatedAt?: string
  messages: SupportMessage[]
}

export interface SupportMessage {
  id: string
  author: string
  role: Role | 'admin'
  text: string
  at: string
}

export interface Expense {
  id: string
  title: string
  amount: number
  month: string
  at: string
}

export interface StudentAttempt {
  id: string
  studentId: string
  assignmentId: string
  score: number
  maxScore: number
  at: string
  autoSubmitted?: boolean
}

export interface MasteryRecord {
  id: string
  studentId: string
  lessonId: string
  level: MasteryLevel
  updatedAt: string
}

/* ══════════════ الإعدادات ══════════════ */

export interface WaTemplates {
  studentGrades: string
  studentSubscription: string
  parentGrades: string
  parentSubscription: string
  attendance: string
  absenceAlert: string
  subscriptionReminder: string
  monthlyReport: string
}

export interface PaymentNumbers {
  vodafone: string
  instapay: string
  whatsappSupport: string
}

export interface PlatformSettings {
  platformName: string
  subtitle: string
  teacherName: string
  groups: string[]
  waTemplates: WaTemplates
  brandIcon?: string
  teacherPhoto?: string
  englishTagline?: string
  backgroundImage?: string
  backgroundOverlay?: number
  backgroundBlur?: number
  faviconUrl?: string
  browserTitle?: string
  themeGold?: string
  themeNavy?: string
  tickerSpeed?: number
  tickerColors?: string
  tickerEnabled?: boolean
  payments?: PaymentNumbers
  absenceAlertThreshold?: number
  showStudentPhotoOnCard?: boolean
  features?: Record<string, boolean>
  sectionsOrder?: string[]
  teacherShares?: Record<string, number>
}

export interface PlatformSection {
  id: string
  title: string
  body: string
  active: boolean
}

export interface AuthSession {
  role: Role
  id: string
  impersonatedBy?: string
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
  /* حقول جديدة كلها اختيارية بقيم افتراضية آمنة */
  gradeLevels?: GradeLevel[]
  classGroups?: ClassGroup[]
  packages?: PackageOffer[]
  courseCards?: CourseCardItem[]
  enrollments?: Enrollment[]
  activationCodes?: ActivationCode[]
  coupons?: Coupon[]
  waQueue?: WaQueueItem[]
  auditLog?: AuditLogEntry[]
  otpRequests?: OtpRequest[]
  loginAttempts?: LoginAttempt[]
  ticker?: TickerItem[]
  testimonials?: Testimonial[]
  faqs?: FaqItem[]
  landingSections?: LandingSectionConfig[]
  customLinks?: CustomLink[]
  diagnosticQuestions?: DiagnosticQuestion[]
  flashcards?: Flashcard[]
  flashcardDecks?: FlashcardDeck[]
  mistakeBank?: MistakeBankItem[]
  rewards?: RewardItem[]
  redemptions?: RedemptionRecord[]
  lessonQuestions?: LessonQuestion[]
  studyPlans?: StudyPlanBlock[]
  tickets?: SupportTicket[]
  expenses?: Expense[]
  attempts?: StudentAttempt[]
  mastery?: MasteryRecord[]
}
