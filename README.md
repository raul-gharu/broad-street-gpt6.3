# Broad Street: First Light

[**Play Broad Street in your browser**](https://raul-gharu.github.io/broad-street-gpt6.3/) · [Controls](#controls) · [Run locally](#run-locally) · [Playtest notes](docs/playtests.md)

[![Kade raising his guard against the Birmingham skyline, on the title screen of Broad Street](docs/screens/title.webp)](https://raul-gharu.github.io/broad-street-gpt6.3/)

Someone’s put a chain on the door of Kade’s boxing gym. He’s already paid the bill. By breakfast he and his sister Ria will have to prove who’s making a whole city pay twice.

An original, six-stage, single-player 2.5D arcade brawler built with Phaser 4.3, TypeScript and Vite. Fight through 26 street arenas. Watch the feet, change lanes, break furniture for health and cash, then follow **GO**. Each district starts with a fresh suit and a full health bar. The campaign uses stylised impact sparks and four levels of scuffed fabric, without blood effects.

## The night shift

| Handsworth Park | The Bullring | Digbeth |
| :-- | :-- | :-- |
| ![Rook guards the Victorian bandstand](docs/screens/boss-0.webp) | ![An encounter in front of the bronze bull](docs/screens/enter-1.webp) | ![Night train and painted Victorian arches](docs/screens/enter-2.webp) |
| **18:42** · Slip Rook’s charge or jump the ground slam. | **20:16** · Switch invites a counter. Stop punching when the batons cross. | **00:08** · Get off Kiln’s firing line, then close the gap before the next burst. |

| Erdington | Ladypool Road | Broad Street |
| :-- | :-- | :-- |
| ![Chime at the clock tower](docs/screens/boss-3.webp) | ![A fight outside the Night Kitchen](docs/screens/boss-4.webp) | ![Broad Street at dawn](docs/screens/final-phase-3.webp) |
| **01:17** · Watch for a second, wider shockwave from Chime. | **02:35** · Slip Sable’s return kick. Her guard breaks if you throw instead of swinging. | **04:46** · Survive six encounters from Five Ways to Centenary Square. Each third of Voss’s health changes his tactics. |

![An illustrated conversation before the fight at the Night Kitchen](docs/screens/talk-4.webp)

Two or three silent portrait cards introduce each boss. The fight freezes until the last line or **Skip**. Choose **Options → Dialogue → Off** to play straight through. Returning to a boss checkpoint skips the scene.

## Controls

| Action | Keyboard | Touch |
| :-- | :-- | :-- |
| Move and change street depth | WASD / arrow keys | Left thumbstick |
| Light strikes | J / Z | Light |
| Heavy attacks | K / X | Heavy |
| Jump | Space | Jump |
| Dodge | Shift | Dash |
| Sidearm or close finisher | L / C | Shoot |
| Focus | E / Q | Focus |
| Pause / resume | P / Esc | Pause |
| Toggle touch UI | T | Phone icon |
| Mute / full screen | M / F | Speaker on title screen; corners icon on title and during fights |
| Next line / skip scene | Enter / Esc | Next / Skip |

- **Read the feet.** Up and down move between lanes. Jump raises Kade off the ground without changing his lane. Attacks only connect within their depth tolerance.
- **Mix the disciplines.** Chain Light for a jab, cross, hook and launching uppercut. Step inside to substitute an elbow. Heavy changes between a clinch knee, low kick, roundhouse and spinning back kick. Hold away from a nearby opponent and press Heavy to throw. Jump and attack for a flying kick. Holding a button repeats after recovery; tapping on time chains earlier.
- **Use the opening.** Dash through a strike for extra Focus and a guaranteed critical on the next hit within 90 active ticks. Fill the meter, then activate it for faster movement, higher damage and more critical hits. A short freeze gives weight to the biggest hits.
- **Ammo is local.** Walk through the sidearm on the approach to the third area. Shoot point blank for a finisher. With an empty magazine the same button goes back to melee. No ammo carries into a boss fight.

![Focus active during a fight in Handsworth Park](docs/screens/focus.webp)

Play in either phone orientation. Landscape leaves more space for reading attacks. On touchscreens, the controls sit outside the combat canvas. Sound starts after an interaction. Options include separate music and effect levels, mute, reduced shake and reduced flashing.

The fullscreen button is also beside Pause. If the browser blocks native full screen, it switches to expanded view instead. You can also add the standalone game to your Home Screen. The combat deck captures gestures without disabling zoom across the entire document. For gamepads, use the left stick or D-pad, X/Y for strikes, A/B for jump/dash, LB for Focus, RB to shoot, and Start to pause.

![Landscape touchscreen layout](docs/screens/phone-wide.webp)

## Progress

On GitHub Pages, scores, completed districts, options and the latest arena checkpoint stay in your browser on this device. If you finished the three-stage edition, open **Stage select → Erdington** in the same browser. Existing checkpoints and high scores are retained.

Continue resumes at an arena entrance. Stage select starts a fresh run at an unlocked district. Finishing Broad Street clears the current checkpoint, not the high score or stage unlocks. If browser storage is unavailable the game still runs in memory. The embedded build is session-only.

## Run locally

Use Node.js 22.12 or newer in the 22.x line, plus npm. No image API, key, server database or Python installation is required to play.

```sh
npm ci
npm run dev
```

Use the URL printed by Vite. For a production check:

```sh
npm test
npm run build
npm run preview
```

In another terminal, run `npx playwright install chromium` once if necessary, then `npm run qa`. Run `npm run qa -- https://raul-gharu.github.io/broad-street-gpt6.3/` to test the hosted game in isolated contexts. The suite exercises a live clock, real keyboard input, touch and an accelerated repeatable campaign. The isolated [contact test](prototypes/contact/BRIEF.md) runs through Vite at `/prototypes/contact/` and is not bundled in the shipped game.

For an embedded preview, use `npm run build:preview` followed by `npm run preview -- --outDir preview`. This variant keeps progress in memory until you reload, hides full screen and removes unused pointer-lock support. Use the normal build for GitHub Pages and for tests that check saved progress across reloads.

## Source map

- **src/rules**: Phaser-independent 60 Hz simulation, attack timings, crowd limits, utility-scored boss decisions, projectile sweeps, checkpoint validation and stage data. Feet determine sprite depth. Jump height never changes it.
- **src/engine**: a shared input queue and an original Web Audio score with six arrangements, boss layers and event-driven percussion and effects.
- **src/view**: Phaser 4 Canvas renderer, ordered silhouettes, keyed frames, environmental effects, spatial lighting, real-time trauma decay and the HUD. Hit-stop belongs to the simulation, not individual sprites.
- **assets and public/assets**: matching approved exports. See the [asset manifest](docs/asset-manifest.json) and [art notebook](docs/art-direction.md) for the visual pipeline, references and attribution. The runtime makes no map or image-generation requests.
- **docs**: the [original brief](docs/broad-street-master-prompt.md), [expanded build brief](docs/broad-street-master-prompt-full.md), [Opus comparison, local research and story decisions](docs/first-light.md), QA and screenshots. The briefs are historical; First Light supersedes the three-stage ending and suit treatment.
- **.agents/skills**: 21 guides from [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) at `87a50af`, including its router, and all five [Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge) skills at `b04eff2`. The 22 originally selected guides matched the existing project. The four additions are physics tuning, utility AI, shader programming and save systems. This is project-local tooling, not a runtime dependency. See [AGENTS.md](AGENTS.md) and the [upstream licence files](licences/).

## Release

The [publication workflow](.github/workflows/deploy.yml) runs tests and builds the game from the lockfile, mirrors the static output to `gh-pages` and deploys the same output to GitHub Pages. The Vite base is relative for project subpaths or a future Capacitor wrapper. No native app is included. Engine, fonts, icons and event library notices are distributed in [public/licences](public/licences/).
