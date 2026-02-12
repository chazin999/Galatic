"use client"

import { Search, Music2, Library } from "lucide-react"
import type { Track } from "@/lib/music-store"

interface PlaylistProps {
  tracks: Track[]
  currentTrackId: string | null
  searchTerm: string
  onSearchChange: (term: string) => void
  onSelectTrack: (trackId: string) => void
}

export function Playlist({
  tracks,
  currentTrackId,
  searchTerm,
  onSearchChange,
  onSelectTrack,
}: PlaylistProps) {
  const filtered = tracks.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.artist.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.id === currentTrackId
  )

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg bg-[hsl(0_0%_7%)]">
      {/* Library header */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <Library className="h-5 w-5 text-[hsl(0_0%_67%)]" />
        <span className="text-sm font-bold text-[hsl(0_0%_67%)]">
          Sua Biblioteca
        </span>
        <span className="ml-auto text-xs text-[hsl(0_0%_50%)]">
          {tracks.length} musicas
        </span>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(0_0%_50%)]" />
          <input
            type="text"
            placeholder="Procurar na biblioteca..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-md bg-[hsl(0_0%_13%)] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-[hsl(0_0%_40%)] focus:outline-none focus:ring-1 focus:ring-[hsl(0_0%_30%)]"
          />
        </div>
      </div>

      {/* Track list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 pb-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[hsl(0_0%_50%)]">
            <Music2 className="mb-3 h-10 w-10 opacity-40" />
            <p className="text-sm">
              {tracks.length === 0
                ? "Nenhuma musica carregada"
                : "Nenhuma musica encontrada"}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filtered.map((track) => {
              const isActive = track.id === currentTrackId
              return (
                <button
                  type="button"
                  key={track.id}
                  onClick={() => onSelectTrack(track.id)}
                  className={`flex items-center gap-3 rounded-md p-2 text-left transition-colors ${
                    isActive
                      ? "bg-[hsl(0_0%_18%)]"
                      : "hover:bg-[hsl(0_0%_13%)]"
                  }`}
                >
                  {track.cover ? (
                    <img
                      src={track.cover}
                      alt={track.name}
                      className="h-11 w-11 flex-shrink-0 rounded object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded bg-[hsl(0_0%_18%)]">
                      <Music2 className="h-5 w-5 text-[hsl(0_0%_40%)]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`truncate text-sm font-medium ${
                        isActive ? "text-[#1db954]" : "text-white"
                      }`}
                    >
                      {track.name}
                    </div>
                    <div className="truncate text-xs text-[hsl(0_0%_50%)]">
                      {track.artist || "Artista Desconhecido"}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
