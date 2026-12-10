'use client'
import { createContext, useContext } from 'react'
const PlanContext = createContext({ isPro: false })
export function PlanProvider({ isPro, children }: { isPro: boolean; children: React.ReactNode }) {
  return <PlanContext.Provider value={{ isPro }}>{children}</PlanContext.Provider>
}
export const usePlan = () => useContext(PlanContext)
