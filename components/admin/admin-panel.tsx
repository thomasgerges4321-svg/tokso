'use client'

import { useState } from 'react'
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Clapperboard,
  Database,
  Download,
  Grid3x3,
  Inbox,
  KeyRound,
  Layers,
  MessageCircle,
  QrCode,
  Settings,
  ShieldCheck,
  Table2,
  Wallet,
} from 'lucide-react'
import { PortalHeader } from '@/components/royal/portal-header'
import { FadeUp, Pill, TabBar } from '@/components/royal/ui'
import { usePlatform } from '@/context/PlatformContext'
import type { Admin } from '@/lib/types'
import { AnalyticsAdvanced } from './analytics-advanced'
import { AnalyticsStrip } from './analytics-strip'
import { AttendanceTab } from './attendance-tab'
import { AuditTab } from './audit-tab'
import { BackupTab } from './backup-tab'
import { BillingTab } from './billing-tab'
import { CodesTab } from './codes-tab'
import { CommandPalette, type CommandItem } from './command-palette'
import { CourseCardsTab } from './course-cards-tab'
import { CoursesTab } from './courses-tab'
import { ExportsPanel } from './exports-panel'
import { GradesTab } from './grades-tab'
import { GroupsTab } from './groups-tab'
import { MessagingTab } from './messaging-tab'
import { NotificationsBell } from './notifications-bell'
import { RbacTab } from './rbac-tab'
import { SecurityTab } from './security-tab'
import { SettingsTab } from './settings-tab'
import { SmartAlerts } from './smart-alerts'
import { StudentsTab, type StudentFilter } from './students-tab'
import { TicketsTab } from './tickets-tab'

type Tab =
  | 'attendance'
  | 'groups'
  | 'students'
  | 'cards'
  | 'billing'
  | 'courses'
  | 'codes'
  | 'grades'
  | 'messaging'
  | 'tickets'
  | 'analytics'
  | 'audit'
  | 'backup'
  | 'settings'
  | 'exports'
  | 'security'

const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
  { id: 'attendance', label: 'الحضور والـ QR', icon: <QrCode /> },
  { id: 'groups', label: 'الصفوف والمجموعات', icon: <Layers /> },
  { id: 'students', label: 'جدول الطلاب الشامل', icon: <Table2 /> },
  { id: 'cards', label: 'بطاقات الكورسات', icon: <Grid3x3 /> },
  { id: 'billing', label: 'إدارة الدفع الشهري', icon: <Wallet /> },
  { id: 'courses', label: 'الكورسات والدروس', icon: <Clapperboard /> },
  { id: 'codes', label: 'أكواد التفعيل والكوبونات', icon: <KeyRound /> },
  { id: 'grades', label: 'الدرجات والواجبات', icon: <BookOpenCheck /> },
  { id: 'messaging', label: 'واتساب والرسائل', icon: <MessageCircle /> },
  { id: 'tickets', label: 'تذاكر الدعم', icon: <Inbox /> },
  { id: 'analytics', label: 'التحليلات المتقدمة', icon: <BarChart3 /> },
  { id: 'audit', label: 'سجل النشاط والدخول', icon: <Activity /> },
  { id: 'backup', label: 'النسخ الاحتياطي والاستيراد', icon: <Database /> },
  { id: 'settings', label: 'الإعدادات والهوية', icon: <Settings /> },
  { id: 'exports', label: 'التصدير والطباعة', icon: <Download /> },
  { id: 'security', label: 'الأمان والأدوار', icon: <ShieldCheck /> },
]

export function AdminPanel({ admin }: { admin: Admin }) {
  const { data } = usePlatform()
  const [tab, setTab] = useState<Tab>('attendance')
  const [filter, setFilter] = useState<StudentFilter>('all')

  const commands: CommandItem[] = [
    ...tabs.map((t) => ({ id: `tab-${t.id}`, label: t.label, group: 'تبويب', onRun: () => setTab(t.id) })),
    ...data.students.map((s) => ({
      id: `stu-${s.id}`,
      label: s.name,
      hint: `كود ${s.code}`,
      group: 'طالب',
      onRun: () => {
        setFilter('all')
        setTab('students')
      },
    })),
    ...(data.gradeLevels ?? []).map((g) => ({ id: `gr-${g.id}`, label: g.name, group: 'صف', onRun: () => setTab('groups') })),
    ...(data.classGroups ?? []).map((g) => ({ id: `cg-${g.id}`, label: g.name, group: 'مجموعة', onRun: () => setTab('groups') })),
    ...(data.courseCards ?? []).map((c) => ({ id: `cc-${c.id}`, label: c.title, group: 'كورس', onRun: () => setTab('cards') })),
  ]

  return (
    <div className="min-h-dvh bg-background">
      <PortalHeader
        name={admin.name}
        roleLabel={admin.isRootAdmin ? 'المدير العام' : admin.role === 'super' ? 'سوبر أدمن' : 'مشرف'}
        badge={
          <div className="flex items-center gap-2">
            {admin.isRootAdmin && (
              <Pill tone="gold" className="gold-shimmer hidden bg-gold text-navy md:inline-flex">
                صلاحيات كاملة
              </Pill>
            )}
            <NotificationsBell admin={admin} />
          </div>
        }
      />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <FadeUp>
          <SmartAlerts
            onFilter={(f) => {
              setFilter(f)
              setTab('students')
            }}
          />
        </FadeUp>
        <FadeUp>
          <AnalyticsStrip />
        </FadeUp>
        <nav aria-label="أقسام لوحة الإدارة">
          <TabBar<Tab> value={tab} onChange={setTab} tabs={tabs} />
        </nav>
        <div key={tab}>
          <FadeUp>
            {tab === 'attendance' && <AttendanceTab />}
            {tab === 'groups' && <GroupsTab />}
            {tab === 'students' && <StudentsTab filter={filter} onFilterChange={setFilter} />}
            {tab === 'cards' && <CourseCardsTab />}
            {tab === 'billing' && <BillingTab />}
            {tab === 'courses' && <CoursesTab />}
            {tab === 'codes' && <CodesTab />}
            {tab === 'grades' && <GradesTab />}
            {tab === 'messaging' && <MessagingTab />}
            {tab === 'tickets' && <TicketsTab />}
            {tab === 'analytics' && <AnalyticsAdvanced />}
            {tab === 'audit' && <AuditTab />}
            {tab === 'backup' && <BackupTab />}
            {tab === 'settings' && <SettingsTab admin={admin} />}
            {tab === 'exports' && <ExportsPanel />}
            {tab === 'security' && (
              <div className="flex flex-col gap-8">
                <RbacTab />
                <SecurityTab />
              </div>
            )}
          </FadeUp>
        </div>
      </main>
      <CommandPalette items={commands} />
    </div>
  )
}
