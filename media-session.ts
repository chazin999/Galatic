"use client"

import type { Track } from "./music-store"

interface MediaSessionCallbacks {
  onPlay: () => void
  onPause: () => void
  onNext: () => void
  onPrev: () => void
  onSeek: (time: number) => void
  getCurrentTime: () => number
  getDuration: () => number
}

export function setupMediaSession(
  track: Track | null,
  callbacks: MediaSessionCallbacks
): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return
  }

  if (!track) {
    navigator.mediaSession.metadata = null
    return
  }

  // Set metadata
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.name,
    artist: track.artist || "Artista Desconhecido",
    album: "",
    artwork: track.cover
      ? [
          { src: track.cover, sizes: "512x512", type: "image/jpeg" },
          { src: track.cover, sizes: "256x256", type: "image/jpeg" },
        ]
      : [
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-256.png", sizes: "256x256", type: "image/png" },
        ],
  })

  // Set action handlers
  const actionHandlers: [MediaSessionAction, MediaSessionActionHandler][] = [
    ["play", () => {
      callbacks.onPlay()
      navigator.mediaSession.playbackState = "playing"
    }],
    ["pause", () => {
      callbacks.onPause()
      navigator.mediaSession.playbackState = "paused"
    }],
    ["previoustrack", callbacks.onPrev],
    ["nexttrack", callbacks.onNext],
    ["seekbackward", (details) => {
      const skipTime = details.seekOffset || 10
      const newTime = Math.max(callbacks.getCurrentTime() - skipTime, 0)
      callbacks.onSeek(newTime)
      updatePositionState(callbacks.getDuration(), newTime)
    }],
    ["seekforward", (details) => {
      const skipTime = details.seekOffset || 10
      const newTime = Math.min(callbacks.getCurrentTime() + skipTime, callbacks.getDuration())
      callbacks.onSeek(newTime)
      updatePositionState(callbacks.getDuration(), newTime)
    }],
    ["seekto", (details) => {
      if (details.seekTime !== undefined) {
        callbacks.onSeek(details.seekTime)
        updatePositionState(callbacks.getDuration(), details.seekTime)
      }
    }],
  ]

  for (const [action, handler] of actionHandlers) {
    try {
      navigator.mediaSession.setActionHandler(action, handler)
    } catch (err) {
      console.warn(`MediaSession action "${action}" not supported:`, err)
    }
  }

  // Set initial position state
  updatePositionState(callbacks.getDuration(), callbacks.getCurrentTime())
}

export function updatePositionState(duration: number, position: number): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return
  }

  if ("setPositionState" in navigator.mediaSession) {
    try {
      navigator.mediaSession.setPositionState({
        duration: duration || 0,
        playbackRate: 1,
        position: position || 0,
      })
    } catch (err) {
      console.warn("Failed to update position state:", err)
    }
  }
}

export function updatePlaybackState(isPlaying: boolean): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return
  }

  navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused"
}

export function clearMediaSession(): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return
  }

  navigator.mediaSession.metadata = null

  const actions: MediaSessionAction[] = [
    "play", "pause", "previoustrack", "nexttrack", 
    "seekbackward", "seekforward", "seekto"
  ]

  for (const action of actions) {
    try {
      navigator.mediaSession.setActionHandler(action, null)
    } catch {
      // Ignore errors
    }
  }
}
