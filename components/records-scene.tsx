'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Award, Calendar, TrendingUp, Clock, Timer, Droplets, Wifi, Phone, Moon, Eye } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts'
import { useSleepStore, formatMinutesToReadable } from '@/lib/sleep-store'
import { useGameStore, type GameTask } from '@/lib/game-store'
import { Button } from '@/components/ui/button'
import { OnboardingSurvey } from './onboarding-survey'
import { useUserProfileStore } from '@/lib/user-profile-store'

// ========== 任务互动类型 ==========
type InteractionType = 'longpress' | 'countdown' | 'visibility' | 'blackscreen'

interface TaskInteraction {
  type: InteractionType
  duration: number // seconds
  label: string
}

// 根据任务 ID 映射互动类型
function getInteraction(task: GameTask): TaskInteraction | null {
  const id = task.id
  // 喝水类 → 长按 5 秒
  if (id.includes('b_r3') || id.includes('_i3') || task.text.includes('温水')) {
    return { type: 'longpress', duration: 5, label: '长按水杯倒水' }
  }
  // 拉伸/冥想类 → 30 秒倒计时
  if (id.includes('b_r2') || id.includes('_w3') || id.includes('_i1') || task.text.includes('拉伸') || task.text.includes('冥想') || task.text.includes('呼吸') || task.text.includes('呼吸法')) {
    return { type: 'countdown', duration: 30, label: '跟随呼吸圈完成' }
  }
  // 物理断网 → 切屏监听
  if (id.includes('rnd_1') || task.text.includes('Wi-Fi') || task.text.includes('断网')) {
    return { type: 'visibility', duration: 5, label: '切出页面关闭网络' }
  }
  // 黑暗对话 → 全黑 10 秒
  if (id.includes('rnd_3') || task.text.includes('夜空') || task.text.includes('关灯')) {
    return { type: 'blackscreen', duration: 10, label: '关灯看夜空' }
  }
  // 默认常规任务 → 15 秒倒计时
  return { type: 'countdown', duration: 15, label: '认真完成中...' }
}

// ========== 金币音效 ==========
function playCoinSound() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.08)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  } catch { /* noop */ }
}

// ========== 组件 ==========
export function RecordsScene() {
  const { getWeekRecords, getSuccessDays, getAverageSleep } = useSleepStore()
  const todayTasks = useGameStore(s => s.todayTasks)
  const completeTask = useGameStore(s => s.completeTask)

  const [tab, setTab] = useState<'sleep' | 'tasks'>('sleep')
  const [interaction, setInteraction] = useState<{ taskId: string; info: TaskInteraction } | null>(null)
  const [countdownTick, setCountdownTick] = useState(0)
  const [longPressProgress, setLongPressProgress] = useState(0)
  const [blackScreen, setBlackScreen] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const onboardingComplete = useUserProfileStore(s => s.onboardingComplete)
  const completeOnboarding = useUserProfileStore(s => s.completeOnboarding)

  const longPressTimer = useRef<NodeJS.Timeout | null>(null)
  const longPressInterval = useRef<NodeJS.Timeout | null>(null)
  const countdownTimer = useRef<NodeJS.Timeout | null>(null)
  const visibilityTimer = useRef<NodeJS.Timeout | null>(null)

  // ========== 互动流程 ==========
  const startInteraction = (taskId: string) => {
    const task = todayTasks.find(t => t.id === taskId)
    if (!task || task.completed) return
    const info = getInteraction(task)
    if (!info) {
      completeTask(taskId)
      playCoinSound()
      return
    }
    setInteraction({ taskId, info })
    setCountdownTick(info.duration)
    setLongPressProgress(0)

    if (info.type === 'longpress') {
      setLongPressProgress(0)
    }
    if (info.type === 'visibility') {
      listenVisibility(taskId)
    }
    if (info.type === 'blackscreen') {
      startBlackScreen(taskId)
    }
  }

  const cancelInteraction = () => {
    setInteraction(null)
    setLongPressProgress(0)
    setBlackScreen(false)
    if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null }
    if (longPressInterval.current) { clearInterval(longPressInterval.current); longPressInterval.current = null }
    if (countdownTimer.current) { clearInterval(countdownTimer.current); countdownTimer.current = null }
    if (visibilityTimer.current) { clearTimeout(visibilityTimer.current); visibilityTimer.current = null }
    document.removeEventListener('visibilitychange', onVisibilityBack)
  }

  // === 长按倒水 ===
  const handleLongPressStart = useCallback(() => {
    if (!interaction || interaction.info.type !== 'longpress') return
    let progress = 0
    const step = 100 / (interaction.info.duration * 10) // 每 100ms 更新
    longPressInterval.current = setInterval(() => {
      progress += step
      setLongPressProgress(Math.min(progress, 100))
      if (progress >= 100) {
        if (longPressInterval.current) clearInterval(longPressInterval.current)
        finishInteraction()
      }
    }, 100)
  }, [interaction])

  const handleLongPressEnd = useCallback(() => {
    if (longPressInterval.current) {
      clearInterval(longPressInterval.current)
      longPressInterval.current = null
    }
    setLongPressProgress(0)
  }, [])

  // === 倒计时任务 ===
  useEffect(() => {
    if (!interaction || interaction.info.type !== 'countdown') return
    if (countdownTick <= 0) {
      finishInteraction()
      return
    }
    countdownTimer.current = setTimeout(() => setCountdownTick(t => t - 1), 1000)
    return () => { if (countdownTimer.current) clearTimeout(countdownTimer.current) }
  }, [interaction, countdownTick])

  // === 切屏监听 ===
  const [visibilityWatching, setVisibilityWatching] = useState(false)
  const [visibilityLeft, setVisibilityLeft] = useState(false)
  const leftAt = useRef(0)

  const onVisibilityBack = useCallback(() => {
    if (document.visibilityState === 'visible' && visibilityLeft) {
      const elapsed = (Date.now() - leftAt.current) / 1000
      if (elapsed >= (interaction?.info.duration || 5)) {
        if (visibilityTimer.current) clearTimeout(visibilityTimer.current)
        setVisibilityWatching(false)
        setVisibilityLeft(false)
        finishInteraction()
      }
    }
  }, [visibilityLeft, interaction])

  const listenVisibility = (taskId: string) => {
    setVisibilityWatching(true)
    setVisibilityLeft(false)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        setVisibilityLeft(true)
        leftAt.current = Date.now()
      } else if (document.visibilityState === 'visible') {
        onVisibilityBack()
      }
    })
  }

  // === 黑屏任务 ===
  const startBlackScreen = (taskId: string) => {
    setBlackScreen(true)
    setTimeout(() => {
      setBlackScreen(false)
      finishInteraction()
    }, (interaction?.info.duration || 10) * 1000)
  }

  // === 完成 ===
  const finishInteraction = useCallback(() => {
    if (!interaction) return
    completeTask(interaction.taskId)
    playCoinSound()
    cancelInteraction()
    document.removeEventListener('visibilitychange', onVisibilityBack)
  }, [interaction, completeTask])

  // ========== 睡眠记录数据 ==========
  const weekRecords = getWeekRecords()
  const successDays = getSuccessDays()
  const avgSleep = getAverageSleep()

  const today = new Date().getDay()
  const todayIndex = today === 0 ? 6 : today - 1

  const weekDayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const weekDayShort = ['一', '二', '三', '四', '五', '六', '日']

  const chartData = weekRecords.map((record, index) => ({
    day: weekDayNames[index],
    hours: Number((record.totalMinutes / 60).toFixed(1)),
    minutes: record.totalMinutes,
    sessions: record.sessions?.length || 0,
    success: record.success,
  }))

  const totalWeekMinutes = weekRecords.reduce((acc, r) => acc + r.totalMinutes, 0)

  // ========== 渲染 ==========
  return (
    <div className="flex flex-col min-h-full px-6 py-6 relative">
      {/* 全黑屏幕覆盖 */}
      {blackScreen && (
        <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center">
          <div className="text-center text-white/60 animate-fade-in">
            <Eye className="w-16 h-16 mx-auto mb-4 opacity-40" />
            <p className="text-2xl font-light mb-2">🌃 关灯看夜空</p>
            <p className="text-sm opacity-50">对自己说一声：辛苦了</p>
            <div className="mt-6 flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse" />
              <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse" style={{ animationDelay: '0.2s' }} />
              <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse" style={{ animationDelay: '0.4s' }} />
            </div>
          </div>
        </div>
      )}

      {/* 互动浮层 */}
      {interaction && !blackScreen && (
        <div className="fixed inset-0 z-[150] bg-background/95 backdrop-blur-md flex items-center justify-center">
          <div className="text-center px-6 max-w-sm w-full">

            {/* 长按倒水 */}
            {interaction.info.type === 'longpress' && (
              <div className="flex flex-col items-center gap-4">
                <div className="relative w-28 h-28">
                  <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                  <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor"
                      strokeWidth="6" className="text-primary"
                      strokeDasharray={`${longPressProgress * 2.76} 276`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <Droplets className="absolute inset-0 m-auto w-10 h-10 text-primary/80" />
                </div>
                <p className="text-foreground font-medium text-lg">{interaction.info.label}</p>
                <p className="text-muted-foreground text-sm">按住按钮不放，模拟倒水 {interaction.info.duration} 秒</p>
                <button
                  onMouseDown={handleLongPressStart}
                  onMouseUp={handleLongPressEnd}
                  onMouseLeave={handleLongPressEnd}
                  onTouchStart={handleLongPressStart}
                  onTouchEnd={handleLongPressEnd}
                  className={`
                    w-48 h-14 rounded-2xl text-lg font-bold transition-all active:scale-95 select-none
                    ${longPressProgress >= 100
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-primary/80 text-primary-foreground'
                    }
                  `}
                  style={{
                    background: longPressProgress >= 100 ? undefined
                      : `linear-gradient(to right, var(--primary) ${longPressProgress}%, oklch(0.25 0.03 260) ${longPressProgress}%)`,
                  }}
                >
                  按住倒水 🫗
                </button>
                <Button variant="ghost" onClick={cancelInteraction} className="text-muted-foreground">取消</Button>
              </div>
            )}

            {/* 倒计时 */}
            {interaction.info.type === 'countdown' && (
              <div className="flex flex-col items-center gap-4">
                {/* 呼吸圈 */}
                <div className="relative w-32 h-32">
                  <div className="absolute inset-0 rounded-full border-4 border-primary/10" />
                  <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"
                    style={{ animationDuration: '3s' }}
                  />
                  <div className="absolute inset-2 rounded-full bg-primary/10 animate-breathing-glow" />
                  <span className="absolute inset-0 flex items-center justify-center text-4xl font-mono font-bold text-primary">
                    {countdownTick}
                  </span>
                </div>
                <p className="text-foreground font-medium text-lg">{interaction.info.label}</p>
                <p className="text-muted-foreground text-sm">{countdownTick} 秒后自动完成</p>
                <Button variant="ghost" onClick={cancelInteraction} className="text-muted-foreground">取消</Button>
              </div>
            )}

            {/* 切屏等待 */}
            {interaction.info.type === 'visibility' && (
              <div className="flex flex-col items-center gap-4">
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
                  <Wifi className="w-10 h-10 text-primary" />
                </div>
                <p className="text-foreground font-medium text-lg">物理断网</p>
                <p className="text-muted-foreground text-sm text-center">
                  请切出页面，关闭手机 Wi-Fi 或数据网络<br />
                  <span className="text-primary/70 text-xs">离开超过 {interaction.info.duration} 秒后返回即可完成</span>
                </p>
                {visibilityWatching && (
                  <div className="flex items-center gap-2 text-xs text-accent">
                    <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                    正在等待你离开...
                  </div>
                )}
                {visibilityLeft && (
                  <div className="flex items-center gap-2 text-xs text-primary">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    快回来！
                  </div>
                )}
                <Button variant="ghost" onClick={cancelInteraction} className="text-muted-foreground">取消</Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========== 标签切换 ========== */}
      <div className="flex mb-6 bg-secondary/50 rounded-xl p-1 gap-1">
        <button
          onClick={() => setTab('sleep')}
          className={`
            flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
            ${tab === 'sleep' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}
          `}
        >
          📊 睡眠记录
        </button>
        <button
          onClick={() => setTab('tasks')}
          className={`
            flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
            ${tab === 'tasks' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}
          `}
        >
          📋 每日任务
        </button>
      </div>

      {/* ========== 睡眠记录面板 ========== */}
      {tab === 'sleep' && (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Award className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">本周早睡</span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {successDays}<span className="text-sm font-normal text-muted-foreground">/7 天</span>
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span className="text-xs text-muted-foreground">平均睡眠</span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {avgSleep}<span className="text-sm font-normal text-muted-foreground"> 小时</span>
              </p>
            </div>
          </div>

          {totalWeekMinutes > 0 && (
            <div className="bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 rounded-xl p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  <span className="text-sm text-muted-foreground">本周累计睡眠</span>
                </div>
                <p className="text-lg font-bold text-primary">{formatMinutesToReadable(totalWeekMinutes)}</p>
              </div>
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-4 mb-6">
            <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" /> 本周早睡打卡
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {weekDayShort.map((day, index) => {
                const record = weekRecords[index]
                const isSuccess = record?.success
                const isToday = index === todayIndex
                const hasMin = record?.totalMinutes > 0
                return (
                  <div key={day} className="flex flex-col items-center gap-2">
                    <span className={`text-xs ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>{day}</span>
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center relative transition-all
                      ${isSuccess ? 'bg-primary/20 border-2 border-primary shadow-lg shadow-primary/20' : 'bg-secondary border-2 border-border'}
                      ${isToday ? 'ring-2 ring-primary/50 ring-offset-2 ring-offset-background' : ''}
                    `}>
                      {isSuccess ? <Award className="w-5 h-5 text-primary" /> : <span className="w-2 h-2 rounded-full bg-muted-foreground/30" />}
                    </div>
                    {hasMin && <span className="text-[10px] text-muted-foreground/70">{record.totalMinutes < 60 ? `${record.totalMinutes}分` : `${(record.totalMinutes / 60).toFixed(1)}时`}</span>}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-4 flex-1 min-h-[250px]">
            <h3 className="text-sm font-medium text-foreground mb-4">本周睡眠时长</h3>
            {successDays > 0 ? (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barCategoryGap="20%">
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'oklch(0.65 0.02 260)', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'oklch(0.65 0.02 260)', fontSize: 12 }} domain={[0, 'auto']} />
                    <Tooltip cursor={{ fill: 'oklch(0.25 0.03 260)' }}
                      contentStyle={{ backgroundColor: 'oklch(0.16 0.025 260)', border: '1px solid oklch(0.25 0.03 260)', borderRadius: '8px', color: 'oklch(0.95 0.01 260)' }}
                      labelStyle={{ color: 'oklch(0.65 0.02 260)' }}
                      formatter={(value: number, _name: string, props: { payload: { minutes: number; sessions: number } }) => {
                        const { minutes, sessions } = props.payload
                        if (minutes === 0) return ['未记录', '睡眠时长']
                        return [`${formatMinutesToReadable(minutes)}${sessions > 1 ? ` (${sessions}次)` : ''}`, '睡眠时长']
                      }}
                    />
                    <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.success ? 'oklch(0.7 0.18 260)' : 'oklch(0.3 0.05 260)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-muted-foreground/60">
                <Calendar className="w-12 h-12 mb-3 opacity-30" />
                <p className="text-sm">暂无睡眠记录</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* ========== 每日任务面板 ========== */}
      {tab === 'tasks' && (
        <div className="space-y-3">
          {todayTasks.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">暂无任务</p>
              <p className="text-xs mt-1">完成作息测试后解锁每日任务</p>
              <button
                onClick={() => setShowOnboarding(true)}
                className="mt-5 px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-95 transition-all"
              >
                立即开启作息测试（解锁每日任务）
              </button>
            </div>
          )}
          {todayTasks.map((task) => {
            const info = getInteraction(task)
            return (
              <button
                key={task.id}
                onClick={() => startInteraction(task.id)}
                disabled={task.completed}
                className={`
                  w-full flex items-center gap-3 p-4 rounded-2xl transition-all duration-300
                  ${task.completed
                    ? 'bg-primary/5 border border-primary/20 cursor-default opacity-70'
                    : 'bg-card border border-border hover:border-primary/30 active:scale-[0.98]'
                  }
                `}
              >
                <span className="text-2xl flex-shrink-0">{task.icon}</span>
                <div className="flex-1 text-left min-w-0">
                  <p className={`text-sm font-medium ${task.completed ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                    {task.text}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-muted-foreground">+{task.rewardExp} EXP +{task.rewardCoins}🪙</span>
                    {task.isRandom && <span className="text-[10px] text-primary/60 font-medium bg-primary/10 px-1.5 rounded-full">随机</span>}
                    {info && !task.completed && (
                      <span className="text-[10px] text-accent/70 bg-accent/10 px-1.5 rounded-full">
                        {info.type === 'longpress' ? '长按' : info.type === 'countdown' ? '计时' : info.type === 'visibility' ? '切屏' : '沉浸'}
                      </span>
                    )}
                  </div>
                </div>
                {task.completed ? (
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <Award className="w-4 h-4 text-primary" />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full border-2 border-muted-foreground/30 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* 原地弹窗：作息测试 */}
      <OnboardingSurvey
        open={showOnboarding}
        onComplete={() => {
          completeOnboarding()
          setShowOnboarding(false)
        }}
      />
    </div>
  )
}
