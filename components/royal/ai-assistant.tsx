'use client'

import { useEffect, useRef, useState } from 'react'
import { Bot, Lightbulb, Send, Sparkles } from 'lucide-react'
import { usePlatform } from '@/context/PlatformContext'
import { attendancePct, gradesAverage, uid } from '@/lib/platform'
import { Card, FadeUp, RButton, RInput, SectionHeading } from '@/components/royal/ui'

interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
}

function isMathExpression(text: string) {
  return /^[0-9+\-*/().\s]+$/.test(text) && /\d/.test(text) && /[+\-*/]/.test(text)
}

function safeEval(expr: string): number | null {
  if (!isMathExpression(expr)) return null
  const s = expr.replace(/\s+/g, '')
  let i = 0

  function parseExpr(): number {
    let v = parseTerm()
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++]
      const r = parseTerm()
      v = op === '+' ? v + r : v - r
    }
    return v
  }
  function parseTerm(): number {
    let v = parseFactor()
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++]
      const r = parseFactor()
      v = op === '*' ? v * r : v / r
    }
    return v
  }
  function parseFactor(): number {
    if (s[i] === '(') {
      i++
      const v = parseExpr()
      if (s[i] === ')') i++
      return v
    }
    let num = ''
    while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++]
    return num ? Number(num) : NaN
  }

  try {
    const result = parseExpr()
    if (i !== s.length || !Number.isFinite(result)) return null
    return result
  } catch {
    return null
  }
}

export function AiAssistant({ studentId }: { studentId: string }) {
  const { data } = usePlatform()
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: uid('msg'),
      role: 'bot',
      text: 'أهلاً بك! أنا مساعدك الدراسي. اسألني عن أضعف دروسك، حضورك، أو معدلك، أو اكتب عملية حسابية لأحلها لك.',
    },
  ])
  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const buildReply = (text: string): string => {
    if (/أضعف|ضعف|ضعيف|ضعيفة/.test(text)) {
      const grades = data.grades.filter((g) => g.studentId === studentId)
      if (grades.length === 0) return 'لا توجد درجات مسجّلة بعد. ابدأ بحل الواجبات وستظهر لك نقاط قوتك وضعفك.'
      const worst = [...grades].sort((a, b) => a.score / a.maxScore - b.score / b.maxScore)[0]
      const pct = Math.round((worst.score / worst.maxScore) * 100)
      return `أضعف نقطة لديك حالياً في «${worst.title}» بنسبة ${pct}٪. أنصحك بمراجعة الدرس ومشاهدة الفيديو ثم حل أسئلة سريعة عليه خطوة بخطوة.`
    }
    if (/حضور|غياب|غبت/.test(text)) {
      const pct = attendancePct(data, studentId)
      return `نسبة حضورك الحالية ${pct}٪. ${pct < 70 ? 'حاول الالتزام بالحصص القادمة لتحسينها — كل حصة تُحدث فرقاً.' : 'ممتاز، واصل هذا الالتزام!'}`
    }
    if (/درج|معدل|متوسط|نتيج/.test(text)) {
      const avg = gradesAverage(data, studentId)
      if (avg == null) return 'لا توجد درجات محسوبة بعد، تحقق من إحدى الدرجات أولاً.'
      return `متوسط درجاتك ${avg}٪. ${avg >= 85 ? 'أداء رائع، استمر!' : avg >= 60 ? 'أداء جيد، ويمكن تحسينه بمزيد من المراجعة.' : 'لا تقلق، ركّز على الدروس الأساسية وسيرتفع معدلك.'}`
    }
    const math = safeEval(text)
    if (math != null) return `الناتج = ${math.toLocaleString('ar-EG')}`
    return 'نصيحة للدراسة: قسّم وقتك إلى جلسات قصيرة (٢٥ دقيقة تركيز + ٥ راحة)، راجع درساً واحداً بعمق ثم حل أسئلته، ونوّع بين القراءة والتلخيص وحل المسائل. لن أعطيك حل امتحان نهائي، لكنني أرشدك للخطوات الصحيحة.'
  }

  const send = () => {
    const text = input.trim()
    if (!text) return
    const userMsg: ChatMessage = { id: uid('msg'), role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    const reply: ChatMessage = { id: uid('msg'), role: 'bot', text: buildReply(text) }
    setMessages((prev) => [...prev, reply])
  }

  const suggestions = ['ما أضعف دروسي؟', 'ما نسبة حضوري؟', 'ما معدلي؟', '12 * (3 + 4)']

  return (
    <FadeUp className="flex flex-col gap-5">
      <SectionHeading title="المساعد الذكي" subtitle="مساعد محلي بلا إنترنت — إرشادات ونتائج فورية" />

      <Card className="flex h-[520px] flex-col p-0">
        <div className="flex items-center gap-2 border-b border-border bg-navy px-4 py-3">
          <Bot className="size-5 text-gold" />
          <span className="font-serif text-lg font-bold text-gold">مساعد الأكاديمية</span>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user' ? 'bg-navy text-ivory' : 'border border-gold/30 bg-ivory text-navy'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setInput(s)}
              className="rounded-full border border-gold/40 bg-gold/5 px-3 py-1 text-xs font-semibold text-navy transition hover:bg-gold/15"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 border-t border-border p-4">
          <RInput
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="اكتب سؤالك أو عملية حسابية..."
          />
          <RButton variant="gold" size="icon" onClick={send} aria-label="إرسال">
            <Send />
          </RButton>
        </div>
      </Card>

      <Card className="flex items-center gap-3 border-gold/40 bg-gold/5 p-4 text-sm text-navy">
        <Lightbulb className="size-5 shrink-0 text-gold" />
        <p className="flex items-center gap-1.5">
          <Sparkles className="size-4 text-gold" /> تذكّر: المساعد يعطيك خطوات وإرشادات فقط، ولا يكشف إجابات الامتحانات النهائية.
        </p>
      </Card>
    </FadeUp>
  )
}
