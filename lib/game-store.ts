'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ============ 皮肤系统 ============
export type SkinId = 'default' | 'deepsea' | 'cyber'

export interface SkinDefinition {
  id: SkinId
  name: string
  subtitle: string
  price: number
  color: string
  cssPrimary: string
  cssAccent: string
  cssGlow: string
  icon: string
}

export const SKINS: Record<SkinId, SkinDefinition> = {
  default: {
    id: 'default',
    name: '原味黄色精灵',
    subtitle: '柔和治愈蓝',
    price: 0,
    color: '#7b9cff',
    cssPrimary: 'oklch(0.7 0.18 260)',
    cssAccent: 'oklch(0.75 0.15 180)',
    cssGlow: 'oklch(0.7 0.18 260 / 0.3)',
    icon: '🧚',
  },
  deepsea: {
    id: 'deepsea',
    name: '深海极光',
    subtitle: '极光渐变紫',
    price: 300,
    color: '#a78bfa',
    cssPrimary: 'oklch(0.65 0.18 280)',
    cssAccent: 'oklch(0.7 0.15 320)',
    cssGlow: 'oklch(0.65 0.18 280 / 0.35)',
    icon: '🌊',
  },
  cyber: {
    id: 'cyber',
    name: '赛博极夜',
    subtitle: '黑客帝国暗黑荧光绿',
    price: 800,
    color: '#00ff88',
    cssPrimary: 'oklch(0.75 0.25 150)',
    cssAccent: 'oklch(0.7 0.2 150)',
    cssGlow: 'oklch(0.75 0.25 150 / 0.4)',
    icon: '💚',
  },
}

// ============ 任务系统 ============
export interface GameTask {
  id: string
  icon: string
  text: string
  completed: boolean
  rewardExp: number
  rewardCoins: number
  isRandom: boolean
}

export function generateBaseTasks(type: string): Omit<GameTask, 'completed'>[] {
  const taskSets: Record<string, Omit<GameTask, 'completed'>[]> = {
    revenge: [
      { id: 'b_r1', icon: '📱', text: '放下手机，开启勿扰模式', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_r2', icon: '🧘', text: '做5分钟肩颈拉伸放松', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_r3', icon: '💧', text: '喝一杯温水', rewardExp: 10, rewardCoins: 10, isRandom: false },
    ],
    work: [
      { id: 'b_w1', icon: '💻', text: '关闭电脑，整理桌面', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_w2', icon: '📝', text: '写下明日最重要的3件事', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_w3', icon: '🧘', text: '冥想深呼吸5分钟', rewardExp: 10, rewardCoins: 10, isRandom: false },
    ],
    social: [
      { id: 'b_s1', icon: '📱', text: '退出所有社交软件', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_s2', icon: '🎵', text: '播放轻音乐或白噪音', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_s3', icon: '📖', text: '阅读10分钟纸质书', rewardExp: 10, rewardCoins: 10, isRandom: false },
    ],
    insomnia: [
      { id: 'b_i1', icon: '🌿', text: '腹式深呼吸练习2分钟', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_i2', icon: '🦶', text: '温水泡脚放松10分钟', rewardExp: 10, rewardCoins: 10, isRandom: false },
      { id: 'b_i3', icon: '🎧', text: '听助眠冥想引导', rewardExp: 10, rewardCoins: 10, isRandom: false },
    ],
  }
  return taskSets[type] || taskSets.revenge
}

const RANDOM_TASK_POOL: Omit<GameTask, 'completed'>[] = [
  { id: 'rnd_1', icon: '📵', text: '【物理断网】把手机Wi-Fi关闭，倒数5个数', rewardExp: 20, rewardCoins: 20, isRandom: true },
  { id: 'rnd_2', icon: '🌬️', text: '【呼吸魔法】进行 4-7-8 呼吸法，重复 3 次', rewardExp: 20, rewardCoins: 20, isRandom: true },
  { id: 'rnd_3', icon: '🌃', text: '【黑暗对话】关灯看夜空1分钟，对自己说辛苦了', rewardExp: 20, rewardCoins: 20, isRandom: true },
  { id: 'rnd_4', icon: '🛏️', text: '【枕头仪式】拍拍松软枕头，承诺不带手机上床', rewardExp: 20, rewardCoins: 20, isRandom: true },
  { id: 'rnd_5', icon: '✨', text: '【整理结界】清空床头杂物，创造纯净睡眠环境', rewardExp: 20, rewardCoins: 20, isRandom: true },
  { id: 'rnd_6', icon: '🕯️', text: '【烛光冥想】点燃香薰蜡烛，静坐放松3分钟', rewardExp: 20, rewardCoins: 20, isRandom: true },
]

function pickRandomTasks(count: number, seed: string): Omit<GameTask, 'completed'>[] {
  const shuffled = [...RANDOM_TASK_POOL]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const seedChar = seed.charCodeAt(i % seed.length) || 0
    const j = (seedChar + i) % (i + 1)
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled.slice(0, count)
}

// ============ 游戏状态 ============
export interface GameState {
  level: number
  exp: number
  coins: number
  ownedSkins: SkinId[]
  activeSkin: SkinId
  hasTested: boolean
  nightOwlType: string // 存储熬夜类型，用于每天刷新任务
  todayTasks: GameTask[]
  tasksGeneratedDate: string | null
  pendingLevelUp: boolean
  pendingReward: { exp: number; coins: number } | null
}

interface GameStore extends GameState {
  initFromSurvey: (nightOwlType: string) => void
  completeTask: (taskId: string) => void
  completeOnboarding: () => void
  purchaseSkin: (skinId: SkinId) => boolean
  equipSkin: (skinId: SkinId) => void
  dismissLevelUp: () => void
  dismissReward: () => void
  refreshTasksIfNeeded: () => void
}

function getTodayString(): string {
  return new Date().toISOString().split('T')[0]
}

const MAX_LEVEL = 100
const EXP_PER_LEVEL = 100

const initialState: GameState = {
  level: 1,
  exp: 0,
  coins: 0,
  ownedSkins: ['default'],
  activeSkin: 'default',
  hasTested: false,
  nightOwlType: 'revenge',
  todayTasks: [],
  tasksGeneratedDate: null,
  pendingLevelUp: false,
  pendingReward: null,
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      initFromSurvey: (nightOwlType: string) => {
        const baseTasks = generateBaseTasks(nightOwlType).map(t => ({ ...t, completed: false }))
        const today = getTodayString()
        const randomTasks = pickRandomTasks(3, today).map(t => ({ ...t, completed: false }))
        set({
          level: 1,
          exp: 0,
          coins: 100,
          ownedSkins: ['default'],
          activeSkin: 'default',
          hasTested: true,
          nightOwlType,
          todayTasks: [...baseTasks, ...randomTasks],
          tasksGeneratedDate: today,
        })
      },

      completeTask: (taskId: string) => {
        const { todayTasks, level, exp, coins } = get()
        const task = todayTasks.find(t => t.id === taskId)
        if (!task || task.completed) return

        const rewardExp = task.rewardExp
        const rewardCoins = task.rewardCoins
        let newExp = exp + rewardExp
        let newLevel = level
        let pendingLevelUp = false

        while (newExp >= EXP_PER_LEVEL && newLevel < MAX_LEVEL) {
          newExp -= EXP_PER_LEVEL
          newLevel += 1
          pendingLevelUp = true
        }
        if (newLevel >= MAX_LEVEL) {
          newExp = 0
        }

        set({
          todayTasks: todayTasks.map(t =>
            t.id === taskId ? { ...t, completed: true } : t
          ),
          level: newLevel,
          exp: newExp,
          coins: coins + rewardCoins,
          pendingLevelUp,
          pendingReward: { exp: rewardExp, coins: rewardCoins },
        })
      },

      completeOnboarding: () => set({ hasTested: true }),

      purchaseSkin: (skinId: SkinId) => {
        const skin = SKINS[skinId]
        const { coins, ownedSkins } = get()
        if (coins < skin.price) return false
        if (ownedSkins.includes(skinId)) return false
        set({
          coins: coins - skin.price,
          ownedSkins: [...ownedSkins, skinId],
        })
        return true
      },

      equipSkin: (skinId: SkinId) => {
        const { ownedSkins } = get()
        if (!ownedSkins.includes(skinId)) return
        set({ activeSkin: skinId })
      },

      dismissLevelUp: () => set({ pendingLevelUp: false }),
      dismissReward: () => set({ pendingReward: null }),

      refreshTasksIfNeeded: () => {
        const { todayTasks, tasksGeneratedDate, nightOwlType } = get()
        const today = getTodayString()
        if (tasksGeneratedDate === today && todayTasks.length > 0) return

        const baseTasks = generateBaseTasks(nightOwlType || 'revenge').map(t => ({ ...t, completed: false }))
        const randomTasks = pickRandomTasks(3, today).map(t => ({ ...t, completed: false }))
        set({
          todayTasks: [...baseTasks, ...randomTasks],
          tasksGeneratedDate: today,
        })
      },
    }),
    {
      name: 'game-store',
    }
  )
)
