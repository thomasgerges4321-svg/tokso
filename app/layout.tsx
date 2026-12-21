import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Amiri, Cairo } from 'next/font/google'
import { PlatformProvider } from '@/context/PlatformContext'
import { Toaster } from '@/components/royal/toaster'
import { PwaRegister } from '@/components/royal/pwa-register'
import './globals.css'

const amiri = Amiri({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-amiri' })
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo' })

export const metadata: Metadata = {
  title: {
    default: 'الأكاديمية الملكية | منصة التعليم الفاخرة',
    template: '%s | الأكاديمية الملكية',
  },
  description:
    'منصة تعليمية ملكية متكاملة: بطاقات QR للطلاب، حضور ذكي، درجات وواجبات، بوابة أولياء الأمور، ومدفوعات شهرية.',
  applicationName: 'الأكاديمية الملكية',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'الأكاديمية الملكية',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    // أيقونة التاب تُضاف تلقائياً من app/icon.png (Convention) — إزالة أيقونات Vercel القديمة
    apple: [{ url: '/apple-icon.png', type: 'image/png' }],
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#C5A059' },
    { media: '(prefers-color-scheme: dark)', color: '#060B1A' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${cairo.variable} bg-background`}>
      <body className="font-sans antialiased">
        <PlatformProvider>
          {children}
          <Toaster />
        </PlatformProvider>
        <PwaRegister />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
