'use client'

import { useEffect, useState } from 'react'
import { Sparkles, Star, Trophy } from 'lucide-react'
import { useGameStore } from '@/lib/game-store'

function randomSparkles(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    size: 8 + Math.random() * 16,
    duration: 1.5 + Math.random() * 1.5,
  }))
}

export function LevelUpOverlay() {
  const pendingLevelUp = useGameStore(s => s.pendingLevelUp)
  const level = useGameStore(s => s.level)
  const dismissLevelUp = useGameStore(s => s.dismissLevelUp)

  const [visible, setVisible] = useState(false)
  const [show, setShow] = useState(false)
  const [sparkles] = useState(() => randomSparkles(30))

  useEffect(() => {
    if (pendingLevelUp) {
      setVisible(true)
      setTimeout(() => setShow(true), 100)

      const timer = setTimeout(() => {
        setShow(false)
        setTimeout(() => {
          setVisible(false)
          dismissLevelUp()
        }, 500)
      }, 2500)

      return () => clearTimeout(timer)
    }
  }, [pendingLevelUp, dismissLevelUp])

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* 背景 */}
      <div
        className={`
          absolute inset-0 transition-opacity duration-500
          ${show ? 'opacity-100' : 'opacity-0'}
        `}
        style={{
          background: 'linear-gradient(135deg, var(--primary), var(--accent), var(--primary))',
          backgroundSize: '400% 400%',
        }}
      />

      {/* 星星粒子 */}
      {show && sparkles.map(s => (
        <div
          key={s.id}
          className="absolute text-primary-foreground animate-level-up-sparkle"
          style={{
            left: `${s.left}%`,
            bottom: '40%',
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
            fontSize: s.size,
          }}
        >
          ⭐
        </div>
      ))}

      {/* 升级内容 */}
      <div className={`
        relative z-10 text-center transition-all duration-500
        ${show ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}
      `}>
        <div className="animate-level-up-scale">
          <Trophy className="w-20 h-20 mx-auto text-primary-foreground animate-level-up-glow mb-4" />
        </div>

        <h2 className="text-4xl font-bold text-primary-foreground animate-level-up-scale mb-2">
          LEVEL UP!
        </h2>

        <div className="animate-level-up-scale" style={{ animationDelay: '0.2s' }}>
          <div className="inline-flex items-center gap-3 bg-white/20 backdrop-blur-xl rounded-2xl px-6 py-3">
            <Star className="w-5 h-5 text-primary-foreground fill-primary-foreground" />
            <span className="text-3xl font-bold text-primary-foreground font-mono">
              Lv.{level}
            </span>
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
        </div>

        {level >= 100 && (
          <p className="text-primary-foreground/80 mt-3 text-sm animate-level-up-scale" style={{ animationDelay: '0.4s' }}>
            🎉 恭喜满级！你是早睡之神！
          </p>
        )}
      </div>
    </div>
  )
}
