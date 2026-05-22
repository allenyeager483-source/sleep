'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { SleepSprite } from './sleep-sprite'
import {
  MessageCircle, Moon, Sparkles, AlertCircle, CheckCircle,
  RotateCcw, Target, Check, ShoppingBag, TrendingUp, Star
} from 'lucide-react'
import { useSleepStore, formatSecondsToTimer, formatMinutesToReadable, formatSecondsToReadable } from '@/lib/sleep-store'
import {
  useUserProfileStore,
  computeTargetBedTime,
  computeCountdown,
  formatCountdown,
} from '@/lib/user-profile-store'
import { useGameStore } from '@/lib/game-store'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SkinShop } from './skin-shop'
import { LevelUpOverlay } from './level-up'

// 劝睡毒舌文案
const snarkyMessages = [
  '再不睡明天头发又掉一圈！',
  '资本家看你熬夜都要流眼泪，快去睡觉！',
  '你的黑眼圈已经可以当眼影用了...',
  '月亮都困了，你还在刷手机？',
  '你的床已经等你一整天了，别让它失望',
  '熬夜一时爽，起床火葬场～',
  '再不睡，明天开会就是你表演行为艺术',
  '睡眠不足的你，和手机里的滤镜差距有点大',
  '你的肝正在写辞职信了...',
  '早睡的人皮肤好，不早睡的人只好靠美颜',
  '再熬下去，秃头预警要变成秃头警报了',
  '明天的你会感谢现在放下手机的你',
]

const sleepingMessages = [
  '这次表现不错，快睡吧，我不吵你了。',
  '哇，居然真的在睡觉，我有点感动...',
  '安心睡吧，明天会是美好的一天',
  '晚安，你是这条街最自律的崽',
  '睡得香，明天才能继续打工还债~',
  '乖乖睡觉的你，真的很棒呢',
  '我会守着你入睡的，晚安',
  '今晚的月亮很温柔，适合好眠',
  '闭上眼睛，让梦带你去冒险吧',
  '放心睡吧，我帮你把烦恼都赶走了',
]

interface HomeSceneProps {
  targetSleepTime: string
}

export function HomeScene({ targetSleepTime }: HomeSceneProps) {
  const {
    isSleeping,
    sleepStartTime,
    startSleep,
    endSleep,
    cancelSleep,
    confirmSleep,
    getTodayTotalMinutes
  } = useSleepStore()

  const onboardingComplete = useUserProfileStore(s => s.onboardingComplete)
  const wakeUpTime = useUserProfileStore(s => s.wakeUpTime)
  const desiredSleepHours = useUserProfileStore(s => s.desiredSleepHours)

  // 游戏状态
  const level = useGameStore(s => s.level)
  const exp = useGameStore(s => s.exp)
  const coins = useGameStore(s => s.coins)
  const pendingReward = useGameStore(s => s.pendingReward)
  const dismissReward = useGameStore(s => s.dismissReward)

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [currentMessage, setCurrentMessage] = useState('')
  const [showMistakeDialog, setShowMistakeDialog] = useState(false)
  const [pendingDuration, setPendingDuration] = useState<number>(0)
  const [countdown, setCountdown] = useState<{ seconds: number; isTomorrow: boolean } | null>(null)
  const [showSkinShop, setShowSkinShop] = useState(false)
  const [rewardAnimation, setRewardAnimation] = useState<{ id: number; text: string } | null>(null)
  const [hasMounted, setHasMounted] = useState(false)

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const countdownRef = useRef<NodeJS.Timeout | null>(null)

  const targetBedTime = onboardingComplete && desiredSleepHours
    ? computeTargetBedTime(wakeUpTime, desiredSleepHours)
    : null

  const getRandomMessage = useCallback((messages: string[]) => {
    return messages[Math.floor(Math.random() * messages.length)]
  }, [])

  useEffect(() => {
    if (isSleeping) {
      setCurrentMessage(getRandomMessage(sleepingMessages))
    } else {
      setCurrentMessage(getRandomMessage(snarkyMessages))
    }
  }, [isSleeping, getRandomMessage])

  // 实时计时
  useEffect(() => {
    if (isSleeping && sleepStartTime) {
      const initialElapsed = Math.floor((Date.now() - sleepStartTime) / 1000)
      setElapsedSeconds(initialElapsed)
      intervalRef.current = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - sleepStartTime) / 1000))
      }, 1000)
    } else {
      setElapsedSeconds(0)
    }
    return () => {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    }
  }, [isSleeping, sleepStartTime])

  // 倒计时
  useEffect(() => {
    if (!targetBedTime || isSleeping) { setCountdown(null); return }
    const update = () => setCountdown(computeCountdown(targetBedTime))
    update()
    countdownRef.current = setInterval(update, 1000)
    return () => { if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null } }
  }, [targetBedTime, isSleeping])

  // 客户端挂载标记（解决 SSR hydration 不匹配）
  useEffect(() => { setHasMounted(true) }, [])

  // 奖励动画
  useEffect(() => {
    if (pendingReward) {
      const id = Date.now()
      const text = `+${pendingReward.exp}EXP  🪙+${pendingReward.coins}`
      setRewardAnimation({ id, text })
      setTimeout(() => {
        setRewardAnimation(r => r?.id === id ? null : r)
        dismissReward()
      }, 1200)
    }
  }, [pendingReward, dismissReward])

  const handleStartSleep = () => startSleep()

  const handleWakeUp = () => {
    const { durationSeconds, isMistake } = endSleep()
    if (isMistake) {
      setPendingDuration(durationSeconds)
      setShowMistakeDialog(true)
    } else {
      confirmSleep(durationSeconds)
    }
  }

  const handleConfirmMistake = () => {
    cancelSleep()
    setShowMistakeDialog(false)
    setPendingDuration(0)
  }

  const handleConfirmSleep = () => {
    confirmSleep(pendingDuration)
    setShowMistakeDialog(false)
    setPendingDuration(0)
  }

  const todayTotalMinutes = getTodayTotalMinutes()

  // 计算等级进度
  const EXP_PER_LEVEL = 100
  const expPercent = Math.round((exp / EXP_PER_LEVEL) * 100)

  // 水合前显示加载占位
  if (!hasMounted) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-5rem)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <p className="text-xs text-muted-foreground/60">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`
        flex flex-col items-center px-6 pt-4 pb-8 min-h-[calc(100vh-5rem)]
        transition-all duration-1000 ease-in-out
        ${isSleeping ? 'sleep-mode-active' : ''}
      `}
    >
      {/* 睡眠遮罩 */}
      {isSleeping && (
        <div className="fixed inset-0 bg-background/60 backdrop-blur-[1px] pointer-events-none z-0" />
      )}

      {/* ====== 顶部状态栏 ====== */}
      {onboardingComplete && !isSleeping && (
        <div className="w-full max-w-sm relative z-10 mb-4 animate-fade-in">
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl p-3">
            <div className="flex items-center justify-between mb-2">
              {/* 等级徽章 */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border-2 border-primary/30">
                    <Star className="w-4 h-4 text-primary fill-primary" />
                  </div>
                  <span className="absolute -bottom-1 -right-1 text-[10px] font-bold bg-primary text-primary-foreground rounded-full px-1.5">
                    {level}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-[10px] text-muted-foreground">Lv.{level}</span>
                    <span className="text-[10px] text-muted-foreground">{exp}/{EXP_PER_LEVEL}</span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                      style={{ width: `${expPercent}%` }}
                    />
                  </div>
                </div>
              </div>
              {/* 金币 */}
              <button
                onClick={() => setShowSkinShop(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-colors"
              >
                <span className="text-sm font-mono font-bold text-primary">{coins.toLocaleString()}</span>
                <span className="text-xs">🪙</span>
                <ShoppingBag className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 奖励浮动动画 */}
      {rewardAnimation && (
        <div
          key={rewardAnimation.id}
          className="fixed top-1/3 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-reward-popup"
        >
          <span className="text-lg font-bold text-primary bg-background/80 backdrop-blur-md rounded-full px-4 py-2 border border-primary/30 shadow-lg">
            {rewardAnimation.text}
          </span>
        </div>
      )}

      {/* AI 损友对话气泡 */}
      <div className="w-full max-w-sm relative z-10">
        <div className={`
          relative bg-card border rounded-2xl p-4 shadow-lg transition-all duration-700
          ${isSleeping ? 'border-primary/30 bg-card/80' : 'border-border'}
        `}>
          <div className="flex items-start gap-3">
            <div className={`
              flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all
              ${isSleeping ? 'bg-primary/30' : 'bg-primary/20'}
            `}>
              {isSleeping ? <Moon className="w-5 h-5 text-primary" /> : <MessageCircle className="w-5 h-5 text-primary" />}
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-1">
                {isSleeping ? 'AI 损友 (轻声模式)' : 'AI 损友'}
              </p>
              <p className={`text-sm leading-relaxed transition-colors ${isSleeping ? 'text-foreground/80' : 'text-foreground'}`}>
                {currentMessage}
              </p>
            </div>
          </div>
          <div className={`
            absolute -bottom-2 left-8 w-4 h-4 transform rotate-45 transition-all
            ${isSleeping ? 'bg-card/80 border-r border-b border-primary/30' : 'bg-card border-r border-b border-border'}
          `} />
        </div>
      </div>

      {/* 倒计时卡片 */}
      {!isSleeping && targetBedTime && countdown && (
        <div className="w-full max-w-sm mt-4 relative z-10 animate-fade-in">
          <div className="bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-xs text-primary/80 font-medium">
                {countdown.isTomorrow ? '明日目标入睡' : '今日目标入睡'}
              </span>
              <span className="text-xs text-muted-foreground ml-auto">{targetBedTime}</span>
            </div>
            <p className="text-xs text-muted-foreground mb-1">距离目标还有</p>
            <p className="text-2xl font-mono font-bold text-primary tracking-wider">
              {formatCountdown(countdown.seconds)}
            </p>
            {!countdown.isTomorrow && (
              <div className="mt-3 h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, Math.max(0, 100 - (countdown.seconds / (desiredSleepHours! * 3600)) * 100))}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 睡眠按钮 */}
      <div className="flex flex-col items-center gap-6 flex-1 justify-center py-6 relative z-10">
        <button
          onClick={isSleeping ? handleWakeUp : handleStartSleep}
          className={`
            relative w-44 h-44 rounded-full font-semibold transition-all duration-700
            ${isSleeping
              ? 'bg-gradient-to-br from-primary/40 to-primary/20 text-primary border-2 border-primary/50 animate-breathing-glow'
              : 'bg-primary text-primary-foreground animate-pulse-glow'
            }
            active:scale-95 hover:scale-105
          `}
        >
          <span className="relative z-10 flex flex-col items-center gap-1">
            {isSleeping ? (
              <>
                <Sparkles className="w-6 h-6 mb-1 animate-pulse" />
                <span className="text-base">正在熟睡中...</span>
                <span className="text-xs opacity-70">点击醒来</span>
              </>
            ) : (
              <span className="text-lg">准备入睡</span>
            )}
          </span>
          {!isSleeping && <div className="absolute inset-0 rounded-full border-2 border-primary/50 animate-ping" />}
          {isSleeping && (
            <>
              <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-breathing-ring" />
              <div className="absolute -inset-4 rounded-full border border-primary/10 animate-breathing-ring-delay" />
            </>
          )}
        </button>

        {isSleeping && (
          <div className="text-center animate-fade-in">
            <p className="text-muted-foreground/70 text-sm mb-2">已入睡时长</p>
            <p className="text-4xl font-mono font-bold text-primary/90 tracking-wider">
              {formatSecondsToTimer(elapsedSeconds)}
            </p>
          </div>
        )}

        {!isSleeping && todayTotalMinutes > 0 && (
          <div className="text-center bg-card/50 border border-border/50 rounded-xl px-4 py-3">
            <p className="text-xs text-muted-foreground mb-1">今日已累计睡眠</p>
            <p className="text-lg font-semibold text-primary">{formatMinutesToReadable(todayTotalMinutes)}</p>
          </div>
        )}

        {!isSleeping && !targetBedTime && targetSleepTime && todayTotalMinutes === 0 && (
          <p className="text-muted-foreground text-sm">
            今日目标入睡时间: <span className="text-primary font-medium">{targetSleepTime}</span>
          </p>
        )}
      </div>

      <div className="mb-4 relative z-10">
        <SleepSprite isSleeping={isSleeping} />
      </div>

      {/* 误触确认对话框 */}
      <Dialog open={showMistakeDialog} onOpenChange={setShowMistakeDialog}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              检测到入睡时间较短
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              您本次入睡时间仅{' '}
              <span className="text-primary font-medium">{formatSecondsToReadable(pendingDuration)}</span>
              ，请问是误触吗？
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-secondary/50 rounded-lg p-4 text-sm text-muted-foreground">
              <p className="mb-2">选择「是的，误触了」将不会记录本次睡眠。</p>
              <p>选择「不是，确认记录」将把本次时长计入今日睡眠。</p>
            </div>
          </div>
          <DialogFooter className="flex gap-3 sm:gap-3">
            <Button variant="outline" onClick={handleConfirmMistake} className="flex-1 gap-2">
              <RotateCcw className="w-4 h-4" /> 是的，误触了
            </Button>
            <Button onClick={handleConfirmSleep} className="flex-1 gap-2">
              <CheckCircle className="w-4 h-4" /> 不是，确认记录
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 皮肤商城 */}
      <SkinShop open={showSkinShop} onClose={() => setShowSkinShop(false)} />

      {/* 升级特效 */}
      <LevelUpOverlay />
    </div>
  )
}
