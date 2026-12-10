# KAITORA Game UI — Workspace Guide (Antigravity Cloud & Local)

## Overview
Production UI Kit + Interactive 16:9 ARPG Game UI Client for **KAITORA** (Vietnamese fantasy/East-Asian ARPG, reference design `2560×1440`, runtime stage `1920×1080` responsive scaled).

## Directory Structure
- `kaitora-ui-app/` — Interactive React + TypeScript + Vite client (`npm run dev` on port `5173`).
  - `src/state/gameStore.tsx` — Centralized game state (currencies, 4 heroes, inventory, enhancement levels, skill tree points, creator config, 6-tab settings, toasts, help modal).
  - `src/data/gameData.ts` — Hero stats, 9 items, 8 skill nodes, 3 realms (`deer`, `dragon`, `spider`), eye color swatches, loading tips.
  - `src/audio/sfx.ts` — WebAudio API synthesized SFX (zero external audio files).
  - `src/screens/` — 9 screens: `TitleScreen`, `LoadingScreen`, `CharacterCreatorScreen`, `CharacterScreen`, `EnhancementScreen`, `SkillTreeScreen`, `MapSelectScreen`, `CombatScreen`, `SettingsScreen`.
  - `src/components/` — `GameButton` (4-state sprites), `ScreenHeader`, `ItemTooltip`, `AmbientParticles`, `KaitoraSlider`, `HeroStage3D` (optional Three.js viewer), and `combat/` overlays (`DialogueOverlay`, `PauseModal`, `BattleResultOverlay`).
- `kaitora-ui-kit/` — Engine-ready extracted UI Kit (`vite.config.ts` sets `publicDir: '../kaitora-ui-kit'`, so `/assets/*` maps directly to `kaitora-ui-kit/assets/*`).
  - `assets/branding/`, `assets/frames_buttons/`, `assets/hud/`, `assets/icons/`, `assets/characters_maps/`, `assets/models/`, `assets/title_keyframes/`, `assets/title_showcase/`, `assets/title_videos/`
  - `tokens/design-tokens.json` & `tokens/tokens.css` — Authoritative color, typography, safe-area, and 9-slice specs.
  - `manifest.json` — Full inventory & 9-slice coordinates for all 140 primary assets.
  - `review/` — Contact sheets + `review-gallery.html`.
- `tools/` — Python PSD/Blender extraction scripts (`extract_psd.py`, `export_heroes_glb.py`).

## Cloud Development Commands
```bash
cd kaitora-ui-app
npm install
npm run dev      # Vite dev server at http://localhost:5173/
npm run build    # TypeScript check + production bundle (tsc -b && vite build)
```

## Important Notes for Cloud Agents
1. **Raw source files excluded**: Raw `.psd` (`ui ux/`), `.blend` (`456/`), and uncompressed renders (`123/`) are intentionally gitignored (~4.9 GB) and live only on the local workstation. All extracted runtime assets are already committed inside `kaitora-ui-kit/assets/`.
2. **Cross-platform asset serving**: Never create Windows symlinks/junctions inside `kaitora-ui-app/public/`. `vite.config.ts` uses `publicDir: '../kaitora-ui-kit'` so `/assets/...` resolves cleanly on Linux Cloud, macOS, and Windows.
3. **Title Screen VideoGen slot**: `TitleScreen.tsx` currently uses layered 2D art (`bg_title_citadel.png` + `char_spider_queen.png` + `item_dragon_egg.png`) and has a `<video>` slot wired via `TITLE_VIDEO_SRC`. Clean 1080p keyframe is at `kaitora-ui-kit/assets/title_keyframes/title_kagetsura_1080p.png`; drop an `mp4` into `kaitora-ui-kit/assets/title_videos/title_kagetsura.mp4` and set `TITLE_VIDEO_SRC` to enable it.
4. **Safe-Area QA**: Press `F1` (or click `Safe-Area` in the top QA dock) in the running app to inspect 95% HUD Action Safe & 90% Console Title Safe bounds.
