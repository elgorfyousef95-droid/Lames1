# LAMES1 — LAMES Play World

Standalone games platform with a new homepage and game hub.

## Guest player identity
- Uses the existing LAMES Supabase project `ejmraawueuvfjiwoxmgm`.
- The standalone game pages register a guest player in `public.lames_guest_players` and keep a device-bound guest ID locally.
- Multiplayer room creation, invite codes, joins, and room chat use the guest identity; the games do not require Supabase Anonymous Sign-Ins.

## Connected games
- `playzone-x.html`: competitive investigations, code-breaking, and hidden-agent pursuit.
- `arcade.html`: database-backed multiplayer quiz arena.

Game catalog, case files, clues, clue relations, solutions, maps, room state, chat, and player results are stored in the existing Supabase database. Case selection is separate from room creation; after selecting a case, the host creates a room and gets a six-character invite code with copy/share actions. The previous local-only Arena page was removed from the new hub so it is not presented as a connected multiplayer game.

## Database content snapshot
- 3 Playzone game modes
- 8 investigation cases
- 64 private clues
- 44 clue relationships
- 8 private case solutions
- 54 quiz questions currently in the quiz bank


## Offline AI investigation
- `offline.html`: single-player case investigation against a device rival with four difficulty levels (beginner, investigator, expert, master).
- Download the offline case pack while online. The pack stores 8 active cases, 64 clues, 44 clue relationships, and 8 solutions locally on the device.
- The offline page includes evidence discovery, clue linking, hint penalties, evidence search, score comparison, local progress saving, and a service worker that caches the offline game shell.
- Offline play does not create multiplayer rooms or sync scores until a future online-sync feature is added.
- Database RPC: `lames_playzone_offline_pack()`, which validates the registered LAMES guest identity before returning the game pack.
