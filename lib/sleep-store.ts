'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface SleepSession {
  startTime: number
  endTime: number
  durationMinutes: number // 真实持续分钟数
}

export interface SleepRecord {
  date: string // YYYY-MM-DD 格式
  sessions: SleepSession[] // 当天所有睡眠会话
  totalMinutes: number // 当天累计睡眠分钟数
  success: boolean
}

interface SleepStore {
  // 睡眠状态
  isSleeping: boolean
  sleepStartTime: number | null
  
  // 本周睡眠记录
  weekRecords: SleepRecord[]
  
  // 操作
  startSleep: () => void
  endSleep: () => { durationSeconds: number; isMistake: boolean }
  cancelSleep: () => void // 取消本次睡眠（误触时使用）
  confirmSleep: (durationSeconds: number) => void // 确认记录睡眠
  getTodayRecord: () => SleepRecord | undefined
  getWeekRecords: () => SleepRecord[]
  getSuccessDays: () => number
  getAverageSleep: () => string
  getTodayTotalMinutes: () => number
}

// 获取本周的日期范围（周一到周日）
function getWeekDates(): string[] {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  
  const dates: string[] = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() + mondayOffset + i)
    dates.push(date.toISOString().split('T')[0])
  }
  return dates
}

// 获取今天的日期字符串
function getTodayString(): string {
  return new Date().toISOString().split('T')[0]
}

// 误触判断阈值（秒）- 小于5秒视为误触
const MISTAKE_THRESHOLD_SECONDS = 5

export const useSleepStore = create<SleepStore>()(
  persist(
    (set, get) => ({
      isSleeping: false,
      sleepStartTime: null,
      weekRecords: [],

      startSleep: () => {
        set({
          isSleeping: true,
          sleepStartTime: Date.now(),
        })
      },

      // 结束睡眠，返回持续时间和是否为误触
      endSleep: () => {
        const { sleepStartTime } = get()
        
        if (!sleepStartTime) {
          return { durationSeconds: 0, isMistake: true }
        }
        
        const durationSeconds = Math.floor((Date.now() - sleepStartTime) / 1000)
        const isMistake = durationSeconds < MISTAKE_THRESHOLD_SECONDS
        
        // 先停止睡眠状态，但不清除 sleepStartTime（等待确认）
        set({ isSleeping: false })
        
        return { durationSeconds, isMistake }
      },

      // 取消睡眠（误触或用户取消）
      cancelSleep: () => {
        set({
          isSleeping: false,
          sleepStartTime: null,
        })
      },

      // 确认记录睡眠：使用真实世界时间差计算，秒数除以60得到分钟数
      confirmSleep: (durationSeconds: number) => {
        const { sleepStartTime, weekRecords } = get()
        const today = getTodayString()
        
        if (!sleepStartTime) {
          set({ sleepStartTime: null })
          return
        }
        
        // 真实时间：将秒转换为分钟（60秒 = 1分钟）
        const durationMinutes = Math.floor(durationSeconds / 60)
        
        const newSession: SleepSession = {
          startTime: sleepStartTime,
          endTime: Date.now(),
          durationMinutes,
        }
        
        // 查找今天的记录
        const existingIndex = weekRecords.findIndex(r => r.date === today)
        
        let updatedRecords: SleepRecord[]
        
        if (existingIndex >= 0) {
          // 今天已有记录，累加时长
          updatedRecords = [...weekRecords]
          const existing = updatedRecords[existingIndex]
          updatedRecords[existingIndex] = {
            ...existing,
            sessions: [...existing.sessions, newSession],
            totalMinutes: existing.totalMinutes + durationMinutes,
            success: true,
          }
        } else {
          // 今天第一次记录
          const newRecord: SleepRecord = {
            date: today,
            sessions: [newSession],
            totalMinutes: durationMinutes,
            success: true,
          }
          updatedRecords = [...weekRecords, newRecord]
        }
        
        set({
          sleepStartTime: null,
          weekRecords: updatedRecords,
        })
      },

      getTodayRecord: () => {
        const today = getTodayString()
        return get().weekRecords.find(r => r.date === today)
      },

      getWeekRecords: () => {
        const weekDates = getWeekDates()
        const { weekRecords } = get()
        
        return weekDates.map(date => {
          const record = weekRecords.find(r => r.date === date)
          return record || { 
            date, 
            sessions: [], 
            totalMinutes: 0, 
            success: false 
          }
        })
      },

      getSuccessDays: () => {
        const weekDates = getWeekDates()
        const { weekRecords } = get()
        return weekRecords.filter(r => weekDates.includes(r.date) && r.success).length
      },

      getAverageSleep: () => {
        const weekRecords = get().getWeekRecords()
        const recordsWithSleep = weekRecords.filter(r => r.totalMinutes > 0)
        if (recordsWithSleep.length === 0) return '0.0'
        const totalMinutes = recordsWithSleep.reduce((acc, r) => acc + r.totalMinutes, 0)
        const avgMinutes = totalMinutes / recordsWithSleep.length
        // 转换为小时显示
        return (avgMinutes / 60).toFixed(1)
      },

      getTodayTotalMinutes: () => {
        const today = getTodayString()
        const record = get().weekRecords.find(r => r.date === today)
        return record?.totalMinutes || 0
      },
    }),
    {
      name: 'sleep-store',
    }
  )
)

// 辅助函数：格式化分钟数为可读时长
export function formatMinutesToReadable(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} 分钟`
  }
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (remainingMinutes === 0) {
    return `${hours} 小时`
  }
  return `${hours} 小时 ${remainingMinutes} 分钟`
}

// 辅助函数：格式化秒数为 MM:SS 或 HH:MM:SS
export function formatSecondsToTimer(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 辅助函数：格式化秒数为可读时长（用于误触对话框等场景）
export function formatSecondsToReadable(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} 秒`
  }
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  if (remainingSeconds === 0) {
    return `${minutes} 分钟`
  }
  return `${minutes} 分 ${remainingSeconds} 秒`
}
