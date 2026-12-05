# LAMES1 — LAMES Play World

Standalone games platform with a new homepage and game hub.

## Shared account system
- Uses the existing LAMES Supabase project `ejmraawueuvfjiwoxmgm`.
- Existing account-number/password login is handled by the existing `lames-account-auth` Edge Function.
- Player profile data is read from the original `public.profiles` table and the same Supabase Auth session.
- No parallel signup/account system is used by the new homepage.

## Connected games
- `playzone-x.html`: competitive investigations, code-breaking, and hidden-agent pursuit.
- `arcade.html`: database-backed multiplayer quiz arena.

Game catalog, case files, clues, clue relations, solutions, maps, room state, chat, and player results are stored in the existing Supabase database. The previous local-only Arena page was removed from the new hub so it is not presented as a connected multiplayer game.

## Database content snapshot
- 3 Playzone game modes
- 8 investigation cases
- 64 private clues
- 44 clue relationships
- 8 private case solutions
- 54 quiz questions currently in the quiz bank
