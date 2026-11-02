import type { ReactNode } from "react"

export interface AdminStat {
  title: string
  value: string
  change: string
  icon: ReactNode
}

export type AdminPortalTab = "students" | "internships" | "analytics"
