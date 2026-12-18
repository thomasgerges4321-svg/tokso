'use client'

import { usePlatform } from '@/context/PlatformContext'
import { AdminPanel } from '@/components/admin/admin-panel'
import { Landing } from '@/components/royal/landing'
import { ParentPortal } from '@/components/royal/parent-portal'
import { StudentPortal } from '@/components/royal/student-portal'

export default function Page() {
  const { currentStudent, currentParent, currentAdmin } = usePlatform()

  if (currentAdmin) return <AdminPanel admin={currentAdmin} />
  if (currentStudent) return <StudentPortal student={currentStudent} />
  if (currentParent) return <ParentPortal parent={currentParent} />
  return <Landing />
}
