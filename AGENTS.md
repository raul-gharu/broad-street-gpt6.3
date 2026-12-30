# Broad Street

For gameplay, engine code, design, playtesting, and publishing, load the `router` skill first and follow the skill it points to.
For generating, keying, animating, or exporting 2D sprites, sprite sets, and painted maps, use Agent Sprite Forge (`generate2dsprite`, `video2dsprite`, `generate2dmap`) and record outputs in `asset-manifest.json`.

## Project rules

- Load only the relevant guides in `.agents/skills/`. 21 GameDev skills including router, plus 5 sibling Forge skills. No user-wide installs or external generation services required to build.
- Use the game brief in `docs/`. Keep timing and collision in Phaser-free rules. Do not add a second game clock, physics integrator or independent animation timer.
- Stage drafts in `forge-work/`. Verify pixel edges, registration, poses and parallax before copying approved art to `assets/` and `public/assets/`. Do not ship source drafts, credentials, development helpers or generated build outputs in main.
- Before publishing, run `npm test`, `npm run build`, and the real-input checks in the README. GitHub Pages is served by the `gh-pages` branch.
