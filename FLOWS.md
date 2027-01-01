# Main flows

Baseline: 4788eb3, loaded on GitHub Pages. Start game reached Handsworth Park, Pause showed Resume, Retry checkpoint, Restart stage, How to play, Sound, Reduce shake, Reduce flashing and Title screen. Full screen existed on the title bar on supported browsers but not in a fight. The pre-expansion tests exercise the three-stage run. Opus was inspected separately and is not a deployment target.

## Open the cabinet

- Start: index.html with a new profile.
- Steps: open Stage select with the keyboard, return, open How to play. Open Options, adjust Music and Effects, Sound, Touch controls, Reduce shake, Reduce flashing and Dialogue. Toggle Sound from the title bar.
- Expect: six district tiles, only Handsworth Park available initially. Guide and settings usable in short landscape and narrow portrait. Back restores the previous menu selection.

## Start, fight and resume

- Steps: Start game, walk, fight with light and heavy, jump, dash, use Focus, shoot after the pickup, break objects, pause, open the guide, resume, restart, return to title and Continue. Reload.
- Expect: HUD, score, audio after input and suit tiers; no damage during pause. The standalone game keeps options, high scores, completed districts and checkpoints. An original campaign win unlocks Erdington. An embedded refresh starts a new session.

## Browser controls

- Steps: enter and exit full screen from title and in combat. On a touch layout hold the stick and tap attacks repeatedly and simultaneously, rotate, switch layouts and pause.
- Expect: no accidental zoom while playing, no stuck controls, no overlapping combat buttons. Fullscreen on supported browsers, useful expand mode otherwise. Menus still scroll.

## First light

- Steps: fight through Handsworth Park, the Bullring, Digbeth, Erdington, Ladypool Road and Broad Street. At boss encounters read, advance or skip the cards. Complete the game. Return to the title, reload. Select a later stage. Lose a fight and Retry checkpoint.
- Expect: no enemy movement under dialogue. Six distinct bosses, new tracks and locations. No cutscene replay when retrying a boss. Voss has three phases. City cleared only after the final arena. All six stage choices stay available after victory. A knock-out shows Down for the count and retry restores health at the arena entrance.
