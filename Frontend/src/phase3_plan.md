# Phase 3 — Core Q&A Plan

## Tasks:
1. Setup `store/realtimeStore.ts` using Zustand for active question state, tokens, sources, and AI activity stages.
2. Build `services/realtime/qaStream.ts` to handle SSE connections and dispatch Section 4.2 events to the store.
3. Build `features/chat/components/ChatWorkspace.tsx` with header (DocumentScopeChips) and main layout.
4. Build `features/chat/components/MessageList.tsx` for history + active streaming message.
5. Build `features/chat/components/Composer.tsx` for input.
6. Build `features/sources/components/SourcePanel.tsx` using Section 4.3 shapes.
7. Build `features/chat/components/AiActivityIndicator.tsx` using Section 4.4 stages.
8. Wire up the components in `src/pages/Chat/index.tsx`.
