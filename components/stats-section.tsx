"use client"

import { useLanguage } from "@/hooks/use-language"

export function StatsSection() {
  const { t } = useLanguage()

  const stats = [
    {
      value: "50,000+",
      label: t?.stats?.students || "Students Registered",
    },
    {
      value: "5,000+",
      label: t?.stats?.partners || "Partner Organizations",
    },
    {
      value: "25,000+",
      label: t?.stats?.placements || "Successful Placements",
    },
    {
      value: "95%",
      label: t?.stats?.satisfaction || "Satisfaction Rate",
    },
  ]

  return (
    <div className="py-14 bg-white/70 backdrop-blur-md border-y border-indigo-100/60">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-3xl sm:text-4xl lg:text-5xl font-bold text-blue-600 mb-2">{stat.value}</div>
              <div className="text-sm sm:text-base text-gray-700 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
