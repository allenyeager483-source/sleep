'use client'

import { Moon, BarChart3, Settings } from 'lucide-react'

type SceneType = 'home' | 'records' | 'settings'

interface BottomNavProps {
  activeScene: SceneType
  setActiveScene: (scene: SceneType) => void
}

const navItems: { id: SceneType; icon: typeof Moon; label: string }[] = [
  { id: 'home', icon: Moon, label: '催睡' },
  { id: 'records', icon: BarChart3, label: '记录' },
  { id: 'settings', icon: Settings, label: '设置' },
]

export function BottomNav({ activeScene, setActiveScene }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto">
        {navItems.map(({ id, icon: Icon, label }) => {
          const isActive = activeScene === id
          
          return (
            <button
              key={id}
              onClick={() => setActiveScene(id)}
              className={`
                flex flex-col items-center justify-center gap-1 px-6 py-2
                transition-all duration-300 ease-out
                ${isActive 
                  ? 'text-primary scale-110' 
                  : 'text-muted-foreground hover:text-foreground'
                }
              `}
            >
              <div className={`
                relative p-2 rounded-xl transition-all duration-300
                ${isActive ? 'bg-primary/20' : 'bg-transparent'}
              `}>
                <Icon className={`w-5 h-5 transition-all duration-300 ${isActive ? 'stroke-[2.5]' : ''}`} />
                {isActive && (
                  <div className="absolute inset-0 rounded-xl bg-primary/10 animate-pulse" />
                )}
              </div>
              <span className={`text-xs font-medium transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                {label}
              </span>
            </button>
          )
        })}
      </div>
      {/* 底部安全区域 */}
      <div className="h-safe-area-inset-bottom bg-card" />
    </nav>
  )
}
