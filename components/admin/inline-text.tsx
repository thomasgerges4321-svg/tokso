'use client'

import { useId, useState } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import { RButton, RInput } from '@/components/royal/ui'

export function InlineText({
  value,
  label,
  onSave,
  className,
}: {
  value: string
  label: string
  onSave: (next: string) => void
  className?: string
}) {
  const inputId = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (!editing) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className={className}>{value}</span>
        <button
          type="button"
          aria-label={`تعديل ${label}`}
          onClick={() => {
            setDraft(value)
            setEditing(true)
          }}
          className="rounded p-1 text-muted-foreground transition hover:text-gold focus-visible:text-gold"
        >
          <Pencil className="size-3.5" />
        </button>
      </span>
    )
  }

  function commit(e: React.FormEvent) {
    e.preventDefault()
    const next = draft.trim()
    if (next && next !== value) onSave(next)
    setEditing(false)
  }

  return (
    <form onSubmit={commit} className="inline-flex max-w-full items-center gap-1.5">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <RInput
        id={inputId}
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setEditing(false)
        }}
        className="h-8 w-56 max-w-full text-sm"
      />
      <RButton type="submit" variant="navy" size="icon" aria-label={`حفظ ${label}`}>
        <Check />
      </RButton>
      <RButton variant="ghost" size="icon" aria-label="إلغاء التعديل" onClick={() => setEditing(false)}>
        <X />
      </RButton>
    </form>
  )
}
