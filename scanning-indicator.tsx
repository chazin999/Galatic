"use client"

import { FolderSync, Loader2 } from "lucide-react"

interface ScanningIndicatorProps {
  isScanning: boolean
  newTracksCount: number
}

export function ScanningIndicator({
  isScanning,
  newTracksCount,
}: ScanningIndicatorProps) {
  if (!isScanning && newTracksCount === 0) return null

  return (
    <div className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-xl border border-[hsl(0_0%_20%)] bg-[hsl(0_0%_7%)] px-4 py-3 shadow-xl md:bottom-[100px]">
      {isScanning ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin text-[#1db954]" />
          <span className="text-xs font-medium text-white">
            Verificando novas musicas...
          </span>
        </>
      ) : (
        <>
          <FolderSync className="h-4 w-4 text-[#1db954]" />
          <span className="text-xs font-medium text-white">
            +{newTracksCount} musica
            {newTracksCount > 1 ? "s" : ""} adicionada
            {newTracksCount > 1 ? "s" : ""}!
          </span>
        </>
      )}
    </div>
  )
}
