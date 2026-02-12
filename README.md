# Player de Música Galáctico - Atualizações

## 🆕 Novas Funcionalidades Implementadas

### 1. Persistência de Dados (IndexedDB)
As músicas e o wallpaper agora são salvos automaticamente no navegador usando IndexedDB. Mesmo após recarregar a página ou fechar o navegador, seus dados permanecem intactos.

**O que é persistido:**
- ✅ Todas as músicas importadas (áudio + metadados)
- ✅ Capas das músicas (album art)
- ✅ Wallpaper personalizado
- ✅ Handle da pasta de músicas (para auto-scan)

### 2. Notificações Nativas do Dispositivo (MediaSession API)
Quando uma música está tocando, aparece uma notificação nativa no dispositivo com:
- 🎵 Nome da música e artista
- 🖼️ Capa do álbum
- ⏯️ Botões de Play/Pause
- ⏭️ Próxima música / Música anterior
- ⏪ Avançar/Voltar 10 segundos
- 📱 Compatível com Android, iOS, Windows, macOS e Linux

### 3. Auto-Importação de Músicas
Ao entrar no site, se você já tiver selecionado uma pasta anteriormente:
- As músicas são carregadas automaticamente do IndexedDB
- O sistema verifica novas músicas na pasta a cada 5 segundos
- Novas músicas aparecem automaticamente na playlist

### 4. Melhorias Visuais
- Capas das músicas agora aparecem corretamente em todos os lugares (player, playlist, mini-player)
- Adicionado botão "Limpar tudo" para remover todas as músicas
- Suporte a CORS para extração de cores das capas

## 📁 Estrutura de Arquivos

```
app/
├── page.tsx                    # Página principal atualizada
├── layout.tsx                  # Layout (sem alterações)
└── globals.css                 # Estilos (sem alterações)

components/
├── playlist.tsx               # Lista de músicas atualizada
├── player-controls.tsx        # Controles do player
├── import-notification.tsx    # Notificação de importação
├── scanning-indicator.tsx     # Indicador de scan
└── loading-bar.tsx            # Barra de progresso

lib/
├── music-store.ts             # Funções auxiliares (atualizado)
├── music-storage.ts           # NOVO - IndexedDB persistence
└── media-session.ts           # NOVO - MediaSession API
```

## 🚀 Como Usar

### Primeira vez:
1. Abra o site
2. Clique em "Selecionar pasta de músicas" ou carregue arquivos manualmente
3. As músicas serão importadas e salvas automaticamente

### Acesso posterior:
1. Ao abrir o site novamente, suas músicas aparecerão automaticamente
2. Se tiver selecionado uma pasta, o sistema verificará novas músicas automaticamente
3. O wallpaper também será restaurado

### Notificações:
- Comece a tocar uma música
- Minimize o navegador ou bloqueie o celular
- Os controles aparecerão na notificação do sistema!

## ⚠️ Notas Importantes

1. **Permissões**: O navegador pode pedir permissão para acessar a pasta novamente após reiniciar (dependendo do navegador)

2. **Espaço de Armazenamento**: As músicas são armazenadas localmente no navegador. Verifique o espaço disponível se tiver muitas músicas.

3. **Compatibilidade**: 
   - MediaSession API funciona em Chrome, Edge, Safari, Firefox
   - File System Access API funciona melhor em Chrome/Edge
   - IndexedDB é suportado por todos os navegadores modernos

4. **Limpar dados**: Use o botão "Limpar tudo" ou limpe os dados do site nas configurações do navegador para remover todas as músicas salvas.

## 🔧 Instalação

Substitua os arquivos existentes pelos novos:

1. Copie `lib/music-storage.ts` (novo arquivo)
2. Copie `lib/media-session.ts` (novo arquivo)
3. Substitua `lib/music-store.ts`
4. Substitua `page.tsx`
5. Substitua `components/playlist.tsx`
6. Verifique os outros componentes se necessário

Execute `npm run dev` ou `npm run build` para testar!
