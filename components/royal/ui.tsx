'use client'

import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValue, useSpring } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { paymentLabel } from '@/lib/platform'
import type { PaymentStatus } from '@/lib/types'

type Variant = 'gold' | 'navy' | 'outline' | 'ghost' | 'danger' | 'emerald' | 'ivory'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  gold: 'gold-shimmer bg-gold text-navy hover:bg-gold/90 shadow-[0_8px_24px_-10px] shadow-gold/70',
  navy: 'bg-navy text-ivory hover:bg-navy-soft',
  outline: 'border border-gold/50 text-navy hover:bg-gold/10 bg-card',
  ghost: 'text-navy hover:bg-muted',
  danger: 'bg-crimson text-ivory hover:bg-crimson/90',
  emerald: 'bg-emerald text-ivory hover:bg-emerald/90',
  ivory: 'bg-ivory/10 text-ivory border border-ivory/20 hover:bg-ivory/20',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'size-9',
}

export const RButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(function RButton({ className, variant = 'navy', size = 'md', type = 'button', ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'royal-ripple inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
})

export function RLinkButton({
  className,
  variant = 'navy',
  size = 'md',
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }) {
  return (
    <a
      className={cn(
        'royal-ripple inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold [&_svg]:size-4 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, lift, ...props }: React.HTMLAttributes<HTMLDivElement> & { lift?: boolean }) {
  return (
    <div
      className={cn('rounded-2xl border border-border bg-card text-card-foreground', lift && 'royal-lift', className)}
      {...props}
    />
  )
}

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string
  children: (id: string) => React.ReactNode
  hint?: string
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const inputBase =
  'w-full rounded-lg border border-input bg-card px-3 text-sm text-navy placeholder:text-muted-foreground/70 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30'

export const RInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function RInput({ className, ...props }, ref) {
    return <input ref={ref} className={cn(inputBase, 'h-10', className)} {...props} />
  },
)

export function RTextarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputBase, 'min-h-24 py-2 leading-relaxed', className)} {...props} />
}

export function RSelect({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(inputBase, 'h-10 cursor-pointer', className)} {...props} />
}

export function PayBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold',
        status === 'paid' ? 'bg-emerald/10 text-emerald' : 'bg-crimson/10 text-crimson',
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', status === 'paid' ? 'bg-emerald' : 'bg-crimson')} />
      {paymentLabel[status]}
    </span>
  )
}

export function Pill({
  children,
  tone = 'gold',
  className,
}: {
  children: React.ReactNode
  tone?: 'gold' | 'emerald' | 'crimson' | 'navy' | 'muted'
  className?: string
}) {
  const tones = {
    gold: 'bg-gold/15 text-[#7a5f2a]',
    emerald: 'bg-emerald/10 text-emerald',
    crimson: 'bg-crimson/10 text-crimson',
    navy: 'bg-navy text-gold',
    muted: 'bg-muted text-muted-foreground',
  }
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold', tones[tone], className)}>
      {children}
    </span>
  )
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-2xl font-bold text-navy text-balance md:text-3xl">{title}</h2>
        {subtitle && <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => panelRef.current?.focus(), 50)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      clearTimeout(t)
    }
  }, [open, onClose])

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="إغلاق"
            className="absolute inset-0 cursor-default bg-navy/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={cn(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-gold/30 bg-card shadow-2xl outline-none sm:rounded-2xl',
              widths[size],
            )}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border bg-navy px-5 py-4">
              <h2 id={titleId} className="font-serif text-xl font-bold text-gold">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1.5 text-ivory/70 transition hover:bg-ivory/10 hover:text-ivory"
                aria-label="إغلاق النافذة"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(0)
  const spring = useSpring(mv, { damping: 30, stiffness: 90 })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (inView) mv.set(value)
  }, [inView, value, mv])

  useEffect(() => spring.on('change', (v) => setDisplay(Math.round(v))), [spring])

  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString('ar-EG')}
      {suffix}
    </span>
  )
}

export function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-gold/40 bg-ivory p-8 text-center text-sm text-muted-foreground">
      {text}
    </div>
  )
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  className,
  dark,
}: {
  tabs: Array<{ id: T; label: string; icon?: React.ReactNode }>
  value: T
  onChange: (v: T) => void
  className?: string
  dark?: boolean
}) {
  return (
    <div role="tablist" className={cn('flex gap-1 overflow-x-auto rounded-xl p-1', dark ? 'bg-ivory/5' : 'bg-muted', className)}>
      {tabs.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn(
              'relative flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors [&_svg]:size-4',
              active
                ? dark
                  ? 'text-navy'
                  : 'text-gold'
                : dark
                  ? 'text-ivory/70 hover:text-ivory'
                  : 'text-muted-foreground hover:text-navy',
            )}
          >
            {active && (
              <motion.span
                layoutId={dark ? 'tab-dark' : 'tab-light'}
                className={cn('absolute inset-0 rounded-lg', dark ? 'bg-gold' : 'bg-navy')}
                transition={{ type: 'spring', damping: 30, stiffness: 380 }}
              />
            )}
            <span className="relative flex items-center gap-2">
              {t.icon}
              {t.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
