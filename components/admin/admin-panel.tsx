'use client'

import { useState } from 'react'
import {
  BookOpenCheck,
  Clapperboard,
  Download,
  MessageCircle,
  QrCode,
  Settings,
  ShieldCheck,
  Table2,
  Wallet,
} from 'lucide-react'
import { PortalHeader } from '@/components/royal/portal-header'
import { FadeUp, Pill, TabBar } from '@/components/royal/ui'
import type { Admin } from '@/lib/types'
import { AnalyticsStrip } from './analytics-strip'
import { AttendanceTab } from './attendance-tab'
import { BillingTab } from './billing-tab'
import { CoursesTab } from './courses-tab'
import { ExportsPanel } from './exports-panel'
import { GradesTab } from './grades-tab'
import { MessagingTab } from './messaging-tab'
import { NotificationsBell } from './notifications-bell'
import { SecurityTab } from './security-tab'
import { SettingsTab } from './settings-tab'
import { SmartAlerts } from './smart-alerts'
import { StudentsTab, type StudentFilter } from './students-tab'

type Tab = 'attendance' | 'students' | 'billing' | 'grades' | 'courses' | 'messaging' | 'settings' | 'exports' | 'security'

const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
  { id: 'attendance', label: 'تسجيل الحضور والـ QR', icon: <QrCode /> },
  { id: 'students', label: 'جدول الطلاب الشامل', icon: <Table2 /> },
  { id: 'billing', label: 'إدارة الدفع الشهري', icon: <Wallet /> },
  { id: 'grades', label: 'الدرجات والواجبات', icon: <BookOpenCheck /> },
  { id: 'courses', label: 'الكورسات والدروس', icon: <Clapperboard /> },
  { id: 'messaging', label: 'واتساب والرسائل', icon: <MessageCircle /> },
  { id: 'settings', label: 'الإعدادات والأسماء', icon: <Settings /> },
  { id: 'exports', label: 'التصدير والطباعة', icon: <Download /> },
  { id: 'security', label: 'المشرفين والأمان والنسخ الاحتياطي', icon: <ShieldCheck /> },
]

export function AdminPanel({ admin }: { admin: Admin }) {
  const [tab, setTab] = useState<Tab>('attendance')
  const [filter, setFilter] = useState<StudentFilter>('all')

  return (
    <div className="min-h-dvh bg-background">
      <PortalHeader
        name={admin.name}
        roleLabel={admin.isRootAdmin ? 'المدير العام' : 'مشرف'}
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
            {tab === 'students' && <StudentsTab filter={filter} onFilterChange={setFilter} />}
            {tab === 'billing' && <BillingTab />}
            {tab === 'grades' && <GradesTab />}
            {tab === 'courses' && <CoursesTab />}
            {tab === 'messaging' && <MessagingTab />}
            {tab === 'settings' && <SettingsTab admin={admin} />}
            {tab === 'exports' && <ExportsPanel />}
            {tab === 'security' && <SecurityTab />}
          </FadeUp>
        </div>
      </main>
    </div>
  )
}
