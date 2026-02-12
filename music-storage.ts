"use client"

import type { Track } from "./music-store"

const DB_NAME = "galactic-player-db"
const DB_VERSION = 1
const TRACKS_STORE = "tracks"
const WALLPAPER_STORE = "wallpaper"
const HANDLE_STORE = "directory-handle"

interface StoredTrack {
  id: string
  name: string
  artist: string
  cover: string | null
  fileName: string
  audioData: ArrayBuffer
}

export async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        db.createObjectStore(TRACKS_STORE, { keyPath: "id" })
      }
      if (!db.objectStoreNames.contains(WALLPAPER_STORE)) {
        db.createObjectStore(WALLPAPER_STORE, { keyPath: "id" })
      }
      if (!db.objectStoreNames.contains(HANDLE_STORE)) {
        db.createObjectStore(HANDLE_STORE, { keyPath: "id" })
      }
    }
  })
}

export async function saveTracksToDB(tracks: Track[]): Promise<void> {
  const db = await openDB()
  const transaction = db.transaction([TRACKS_STORE], "readwrite")
  const store = transaction.objectStore(TRACKS_STORE)

  // Clear existing tracks
  await new Promise<void>((resolve, reject) => {
    const clearRequest = store.clear()
    clearRequest.onsuccess = () => resolve()
    clearRequest.onerror = () => reject(clearRequest.error)
  })

  // Store new tracks with audio data
  for (const track of tracks) {
    try {
      const response = await fetch(track.url)
      const audioData = await response.arrayBuffer()

      const storedTrack: StoredTrack = {
        id: track.id,
        name: track.name,
        artist: track.artist,
        cover: track.cover,
        fileName: track.fileName,
        audioData: audioData
      }

      await new Promise<void>((resolve, reject) => {
        const request = store.put(storedTrack)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (err) {
      console.warn("Failed to store track:", track.name, err)
    }
  }
}

export async function loadTracksFromDB(): Promise<Track[]> {
  const db = await openDB()
  const transaction = db.transaction([TRACKS_STORE], "readonly")
  const store = transaction.objectStore(TRACKS_STORE)

  const storedTracks: StoredTrack[] = await new Promise((resolve, reject) => {
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result as StoredTrack[])
    request.onerror = () => reject(request.error)
  })

  return storedTracks.map(track => ({
    id: track.id,
    name: track.name,
    artist: track.artist,
    cover: track.cover,
    fileName: track.fileName,
    url: URL.createObjectURL(new Blob([track.audioData], { type: "audio/mpeg" }))
  }))
}

export async function saveWallpaperToDB(wallpaperUrl: string | null): Promise<void> {
  const db = await openDB()
  const transaction = db.transaction([WALLPAPER_STORE], "readwrite")
  const store = transaction.objectStore(WALLPAPER_STORE)

  if (wallpaperUrl) {
    try {
      const response = await fetch(wallpaperUrl)
      const imageData = await response.arrayBuffer()

      await new Promise<void>((resolve, reject) => {
        const request = store.put({ id: "wallpaper", data: imageData })
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    } catch (err) {
      console.warn("Failed to store wallpaper:", err)
    }
  } else {
    await new Promise<void>((resolve, reject) => {
      const request = store.delete("wallpaper")
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }
}

export async function loadWallpaperFromDB(): Promise<string | null> {
  try {
    const db = await openDB()
    const transaction = db.transaction([WALLPAPER_STORE], "readonly")
    const store = transaction.objectStore(WALLPAPER_STORE)

    const result = await new Promise<{ data: ArrayBuffer } | undefined>((resolve, reject) => {
      const request = store.get("wallpaper")
      request.onsuccess = () => resolve(request.result as { data: ArrayBuffer } | undefined)
      request.onerror = () => reject(request.error)
    })

    if (result?.data) {
      return URL.createObjectURL(new Blob([result.data], { type: "image/jpeg" }))
    }
  } catch (err) {
    console.warn("Failed to load wallpaper:", err)
  }
  return null
}

export async function clearStoredTracks(): Promise<void> {
  const db = await openDB()
  const transaction = db.transaction([TRACKS_STORE], "readwrite")
  const store = transaction.objectStore(TRACKS_STORE)

  await new Promise<void>((resolve, reject) => {
    const request = store.clear()
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function saveDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDB()
  const transaction = db.transaction([HANDLE_STORE], "readwrite")
  const store = transaction.objectStore(HANDLE_STORE)

  await new Promise<void>((resolve, reject) => {
    const request = store.put({ id: "handle", handle })
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function getStoredDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openDB()
    const transaction = db.transaction([HANDLE_STORE], "readonly")
    const store = transaction.objectStore(HANDLE_STORE)

    const result = await new Promise<{ handle: FileSystemDirectoryHandle } | undefined>((resolve, reject) => {
      const request = store.get("handle")
      request.onsuccess = () => resolve(request.result as { handle: FileSystemDirectoryHandle } | undefined)
      request.onerror = () => reject(request.error)
    })

    return result?.handle || null
  } catch {
    return null
  }
}

export async function clearDirectoryHandle(): Promise<void> {
  const db = await openDB()
  const transaction = db.transaction([HANDLE_STORE], "readwrite")
  const store = transaction.objectStore(HANDLE_STORE)

  await new Promise<void>((resolve, reject) => {
    const request = store.delete("handle")
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}
