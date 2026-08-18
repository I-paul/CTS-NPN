# Phase 4 — Differentiation (P1) Plan

## Tasks:
1. Extend `Message` type to include `suggestedFollowUps?: string[]` and `feedback?: 'helpful' | 'not-helpful'`.
2. Build `AnswerFeedback.tsx` in `features/feedback/components` for thumbs up/down and optional text feedback.
3. Update `services/api/client.ts` to include a `submitFeedback` endpoint stub.
4. Update `MessageList.tsx` to render `AnswerFeedback` and clickable `SuggestedFollowUps` below completed AI messages.
5. Update `SourcePanel.tsx` to group sources by `document_name` visually to highlight cross-document Q&A.
6. Verify all UI states (loading, empty, error, success) for the new feedback component.
