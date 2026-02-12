"use client"

import { SkipBack, Play, Pause, SkipForward } from "lucide-react"

interface PlayerControlsProps {
  isPlaying: boolean
  currentTime: number
  duration: number
  accentColor: string
  onPlayPause: () => void
  onNext: () => void
  onPrev: () => void
  onSeek: (time: number) => void
  mobile?: boolean
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

export function PlayerControls({
  isPlaying,
  currentTime,
  duration,
  accentColor,
  onPlayPause,
  onNext,
  onPrev,
  onSeek,
  mobile = false,
}: PlayerControlsProps) {
  const percentage = duration > 0 ? (currentTime / duration) * 100 : 0

  if (mobile) {
    return (
      <div className="flex flex-col items-center gap-4">
        {/* Progress bar - full width on mobile */}
        <div className="flex w-full items-center gap-3">
          <span className="min-w-[36px] text-right text-xs text-[hsl(0_0%_60%)]">
            {formatTime(currentTime)}
          </span>
          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              step={1}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="h-1 w-full cursor-pointer appearance-none rounded-full"
              style={{
                background: `linear-gradient(to right, ${accentColor} ${percentage}%, hsl(0 0% 30%) ${percentage}%)`,
              }}
            />
          </div>
          <span className="min-w-[36px] text-xs text-[hsl(0_0%_60%)]">
            {formatTime(duration)}
          </span>
        </div>

        {/* Buttons - bigger for touch */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={onPrev}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-transparent text-[hsl(0_0%_67%)] transition-colors hover:text-white"
          >
            <SkipBack className="h-6 w-6 fill-current" />
          </button>
          <button
            type="button"
            onClick={onPlayPause}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105"
          >
            {isPlaying ? (
              <Pause className="h-7 w-7 fill-current" />
            ) : (
              <Play className="h-7 w-7 fill-current pl-1" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-transparent text-[hsl(0_0%_67%)] transition-colors hover:text-white"
          >
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
        </div>
      </div>
    )
  }

  // Desktop layout
  return (
    <div className="flex flex-col items-center gap-1">
      {/* Buttons */}
      <div className="flex items-center gap-5">
        <button
          type="button"
          onClick={onPrev}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-transparent text-[hsl(0_0%_67%)] transition-colors hover:text-white"
        >
          <SkipBack className="h-4 w-4 fill-current" />
        </button>
        <button
          type="button"
          onClick={onPlayPause}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current pl-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-transparent text-[hsl(0_0%_67%)] transition-colors hover:text-white"
        >
          <SkipForward className="h-4 w-4 fill-current" />
        </button>
      </div>

      {/* Progress */}
      <div className="flex w-full max-w-[500px] items-center gap-2">
        <span className="min-w-[40px] text-right text-xs text-[hsl(0_0%_67%)]">
          {formatTime(currentTime)}
        </span>
        <div className="flex-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            step={1}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="h-1 w-full cursor-pointer appearance-none rounded-full"
            style={{
              background: `linear-gradient(to right, ${accentColor} ${percentage}%, hsl(0 0% 30%) ${percentage}%)`,
            }}
          />
        </div>
        <span className="min-w-[40px] text-xs text-[hsl(0_0%_67%)]">
          {formatTime(duration)}
        </span>
      </div>
    </div>
  )
}
