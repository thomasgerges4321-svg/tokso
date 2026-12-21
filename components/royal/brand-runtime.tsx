'use client'

import { useEffect } from 'react'
import { usePlatform } from '@/context/PlatformContext'

/**
 * مكوّن تشغيل بلا واجهة: يطبّق هوية المنصة (عنوان التبويب، الأيقونة، ألوان الثيم)
 * على المستند الحقيقي أثناء التشغيل، اعتماداً على إعدادات المنصة.
 */
export function BrandRuntime() {
  const { data } = usePlatform()
  const { browserTitle, platformName, faviconUrl, themeGold, themeNavy } = data.settings

  useEffect(() => {
    document.title = browserTitle?.trim() || platformName

    const iconUrl = faviconUrl?.trim()
    if (iconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.href = iconUrl
    }

    const root = document.documentElement
    if (themeGold) root.style.setProperty('--gold', themeGold)
    else root.style.removeProperty('--gold')
    if (themeNavy) root.style.setProperty('--navy', themeNavy)
    else root.style.removeProperty('--navy')
  }, [browserTitle, platformName, faviconUrl, themeGold, themeNavy])

  return null
}
