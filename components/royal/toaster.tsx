'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { cn } from '@/lib/utils'

export function Toaster() {
  const { toasts } = usePlatform()
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 start-4 end-4 z-[60] flex flex-col items-center gap-2 sm:end-auto sm:items-start">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className={cn(
              'pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl border bg-navy px-4 py-3 text-sm text-ivory shadow-2xl',
              t.tone === 'success' && 'border-gold/40',
              t.tone === 'error' && 'border-crimson',
              t.tone === 'info' && 'border-ivory/20',
            )}
          >
            {t.tone === 'success' && <CheckCircle2 className="size-5 shrink-0 text-gold" />}
            {t.tone === 'error' && <XCircle className="size-5 shrink-0 text-[#f87171]" />}
            {t.tone === 'info' && <Info className="size-5 shrink-0 text-gold" />}
            <span className="leading-relaxed">{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
