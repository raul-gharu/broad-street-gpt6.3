# Broad Street

[**Play Broad Street in your browser**](https://raul-gharu.github.io/broad-street-gpt6.3/) · [Controls](#controls) · [Run locally](#run-locally) · [Playtest notes](docs/playtests.md)

[![Kade raising his guard against the Birmingham skyline, on the title screen of Broad Street](docs/screens/title.webp)](https://raul-gharu.github.io/broad-street-gpt6.3/)

Kade starts the evening in a clean cream suit. By the time he gets to the bandstand, you can tell how hard he had to fight.

Broad Street is an original, three-stage, single-player 2.5D belt-scroller built with Phaser 4.3, TypeScript and Vite. Every stage has a street-depth lane, two melee areas, an armed encounter, and a boss. Clear a wave, watch for **GO**, and head right. Break street furniture for health and cash. The next district starts with a fresh suit and a full health bar.

## The night shift

| Handsworth Park | The Bullring | Digbeth |
| :-- | :-- | :-- |
| ![Rook guards the Victorian bandstand](docs/screens/boss-0.webp) | ![An encounter in front of the bronze bull](docs/screens/enter-1.webp) | ![Night train and painted Victorian arches](docs/screens/enter-2.webp) |
| **18:42** · Slip Rook’s charge or jump the ground slam. | **20:16** · Switch invites a counter. Stop punching when the batons cross. | **00:08** · Get off Kiln’s firing line, then close the gap before the next burst. |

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
| Mute / full screen, where supported | M / F | Title bar buttons |

- **Read the feet.** Up and down move between lanes. Jump raises Kade off the ground without changing his lane. Attacks only connect within their depth tolerance.
- **Mix the disciplines.** Chain Light for a jab, cross, hook and launching uppercut. Step inside to substitute an elbow. Heavy changes between a clinch knee, low kick, roundhouse and spinning back kick. Hold away from a nearby opponent and press Heavy to throw. Jump and attack for a flying kick. Holding a button repeats after recovery; tapping on time chains earlier.
- **Use the opening.** Dash through a strike for extra Focus. Fill the meter, then activate it for faster movement, higher damage and more critical hits. A short freeze gives weight to the biggest hits.
- **Ammo is local.** Walk through the sidearm on the approach to the third area. Shoot point blank for a finisher. With an empty magazine the same button goes back to melee. No ammo carries into a boss fight.

![Focus active during a fight in Handsworth Park](docs/screens/focus.webp)

Play in either phone orientation. Landscape leaves more space for reading attacks. On touchscreens, the controls sit outside the combat canvas. Sound starts after an interaction. Options include separate music and effect levels, mute, reduced shake and reduced flashing.

![Landscape touchscreen layout](docs/screens/phone-wide.webp)

## Progress

On the standalone GitHub Pages build, high scores, completed districts, options and the latest arena checkpoint are stored in your browser on this device. The pause menu lets you retry the arena or restart the stage. Continue resumes at an arena entrance, not halfway through a punch. Stage Select starts a fresh run at an unlocked district. Finishing Digbeth clears the active checkpoint but leaves the best score and stage unlocks. If browser storage is unavailable the game still runs in memory. The embedded build is session-only.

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
- **src/engine**: a shared input queue and an original Web Audio score with three arrangements, boss layers and event-driven percussion and effects.
- **src/view**: Phaser 4 Canvas renderer, ordered silhouettes, keyed frames, environmental effects, spatial lighting, real-time trauma decay and the HUD. Hit-stop belongs to the simulation, not individual sprites.
- **assets and public/assets**: matching approved exports. See the [asset manifest](docs/asset-manifest.json) and [art notebook](docs/art-direction.md) for the visual pipeline, references and attribution. The runtime makes no map or image-generation requests.
- **docs**: the [original brief](docs/broad-street-master-prompt.md), [expanded build brief](docs/broad-street-master-prompt-full.md), QA and screenshots.
- **.agents/skills**: 21 guides from [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) at `87a50af`, including its router, and all five [Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge) skills at `b04eff2`. The 22 originally selected guides matched the existing project. The four additions are physics tuning, utility AI, shader programming and save systems. This is project-local tooling, not a runtime dependency. See [AGENTS.md](AGENTS.md) and the [upstream licence files](licences/).

## Release

The [publication workflow](.github/workflows/deploy.yml) runs tests and builds the game from the lockfile, mirrors the static output to `gh-pages` and deploys the same output to GitHub Pages. The Vite base is relative for project subpaths or a future Capacitor wrapper. No native app is included. Engine, fonts, icons and event library notices are distributed in [public/licences](public/licences/).
