'use client'

import { useEffect, useState } from 'react'
import { useGameStore, SKINS } from '@/lib/game-store'

interface SleepSpriteProps {
  isSleeping: boolean
}

export function SleepSprite({ isSleeping }: SleepSpriteProps) {
  const activeSkin = useGameStore(s => s.activeSkin)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [prevIsSleeping, setPrevIsSleeping] = useState(isSleeping)

  // 检测状态切换，触发过渡
  useEffect(() => {
    if (prevIsSleeping !== isSleeping) {
      setImageLoaded(false)
      setPrevIsSleeping(isSleeping)
    }
  }, [isSleeping, prevIsSleeping])

  const skin = SKINS[activeSkin]

  // 根据状态选择图片
  const imageSrc = isSleeping ? '/elf_asleep.png?v=2' : '/elf_awake.png?v=2'

  return (
    <div className="relative flex flex-col items-center">
      {/* 精灵容器 */}
      <div className="relative transition-all duration-1000">
        {/* 背景光晕 - 根据皮肤变色 */}
        <div
          className={`
            absolute inset-0 rounded-full blur-2xl transition-all duration-1000
            ${isSleeping ? 'scale-150 opacity-40' : 'scale-125 opacity-60'}
          `}
          style={{
            background: `radial-gradient(circle, ${skin.color}44, transparent 70%)`,
          }}
        />

        {/* 主图片 - 底部渐变遮罩融图 */}
        <div
          className={`
            relative z-10 transition-all duration-700 ease-out overflow-hidden rounded-b-[40%]
            ${isSleeping ? 'scale-95' : 'scale-100'}
            ${imageLoaded ? 'opacity-100' : 'opacity-0'}
          `}
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)',
            maskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)',
          }}
        >
          <img
            src={imageSrc}
            alt={isSleeping ? '小精灵睡觉中' : '小精灵醒着'}
            className={`
              w-40 h-40 object-cover drop-shadow-2xl transition-all duration-1000
              ${isSleeping ? 'animate-breathe brightness-90 saturate-75' : 'animate-float'}
            `}
            style={{
              objectPosition: 'center 30%',
              filter: `drop-shadow(0 0 24px ${skin.color}44)`,
            }}
            onLoad={() => setImageLoaded(true)}
            onError={(e) => {
              const target = e.currentTarget
              target.style.display = 'none'
              const placeholder = target.nextElementSibling as HTMLElement | null
              if (placeholder) placeholder.style.display = 'flex'
            }}
          />
          {/* 图片加载失败时的占位符 */}
          <div className="w-40 h-40 rounded-full bg-secondary/50 border-2 border-dashed border-border flex items-center justify-center text-muted-foreground text-xs text-center px-2" style={{ display: 'none' }}>
            {isSleeping ? '把 elf_asleep.png\n放入 public/' : '把 elf_awake.png\n放入 public/'}
          </div>
        </div>

        {/* 睡眠时的 Zzz 漂浮 */}
        {isSleeping && (
          <div className="absolute -top-6 -right-2 z-20">
            <span className="block text-primary/40 text-sm animate-zzz-1 font-bold">z</span>
            <span className="block text-primary/60 text-base animate-zzz-2 font-bold -mt-1 ml-2">z</span>
            <span className="block text-primary/80 text-lg animate-zzz-3 font-bold -mt-1 ml-4">Z</span>
          </div>
        )}

        {/* 装饰光环 - 皮肤色 */}
        <div
          className={`
            absolute -inset-3 rounded-full z-0 transition-all duration-1000
            ${isSleeping ? 'opacity-20 animate-breathing-ring' : 'opacity-10'}
          `}
          style={{
            border: `2px solid ${skin.color}44`,
          }}
        />
      </div>

      {/* 状态文字 */}
      <p className={`
        mt-4 text-sm transition-all duration-500
        ${isSleeping ? 'text-muted-foreground/60' : 'text-muted-foreground'}
      `}>
        {isSleeping ? '正在陪你入眠...' : '等待你入睡哦~'}
      </p>
    </div>
  )
}
