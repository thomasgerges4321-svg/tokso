import { NextResponse } from 'next/server'

/**
 * مزامنة سحابية عبر Supabase Free (REST API فقط، بدون أي مكتبة خارجية).
 * جدول: public.platform_state، صف: id = 'main'.
 *
 * المفاتيح المطلوبة (أي منها):
 *  - SUPABASE_URL            أو  NEXT_PUBLIC_SUPABASE_URL
 *  - SUPABASE_ANON_KEY       أو  NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * إذا لم تكن المفاتيح مضافة: يرجع { configured: false, data: null }
 * وتعمل المنصة 100٪ عبر localStorage بدون أي خطأ في البناء.
 */

export const dynamic = 'force-dynamic'

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_KEY ?? ''

const configured = Boolean(SUPABASE_URL && SUPABASE_KEY)
const TABLE = 'platform_state'
const ROW_ID = 'main'

function restUrl(query = '') {
  return `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${TABLE}${query}`
}

function headers(prefer?: string): Record<string, string> {
  const h: Record<string, string> = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
  }
  if (prefer) h.Prefer = prefer
  return h
}

async function readState(): Promise<{ data: unknown; updatedAt: string | null } | null> {
  const res = await fetch(restUrl(`?id=eq.${ROW_ID}&select=data,updated_at`), {
    headers: headers(),
    cache: 'no-store',
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Supabase read failed (${res.status}): ${text.slice(0, 200)}`)
  }
  const rows = (await res.json()) as Array<{ data: unknown; updated_at: string | null }>
  if (!rows.length) return null
  return { data: rows[0].data, updatedAt: rows[0].updated_at }
}

async function writeState(data: unknown): Promise<{ updatedAt: string | null }> {
  const body = [{ id: ROW_ID, data, updated_at: new Date().toISOString() }]
  const res = await fetch(restUrl('?on_conflict=id'), {
    method: 'POST',
    headers: headers('resolution=merge-duplicates,return=representation'),
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Supabase write failed (${res.status}): ${text.slice(0, 200)}`)
  }
  const rows = (await res.json().catch(() => [])) as Array<{ updated_at?: string }>
  return { updatedAt: rows[0]?.updated_at ?? null }
}

export async function GET() {
  if (!configured) {
    return NextResponse.json({ configured: false, data: null, updatedAt: null })
  }
  try {
    const row = await readState()
    return NextResponse.json({
      configured: true,
      data: row?.data ?? null,
      updatedAt: row?.updatedAt ?? null,
    })
  } catch (error) {
    return NextResponse.json(
      { configured: true, data: null, updatedAt: null, error: (error as Error).message },
      { status: 200 },
    )
  }
}

export async function POST(request: Request) {
  if (!configured) {
    return NextResponse.json({ configured: false, ok: false, data: null })
  }
  try {
    const payload = await request.json().catch(() => null)
    const data = (payload as { data?: unknown } | null)?.data ?? payload
    if (!data || typeof data !== 'object') {
      return NextResponse.json({ configured: true, ok: false, error: 'بيانات غير صالحة' }, { status: 400 })
    }
    const { updatedAt } = await writeState(data)
    return NextResponse.json({ configured: true, ok: true, updatedAt })
  } catch (error) {
    return NextResponse.json(
      { configured: true, ok: false, error: (error as Error).message },
      { status: 500 },
    )
  }
}
