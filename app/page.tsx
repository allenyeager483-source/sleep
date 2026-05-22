'use client'

import { useState, useEffect } from 'react'
import { HomeScene } from '@/components/home-scene'
import { RecordsScene } from '@/components/records-scene'
import { SettingsScene } from '@/components/settings-scene'
import { BottomNav } from '@/components/bottom-nav'
import { OnboardingSurvey } from '@/components/onboarding-survey'
import { useUserProfileStore } from '@/lib/user-profile-store'

type SceneType = 'home' | 'records' | 'settings'

export default function SleepApp() {
  const [activeScene, setActiveScene] = useState<SceneType>('home')
  const [targetSleepTime, setTargetSleepTime] = useState('23:00')
  const [nightAlertEnabled, setNightAlertEnabled] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const onboardingComplete = useUserProfileStore(s => s.onboardingComplete)
  const completeOnboarding = useUserProfileStore(s => s.completeOnboarding)

  useEffect(() => {
    if (!onboardingComplete) {
      const timer = setTimeout(() => setShowOnboarding(true), 500)
      return () => clearTimeout(timer)
    }
  }, [onboardingComplete])

  const handleOnboardingComplete = () => {
    completeOnboarding()
    setShowOnboarding(false)
  }

  return (
    <main className="h-screen bg-background flex flex-col overflow-hidden">
      <OnboardingSurvey
        open={showOnboarding}
        onComplete={handleOnboardingComplete}
      />

      <div className="flex-1 pb-20 overflow-y-auto">
        <div className="animate-in fade-in duration-300">
          {activeScene === 'home' && (
            <HomeScene targetSleepTime={targetSleepTime} />
          )}
          
          {activeScene === 'records' && (
            <RecordsScene />
          )}
          
          {activeScene === 'settings' && (
            <SettingsScene
              targetSleepTime={targetSleepTime}
              setTargetSleepTime={setTargetSleepTime}
              nightAlertEnabled={nightAlertEnabled}
              setNightAlertEnabled={setNightAlertEnabled}
            />
          )}
        </div>
      </div>

      <BottomNav activeScene={activeScene} setActiveScene={setActiveScene} />
    </main>
  )
}
