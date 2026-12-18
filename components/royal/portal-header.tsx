'use client'

import { Crown, LogOut } from 'lucide-react'
import { motion } from 'framer-motion'
import { usePlatform } from '@/context/PlatformContext'
import { RButton } from './ui'

export function PortalHeader({ name, roleLabel, badge }: { name: string; roleLabel: string; badge?: React.ReactNode }) {
  const { data, logout, notify } = usePlatform()
  const { platformName, brandIcon, teacherPhoto, teacherName } = data.settings
  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-navy/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gold/50 bg-gold/10">
            {brandIcon ? (
              // eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL, not a static asset
              <img src={brandIcon} alt="" className="size-full object-cover" />
            ) : (
              <Crown className="size-4 text-gold" aria-hidden />
            )}
          </span>
          <div className="hidden flex-col sm:flex">
            <span className="font-serif text-xl font-bold leading-tight text-ivory">{platformName}</span>
            <span className="font-serif text-xs italic text-gold/80">Programmer Thomas</span>
          </div>
          {teacherPhoto && (
            <motion.span
              aria-label={teacherName}
              animate={{
                y: [0, -3, 0],
                boxShadow: [
                  '0 0 0px rgba(197,160,89,0)',
                  '0 0 16px rgba(197,160,89,0.55)',
                  '0 0 0px rgba(197,160,89,0)',
                ],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="ms-1 flex size-10 shrink-0 overflow-hidden rounded-md border border-gold/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded data URL, not a static asset */}
              <img src={teacherPhoto} alt={teacherName} className="size-full object-cover" />
            </motion.span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {badge}
          <div className="hidden text-end sm:block">
            <p className="text-sm font-semibold text-ivory">{name}</p>
            <p className="text-xs text-gold/80">{roleLabel}</p>
          </div>
          <RButton
            variant="ivory"
            size="sm"
            onClick={() => {
              logout()
              notify('تم تسجيل الخروج', 'info')
            }}
          >
            <LogOut /> خروج
          </RButton>
        </div>
      </div>
    </header>
  )
}
