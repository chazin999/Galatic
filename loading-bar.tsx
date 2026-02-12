"use client"

import { Music } from "lucide-react"

interface LoadingBarProps {
  loaded: number
  total: number
  isVisible: boolean
}

export function LoadingBar({ loaded, total, isVisible }: LoadingBarProps) {
  if (!isVisible) return null

  const percentage = total > 0 ? Math.round((loaded / total) * 100) : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-lg rounded-2xl border border-[hsl(0_0%_20%)] bg-[hsl(0_0%_7%)] p-8 shadow-2xl">
        {/* Icon and title */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1db954]/20">
            <Music className="h-5 w-5 text-[#1db954]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Importando músicas...</h3>
            <p className="text-sm text-[hsl(0_0%_67%)]">
              Aguarde enquanto carregamos suas músicas
            </p>
          </div>
        </div>

        {/* Progress bar container */}
        <div className="mb-3 h-3 w-full overflow-hidden rounded-full bg-[hsl(0_0%_15%)]">
          <div
            className="h-full rounded-full bg-[#1db954] transition-all duration-300 ease-out"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">
            {loaded}/{total}
          </span>
          <span className="text-sm font-bold text-[#1db954]">
            {percentage}%
          </span>
        </div>
      </div>
    </div>
  )
}
