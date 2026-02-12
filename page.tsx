"use client"

import React from "react"

import { useEffect, useRef, useState, useCallback } from "react"
import Script from "next/script"
import {
  FolderOpen,
  FolderUp,
  Music2,
  ImageIcon,
  ListMusic,
  Disc3,
  Trash2,
} from "lucide-react"
import { ImportNotification } from "@/components/import-notification"
import { PlayerControls } from "@/components/player-controls"
import { Playlist } from "@/components/playlist"
import { ScanningIndicator } from "@/components/scanning-indicator"
import { LoadingBar } from "@/components/loading-bar"
import type { Track } from "@/lib/music-store"
import {
  extractCoverAndArtist,
  scanDirectory,
  collectMp3Entries,
} from "@/lib/music-store"
import {
  saveTracksToDB,
  loadTracksFromDB,
  saveWallpaperToDB,
  loadWallpaperFromDB,
  saveDirectoryHandle,
  getStoredDirectoryHandle,
  clearDirectoryHandle,
} from "@/lib/music-storage"
import {
  setupMediaSession,
  updatePositionState,
  updatePlaybackState,
  clearMediaSession,
} from "@/lib/media-session"

declare class ColorThief {
  getColor(img: HTMLImageElement): [number, number, number]
}

const DEFAULT_ACCENT = "#1db954"
const SCAN_INTERVAL = 5000

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const bgInputRef = useRef<HTMLInputElement>(null)

  const [tracks, setTracks] = useState<Track[]>([])
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT)
  const [searchTerm, setSearchTerm] = useState("")

  const [showNotification, setShowNotification] = useState(false)
  const [hasStoredHandle, setHasStoredHandle] = useState(false)
  const [dirHandle, setDirHandle] =
    useState<FileSystemDirectoryHandle | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [newTracksCount, setNewTracksCount] = useState(0)
  const [scriptsLoaded, setScriptsLoaded] = useState(false)
  const [isRestoring, setIsRestoring] = useState(true)

  // Loading bar state
  const [isLoading, setIsLoading] = useState(false)
  const [loadedCount, setLoadedCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)

  // Wallpaper
  const [wallpaper, setWallpaper] = useState<string | null>(null)

  // Mobile view: "player" or "playlist"
  const [mobileView, setMobileView] = useState<"player" | "playlist">(
    "player"
  )

  const tracksRef = useRef<Track[]>([])
  tracksRef.current = tracks

  // Load saved data on mount
  useEffect(() => {
    async function restoreData() {
      try {
        // Restore tracks
        const savedTracks = await loadTracksFromDB()
        if (savedTracks.length > 0) {
          setTracks(savedTracks)
        }

        // Restore wallpaper
        const savedWallpaper = await loadWallpaperFromDB()
        if (savedWallpaper) {
          setWallpaper(savedWallpaper)
        }

        // Check for stored directory handle
        const stored = await getStoredDirectoryHandle()
        if (stored) {
          setHasStoredHandle(true)
          setDirHandle(stored)
          // Auto-scan on startup
          setTimeout(() => {
            scanForNewFiles(stored)
          }, 1000)
        }
      } catch (err) {
        console.warn("Erro ao restaurar dados:", err)
      } finally {
        setIsRestoring(false)
        setShowNotification(true)
      }
    }
    restoreData()
  }, [])

  // Save tracks to IndexedDB whenever they change
  useEffect(() => {
    if (!isRestoring && tracks.length > 0) {
      saveTracksToDB(tracks)
    }
  }, [tracks, isRestoring])

  // Save wallpaper to IndexedDB whenever it changes
  useEffect(() => {
    if (!isRestoring) {
      saveWallpaperToDB(wallpaper)
    }
  }, [wallpaper, isRestoring])

  // Process a single file into a track
  const processOneFile = useCallback(
    async (file: File, name: string): Promise<Track> => {
      const { cover, artist } = await extractCoverAndArtist(file)
      return {
        id: `${Date.now()}-${Math.random()}`,
        name: name.replace(/\.mp3$/i, ""),
        url: URL.createObjectURL(file),
        cover,
        artist,
        fileName: name,
      }
    },
    []
  )

  // Full import with progress bar
  const importWithProgress = useCallback(
    async (
      handle: FileSystemDirectoryHandle,
      existingNames?: Set<string>
    ) => {
      setIsLoading(true)
      setLoadedCount(0)
      setTotalCount(0)

      try {
        const entries = await collectMp3Entries(handle, existingNames)
        setTotalCount(entries.length)

        if (entries.length === 0) {
          setIsLoading(false)
          return
        }

        const newTracks: Track[] = []
        for (let i = 0; i < entries.length; i++) {
          const fileHandle = entries[i]
          const file = await fileHandle.getFile()
          const track = await processOneFile(file, file.name)
          newTracks.push(track)
          setLoadedCount(i + 1)
        }

        setTracks((prev) => [...prev, ...newTracks])
      } catch (err) {
        console.warn("Erro ao importar:", err)
      }

      setIsLoading(false)
    },
    [processOneFile]
  )

  // Scan directory for new files (background auto-scan)
  const scanForNewFiles = useCallback(
    async (handle: FileSystemDirectoryHandle) => {
      setIsScanning(true)
      try {
        const existingNames = new Set(
          tracksRef.current.map((t) => t.fileName)
        )
        const newFiles = await scanDirectory(handle, existingNames)
        if (newFiles.length > 0) {
          const newTracks: Track[] = []
          for (const { file, name } of newFiles) {
            const track = await processOneFile(file, name)
            newTracks.push(track)
          }
          setTracks((prev) => [...prev, ...newTracks])
          setNewTracksCount(newFiles.length)
          setTimeout(() => setNewTracksCount(0), 3000)
        }
      } catch (err) {
        console.warn("Erro ao escanear pasta:", err)
      }
      setIsScanning(false)
    },
    [processOneFile]
  )

  // Auto-scan interval
  useEffect(() => {
    if (!dirHandle) return
    const interval = setInterval(() => {
      scanForNewFiles(dirHandle)
    }, SCAN_INTERVAL)
    return () => clearInterval(interval)
  }, [dirHandle, scanForNewFiles])

  // Handle accepting import
  const handleAcceptImport = async () => {
    setShowNotification(false)

    try {
      if (hasStoredHandle) {
        const stored = await getStoredDirectoryHandle()
        if (stored) {
          const permStatus = await (
            stored as FileSystemDirectoryHandle & {
              queryPermission: (opts: { mode: string }) => Promise<string>
              requestPermission: (opts: { mode: string }) => Promise<string>
            }
          ).queryPermission({ mode: "read" })

          if (permStatus === "granted") {
            setDirHandle(stored)
            importWithProgress(stored)
            return
          }

          const reqStatus = await (
            stored as FileSystemDirectoryHandle & {
              requestPermission: (opts: { mode: string }) => Promise<string>
            }
          ).requestPermission({ mode: "read" })

          if (reqStatus === "granted") {
            setDirHandle(stored)
            importWithProgress(stored)
            return
          }
        }
      }

      // @ts-expect-error - showDirectoryPicker not in TS types
      const handle = await window.showDirectoryPicker({ mode: "read" })
      setDirHandle(handle)
      await saveDirectoryHandle(handle)
      importWithProgress(handle)
    } catch (err) {
      console.warn("Importacao cancelada:", err)
    }
  }

  // Extract dominant color
  const extractColor = useCallback((coverUrl: string) => {
    if (!coverUrl) {
      setAccentColor(DEFAULT_ACCENT)
      return
    }
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.src = coverUrl
    img.onload = () => {
      try {
        const colorThief = new ColorThief()
        const color = colorThief.getColor(img)
        setAccentColor(`rgb(${color[0]}, ${color[1]}, ${color[2]})`)
      } catch {
        setAccentColor(DEFAULT_ACCENT)
      }
    }
    img.onerror = () => setAccentColor(DEFAULT_ACCENT)
  }, [])

  const loadAndPlay = useCallback(
    (index: number) => {
      const audio = audioRef.current
      if (!audio || !tracks[index]) return
      audio.src = tracks[index].url
      audio.play()
      setIsPlaying(true)
      setCurrentTrackIndex(index)
      extractColor(tracks[index].cover || "")
    },
    [tracks, extractColor]
  )

  // Audio events
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
      setDuration(audio.duration || 0)
      updatePositionState(audio.duration || 0, audio.currentTime)
    }

    const handleEnded = () => {
      if (tracks.length > 0) {
        const next = (currentTrackIndex + 1) % tracks.length
        setCurrentTrackIndex(next)
        loadAndPlay(next)
      }
    }

    audio.addEventListener("timeupdate", handleTimeUpdate)
    audio.addEventListener("ended", handleEnded)
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate)
      audio.removeEventListener("ended", handleEnded)
    }
  }, [tracks.length, currentTrackIndex, loadAndPlay])

  // Load first track when tracks appear
  useEffect(() => {
    if (tracks.length === 1 && currentTrackIndex === 0) {
      const audio = audioRef.current
      if (audio && !audio.src) {
        audio.src = tracks[0].url
        extractColor(tracks[0].cover || "")
      }
    }
  }, [tracks, currentTrackIndex, extractColor])

  // Setup MediaSession
  useEffect(() => {
    const currentTrack = tracks[currentTrackIndex]
    if (currentTrack) {
      setupMediaSession(currentTrack, {
        onPlay: () => {
          audioRef.current?.play()
          setIsPlaying(true)
        },
        onPause: () => {
          audioRef.current?.pause()
          setIsPlaying(false)
        },
        onNext: handleNext,
        onPrev: handlePrev,
        onSeek: handleSeek,
        getCurrentTime: () => currentTime,
        getDuration: () => duration,
      })
    } else {
      clearMediaSession()
    }

    return () => {
      clearMediaSession()
    }
  }, [tracks, currentTrackIndex, currentTime, duration])

  // Update playback state
  useEffect(() => {
    updatePlaybackState(isPlaying)
  }, [isPlaying])

  // Manual file upload with progress
  const handleFileUpload = async (files: FileList) => {
    const mp3Files = Array.from(files).filter((f) =>
      f.name.toLowerCase().endsWith(".mp3")
    )
    if (mp3Files.length === 0) return

    setIsLoading(true)
    setLoadedCount(0)
    setTotalCount(mp3Files.length)

    const newTracks: Track[] = []
    for (let i = 0; i < mp3Files.length; i++) {
      const track = await processOneFile(mp3Files[i], mp3Files[i].name)
      newTracks.push(track)
      setLoadedCount(i + 1)
    }

    setTracks((prev) => {
      const updated = [...prev, ...newTracks]
      if (prev.length === 0 && updated.length > 0) {
        const audio = audioRef.current
        if (audio) {
          audio.src = updated[0].url
          extractColor(updated[0].cover || "")
        }
      }
      return updated
    })

    setIsLoading(false)
  }

  // Wallpaper change
  const handleWallpaperChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setWallpaper(url)
    }
  }

  const handlePlayPause = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play()
      setIsPlaying(true)
    } else {
      audio.pause()
      setIsPlaying(false)
    }
  }

  const handleNext = () => {
    if (tracks.length === 0) return
    const next = (currentTrackIndex + 1) % tracks.length
    loadAndPlay(next)
  }

  const handlePrev = () => {
    if (tracks.length === 0) return
    const prev =
      (currentTrackIndex - 1 + tracks.length) % tracks.length
    loadAndPlay(prev)
  }

  const handleSeek = (time: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = time
    setCurrentTime(time)
  }

  const handleSelectTrack = (trackId: string) => {
    const index = tracks.findIndex((t) => t.id === trackId)
    if (index >= 0) {
      loadAndPlay(index)
      setMobileView("player")
    }
  }

  const handleClearAll = async () => {
    setTracks([])
    setCurrentTrackIndex(0)
    setIsPlaying(false)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ""
    }
    await clearDirectoryHandle()
    setDirHandle(null)
    setHasStoredHandle(false)
  }

  const currentTrack = tracks[currentTrackIndex] || null

  return (
    <>
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/color-thief/2.3.2/color-thief.umd.js"
        strategy="afterInteractive"
      />
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/jsmediatags/3.9.5/jsmediatags.min.js"
        strategy="afterInteractive"
        onLoad={() => setScriptsLoaded(true)}
      />

      {/* Root container */}
      <div
        className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-black"
        style={
          wallpaper
            ? {
                backgroundImage: `url(${wallpaper})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        {/* Wallpaper overlay when custom bg is set */}
        {wallpaper && (
          <div className="pointer-events-none absolute inset-0 bg-black/60" />
        )}

        {/* ===== DESKTOP LAYOUT ===== */}
        <div className="relative z-10 hidden h-full flex-col md:flex">
          {/* Top area: sidebar + main */}
          <div className="flex min-h-0 flex-1 gap-2 p-2 pb-0">
            {/* Sidebar */}
            <div className="w-[340px] flex-shrink-0">
              <Playlist
                tracks={tracks}
                currentTrackId={currentTrack?.id || null}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onSelectTrack={handleSelectTrack}
              />
            </div>

            {/* Main content area */}
            <div
              className="flex flex-1 flex-col items-center overflow-y-auto rounded-lg"
              style={{
                background: currentTrack?.cover
                  ? `linear-gradient(180deg, ${accentColor}44 0%, ${wallpaper ? "transparent" : "hsl(0 0% 7%)"} 50%)`
                  : wallpaper
                    ? "rgba(0,0,0,0.4)"
                    : "hsl(0 0% 7%)",
              }}
            >
              {/* Header buttons */}
              <div className="w-full px-8 pt-6 pb-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-full bg-[hsl(0_0%_13%)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[hsl(0_0%_18%)]"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Musicas
                  </button>
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-full bg-[hsl(0_0%_13%)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[hsl(0_0%_18%)]"
                  >
                    <FolderUp className="h-4 w-4" />
                    Pasta
                  </button>
                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-full bg-[hsl(0_0%_13%)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[hsl(0_0%_18%)]"
                  >
                    <ImageIcon className="h-4 w-4" />
                    Wallpaper
                  </button>
                  {wallpaper && (
                    <button
                      type="button"
                      onClick={() => setWallpaper(null)}
                      className="rounded-full bg-[hsl(0_0%_13%)] px-4 py-2 text-sm font-medium text-[hsl(0_0%_50%)] transition-colors hover:bg-[hsl(0_0%_18%)] hover:text-white"
                    >
                      Remover fundo
                    </button>
                  )}
                  {tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="ml-auto flex items-center gap-2 rounded-full bg-red-500/20 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/30"
                    >
                      <Trash2 className="h-4 w-4" />
                      Limpar tudo
                    </button>
                  )}
                </div>
              </div>

              {/* Current track display */}
              <div className="flex w-full max-w-2xl flex-col items-center px-8 py-8">
                {/* Cover art */}
                <div className="mb-8 aspect-square w-full max-w-[360px] overflow-hidden rounded-lg shadow-2xl shadow-black/60">
                  {currentTrack?.cover ? (
                    <img
                      src={currentTrack.cover}
                      alt={currentTrack.name}
                      className="h-full w-full object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[hsl(0_0%_13%)]">
                      <Music2 className="h-20 w-20 text-[hsl(0_0%_30%)]" />
                    </div>
                  )}
                </div>

                {/* Track info */}
                <div className="mb-2 w-full max-w-[360px] text-left">
                  <h2 className="truncate text-2xl font-bold text-white">
                    {currentTrack?.name || "Nenhuma musica"}
                  </h2>
                  <p className="truncate text-sm text-[hsl(0_0%_60%)]">
                    {currentTrack?.artist || "Autor desconhecido"}
                  </p>
                </div>
              </div>

              {/* Empty state */}
              {tracks.length === 0 && (
                <div className="flex flex-col items-center gap-4 py-12">
                  <Music2 className="h-16 w-16 text-[hsl(0_0%_25%)]" />
                  <p className="text-lg text-[hsl(0_0%_50%)]">
                    Adicione musicas para comecar
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 rounded-full bg-[#1db954] px-6 py-3 text-sm font-bold text-black transition-all hover:scale-105 hover:bg-[#1ed760]"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Carregar musicas
                    </button>
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      className="flex items-center gap-2 rounded-full border border-[hsl(0_0%_30%)] bg-transparent px-6 py-3 text-sm font-bold text-white transition-colors hover:border-white"
                    >
                      <FolderUp className="h-4 w-4" />
                      Carregar pasta
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom player bar - Desktop */}
          <div className="flex h-[90px] flex-shrink-0 items-center border-t border-[hsl(0_0%_12%)] bg-black/90 px-4">
            {/* Left: current track info */}
            <div className="flex w-[300px] items-center gap-3">
              {currentTrack?.cover ? (
                <img
                  src={currentTrack.cover}
                  alt={currentTrack.name}
                  className="h-14 w-14 flex-shrink-0 rounded object-cover"
                  crossOrigin="anonymous"
                />
              ) : (
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded bg-[hsl(0_0%_13%)]">
                  <Music2 className="h-6 w-6 text-[hsl(0_0%_30%)]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {currentTrack?.name || "Nenhuma musica"}
                </p>
                <p className="truncate text-xs text-[hsl(0_0%_50%)]">
                  {currentTrack?.artist || "Autor desconhecido"}
                </p>
              </div>
            </div>

            {/* Center: controls */}
            <div className="flex flex-1 justify-center">
              <div className="w-full max-w-[600px]">
                <PlayerControls
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  duration={duration}
                  accentColor={accentColor}
                  onPlayPause={handlePlayPause}
                  onNext={handleNext}
                  onPrev={handlePrev}
                  onSeek={handleSeek}
                />
              </div>
            </div>

            {/* Right: spacer */}
            <div className="w-[300px]" />
          </div>
        </div>

        {/* ===== MOBILE LAYOUT ===== */}
        <div className="relative z-10 flex h-full flex-col md:hidden">
          {/* Mobile content area */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Player view */}
            {mobileView === "player" && (
              <div
                className="flex flex-1 flex-col items-center overflow-y-auto px-4 pt-4 pb-2"
                style={{
                  background: currentTrack?.cover
                    ? `linear-gradient(180deg, ${accentColor}55 0%, ${wallpaper ? "transparent" : "hsl(0 0% 4%)"} 60%)`
                    : wallpaper
                      ? "rgba(0,0,0,0.5)"
                      : "hsl(0 0% 4%)",
                }}
              >
                {/* Mobile top buttons */}
                <div className="mb-4 flex w-full items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-full bg-[hsl(0_0%_13%)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Musicas
                  </button>
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-full bg-[hsl(0_0%_13%)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <FolderUp className="h-3.5 w-3.5" />
                    Pasta
                  </button>
                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-full bg-[hsl(0_0%_13%)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Fundo
                  </button>
                  {tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="ml-auto flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Cover art - mobile */}
                <div className="mb-6 aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl shadow-2xl shadow-black/60">
                  {currentTrack?.cover ? (
                    <img
                      src={currentTrack.cover}
                      alt={currentTrack.name}
                      className="h-full w-full object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[hsl(0_0%_13%)]">
                      <Music2 className="h-16 w-16 text-[hsl(0_0%_30%)]" />
                    </div>
                  )}
                </div>

                {/* Track info - mobile */}
                <div className="mb-6 w-full max-w-[320px]">
                  <h2 className="truncate text-xl font-bold text-white">
                    {currentTrack?.name || "Nenhuma musica"}
                  </h2>
                  <p className="truncate text-sm text-[hsl(0_0%_60%)]">
                    {currentTrack?.artist || "Autor desconhecido"}
                  </p>
                </div>

                {/* Controls - mobile (inline) */}
                <div className="w-full max-w-[320px]">
                  <PlayerControls
                    isPlaying={isPlaying}
                    currentTime={currentTime}
                    duration={duration}
                    accentColor={accentColor}
                    onPlayPause={handlePlayPause}
                    onNext={handleNext}
                    onPrev={handlePrev}
                    onSeek={handleSeek}
                    mobile
                  />
                </div>

                {/* Empty state - mobile */}
                {tracks.length === 0 && (
                  <div className="flex flex-col items-center gap-3 pt-8">
                    <Music2 className="h-12 w-12 text-[hsl(0_0%_25%)]" />
                    <p className="text-sm text-[hsl(0_0%_50%)]">
                      Adicione musicas para comecar
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 rounded-full bg-[#1db954] px-5 py-2.5 text-sm font-bold text-black transition-all hover:bg-[#1ed760]"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Carregar musicas
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Playlist view - mobile */}
            {mobileView === "playlist" && (
              <div className="flex flex-1 flex-col overflow-hidden">
                <Playlist
                  tracks={tracks}
                  currentTrackId={currentTrack?.id || null}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  onSelectTrack={handleSelectTrack}
                />
              </div>
            )}
          </div>

          {/* Mobile bottom: mini-player + tab bar */}
          <div className="flex-shrink-0 bg-black/95">
            {/* Mini player info (when on playlist view, tapping goes to player) */}
            {mobileView === "playlist" && currentTrack && (
              <button
                type="button"
                onClick={() => setMobileView("player")}
                className="flex w-full items-center gap-3 border-b border-[hsl(0_0%_12%)] px-4 py-2"
              >
                {currentTrack.cover ? (
                  <img
                    src={currentTrack.cover}
                    alt={currentTrack.name}
                    className="h-10 w-10 flex-shrink-0 rounded object-cover"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-[hsl(0_0%_13%)]">
                    <Music2 className="h-5 w-5 text-[hsl(0_0%_30%)]" />
                  </div>
                )}
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-medium text-white">
                    {currentTrack.name}
                  </p>
                  <p className="truncate text-xs text-[hsl(0_0%_50%)]">
                    {currentTrack.artist}
                  </p>
                </div>
                {isPlaying && (
                  <Disc3
                    className="h-5 w-5 animate-spin text-[#1db954]"
                    style={{ animationDuration: "3s" }}
                  />
                )}
              </button>
            )}

            {/* Tab bar */}
            <div className="flex items-center border-t border-[hsl(0_0%_10%)]">
              <button
                type="button"
                onClick={() => setMobileView("player")}
                className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
                  mobileView === "player"
                    ? "text-white"
                    : "text-[hsl(0_0%_50%)]"
                }`}
              >
                <Disc3 className="h-5 w-5" />
                Player
              </button>
              <button
                type="button"
                onClick={() => setMobileView("playlist")}
                className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
                  mobileView === "playlist"
                    ? "text-white"
                    : "text-[hsl(0_0%_50%)]"
                }`}
              >
                <ListMusic className="h-5 w-5" />
                Biblioteca
              </button>
            </div>
          </div>
        </div>

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".mp3"
          className="hidden"
          onChange={(e) =>
            e.target.files && handleFileUpload(e.target.files)
          }
        />
        <input
          ref={folderInputRef}
          type="file"
          // @ts-expect-error - webkitdirectory
          webkitdirectory=""
          directory=""
          multiple
          accept=".mp3"
          className="hidden"
          onChange={(e) =>
            e.target.files && handleFileUpload(e.target.files)
          }
        />
        <input
          ref={bgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleWallpaperChange}
        />

        {/* Hidden audio */}
        <audio ref={audioRef} className="hidden" />

        {/* Import notification */}
        {showNotification && scriptsLoaded && !isRestoring && (
          <ImportNotification
            onAccept={handleAcceptImport}
            onDismiss={() => setShowNotification(false)}
            hasStoredHandle={hasStoredHandle}
          />
        )}

        {/* Scanning indicator */}
        <ScanningIndicator
          isScanning={isScanning}
          newTracksCount={newTracksCount}
        />

        {/* Loading progress bar */}
        <LoadingBar
          loaded={loadedCount}
          total={totalCount}
          isVisible={isLoading}
        />
      </div>
    </>
  )
}
