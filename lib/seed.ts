import type {
  AttendanceLog,
  Course,
  Grade,
  Payment,
  PlatformData,
  PlatformSettings,
  Session,
  Student,
  Submission,
} from './types'

export const DATA_VERSION = 1
export const MONTHLY_FEE = 450

export const defaultSettings: PlatformSettings = {
  platformName: 'الأكاديمية الملكية',
  subtitle: 'منصة تعليمية بمعايير ملكية',
  teacherName: 'أ. عبدالرحمن الشريف',
  groups: ['المجموعة الأولى', 'المجموعة الثانية', 'المجموعة الثالثة'],
  waTemplates: {
    studentGrades:
      'مرحباً {name}، متوسط درجاتك {percent}٪ ونسبة حضورك {attendance}٪ في {platform}. بالتوفيق!',
    studentSubscription:
      'مرحباً {name}، اشتراك شهر {month} بقيمة {amount} في {platform}. يمكنك السداد من بوابة الطالب.',
    parentGrades:
      'السلام عليكم أ. {parent}، تقرير الطالب {name} ({code}): متوسط الدرجات {percent}٪ ونسبة الحضور {attendance}٪. — {platform}',
    parentSubscription:
      'السلام عليكم أ. {parent}، نذكّركم باشتراك الطالب {name} لشهر {month} بقيمة {amount}. — {platform}',
  },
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

const courses: Course[] = [
  {
    id: 'c1',
    title: 'الرياضيات البحتة — التفاضل والتكامل',
    description: 'رحلة متكاملة في أسس التفاضل والتكامل بأسلوب مبسّط وتمارين مختارة بعناية.',
    instructor: 'أ. عبدالرحمن الشريف',
    level: 'الصف الثالث الثانوي',
    lessons: [
      {
        id: 'l1',
        title: 'مقدمة في النهايات والاتصال',
        duration: '00:15',
        videoUrl: VIDEO_A,
        attachments: [{ id: 'a1', name: 'ملخص النهايات (PDF)', url: '#' }],
        quiz: [
          {
            id: 'q1',
            question: 'ما قيمة نهاية الدالة الثابتة ٥ عندما تقترب س من ٢؟',
            options: ['٢', '٥', '١٠', 'غير موجودة'],
            correctIndex: 1,
          },
          {
            id: 'q2',
            question: 'تكون الدالة متصلة عند نقطة إذا كانت:',
            options: [
              'النهاية موجودة فقط',
              'الدالة معرّفة فقط',
              'النهاية تساوي قيمة الدالة',
              'المشتقة صفراً',
            ],
            correctIndex: 2,
          },
        ],
      },
      {
        id: 'l2',
        title: 'قواعد الاشتقاق الأساسية',
        duration: '00:15',
        videoUrl: VIDEO_B,
        attachments: [{ id: 'a2', name: 'تمارين الاشتقاق', url: '#' }],
        quiz: [
          {
            id: 'q3',
            question: 'مشتقة س² هي:',
            options: ['س', '٢س', 'س²', '٢'],
            correctIndex: 1,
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
    level: 'الصف الثالث الثانوي',
    lessons: [
      {
        id: 'l3',
        title: 'قانون أوم والمقاومة الكهربية',
        duration: '00:15',
        videoUrl: VIDEO_C,
        attachments: [{ id: 'a3', name: 'جدول القوانين', url: '#' }],
        quiz: [
          {
            id: 'q4',
            question: 'وحدة قياس المقاومة الكهربية هي:',
            options: ['الفولت', 'الأمبير', 'الأوم', 'الوات'],
            correctIndex: 2,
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
    level: 'الصف الثاني الثانوي',
    lessons: [
      {
        id: 'l4',
        title: 'التشبيه وأركانه',
        duration: '00:15',
        videoUrl: VIDEO_A,
        attachments: [],
        quiz: [
          {
            id: 'q5',
            question: 'عدد أركان التشبيه:',
            options: ['ركنان', 'ثلاثة', 'أربعة', 'خمسة'],
            correctIndex: 2,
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
    email: 'student@royal.edu',
    password: 'Student@2026',
    phone: '201001234567',
    parentId: 'p1',
    level: 'الصف الثالث الثانوي',
    courseIds: ['c1', 'c2'],
  },
  {
    id: 's2',
    code: 'ROY-1002',
    name: 'ليان أحمد السعدي',
    email: 'layan@royal.edu',
    password: 'Layan@2026',
    phone: '201112345678',
    parentId: 'p2',
    level: 'الصف الثالث الثانوي',
    courseIds: ['c1', 'c2'],
  },
  {
    id: 's3',
    code: 'ROY-1003',
    name: 'يوسف محمود الحسيني',
    email: 'youssef@royal.edu',
    password: 'Youssef@2026',
    phone: '201223456789',
    parentId: 'p3',
    level: 'الصف الثاني الثانوي',
    courseIds: ['c3'],
  },
  {
    id: 's4',
    code: 'ROY-1004',
    name: 'مريم طارق العلوي',
    email: 'mariam@royal.edu',
    password: 'Mariam@2026',
    phone: '201534567890',
    parentId: 'p2',
    level: 'الصف الثاني الثانوي',
    courseIds: ['c3', 'c1'],
  },
  {
    id: 's5',
    code: 'ROY-1005',
    name: 'سلمى إبراهيم الزهراني',
    email: 'salma@royal.edu',
    password: 'Salma@2026',
    phone: '201045678901',
    parentId: 'p3',
    level: 'الصف الثالث الثانوي',
    courseIds: ['c2'],
  },
]

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(17, 0, 0, 0)
  return d
}

export function createSeedData(): PlatformData {
  const now = new Date()
  const joinedAt = daysAgo(120).toISOString()
  const students: Student[] = studentSeed.map((s, i) => ({
    ...s,
    joinedAt,
    monthlyFee: MONTHLY_FEE,
    group: defaultSettings.groups[i % defaultSettings.groups.length],
  }))

  const sessions: Session[] = [12, 9, 6, 3].map((n, i) => ({
    id: `ses${i + 1}`,
    date: daysAgo(n).toISOString(),
    title: `حصة رقم ${i + 1}`,
  }))

  // Who attended which session (s3 misses the last two; s5 misses the last three)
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
    })
    const paid = paidThisMonth.has(s.id)
    payments.push({
      id: `pay-${s.id}-${thisMonth}`,
      studentId: s.id,
      month: thisMonth,
      amount: s.monthlyFee,
      status: paid ? 'paid' : 'overdue',
      paidAt: paid ? daysAgo(4).toISOString() : null,
      method: paid ? 'card' : null,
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
    },
    {
      id: 'as2',
      courseId: 'c2',
      lessonId: 'l3',
      title: 'تقرير تجربة المقاومة',
      description: 'اكتب تقريراً موجزاً عن العلاقة بين الجهد والتيار مع رسم بياني.',
      dueDate: daysAgo(-3).toISOString(),
      maxScore: 20,
    },
    {
      id: 'as3',
      courseId: 'c3',
      lessonId: 'l4',
      title: 'استخراج التشبيهات',
      description: 'استخرج خمسة تشبيهات من قصيدة المتنبي وبيّن أركانها.',
      dueDate: daysAgo(-7).toISOString(),
      maxScore: 20,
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
    },
  ]

  return {
    version: DATA_VERSION,
    students,
    parents: [
      { id: 'p1', name: 'خالد المنصوري', email: 'parent@royal.edu', password: 'Parent@2026', phone: '201009876543' },
      { id: 'p2', name: 'أحمد السعدي', email: 'ahmed.parent@royal.edu', password: 'Ahmed@2026', phone: '201118765432' },
      { id: 'p3', name: 'محمود الحسيني', email: 'mahmoud.parent@royal.edu', password: 'Mahmoud@2026', phone: '201227654321' },
    ],
    admins: [
      { id: 'adm-root', name: 'المدير العام', email: 'admin@royal.edu', password: 'Royal@2026', isRootAdmin: true },
      { id: 'adm-2', name: 'أ. نورة الفاسي', email: 'noura@royal.edu', password: 'Noura@2026', isRootAdmin: false },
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
  }
}
