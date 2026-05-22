'use client'

import { useEffect } from 'react'
import { useGameStore, SKINS, type SkinId } from '@/lib/game-store'

export function SkinProvider({ children }: { children: React.ReactNode }) {
  const activeSkin = useGameStore(s => s.activeSkin)

  useEffect(() => {
    const skin = SKINS[activeSkin]
    if (!skin) return

    const root = document.documentElement

    // 应用皮肤主题色
    root.style.setProperty('--primary', skin.cssPrimary)
    root.style.setProperty('--accent', skin.cssAccent)
    root.style.setProperty('--ring', skin.cssPrimary)
    root.style.setProperty('--chart-1', skin.cssPrimary)
    root.style.setProperty('--chart-2', skin.cssAccent)
    root.style.setProperty('--sidebar-primary', skin.cssPrimary)
    root.style.setProperty('--sleep-glow', skin.cssPrimary)

    // 存储皮肤标识
    root.setAttribute('data-skin', activeSkin)

    return () => {
      // 清理
    }
  }, [activeSkin])

  return <>{children}</>
}
