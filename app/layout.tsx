import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Amiri, Cairo } from 'next/font/google'
import { PlatformProvider } from '@/context/PlatformContext'
import { Toaster } from '@/components/royal/toaster'
import './globals.css'

const amiri = Amiri({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-amiri' })
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo' })

export const metadata: Metadata = {
  title: 'الأكاديمية الملكية | منصة التعليم الفاخرة',
  description:
    'منصة تعليمية ملكية متكاملة: بطاقات QR للطلاب، حضور ذكي، درجات وواجبات، بوابة أولياء الأمور، ومدفوعات شهرية.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#0B132B',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${cairo.variable} bg-background`}>
      <body className="font-sans antialiased">
        <PlatformProvider>
          {children}
          <Toaster />
        </PlatformProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
