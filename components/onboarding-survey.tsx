'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  Smartphone,
  Laptop,
  Users,
  Brain,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Clock,
  BedDouble,
  Heart,
  ChevronRight,
} from 'lucide-react'
import {
  useUserProfileStore,
  type NightOwlType,
  type Frequency,
  type PainPoint,
  nightOwlTypeLabels,
  frequencyLabels,
  painPointLabels,
} from '@/lib/user-profile-store'
import { useGameStore } from '@/lib/game-store'

const TOTAL_STEPS = 5

// 步骤标题
const stepTitles = [
  '你的熬夜属于哪种类型？',
  '熬夜频率如何？',
  '每天几点起床？',
  '你希望睡多久？',
  '熬夜最困扰你的是什么？',
]

const stepDescriptions = [
  '选一个最贴合你的，帮助 AI 损友更懂你',
  '诚实一点，损友不会笑话你的',
  '固定起床时间有助于计算最佳入睡点',
  '设定一个合理目标，慢慢改善',
  '了解痛点才能对症下药',
]

// 熬夜类型选项
const nightOwlOptions: { value: NightOwlType; icon: typeof Smartphone; color: string; desc: string }[] = [
  { value: 'revenge', icon: Smartphone, color: 'text-amber-400', desc: '白天没自由，晚上报复性刷手机、追剧' },
  { value: 'work', icon: Laptop, color: 'text-blue-400', desc: '加班、赶作业、忙不完的事情' },
  { value: 'social', icon: Users, color: 'text-pink-400', desc: '聊天、语音、社交停不下来' },
  { value: 'insomnia', icon: Brain, color: 'text-purple-400', desc: '想睡但睡不着，辗转反侧' },
]

// 频率选项
const frequencyOptions: { value: Frequency; label: string }[] = [
  { value: 'daily', label: '几乎每天' },
  { value: '3-5', label: '每周 3-5 次' },
  { value: '1-2', label: '每周 1-2 次' },
  { value: 'rarely', label: '偶尔' },
]

// 起床时间预设
const wakeUpPresets = [
  { h: 6, m: 0, label: '06:00' },
  { h: 6, m: 30, label: '06:30' },
  { h: 7, m: 0, label: '07:00' },
  { h: 7, m: 30, label: '07:30' },
  { h: 8, m: 0, label: '08:00' },
  { h: 8, m: 30, label: '08:30' },
  { h: 9, m: 0, label: '09:00' },
  { h: 10, m: 0, label: '10:00' },
  { h: 12, m: 0, label: '12:00' },
]

// 睡眠时长选项
const sleepHoursOptions = [6, 7, 8, 9]

// 痛点选项
const painPointOptions: { value: PainPoint; icon: string; label: string }[] = [
  { value: 'hair', icon: '💇', label: '脱发 / 皮肤变差' },
  { value: 'tired', icon: '😴', label: '白天没精神' },
  { value: 'memory', icon: '🧠', label: '记忆力下降' },
  { value: 'anxiety', icon: '😰', label: '焦虑 / 情绪差' },
  { value: 'weight', icon: '⚖️', label: '容易发胖' },
]

interface OnboardingSurveyProps {
  open: boolean
  onComplete: () => void
}

export function OnboardingSurvey({ open, onComplete }: OnboardingSurveyProps) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({
    nightOwlType: null as NightOwlType | null,
    frequency: null as Frequency | null,
    wakeUpHour: 7,
    wakeUpMinute: 0,
    desiredSleepHours: null as number | null,
    painPoint: null as PainPoint | null,
  })

  const saveSurvey = useUserProfileStore(s => s.saveSurvey)
  const initFromSurvey = useGameStore(s => s.initFromSurvey)

  const canNext = (): boolean => {
    switch (step) {
      case 0: return answers.nightOwlType !== null
      case 1: return answers.frequency !== null
      case 2: return true
      case 3: return answers.desiredSleepHours !== null
      case 4: return answers.painPoint !== null
      default: return false
    }
  }

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1)
    } else {
      if (
        answers.nightOwlType &&
        answers.frequency &&
        answers.desiredSleepHours &&
        answers.painPoint
      ) {
        const wakeUpTime = `${String(answers.wakeUpHour).padStart(2, '0')}:${String(answers.wakeUpMinute).padStart(2, '0')}`
        saveSurvey({
          nightOwlType: answers.nightOwlType,
          frequency: answers.frequency,
          wakeUpTime,
          desiredSleepHours: answers.desiredSleepHours,
          painPoint: answers.painPoint,
        })
        // 初始化游戏状态：Lv1, 0exp, 100coins
        initFromSurvey(answers.nightOwlType)
        onComplete()
      }
    }
  }

  const handleBack = () => {
    if (step > 0) setStep(step - 1)
  }

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="grid grid-cols-1 gap-3">
            {nightOwlOptions.map((opt) => {
              const Icon = opt.icon
              const selected = answers.nightOwlType === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => setAnswers({ ...answers, nightOwlType: opt.value })}
                  className={`
                    flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200
                    ${selected
                      ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                      : 'border-border bg-card hover:border-muted-foreground/30 hover:bg-secondary/50'
                    }
                  `}
                >
                  <div className={`
                    w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors
                    ${selected ? 'bg-primary/20' : 'bg-secondary'}
                  `}>
                    <Icon className={`w-5 h-5 ${opt.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${selected ? 'text-primary' : 'text-foreground'}`}>
                      {nightOwlTypeLabels[opt.value]}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
                  </div>
                  {selected && (
                    <ChevronRight className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        )

      case 1:
        return (
          <div className="grid grid-cols-2 gap-3">
            {frequencyOptions.map((opt) => {
              const selected = answers.frequency === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => setAnswers({ ...answers, frequency: opt.value })}
                  className={`
                    flex flex-col items-center justify-center p-5 rounded-xl border-2 transition-all duration-200
                    ${selected
                      ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                      : 'border-border bg-card hover:border-muted-foreground/30 hover:bg-secondary/50'
                    }
                  `}
                >
                  <span className={`text-2xl font-bold mb-1 ${selected ? 'text-primary' : 'text-foreground'}`}>
                    {frequencyLabels[opt.value].split(' ')[0]}
                  </span>
                  <span className={`text-xs ${selected ? 'text-primary/80' : 'text-muted-foreground'}`}>
                    {frequencyLabels[opt.value].includes(' ') ? frequencyLabels[opt.value].split(' ').slice(1).join(' ') : ''}
                  </span>
                  {opt.value === 'daily' && <span className="text-xs text-muted-foreground mt-0.5">每天</span>}
                  {opt.value === '3-5' && <span className="text-xs text-muted-foreground mt-0.5">3-5 次</span>}
                  {opt.value === '1-2' && <span className="text-xs text-muted-foreground mt-0.5">1-2 次</span>}
                  {opt.value === 'rarely' && <span className="text-xs text-muted-foreground mt-0.5">不常熬夜</span>}
                </button>
              )
            })}
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center py-3">
              <div className="inline-flex items-center gap-3 bg-secondary/50 rounded-2xl px-6 py-3">
                <Clock className="w-5 h-5 text-primary" />
                <span className="text-3xl font-mono font-bold text-primary tracking-wider">
                  {String(answers.wakeUpHour).padStart(2, '0')}:{String(answers.wakeUpMinute).padStart(2, '0')}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {wakeUpPresets.map((preset) => {
                const selected = answers.wakeUpHour === preset.h && answers.wakeUpMinute === preset.m
                return (
                  <button
                    key={preset.label}
                    onClick={() => setAnswers({ ...answers, wakeUpHour: preset.h, wakeUpMinute: preset.m })}
                    className={`
                      py-2.5 px-3 rounded-lg text-sm font-medium transition-all duration-200
                      ${selected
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
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>可在设置中自由选择任意时间</span>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="grid grid-cols-2 gap-3">
            {sleepHoursOptions.map((hours) => {
              const selected = answers.desiredSleepHours === hours
              return (
                <button
                  key={hours}
                  onClick={() => setAnswers({ ...answers, desiredSleepHours: hours })}
                  className={`
                    flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all duration-200
                    ${selected
                      ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                      : 'border-border bg-card hover:border-muted-foreground/30 hover:bg-secondary/50'
                    }
                  `}
                >
                  <BedDouble className={`w-6 h-6 mb-2 ${selected ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={`text-3xl font-bold ${selected ? 'text-primary' : 'text-foreground'}`}>
                    {hours}
                  </span>
                  <span className={`text-sm mt-1 ${selected ? 'text-primary/80' : 'text-muted-foreground'}`}>
                    小时
                  </span>
                  {hours >= 9 && (
                    <span className="text-[10px] text-muted-foreground mt-0.5">推荐</span>
                  )}
                </button>
              )
            })}
          </div>
        )

      case 4:
        return (
          <div className="grid grid-cols-1 gap-3">
            {painPointOptions.map((opt) => {
              const selected = answers.painPoint === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => setAnswers({ ...answers, painPoint: opt.value })}
                  className={`
                    flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200
                    ${selected
                      ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                      : 'border-border bg-card hover:border-muted-foreground/30 hover:bg-secondary/50'
                    }
                  `}
                >
                  <span className="text-2xl">{opt.icon}</span>
                  <span className={`text-sm font-medium flex-1 ${selected ? 'text-primary' : 'text-foreground'}`}>
                    {opt.label}
                  </span>
                  {selected && (
                    <ChevronRight className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <Dialog open={open} modal>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[400px] bg-card border-border p-0 overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="px-6 pt-5 pb-2">
          <div className="flex gap-1.5 mb-4">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className={`
                  h-1 flex-1 rounded-full transition-all duration-500
                  ${i < step ? 'bg-primary' : i === step ? 'bg-primary/60' : 'bg-border'}
                `}
              />
            ))}
          </div>
          <DialogHeader className="text-left p-0">
            <DialogTitle className="text-lg font-semibold text-foreground">
              {stepTitles[step]}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-1">
              {stepDescriptions[step]}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 py-4 max-h-[360px] overflow-y-auto">
          {renderStep()}
        </div>

        <div className="px-6 pb-6 pt-3 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={step === 0}
            className={`gap-2 ${step === 0 ? 'opacity-0 pointer-events-none' : ''}`}
          >
            <ArrowLeft className="w-4 h-4" />
            上一步
          </Button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {step + 1} / {TOTAL_STEPS}
            </span>
            <Button
              onClick={handleNext}
              disabled={!canNext()}
              className="gap-2"
            >
              {step === TOTAL_STEPS - 1 ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  完成
                </>
              ) : (
                <>
                  下一步
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </DialogContent>
    </Dialog>
  )
}
