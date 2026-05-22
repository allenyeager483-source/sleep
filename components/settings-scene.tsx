'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Bell, Clock, Volume2, Moon, X, ChevronUp, ChevronDown } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface SettingsSceneProps {
  targetSleepTime: string
  setTargetSleepTime: (time: string) => void
  nightAlertEnabled: boolean
  setNightAlertEnabled: (enabled: boolean) => void
}

// 生成小时列表 00-23
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
// 生成分钟列表 00-59
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))

interface TimePickerColumnProps {
  items: string[]
  selected: string
  onSelect: (value: string) => void
  label: string
  itemHeight?: number
}

function TimePickerColumn({ items, selected, onSelect, label, itemHeight = 44 }: TimePickerColumnProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedIndex = items.indexOf(selected)

  // 打开时自动滚动到选中项
  useEffect(() => {
    if (containerRef.current && selectedIndex >= 0) {
      const scrollTop = selectedIndex * itemHeight - itemHeight * 2
      containerRef.current.scrollTo({ top: Math.max(0, scrollTop), behavior: 'instant' as ScrollBehavior })
    }
  }, [selectedIndex, itemHeight])

  const handleScroll = () => {
    // 滚动吸附在 CSS 中处理
  }

  return (
    <div className="flex flex-col items-center">
      <span className="text-xs text-muted-foreground mb-2 font-medium">{label}</span>
      <div className="relative">
        {/* 选中指示器 - 中间高亮条 */}
        <div
          className="absolute left-0 right-0 z-10 pointer-events-none rounded-lg"
          style={{
            top: `${itemHeight * 2}px`,
            height: `${itemHeight}px`,
            background: 'linear-gradient(135deg, oklch(0.7 0.18 260 / 0.15), oklch(0.75 0.15 180 / 0.1))',
            borderTop: '1.5px solid oklch(0.7 0.18 260 / 0.4)',
            borderBottom: '1.5px solid oklch(0.7 0.18 260 / 0.4)',
          }}
        />

        {/* 渐变遮罩 - 顶部 */}
        <div
          className="absolute left-0 right-0 top-0 z-10 pointer-events-none"
          style={{
            height: `${itemHeight * 2}px`,
            background: 'linear-gradient(to bottom, oklch(0.14 0.02 260), transparent)',
          }}
        />

        {/* 渐变遮罩 - 底部 */}
        <div
          className="absolute left-0 right-0 bottom-0 z-10 pointer-events-none"
          style={{
            height: `${itemHeight * 2}px`,
            background: 'linear-gradient(to top, oklch(0.14 0.02 260), transparent)',
          }}
        />

        {/* 可滚动列表 */}
        <div
          ref={containerRef}
          className="overflow-y-auto scrollbar-hide"
          style={{
            height: `${itemHeight * 5}px`,
            scrollSnapType: 'y mandatory',
            msOverflowStyle: 'none',
            scrollbarWidth: 'none',
          }}
          onScroll={handleScroll}
        >
          {/* 顶部占位 */}
          <div style={{ height: `${itemHeight * 2}px` }} />
          {items.map((item) => {
            const isSelected = item === selected
            return (
              <button
                key={item}
                onClick={() => {
                  onSelect(item)
                  // 滚动到该 item 使其居中
                  const idx = items.indexOf(item)
                  if (containerRef.current) {
                    const scrollTop = idx * itemHeight - itemHeight * 2
                    containerRef.current.scrollTo({
                      top: Math.max(0, scrollTop),
                      behavior: 'smooth',
                    })
                  }
                }}
                className={`
                  w-full flex items-center justify-center transition-all duration-200
                  ${isSelected
                    ? 'text-primary font-bold text-2xl'
                    : 'text-muted-foreground/50 text-xl hover:text-muted-foreground/80'
                  }
                `}
                style={{
                  height: `${itemHeight}px`,
                  scrollSnapAlign: 'center',
                }}
              >
                {item}
              </button>
            )
          })}
          {/* 底部占位 */}
          <div style={{ height: `${itemHeight * 2}px` }} />
        </div>
      </div>
    </div>
  )
}

export function SettingsScene({
  targetSleepTime,
  setTargetSleepTime,
  nightAlertEnabled,
  setNightAlertEnabled,
}: SettingsSceneProps) {
  const [showNotification, setShowNotification] = useState(false)
  const [showTimePicker, setShowTimePicker] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const hasPlayedRef = useRef(false)

  // 时间选择器临时状态
  const [tempHour, setTempHour] = useState(() => targetSleepTime.split(':')[0] || '23')
  const [tempMinute, setTempMinute] = useState(() => targetSleepTime.split(':')[1] || '00')

  // 打开时间选择器时同步当前值
  const openTimePicker = () => {
    const [h, m] = targetSleepTime.split(':')
    setTempHour(h || '23')
    setTempMinute(m || '00')
    setShowTimePicker(true)
  }

  // 确认时间选择
  const confirmTime = () => {
    setTargetSleepTime(`${tempHour}:${tempMinute}`)
    setShowTimePicker(false)
  }

  // 快速设置时间
  const quickSetTime = (hour: number, minute: number) => {
    const h = String(hour).padStart(2, '0')
    const m = String(minute).padStart(2, '0')
    setTargetSleepTime(`${h}:${m}`)
  }

  // 检查是否是深夜时间（22:00 - 06:00）
  const isNightTime = useCallback(() => {
    const hour = new Date().getHours()
    return hour >= 22 || hour < 6
  }, [])

  // 播放温和的提示音
  const playNotificationSound = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      }
      
      const audioContext = audioContextRef.current
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime)
      gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.1)
      gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.8)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.8)
    } catch {
      console.log('Audio playback not supported')
    }
  }, [])

  // 页面激活时的深夜提醒逻辑
  useEffect(() => {
    if (!nightAlertEnabled) {
      hasPlayedRef.current = false
      return
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isNightTime() && !hasPlayedRef.current) {
        hasPlayedRef.current = true
        playNotificationSound()
        setShowNotification(true)
      }
    }

    if (isNightTime() && !hasPlayedRef.current) {
      hasPlayedRef.current = true
      setTimeout(() => {
        playNotificationSound()
        setShowNotification(true)
      }, 500)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [nightAlertEnabled, isNightTime, playNotificationSound])

  // 重置播放状态当关闭提醒时
  useEffect(() => {
    if (!nightAlertEnabled) {
      hasPlayedRef.current = false
    }
  }, [nightAlertEnabled])

  const closeNotification = () => {
    setShowNotification(false)
  }

  // 获取当前时间选择器的显示文本
  const timeDisplay = `${tempHour}:${tempMinute}`

  return (
    <div className="flex flex-col min-h-full px-6 py-6">
      {/* 深夜关怀通知卡片 */}
      {showNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm px-6">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Moon className="w-6 h-6 text-primary" />
              </div>
              <button 
                onClick={closeNotification}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">夜深了，该休息了</h3>
            <p className="text-sm text-muted-foreground mb-4">
              现在是深夜时间，长时间使用电子设备会影响你的睡眠质量。放下手机，好好休息吧！
            </p>
            <button
              onClick={closeNotification}
              className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors"
            >
              我知道了
            </button>
          </div>
        </div>
      )}

      {/* 标题 */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-foreground">提醒设置</h2>
        <p className="text-sm text-muted-foreground mt-1">自定义你的睡眠提醒</p>
      </div>

      {/* 设置列表 */}
      <div className="space-y-4">
        {/* 目标入睡时间 */}
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">目标入睡时间</p>
                <p className="text-xs text-muted-foreground">设定每天的睡觉目标</p>
              </div>
            </div>
            <button
              onClick={openTimePicker}
              className="bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm font-mono font-bold text-primary hover:bg-secondary/80 hover:border-primary/30 transition-all active:scale-95"
            >
              {targetSleepTime}
            </button>
          </div>

          {/* 快捷时间预设 */}
          <div className="mt-4 pt-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground mb-2">快捷选择</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '午睡 12:00', h: 12, m: 0 },
                { label: '午睡 13:00', h: 13, m: 0 },
                { label: '早睡 21:00', h: 21, m: 0 },
                { label: '早睡 22:00', h: 22, m: 0 },
                { label: '早睡 23:00', h: 23, m: 0 },
                { label: '夜班 06:00', h: 6, m: 0 },
                { label: '夜班 08:00', h: 8, m: 0 },
                { label: '自由设置', h: -1, m: -1 },
              ].map((preset) => {
                const isSelected = preset.h === -1
                  ? false
                  : targetSleepTime === `${String(preset.h).padStart(2, '0')}:${String(preset.m).padStart(2, '0')}`
                return (
                  <button
                    key={preset.label}
                    onClick={() => {
                      if (preset.h === -1) {
                        openTimePicker()
                      } else {
                        quickSetTime(preset.h, preset.m)
                      }
                    }}
                    className={`
                      px-3 py-1.5 rounded-full text-xs font-medium transition-all
                      ${isSelected
                        ? 'bg-primary/20 text-primary border border-primary/30'
                        : 'bg-secondary text-muted-foreground border border-border hover:border-primary/20 hover:text-foreground'
                      }
                    `}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 深夜开屏提示音 */}
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                <Volume2 className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">深夜开屏提示音</p>
                <p className="text-xs text-muted-foreground">22:00-06:00 打开时提醒</p>
              </div>
            </div>
            <Switch
              checked={nightAlertEnabled}
              onCheckedChange={setNightAlertEnabled}
            />
          </div>
        </div>

        {/* 提醒说明 */}
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">功能说明</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                开启深夜提示后，当你在 22:00 到次日 06:00 之间打开或切换到此页面时，
                会播放一段温和的提示音并显示关怀提醒，帮助你意识到该休息了。
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 底部装饰 */}
      <div className="mt-auto pt-8 text-center">
        <p className="text-xs text-muted-foreground">
          早睡精灵 · 守护你的每一个夜晚
        </p>
      </div>

      {/* 时间选择器弹窗 */}
      <Dialog open={showTimePicker} onOpenChange={setShowTimePicker}>
        <DialogContent className="sm:max-w-[380px] bg-card border-border p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/50">
            <DialogTitle className="text-center text-foreground">选择目标入睡时间</DialogTitle>
          </DialogHeader>

          {/* 时间选择区域 */}
          <div className="px-6 py-6">
            {/* 当前选中时间预览 */}
            <div className="text-center mb-5">
              <div className="inline-flex items-center gap-2 bg-secondary/50 rounded-2xl px-6 py-3">
                <Moon className="w-5 h-5 text-primary" />
                <span className="text-3xl font-mono font-bold text-primary tracking-wider">
                  {timeDisplay}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                24小时制 · 支持全天任意时间
              </p>
            </div>

            {/* 滚动选择列 */}
            <div className="flex justify-center gap-6 mb-6">
              <TimePickerColumn
                items={HOURS}
                selected={tempHour}
                onSelect={setTempHour}
                label="小时"
              />
              {/* 冒号分隔符 */}
              <div className="flex items-center mt-6">
                <span className="text-3xl font-bold text-primary/60">:</span>
              </div>
              <TimePickerColumn
                items={MINUTES}
                selected={tempMinute}
                onSelect={setTempMinute}
                label="分钟"
              />
            </div>

            {/* 快捷调整按钮 */}
            <div className="flex justify-center gap-3 mb-6">
              <button
                onClick={() => {
                  const idx = HOURS.indexOf(tempHour)
                  const newIdx = (idx - 1 + 24) % 24
                  setTempHour(HOURS[newIdx])
                }}
                className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  const idx = HOURS.indexOf(tempHour)
                  const newIdx = (idx + 1) % 24
                  setTempHour(HOURS[newIdx])
                }}
                className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <span className="text-sm text-muted-foreground self-center mx-2">小时</span>

              <button
                onClick={() => {
                  const idx = MINUTES.indexOf(tempMinute)
                  const newIdx = (idx - 1 + 60) % 60
                  setTempMinute(MINUTES[newIdx])
                }}
                className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  const idx = MINUTES.indexOf(tempMinute)
                  const newIdx = (idx + 1) % 60
                  setTempMinute(MINUTES[newIdx])
                }}
                className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <span className="text-sm text-muted-foreground self-center mx-2">分钟</span>
            </div>

            {/* 底部按钮 */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowTimePicker(false)}
                className="flex-1"
              >
                取消
              </Button>
              <Button
                onClick={confirmTime}
                className="flex-1"
              >
                确认
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
