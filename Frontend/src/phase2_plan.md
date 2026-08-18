# Phase 2 — Documents & Conversations Plan

## Tasks:
1. `features/documents`: Build `DocumentList`, `DocumentUpload`, and `DocumentRow` with status polling (ready/processing/failed).
2. Wire document API calls to TanStack Query (useQuery for list/status, useMutation for upload/delete).
3. `features/conversations`: Build `ConversationList` and `NewConversationButton`.
4. Create `DocumentScopeChips` component to attach/detach documents to a conversation.
5. Wire conversation API calls to TanStack Query with cache invalidation on mutations.
6. Integrate components into the `Documents` and `Chat` page placeholders.

*No direct fetches; all data flows through `services/api`.*
