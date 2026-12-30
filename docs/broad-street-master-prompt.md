# Project Brief: Broad Street (3-Level Demo)

Build **Broad Street**, a modern-era 2D side-scrolling beat 'em up (classic 2.5D belt-scroller in the style of Streets of Rage fused with John Wick action) set across three recognisable Birmingham, UK locations. Keep backstory minimal for this demo; focus on tight, responsive combat feel, distinctive level colour grading, and clean architecture.

## Tech Stack and Platform
- **Engine:** Phaser + TypeScript + Vite.
- **Target:** Playable smoothly in both desktop and mobile web browsers (responsive scaling, fixed 60 FPS gameplay loop, keyboard + responsive mobile touch controls), structured cleanly so the web build can later be wrapped into a mobile app via Capacitor.
- **Movement Plane:** Classic 2.5D belt-scroller (X horizontal travel + constrained Y street-depth floor band), Y-sorted sprite depth (`setDepth(y)`), ground shadows, and Z-lane tolerance checks for melee and projectile hits.

## Skill Routing and Workflow
Follow the `AGENTS.md` split between **Awesome GameDev Agent Skills** and **Agent Sprite Forge**:
- Use **Awesome GameDev Agent Skills** (`phaser-core`, `phaser-arcade-physics`, `game-loop`, `web-game-playtest`, `prototype-fast`) for engine architecture, gameplay code, `asset-manifest.json`, automated real-input playtesting, and build/deploy readiness.
- Use **Agent Sprite Forge** with the **Hi-Bit** pixel art finish for all 2D character sprites, animations, destructible props, and layered parallax backdrops. Keep draft art runs in `forge-work/` and copy only approved final exports into `assets/`.
- **Greybox First:** Build and verify a complete, fun, playable greybox prototype using clean placeholder shapes before generating final sprites and backdrops.

## Hero Design and Blood-Reactive Cream Suit
- **Demo Scope:** Fixed default hero (no character customisation UI in the demo, though hero visual config should remain data-driven so customisation can be added later).
- **Default Appearance:** A lean, muscular master martial artist with a memorable silhouette: sharp slicked-back dark hair, a subtle brow scar, a tailored cream-coloured suit over a dark shirt with a loosened dark tie.
- **Dynamic Blood-Reactive Suit:** Implement a 4-tier visual state system on the hero sprite (Tier 0: pristine cream; Tier 1: light crimson cuffs and lapels; Tier 2: heavy combat splatter across jacket and trousers; Tier 3: battle-worn crimson-streaked suit). Advance the suit tier dynamically as combat hits land and damage is exchanged during a stage, reflected on both the in-game sprite and HUD portrait, then reset the suit clean at the start of the next level.

## Combat System (Martial Arts Primary, Guns Secondary)
- **Martial Arts Core:** Design an expressive, snappy melee kit blending three disciplines:
  - **Muay Thai:** Close-range clinch knees, heavy elbows, and low shin kicks.
  - **Kickboxing:** Crisp jab-cross-hook boxing combos and launching uppercuts.
  - **Taekwondo:** High roundhouse kicks, spinning back kicks, and flying jump kicks.
- **Combat Feel:** Light and heavy combo chains, directional attacks, aerial kicks, dodge/dash with brief invulnerability frames, grab/clinch throws, hit-stop freeze frames (30-60 ms on heavy impacts), subtle screen shake, and enemy knockdowns.
- **Situational Gun-Fu Sections:** Melee is the primary loop. Guns are secondary and tied to specific combat set-pieces in each level: place a clear sidearm/ammo pickup immediately before designated gun-play encounters so the hero can engage armed waves with limited ammo (tactical pistol shots and close-range gun-fu finishers), then seamlessly return to martial arts when empty.
- **Adrenaline / Focus Gauge:** A meter that fills as the hero lands strikes and sustains combo streaks. When full, the player can activate a timed power-up state granting increased attack damage, higher critical-hit chance (with distinct golden-crimson crit flashes), and faster movement speed, paired with a subtle speed-trail aura and heightened colour-grade pulse.

## Visual Direction and Birmingham Levels
- **Art Style:** Fusion of traditional crisp pixel art (**Hi-Bit** finish) with bold, cinematic colour grading unique to each level so every stage feels immediately distinct and memorable.
- **Environment Approach:** Do not pull live imagery from Google Maps. Use OpenStreetMap layout cues and real Birmingham architectural landmarks as visual inspiration to create original, stylised multi-layer 2D parallax backdrops that players instantly recognise as Birmingham without being literal replicas.
- **Level Flow:** Each level consists of wave-locked street combat zones ("GO ->" arcade prompts), varied street enemies (brawlers, agile strikers, weapon thugs, and gunmen during gun sections), destructible props (dropping health pickups or score), one scripted gun-play stretch, and a distinct end-of-level boss fight.

### Level 1: Handsworth Park (Late Golden Hour)
- **Colour Grading:** Warm sunset amber, rich Victorian emerald green, terracotta brick, and deep teal shadows.
- **Parallax Landmarks:** Grove Lane-style red-brick and carved-stone gate piers with wrought-iron gates, broad tree-lined tarmac promenades ("Broad Walk"), dark-green cast-iron railings, the wide ornamental boating lake with its central island and restored boathouse, the octagonal cast-iron fountain canopy, leading to the Grade II ornate Victorian octagonal bandstand (brick drum base, cast-iron columns, ogee-domed roof with weathervane) as the boss arena.
- **Destructible Props:** Wooden park benches, cast-iron litter bins, boathouse wooden crates.
- **Boss:** Heavy brawler boss at the Bandstand with telegraphed charge and ground-slam attacks.

### Level 2: The Bullring (Rain-Slicked Dusk)
- **Colour Grading:** Electric cobalt blue, shimmering aluminium silver highlights, warm sandstone, bronze accents, and rain-wet indigo reflections.
- **Parallax Landmarks:** West Mall entrance beside Laurence Broderick's 2.2m bronze charging Bull statue ("The Guardian"), the circular Rotunda tower on the skyline, the sweeping SkyPlane glass roof and warm pale-stone mall fronts, descending into St Martin's Square with Admiral Nelson's bronze statue and the neo-Gothic stone spire of St Martin in the Bull Ring church framed directly against the cobalt-and-silver Selfridges facade (15,000 shimmering aluminium discs) and overhead curved Parametric Bridge.
- **Destructible Props:** Outdoor café tables and chairs, street bollards, bins, Bull Ring market crates.
- **Boss:** Agile dual-baton/blade enforcer in St Martin's Square using rapid dashes and counter-stabs.

### Level 3: Digbeth (Gritty Midnight)
- **Colour Grading:** Deep Staffordshire blue and burnt red engineering brick, pools of warm sodium-orange streetlight, and electric magenta, cyan, and acid-yellow street-art highlights.
- **Parallax Landmarks:** Towering 19th-century red-and-blue brick railway viaduct arches (Bordesley Viaduct) with silhouetted trains crossing overhead, rain-slicked roads and canal bridge glimpses, warehouse chimneys and water towers on the skyline, vivid multi-storey street-art murals across Floodgate Street and Gibb Street brickwork, culminating inside the brightly painted Custard Factory courtyard complex.
- **Destructible Props:** Steel oil drums, wooden pallets, brewery crates, alley bins.
- **Boss:** Tactical gun-fu syndicate lieutenant in the Custard Factory courtyard combining martial arts strings with telegraphed burst fire.

## Controls, HUD and Audio
- **Desktop Controls:** WASD or Arrow keys to move (X/Y), J/Z Light Attack, K/X Heavy/Taekwondo Kick, L/C Gun/Shoot (when armed), Space Jump, Shift Dash/Dodge, E/Q Activate Focus Power-Up, P/Esc Pause.
- **Mobile Touch Controls:** Auto-detect touch devices (or toggleable) and render a clean, responsive virtual thumbstick on the left and ergonomic action buttons (Light, Heavy, Kick/Jump, Shoot, Power-Up) on the right with no overlap over core gameplay.
- **Arcade HUD:** Hero portrait reflecting live blood-suit tier, health bar, Focus gauge, active combo counter, ammo count (shown during gun sections), enemy health indicator, and boss health bar.
- **Audio:** Punchy Web Audio / retro-modern SFX (crisp martial arts hits, heavy Muay Thai impacts, gunshots, breaking props, power-up surge) and mood-matched dark electronic/synth tracks tailored to each stage.

## Staged Build Plan
1. **Stage 1 — Foundation and Greybox Prototype:** Scaffold Phaser + TypeScript + Vite project, define `asset-manifest.json`, and build the full playable 3-level greybox vertical slice (2.5D movement, full martial arts kit, gun-pickup segments, Focus power-up, blood-suit tier tracking, enemy waves, destructible props, all 3 bosses, and mobile touch controls).
2. **Stage 2 — Hi-Bit Art Pipeline (Agent Sprite Forge):** Generate the hero sprite sheet (all moves + 4 blood-suit tiers), enemy sets, 3 bosses, destructible props, and 3 multi-layer Birmingham parallax environments in `forge-work/`, review for visual consistency, and export clean assets to `assets/`.
3. **Stage 3 — Integration, Colour Grading and Playtest:** Wire final assets into Phaser, apply per-level colour grading overlays and atmospheric effects (golden dust motes in Handsworth Park, rain sheen at the Bullring, drifting mist and neon glow in Digbeth), run automated real-input playtests (`web-game-playtest`) across desktop and mobile viewports, and verify clean production build output.

Start with Stage 1: propose the folder architecture and `asset-manifest.json` plan, then build the playable greybox prototype.
