"use client"

export interface Track {
  id: string
  name: string
  url: string
  cover: string | null
  artist: string
  fileName: string
}

export async function extractCoverAndArtist(
  file: File
): Promise<{ cover: string | null; artist: string }> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("jsmediatags" in window)) {
      resolve({ cover: null, artist: "" })
      return
    }

    const jsmediatags = (window as any).jsmediatags

    jsmediatags.read(file, {
      onSuccess: (tag: any) => {
        const { tags } = tag
        let cover: string | null = null
        let artist = tags.artist || ""

        if (tags.picture) {
          const { data, format } = tags.picture
          const byteArray = new Uint8Array(data)
          const blob = new Blob([byteArray], { type: format })
          cover = URL.createObjectURL(blob)
        }

        resolve({ cover, artist })
      },
      onError: () => {
        resolve({ cover: null, artist: "" })
      },
    })
  })
}

export async function scanDirectory(
  dirHandle: FileSystemDirectoryHandle,
  existingNames: Set<string>
): Promise<{ file: File; name: string }[]> {
  const newFiles: { file: File; name: string }[] = []

  async function scan(handle: FileSystemDirectoryHandle, path = "") {
    for await (const entry of handle.values()) {
      const entryPath = path ? `${path}/${entry.name}` : entry.name

      if (entry.kind === "directory") {
        await scan(entry as FileSystemDirectoryHandle, entryPath)
      } else if (
        entry.kind === "file" &&
        entry.name.toLowerCase().endsWith(".mp3") &&
        !existingNames.has(entryPath)
      ) {
        const fileHandle = entry as FileSystemFileHandle
        const file = await fileHandle.getFile()
        newFiles.push({ file, name: entryPath })
      }
    }
  }

  await scan(dirHandle)
  return newFiles
}

export async function collectMp3Entries(
  dirHandle: FileSystemDirectoryHandle,
  existingNames?: Set<string>
): Promise<FileSystemFileHandle[]> {
  const entries: FileSystemFileHandle[] = []

  async function collect(handle: FileSystemDirectoryHandle, path = "") {
    for await (const entry of handle.values()) {
      const entryPath = path ? `${path}/${entry.name}` : entry.name

      if (entry.kind === "directory") {
        await collect(entry as FileSystemDirectoryHandle, entryPath)
      } else if (
        entry.kind === "file" &&
        entry.name.toLowerCase().endsWith(".mp3") &&
        (!existingNames || !existingNames.has(entryPath))
      ) {
        entries.push(entry as FileSystemFileHandle)
      }
    }
  }

  await collect(dirHandle)
  return entries
}
