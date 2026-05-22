'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 熬夜类型
export type NightOwlType = 'revenge' | 'work' | 'social' | 'insomnia'

// 频率
export type Frequency = 'daily' | '3-5' | '1-2' | 'rarely'

// 痛点
export type PainPoint = 'hair' | 'tired' | 'memory' | 'anxiety' | 'weight'

export interface SleepTask {
  id: string
  icon: string
  text: string
  completed: boolean
}

export interface UserProfile {
  // 问卷答案
  nightOwlType: NightOwlType | null
  frequency: Frequency | null
  wakeUpTime: string // HH:MM 格式
  desiredSleepHours: number | null // 6, 7, 8, 9
  painPoint: PainPoint | null

  // 完成标记
  onboardingComplete: boolean

  // 今日睡前任务
  todayTasks: SleepTask[]
  tasksGeneratedDate: string | null // 生成日期，确保每天刷新
}

interface UserProfileStore extends UserProfile {
  saveSurvey: (data: {
    nightOwlType: NightOwlType
    frequency: Frequency
    wakeUpTime: string
    desiredSleepHours: number
    painPoint: PainPoint
  }) => void

  toggleTask: (taskId: string) => void
  completeOnboarding: () => void
  resetSurvey: () => void
}

// 根据熬夜类型生成睡前小任务
function generateTasksForType(type: NightOwlType): SleepTask[] {
  const taskSets: Record<NightOwlType, Omit<SleepTask, 'completed'>[]> = {
    revenge: [
      { id: 'r1', icon: '📱', text: '放下手机，开启勿扰模式' },
      { id: 'r2', icon: '🧘', text: '做5分钟肩颈拉伸放松' },
      { id: 'r3', icon: '💧', text: '喝一杯温水' },
    ],
    work: [
      { id: 'w1', icon: '💻', text: '关闭电脑，整理桌面' },
      { id: 'w2', icon: '📝', text: '写下明日最重要的3件事' },
      { id: 'w3', icon: '🧘', text: '冥想深呼吸5分钟' },
    ],
    social: [
      { id: 's1', icon: '📱', text: '退出所有社交软件' },
      { id: 's2', icon: '🎵', text: '播放轻音乐或白噪音' },
      { id: 's3', icon: '📖', text: '阅读10分钟纸质书' },
    ],
    insomnia: [
      { id: 'i1', icon: '🌿', text: '腹式深呼吸练习2分钟' },
      { id: 'i2', icon: '🦶', text: '温水泡脚放松10分钟' },
      { id: 'i3', icon: '🎧', text: '听助眠冥想引导' },
    ],
  }

  return taskSets[type].map(t => ({ ...t, completed: false }))
}

// 获取今天日期字符串
function getTodayString(): string {
  return new Date().toISOString().split('T')[0]
}

const initialState: UserProfile = {
  nightOwlType: null,
  frequency: null,
  wakeUpTime: '07:00',
  desiredSleepHours: null,
  painPoint: null,
  onboardingComplete: false,
  todayTasks: [],
  tasksGeneratedDate: null,
}

export const useUserProfileStore = create<UserProfileStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      saveSurvey: (data) => {
        const tasks = generateTasksForType(data.nightOwlType)
        set({
          nightOwlType: data.nightOwlType,
          frequency: data.frequency,
          wakeUpTime: data.wakeUpTime,
          desiredSleepHours: data.desiredSleepHours,
          painPoint: data.painPoint,
          todayTasks: tasks,
          tasksGeneratedDate: getTodayString(),
        })
      },

      completeOnboarding: () => {
        set({ onboardingComplete: true })
      },

      toggleTask: (taskId: string) => {
        const { todayTasks, tasksGeneratedDate } = get()
        // 如果是新的一天，刷新任务
        const today = getTodayString()
        if (tasksGeneratedDate !== today) {
          const type = get().nightOwlType
          if (type) {
            const fresh = generateTasksForType(type)
            set({ todayTasks: fresh, tasksGeneratedDate: today })
            return
          }
        }
        set({
          todayTasks: todayTasks.map(t =>
            t.id === taskId ? { ...t, completed: !t.completed } : t
          ),
        })
      },

      resetSurvey: () => {
        set({ ...initialState })
      },
    }),
    {
      name: 'user-profile-store',
    }
  )
)

// 根据起床时间和期望睡眠时长计算目标入睡时间
// 例如：起床 07:00，期望 8 小时 → 目标入睡 23:00（前一天）
export function computeTargetBedTime(wakeUpTime: string, desiredSleepHours: number): string {
  const [h, m] = wakeUpTime.split(':').map(Number)
  const wakeMinutes = h * 60 + m
  const targetMinutes = (wakeMinutes - desiredSleepHours * 60 + 24 * 60) % (24 * 60)
  const targetH = Math.floor(targetMinutes / 60)
  const targetM = targetMinutes % 60
  return `${String(targetH).padStart(2, '0')}:${String(targetM).padStart(2, '0')}`
}

// 计算距离目标入睡时间的倒计时（秒）
// 返回 null 表示今天的目标已过
export function computeCountdown(targetBedTime: string): { seconds: number; isTomorrow: boolean } | null {
  const now = new Date()
  const [h, m] = targetBedTime.split(':').map(Number)

  // 今天的 target 时间点
  const todayTarget = new Date(now)
  todayTarget.setHours(h, m, 0, 0)

  // 明天的 target 时间点
  const tomorrowTarget = new Date(todayTarget)
  tomorrowTarget.setDate(tomorrowTarget.getDate() + 1)

  if (now < todayTarget) {
    // 今天的目标还没到
    const diff = Math.floor((todayTarget.getTime() - now.getTime()) / 1000)
    return { seconds: diff, isTomorrow: false }
  } else {
    // 今天已过，显示明天的倒计时
    const diff = Math.floor((tomorrowTarget.getTime() - now.getTime()) / 1000)
    return { seconds: diff, isTomorrow: true }
  }
}

// 格式化倒计时为可读字符串
export function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  if (h > 0) {
    return `${h} 小时 ${m} 分钟`
  }
  if (m > 0) {
    return `${m} 分 ${s} 秒`
  }
  return `${s} 秒`
}

// 熬夜类型标签
export const nightOwlTypeLabels: Record<NightOwlType, string> = {
  revenge: '报复性熬夜',
  work: '工作学习型',
  social: '社交型熬夜',
  insomnia: '失眠型',
}

export const frequencyLabels: Record<Frequency, string> = {
  daily: '几乎每天',
  '3-5': '每周 3-5 次',
  '1-2': '每周 1-2 次',
  rarely: '偶尔',
}

export const painPointLabels: Record<PainPoint, string> = {
  hair: '脱发 / 皮肤变差',
  tired: '白天没精神',
  memory: '记忆力下降',
  anxiety: '焦虑 / 情绪差',
  weight: '容易发胖',
}
