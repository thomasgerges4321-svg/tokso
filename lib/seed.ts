import type {
  AttendanceLog,
  ClassGroup,
  Course,
  CourseCardItem,
  DiagnosticQuestion,
  FaqItem,
  Grade,
  GradeLevel,
  LandingSectionConfig,
  PackageOffer,
  Payment,
  PlatformData,
  PlatformSettings,
  RewardItem,
  Session,
  Student,
  Submission,
  Testimonial,
  TickerItem,
} from './types'

export const DATA_VERSION = 1
export const MONTHLY_FEE = 450

export const defaultSettings: PlatformSettings = {
  platformName: 'الأكاديمية الملكية',
  subtitle: 'منصة تعليمية بمعايير ملكية',
  teacherName: 'أ. عبدالرحمن الشريف',
  groups: ['المجموعة الأولى', 'المجموعة الثانية', 'المجموعة الثالثة'],
  englishTagline: 'Programmer Thomas',
  waTemplates: {
    studentGrades:
      'مرحباً {name}، متوسط درجاتك {percent}٪ ونسبة حضورك {attendance}٪ في {platform}. بالتوفيق!',
    studentSubscription:
      'مرحباً {name}، اشتراك شهر {month} بقيمة {amount} في {platform}. يمكنك السداد من بوابة الطالب.',
    parentGrades:
      'السلام عليكم أ. {parent}، تقرير الطالب {name} ({code}): متوسط الدرجات {percent}٪ ونسبة الحضور {attendance}٪. — {platform}',
    parentSubscription:
      'السلام عليكم أ. {parent}، نذكّركم باشتراك الطالب {name} لشهر {month} بقيمة {amount}. — {platform}',
    attendance:
      'السلام عليكم أ. {parent}، حضر ابنكم {name} حصة {session} الساعة {time}. — {platform}',
    absenceAlert:
      'تنبيه: غاب الطالب {name} عن {count} حصص متتالية. نرجو المتابعة. — {platform}',
    subscriptionReminder:
      'تذكير: باقي {days} يوم على انتهاء اشتراك {name}. — {platform}',
    monthlyReport:
      'التقرير الشهري للطالب {name}: حضر {present} من {total} حصص، متوسط الدرجات {percent}٪. — {platform}',
  },
  backgroundOverlay: 0.45,
  backgroundBlur: 0,
  tickerSpeed: 22,
  tickerColors: '#C5A059',
  tickerEnabled: true,
  payments: {
    vodafone: '01000000000',
    instapay: 'royal@instapay',
    whatsappSupport: '201000000000',
  },
  absenceAlertThreshold: 2,
  showStudentPhotoOnCard: false,
  features: {
    ticker: true,
    counters: true,
    preview: true,
    diagnostic: true,
    packages: true,
    steps: true,
    schedule: true,
    honor: true,
    testimonials: true,
    faq: true,
    whatsapp: true,
    bottomNav: true,
    courseCards: true,
  },
  sectionsOrder: ['hero', 'counters', 'preview', 'diagnostic', 'packages', 'steps', 'schedule', 'honor', 'testimonials', 'faq'],
}

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function currentMonthKey() {
  return monthKey(new Date())
}

const VIDEO_A = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
const VIDEO_B = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'
const VIDEO_C = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'

const defaultGradeLevels: GradeLevel[] = [
  { id: 'g1', name: 'أولى بكالوريا', order: 1, monthlyFee: 450, currency: 'EGP' },
  { id: 'g2', name: 'ثانية بكالوريا', order: 2, monthlyFee: 450, currency: 'EGP' },
  { id: 'g3', name: 'ثالثة بكالوريا', order: 3, monthlyFee: 500, currency: 'EGP' },
  { id: 'g4', name: 'ثانية ثانوي عام وأزهر', order: 4, monthlyFee: 400, currency: 'EGP' },
  { id: 'g5', name: 'ثالثة ثانوي عام وأزهر', order: 5, monthlyFee: 450, currency: 'EGP' },
]

const defaultClassGroups: ClassGroup[] = [
  { id: 'cg1', gradeId: 'g3', name: 'المجموعة الذهبية', capacity: 30, day: 'السبت', time: '17:00', price: 500, currency: 'EGP', teacherName: 'أ. عبدالرحمن الشريف', order: 1 },
  { id: 'cg2', gradeId: 'g3', name: 'المجموعة الفضية', capacity: 30, day: 'الأحد', time: '19:00', price: 500, currency: 'EGP', teacherName: 'د. هالة المنصوري', order: 2 },
  { id: 'cg3', gradeId: 'g2', name: 'مجموعة التفوق', capacity: 25, day: 'الاثنين', time: '18:00', price: 450, currency: 'EGP', teacherName: 'أ. يوسف القرشي', order: 1 },
]

const courses: Course[] = [
  {
    id: 'c1',
    title: 'الرياضيات البحتة — التفاضل والتكامل',
    description: 'رحلة متكاملة في أسس التفاضل والتكامل بأسلوب مبسّط وتمارين مختارة بعناية.',
    instructor: 'أ. عبدالرحمن الشريف',
    level: 'ثالثة بكالوريا',
    gradeId: 'g3',
    price: 500,
    visible: true,
    lessons: [
      {
        id: 'l1',
        title: 'مقدمة في النهايات والاتصال',
        duration: '00:15',
        videoUrl: VIDEO_A,
        attachments: [{ id: 'a1', name: 'ملخص النهايات (PDF)', url: '#' }],
        description: 'تعريف النهاية وخصائصها وشروط الاتصال عند نقطة.',
        order: 1,
        quiz: [
          {
            id: 'q1',
            question: 'ما قيمة نهاية الدالة الثابتة ٥ عندما تقترب س من ٢؟',
            options: ['٢', '٥', '١٠', 'غير موجودة'],
            correctIndex: 1,
            type: 'mcq',
            points: 1,
            difficulty: 'easy',
          },
          {
            id: 'q2',
            question: 'اشرح بشروط الاتصال عند نقطة.',
            options: [],
            correctIndex: 0,
            type: 'essay',
            modelAnswer: 'يجب أن تكون الدالة معرفة عند النقطة، والنهاية موجودة، والنهاية تساوي قيمة الدالة.',
            points: 3,
            difficulty: 'medium',
          },
        ],
      },
      {
        id: 'l2',
        title: 'قواعد الاشتقاق الأساسية',
        duration: '00:15',
        videoUrl: VIDEO_B,
        attachments: [{ id: 'a2', name: 'تمارين الاشتقاق', url: '#' }],
        description: 'قاعدة القوة والضرب والقسمة وسلسلة القاعدة.',
        order: 2,
        quiz: [
          {
            id: 'q3',
            question: 'مشتقة س² هي:',
            options: ['س', '٢س', 'س²', '٢'],
            correctIndex: 1,
            type: 'mcq',
            points: 1,
            difficulty: 'easy',
          },
        ],
      },
    ],
  },
  {
    id: 'c2',
    title: 'الفيزياء — الكهربية والمغناطيسية',
    description: 'فهم عميق لقوانين أوم وكيرشوف والمجالات المغناطيسية بتجارب مرئية.',
    instructor: 'د. هالة المنصوري',
    level: 'ثالثة بكالوريا',
    gradeId: 'g3',
    price: 500,
    visible: true,
    lessons: [
      {
        id: 'l3',
        title: 'قانون أوم والمقاومة الكهربية',
        duration: '00:15',
        videoUrl: VIDEO_C,
        attachments: [{ id: 'a3', name: 'جدول القوانين', url: '#' }],
        order: 1,
        quiz: [
          {
            id: 'q4',
            question: 'وحدة قياس المقاومة الكهربية هي:',
            options: ['الفولت', 'الأمبير', 'الأوم', 'الوات'],
            correctIndex: 2,
            type: 'mcq',
            points: 1,
            difficulty: 'easy',
          },
        ],
      },
    ],
  },
  {
    id: 'c3',
    title: 'اللغة العربية — البلاغة والنقد الأدبي',
    description: 'أسرار البيان والمعاني والبديع مع تذوّق النصوص الشعرية الخالدة.',
    instructor: 'أ. يوسف القرشي',
    level: 'ثانية بكالوريا',
    gradeId: 'g2',
    price: 450,
    visible: true,
    lessons: [
      {
        id: 'l4',
        title: 'التشبيه وأركانه',
        duration: '00:15',
        videoUrl: VIDEO_A,
        attachments: [],
        order: 1,
        quiz: [
          {
            id: 'q5',
            question: 'عدد أركان التشبيه:',
            options: ['ركنان', 'ثلاثة', 'أربعة', 'خمسة'],
            correctIndex: 2,
            type: 'mcq',
            points: 1,
            difficulty: 'easy',
          },
        ],
      },
    ],
  },
]

const studentSeed: Array<Omit<Student, 'joinedAt' | 'monthlyFee'>> = [
  {
    id: 's1',
    code: 'ROY-1001',
    name: 'عمر خالد المنصوري',
    englishName: 'Programmer Thomas',
    email: 'student@royal.edu',
    password: 'Student@2026',
    phone: '201001234567',
    parentPhone: '201009876543',
    parentId: 'p1',
    level: 'ثالثة بكالوريا',
    gradeId: 'g3',
    groupId: 'cg1',
    courseIds: ['c1', 'c2'],
    xp: 1240,
    points: 320,
    streak: 6,
  },
  {
    id: 's2',
    code: 'ROY-1002',
    name: 'ليان أحمد السعدي',
    englishName: 'Layan Alsaadi',
    email: 'layan@royal.edu',
    password: 'Layan@2026',
    phone: '201112345678',
    parentPhone: '201118765432',
    parentId: 'p2',
    level: 'ثالثة بكالوريا',
    gradeId: 'g3',
    groupId: 'cg2',
    courseIds: ['c1', 'c2'],
    xp: 980,
    points: 210,
    streak: 3,
  },
  {
    id: 's3',
    code: 'ROY-1003',
    name: 'يوسف محمود الحسيني',
    englishName: 'Youssef Alhusseini',
    email: 'youssef@royal.edu',
    password: 'Youssef@2026',
    phone: '201223456789',
    parentPhone: '201227654321',
    parentId: 'p3',
    level: 'ثانية بكالوريا',
    gradeId: 'g2',
    groupId: 'cg3',
    courseIds: ['c3'],
    xp: 410,
    points: 80,
    streak: 0,
  },
  {
    id: 's4',
    code: 'ROY-1004',
    name: 'مريم طارق العلوي',
    englishName: 'Mariam Alalawi',
    email: 'mariam@royal.edu',
    password: 'Mariam@2026',
    phone: '201534567890',
    parentPhone: '201118765432',
    parentId: 'p2',
    level: 'ثانية بكالوريا',
    gradeId: 'g2',
    groupId: 'cg3',
    courseIds: ['c3', 'c1'],
    xp: 1500,
    points: 400,
    streak: 9,
  },
  {
    id: 's5',
    code: 'ROY-1005',
    name: 'سلمى إبراهيم الزهراني',
    englishName: 'Salma Alzahrani',
    email: 'salma@royal.edu',
    password: 'Salma@2026',
    phone: '201045678901',
    parentPhone: '201227654321',
    parentId: 'p3',
    level: 'ثالثة بكالوريا',
    gradeId: 'g3',
    groupId: 'cg1',
    courseIds: ['c2'],
    xp: 260,
    points: 40,
    streak: 1,
  },
]

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(17, 0, 0, 0)
  return d
}

const defaultTicker: TickerItem[] = [
  { id: 'tk1', text: 'خصم 20٪ على باقة الـ 3 شهور لفترة محدودة', active: true },
  { id: 'tk2', text: 'بدأنا الحجز لمعسكر المراجعة النهائية — الأماكن محدودة', active: true },
  { id: 'tk3', text: 'كورسات تأسيسية مجانية بالكامل لكل الطلاب الجدد', active: true },
]

const defaultTestimonials: Testimonial[] = [
  { id: 'tm1', name: 'خالد المنصوري', role: 'ولي أمر', text: 'المتابعة اللحظية للحضور والدرجات غيّرت تماماً طريقة متابعتي لابني.', rating: 5, active: true },
  { id: 'tm2', name: 'عمر المنصوري', role: 'طالب — ثالثة بكالوريا', text: 'شرح واضح، وملخصات الأفكار ساعدتني أرفع درجتي كثيراً.', rating: 5, active: true },
  { id: 'tm3', name: 'مريم العلوي', role: 'طالبة — ثانية بكالوريا', text: 'البطاقة والـ QR سهّلت الدخول، والاختبارات التفاعلية ممتعة.', rating: 4, active: true },
]

const defaultFaqs: FaqItem[] = [
  { id: 'fq1', question: 'كيف أسجّل في الأكاديمية؟', answer: 'اضغط "إنشاء حساب جديد" في بوابة الدخول، واملأ البيانات وسيصدر كودك ROY وكارته فوراً.', active: true },
  { id: 'fq2', question: 'ما طرق الدفع المتاحة؟', answer: 'فودافون كاش وإنستاباي فقط، مع رفع سكرين شوت التحويل ورقم المحوّل لمراجعته من الإدارة.', active: true },
  { id: 'fq3', question: 'هل يوجد محتوى مجاني؟', answer: 'نعم، كورسات تأسيسية وحصص تجريبية مجانية بالكامل بدون أي رسوم.', active: true },
]

const defaultLandingSections: LandingSectionConfig[] = [
  { id: 'hero', title: 'الهيرو السينمائي', visible: true, order: 1 },
  { id: 'counters', title: 'شريط الإحصائيات', visible: true, order: 2 },
  { id: 'preview', title: 'الحصة التجريبية', visible: true, order: 3 },
  { id: 'diagnostic', title: 'اختبار تحديد المستوى', visible: true, order: 4 },
  { id: 'packages', title: 'الباكيدجات والعروض', visible: true, order: 5 },
  { id: 'steps', title: 'كيف تبدأ في 3 خطوات', visible: true, order: 6 },
  { id: 'schedule', title: 'الجدول الأسبوعي', visible: true, order: 7 },
  { id: 'honor', title: 'لوحة الشرف', visible: true, order: 8 },
  { id: 'testimonials', title: 'آراء الطلاب', visible: true, order: 9 },
  { id: 'faq', title: 'الأسئلة الشائعة', visible: true, order: 10 },
]

const defaultPackages: PackageOffer[] = [
  { id: 'pk1', title: 'اشتراك شهري', description: 'وصول كامل لحصص وامتحانات الشهر', gradeId: 'g3', category: 'اشتراكات شهرية', price: 500, currency: 'EGP', badges: ['نظام مرن'], visible: true, order: 1 },
  { id: 'pk2', title: 'باقة 3 شهور', description: 'وفّر أكثر مع باقة الثلاثة شهور', gradeId: 'g3', category: 'باقات مجمعة (3 شهور)', price: 1350, oldPrice: 1500, currency: 'EGP', badges: ['الأكثر مبيعاً', 'وفّر 10%'], visible: true, order: 2 },
  { id: 'pk3', title: 'معسكر المراجعة النهائية', description: 'مراجعة مكثّفة قبل الامتحان', gradeId: 'g3', category: 'المعسكرات والمراجعات', price: 800, oldPrice: 1000, currency: 'EGP', badges: ['عرض محدود'], visible: true, order: 3 },
  { id: 'pk4', title: 'الكورس التأسيسي', description: 'أساسيات مجانية بالكامل', category: 'الكورسات التأسيسية (مجانية)', price: 0, currency: 'EGP', badges: ['مجاني'], visible: true, order: 4 },
]

const defaultCourseCards: CourseCardItem[] = [
  { id: 'cc1', title: 'كورس شهر أكتوبر', description: 'حصص الشهر كاملة مع الواجبات والامتحانات.', gradeId: 'g3', category: 'شهري', teacherName: 'أ. عبدالرحمن الشريف', price: 500, currency: 'EGP', durationDays: 30, badges: ['الأكثر مبيعاً'], mode: 'flexible', visible: true, order: 1 },
  { id: 'cc2', title: 'باقة 3 شهور — الرياضيات', description: 'وفّر مع الاشتراك الربع سنوي.', gradeId: 'g3', category: 'باقة', teacherName: 'أ. عبدالرحمن الشريف', price: 1350, oldPrice: 1500, currency: 'EGP', durationDays: 90, badges: ['عرض محدود'], mode: 'flexible', visible: true, order: 2 },
  { id: 'cc3', title: 'الكورس التأسيسي — مجاني', description: 'أساسيات لا غنى عنها لكل طالب.', gradeId: 'g2', category: 'مجاني', teacherName: 'أ. يوسف القرشي', price: 0, currency: 'EGP', durationDays: 365, badges: ['مجاني'], mode: 'flexible', visible: true, order: 3 },
]

const defaultDiagnostic: DiagnosticQuestion[] = [
  { id: 'dq1', question: 'ما مستوى إتقانك للجبر الأساسي؟', options: [ { label: 'ممتاز', score: 3 }, { label: 'جيد', score: 2 }, { label: 'ضعيف', score: 1 } ] },
  { id: 'dq2', question: 'هل درست التفاضل من قبل؟', options: [ { label: 'نعم بتمكّن', score: 3 }, { label: 'قليلاً', score: 2 }, { label: 'لا', score: 1 } ] },
  { id: 'dq3', question: 'ما هدفك من الكورس؟', options: [ { label: 'التفوق والدرجة النهائية', score: 3 }, { label: 'رفع المستوى', score: 2 }, { label: 'التأسيس من البداية', score: 1 } ] },
]

const defaultRewards: RewardItem[] = [
  { id: 'rw1', title: 'إضافة 5 أيام لاشتراكك', cost: 200, active: true },
  { id: 'rw2', title: 'استبدال تجميد السلسلة', cost: 150, active: true },
  { id: 'rw3', title: 'ملزمة مطبوعة مجاناً', cost: 300, active: true },
]

export function createSeedData(): PlatformData {
  const now = new Date()
  const joinedAt = daysAgo(120).toISOString()
  const students: Student[] = studentSeed.map((s, i) => ({
    ...s,
    joinedAt,
    monthlyFee: MONTHLY_FEE,
    group: defaultSettings.groups[i % defaultSettings.groups.length],
    customFields: {},
    hideInLeaderboard: false,
    frozen: false,
    lastActiveAt: daysAgo(i).toISOString(),
  }))

  const sessions: Session[] = [12, 9, 6, 3].map((n, i) => ({
    id: `ses${i + 1}`,
    date: daysAgo(n).toISOString(),
    title: `حصة رقم ${i + 1}`,
    gradeId: 'g3',
    groupId: i % 2 === 0 ? 'cg1' : 'cg2',
    type: i === 3 ? 'review' : 'center',
    status: 'completed',
    startAt: daysAgo(n).toISOString(),
  }))

  const presence: Record<string, number[]> = {
    s1: [0, 1, 2, 3],
    s2: [0, 1, 3],
    s3: [0, 1],
    s4: [0, 2, 3],
    s5: [0],
  }
  const attendance: AttendanceLog[] = []
  Object.entries(presence).forEach(([studentId, idxs]) => {
    idxs.forEach((idx) => {
      const ts = new Date(sessions[idx].date)
      ts.setMinutes(Math.floor(Math.random() * 15))
      attendance.push({
        id: `att-${studentId}-${idx}`,
        studentId,
        sessionId: sessions[idx].id,
        timestamp: ts.toISOString(),
        method: idx % 2 === 0 ? 'qr' : 'code',
        status: 'present',
      })
    })
  })

  const thisMonth = monthKey(now)
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 5)
  const prevMonth = monthKey(prev)
  const paidThisMonth = new Set(['s1', 's2', 's4'])
  const payments: Payment[] = []
  students.forEach((s) => {
    payments.push({
      id: `pay-${s.id}-${prevMonth}`,
      studentId: s.id,
      month: prevMonth,
      amount: s.monthlyFee,
      status: 'paid',
      paidAt: prev.toISOString(),
      method: 'vodafone',
      kind: 'subscription',
    })
    const paid = paidThisMonth.has(s.id)
    payments.push({
      id: `pay-${s.id}-${thisMonth}`,
      studentId: s.id,
      month: thisMonth,
      amount: s.monthlyFee,
      status: paid ? 'paid' : 'overdue',
      paidAt: paid ? daysAgo(4).toISOString() : null,
      method: paid ? 'instapay' : null,
      kind: 'subscription',
      receiptNo: paid ? `RC-${s.code}` : undefined,
    })
  })

  const gradeRows: Array<[string, string, string, number, number]> = [
    ['s1', 'c1', 'اختبار النهايات', 47, 50],
    ['s1', 'c2', 'اختبار قانون أوم', 44, 50],
    ['s2', 'c1', 'اختبار النهايات', 41, 50],
    ['s2', 'c2', 'اختبار قانون أوم', 38, 50],
    ['s3', 'c3', 'اختبار التشبيه', 29, 50],
    ['s4', 'c3', 'اختبار التشبيه', 46, 50],
    ['s4', 'c1', 'اختبار النهايات', 35, 50],
    ['s5', 'c2', 'اختبار قانون أوم', 24, 50],
  ]
  const grades: Grade[] = gradeRows.map(([studentId, courseId, title, score, maxScore], i) => ({
    id: `g${i + 1}`,
    studentId,
    courseId,
    title,
    score,
    maxScore,
    date: daysAgo(10 - i).toISOString(),
  }))

  const assignments = [
    {
      id: 'as1',
      courseId: 'c1',
      lessonId: 'l2',
      title: 'واجب قواعد الاشتقاق',
      description: 'أوجد مشتقة الدوال العشر المرفقة مع توضيح خطوات الحل.',
      dueDate: daysAgo(-5).toISOString(),
      maxScore: 20,
      timerMinutes: 30,
      timerMode: 'auto-submit' as const,
      attemptLimit: 2,
      showAnswersAfter: true,
    },
    {
      id: 'as2',
      courseId: 'c2',
      lessonId: 'l3',
      title: 'تقرير تجربة المقاومة',
      description: 'اكتب تقريراً موجزاً عن العلاقة بين الجهد والتيار مع رسم بياني.',
      dueDate: daysAgo(-3).toISOString(),
      maxScore: 20,
      timerMinutes: 45,
      timerMode: 'hard-close' as const,
    },
    {
      id: 'as3',
      courseId: 'c3',
      lessonId: 'l4',
      title: 'استخراج التشبيهات',
      description: 'استخرج خمسة تشبيهات من قصيدة المتنبي وبيّن أركانها.',
      dueDate: daysAgo(-7).toISOString(),
      maxScore: 20,
      timerMinutes: 0,
      timerMode: 'auto-submit' as const,
    },
  ]

  const submissions: Submission[] = [
    {
      id: 'sub1',
      assignmentId: 'as1',
      studentId: 's1',
      answer: 'تم حل جميع الدوال باستخدام قاعدة القوة وقاعدة السلسلة.',
      link: '',
      submittedAt: daysAgo(1).toISOString(),
      score: 19,
      feedback: 'عمل متقن، أحسنت.',
      images: [],
      answers: {},
    },
    {
      id: 'sub2',
      assignmentId: 'as1',
      studentId: 's2',
      answer: 'الحلول مرفقة في الرابط.',
      link: 'https://drive.google.com/',
      submittedAt: daysAgo(2).toISOString(),
      score: null,
      feedback: '',
      images: [],
      answers: {},
      tabSwitches: 1,
    },
    {
      id: 'sub3',
      assignmentId: 'as3',
      studentId: 's4',
      answer: 'كأنّ مُثارَ النقعِ فوق رؤوسنا… المشبه: مثار النقع، المشبه به: ليل، الأداة: كأن.',
      link: '',
      submittedAt: daysAgo(1).toISOString(),
      score: null,
      feedback: '',
      images: [],
      answers: {},
    },
  ]

  return {
    version: DATA_VERSION,
    students,
    parents: [
      { id: 'p1', name: 'خالد المنصوري', email: 'parent@royal.edu', password: 'Parent@2026', phone: '201009876543', joinedAt },
      { id: 'p2', name: 'أحمد السعدي', email: 'ahmed.parent@royal.edu', password: 'Ahmed@2026', phone: '201118765432', joinedAt },
      { id: 'p3', name: 'محمود الحسيني', email: 'mahmoud.parent@royal.edu', password: 'Mahmoud@2026', phone: '201227654321', joinedAt },
    ],
    admins: [
      { id: 'adm-root', name: 'المدير العام', email: 'admin@royal.edu', password: 'Royal@2026', isRootAdmin: true, isSuperAdmin: true, role: 'root', permissions: [], phone: '', createdAt: joinedAt },
      { id: 'adm-2', name: 'أ. نورة الفاسي', email: 'noura@royal.edu', password: 'Noura@2026', isRootAdmin: false, isSuperAdmin: false, role: 'admin', permissions: ['students', 'attendance', 'content'], phone: '', createdAt: joinedAt },
      { id: 'adm-ta', name: 'أ. سارة التصحيح', email: 'ta@royal.edu', password: 'Ta@2026', isRootAdmin: false, isSuperAdmin: false, role: 'assistant', permissions: ['attendance', 'scan', 'gradeEssay', 'answerStudents'], phone: '', createdAt: joinedAt },
    ],
    courses,
    grades,
    assignments,
    submissions,
    sessions,
    attendance,
    payments,
    notes: [],
    settings: defaultSettings,
    sections: [],
    notifications: [],
    gradeLevels: defaultGradeLevels,
    classGroups: defaultClassGroups,
    ticker: defaultTicker,
    testimonials: defaultTestimonials,
    faqs: defaultFaqs,
    landingSections: defaultLandingSections,
    packages: defaultPackages,
    courseCards: defaultCourseCards,
    diagnosticQuestions: defaultDiagnostic,
    rewards: defaultRewards,
    enrollments: [
      { id: 'en1', studentId: 's1', cardId: 'cc1', status: 'active', startedAt: daysAgo(10).toISOString(), expiresAt: daysAgo(-20).toISOString(), progress: 40 },
      { id: 'en2', studentId: 's4', cardId: 'cc3', status: 'active', startedAt: daysAgo(30).toISOString(), expiresAt: daysAgo(-335).toISOString(), progress: 75 },
    ],
    activationCodes: [
      { id: 'ac1', code: 'ROY-FREE-001', cardId: 'cc3', status: 'available', createdAt: joinedAt, prefix: 'ROY-FREE' },
      { id: 'ac2', code: 'ROY-FREE-002', cardId: 'cc3', status: 'available', createdAt: joinedAt, prefix: 'ROY-FREE' },
    ],
    coupons: [
      { id: 'cp1', code: 'ROYAL10', kind: 'percent', value: 10, active: true, usedCount: 0 },
    ],
    waQueue: [],
    auditLog: [],
    otpRequests: [],
    loginAttempts: [],
    customLinks: [
      { id: 'cl1', label: 'قناة التليجرام', url: 'https://t.me/', active: true },
      { id: 'cl2', label: 'قناة اليوتيوب', url: 'https://youtube.com/', active: true },
    ],
    flashcards: [],
    flashcardDecks: [],
    mistakeBank: [],
    redemptions: [],
    lessonQuestions: [],
    studyPlans: [],
    tickets: [],
    expenses: [],
    attempts: [],
    mastery: [],
  }
}
