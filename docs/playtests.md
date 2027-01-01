# Broad Street: First Light | release checks

## Six-stage build, 1 January 2027

Both the standalone production build and the session-only embedded build passed the Chromium route in [the browser runner](../tests/play.mjs). The route uses actual keyboard and multi-touch events, a readable game snapshot and the manual clock. It does not edit the fighter, the save, the unlocks or the enemy state. A separate live-clock pass exercises real-time movement, audio, combat, pause and restart. The numbers below describe an automated input policy, not a difficulty rating or a hardware benchmark.

| Stage | Arenas | Boss defeated | Health left | Cumulative score |
| :-- | --: | :-- | --: | --: |
| Handsworth Park | 4 | Rook | 92 | 28,000 |
| The Bullring | 4 | Switch | 100 | 64,786 |
| Digbeth | 4 | Kiln | 75 | 106,090 |
| Erdington | 4 | Chime | 95 | 142,503 |
| Ladypool Road | 4 | Sable | 86 | 180,399 |
| Broad Street | 6 | Voss, phases 1–3 | 112 | 244,411 |

- **Build and art:** 19 passing rules and pose tests. TypeScript, both Vite builds, 79 paired art exports and all six parallax bounds passed. The additional 1024 × 600 smoke runner completed 15 steps without error.
- **Display:** native Chromium fullscreen from the title, exit using the in-fight button. The embed used the expanded viewport without calling the fullscreen API. The 375 × 812 emulation kept a visual viewport scale of 1 after nine successive taps and a two-finger spread.
- **Touch:** simultaneous stick and attack registered a combo, followed by jump kick, dash, pause, restart and layout switching. Eight further layout checks ranged from 320 × 568 to 1024 × 768. The tests checked for the HUD covering the stage name or buttons and the movement stick or attacks covering the canvas. These are emulated contacts. Physical iPhone and Android testing is still needed.
- **Narrative:** six pre-boss cards opened. Attacks and timers did not progress while a card was visible. Next, Skip, Escape and Enter were checked, as were both portrait and landscape dialogue layouts. The final screen uses a separate illustration of the gym.
- **Progress:** every suit tier, Focus, firing, all six unlocks, defeat and retry. Fresh profiles show five locked stages. The standalone profile persisted across a reload, whereas the embedded build only kept its state within the session. Original completion records, corrupt saves and valid arena bounds are covered by [rules tests](../tests/rules.test.ts).

Reproduce with `npm ci`, `npm test`, `npm run build`, `npm run preview` and, in a second terminal, `npm run qa`. Use `npm run qa -- https://raul-gharu.github.io/broad-street-gpt6.3/` for the [hosted game](https://raul-gharu.github.io/broad-street-gpt6.3/). For the embed run `npm run build:preview`, serve with `npm run preview -- --outDir preview --port 4174` and test with `EMBED=1 QA_DIR=output/embed npm run qa -- http://127.0.0.1:4174/`.

![All six districts after completing the campaign](screens/all-open.webp)

## Historical notes: original three-stage release, 30 December 2026

### Acceptance route

The tests play the same application as the player. The automated campaign uses the optional `?clock=manual` driver to advance fixed ticks between keyboard events. It reads the public text snapshot, not Phaser internals. It never assigns health, score, progress, enemy state or stage access. Actual timing and the audio unlock are checked in a separate live-clock run.

| Test | Observed |
| :-- | :-- |
| Rules and animation | 13 passing tests, including input-buffer survival during hit-stop, two-sided throws, projectile sweeps, save validation, Focus, stage reset, boss choices, defeat and three run-throughs. Every hero clip has its expected impact frame and total duration. |
| Art | 44 PNGs, identical in source and shipping folders. All source and output dimensions reviewed; four hero atlases passed the binary-alpha and palette checks. Three camera sweeps cover the full landmark band. |
| Live browser | Chromium, 1280 × 720: title, keyboard selection, options, actual movement and three hits, Web Audio running, frozen pause, resume, restart, quit and continue after reload. A separate real-time sample reported 60 Hz over 2.3 seconds on the test machine; this is not a device guarantee. |
| Smaller laptop | Bundled web-game-playtest runner at 1024 × 600 completed 15 steps with no errors and a reset to T0 and zero points. |
| Touch emulation | 375 × 812 and 844 × 390: thumbstick held while attacking, combo, pause, restart, jump kick, dash, phone toggle and portrait/landscape resize. Tested with Chromium touch contacts, not physical handsets. |
| Replay | First visit: two locked districts. After the finale: all three available after reload. A subsequent run deliberately lost and could retry from a full-health checkpoint. |

### Repeated keyboard campaign

| District | Zones cleared | Hits landed | Health left | Cumulative score |
| :-- | --: | --: | --: | --: |
| Handsworth Park | 4 | 47 | 109 | 28,310 |
| The Bullring | 4 | 56 | 100 | 65,096 |
| Digbeth | 4 | 68 | 75 | 106,400 |

In each district, the player reached all four suit tiers, activated Focus, fired a sidearm and defeated the boss. The campaign uses a simple input policy, not a perfect-play target for people. Screenshots are in [screens](screens/).

### Published game and embedded preview

On 30 December 2026, the same keyboard route cleared all 12 zones on [GitHub Pages](https://raul-gharu.github.io/broad-street-gpt6.3/), including Rook, Switch and Kiln. The final score was 106,400. The score and unlocked stages survived a reload. The live run also checked the defeat screen, checkpoint retry and emulated multi-touch controls. Chromium reported no uncaught errors or failed requests. All 59 files in the local production build returned HTTP 200 and matched the public copies byte for byte.

The embedded build was checked separately. Movement, a three-hit string, audio and pause all worked. Returning to the title screen showed Continue; reloading the preview started a fresh session as intended. The portrait and landscape touch checks also passed.

### Issues fixed during testing

- The prototype confirmed that opposite-direction Heavy must use the position of the opponent before the sprite turns.
- A unitless zero in the touch inset reduced the portrait canvas to zero width. Browser checks now require positive on-screen rectangles.
- The paused menu was too wide on narrow phones. Its grid is now bounded to the screen.
- A CSS-relative URL appeared successful on a single-page server but returned HTML instead of the end art. The release uses a document-relative absolute URL and tests decode both illustrations.

### Reproduce

```sh
npm ci
npm test
npm run build
npm run preview
# In another terminal
npx playwright install chromium
npm run qa
node .agents/skills/web-game-playtest/scripts/playtest.mjs http://127.0.0.1:4173/ --plan tests/smoke.json --out output/smoke-new
```

The optional raster checks need the Python packages listed in [asf-requirements.txt](asf-requirements.txt): `node scripts/check-art.mjs`. The contact sheets and replay screenshots are local working files. Test in Safari on a physical iPhone and Chrome on a mid-range Android handset before making mobile hardware performance claims.
