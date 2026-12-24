'use client'

import { useState } from 'react'
import { SettleUpScreen } from './settle-up-screen'
import { scenarios } from '@/lib/splitbite'

export function SplitBiteApp() {
  const [scenarioId, setScenarioId] = useState(scenarios[0].id)
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]

  return (
    <SettleUpScreen
      key={scenario.id}
      scenario={scenario}
      scenarios={scenarios}
      onScenarioChange={setScenarioId}
    />
  )
}
