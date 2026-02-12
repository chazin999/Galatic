"use client"

import { FolderOpen, Music, X, FolderSync } from "lucide-react"

interface ImportNotificationProps {
  onAccept: () => void
  onDismiss: () => void
  hasStoredHandle: boolean
}

export function ImportNotification({
  onAccept,
  onDismiss,
  hasStoredHandle,
}: ImportNotificationProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative mx-4 w-full max-w-md overflow-hidden rounded-2xl border border-[hsl(0_0%_15%)] bg-[hsl(0_0%_7%)] shadow-2xl">
        {/* Close button */}
        <button
          type="button"
          onClick={onDismiss}
          className="absolute right-3 top-3 rounded-full bg-transparent p-1.5 text-[hsl(0_0%_50%)] transition-colors hover:bg-[hsl(0_0%_15%)] hover:text-white"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Icon */}
        <div className="flex flex-col items-center px-6 pt-8">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#1db954]/20">
            <Music className="h-8 w-8 text-[#1db954]" />
          </div>

          <h2 className="mb-2 text-center text-xl font-bold text-white">
            {hasStoredHandle
              ? "Reconectar pasta de músicas?"
              : "Importar músicas automaticamente?"}
          </h2>
          <p className="mb-6 text-center text-sm leading-relaxed text-[hsl(0_0%_60%)]">
            {hasStoredHandle
              ? "Detectamos uma pasta de músicas salva anteriormente. Deseja reconectar para importar automaticamente?"
              : "Selecione uma pasta com suas músicas e o player vai importar tudo automaticamente. Novas músicas adicionadas à pasta aparecerão sozinhas!"}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 border-t border-[hsl(0_0%_15%)] bg-[hsl(0_0%_5%)] p-4">
          <button
            type="button"
            onClick={onAccept}
            className="flex items-center justify-center gap-2 rounded-full bg-[#1db954] px-4 py-3 text-sm font-semibold text-black transition-all hover:bg-[#1ed760] hover:scale-[1.02]"
          >
            {hasStoredHandle ? (
              <FolderSync className="h-4 w-4" />
            ) : (
              <FolderOpen className="h-4 w-4" />
            )}
            {hasStoredHandle ? "Reconectar pasta" : "Selecionar pasta de músicas"}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full bg-transparent px-4 py-2.5 text-sm font-medium text-[hsl(0_0%_60%)] transition-colors hover:text-white"
          >
            Agora não, importar manualmente
          </button>
        </div>
      </div>
    </div>
  )
}
