# Broad Street | art notebook

**First Light update:** the geography and character notes below refer to the original three streets. See the [six-stage field notes](first-light.md) for the new route. The current suit uses four stages of dust and damage, without blood, and the current build adds silent portrait cut-ins and an illustrated dawn ending.

The camera sees Birmingham over the course of one evening. The locations are condensed into fictional side-on combat streets, not literal routes. Original paintings and key poses were generated for this title with the host image tool. No game screenshots, film frames, Google map imagery or character sheets from another game were used.

## Geography

- Handsworth Park: the west approach, relationship between the walks and boating lake, and gate construction draw on [Historic England](https://historicengland.org.uk/listing/the-list/list-entry/1001473) and the [OpenStreetMap-based park entry](https://mapcarta.com/W24969705). The boss backdrop uses the [Friends of Handsworth Park description](https://www.handsworthpark.co.uk/bandstand) of the ogee dome and cast iron supports.
- The Bullring: use the proximity of the [shopping complex](https://mapcarta.com/W142656426) to [St Martin in the Bull Ring](https://mapcarta.com/W72877220) to contrast a sharp Gothic silhouette with curved aluminium and cold rain.
- Digbeth: the [district layout](https://mapcarta.com/36120178) and [Historic England study](https://historicengland.org.uk/whats-new/research/back-issues/uncovering-digbeths-heritage/) inform the elevated railway, canal glimpses, painted walls and Gibb Street finale. The murals are new designs.
- Spatial cues via Mapcarta, map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The art itself is an interpretation, not extracted map data.

## Production notes

- The menu painting establishes Kade's silhouette, wrist wraps, slicked undercut, loose tie and cream suit. The cast uses the same camera and key-light direction. Character sheets have a 96,128 foot pivot in 192 × 136 cells. High-contrast warm vs cool ramps take priority over literal shadows.
- The hero has 48 hand-directed pose drawings per suit. The pose sequence and hit windows share one clock. The animated action is composed of anticipation, contact, follow-through and return; no strike resets itself when the suit changes. Each opponent has 16 atlas entries including derived transitional poses.
- Park gold and teal give way to warm-lit glass against cold cobalt and then ink blues, oranges and pinks. The skyline, street furniture, actors, lamps, pavement and weather do not all move together. The city has no literal road scale: the routes are composed for screen readability.
- Source paintings, working alpha masks and QA aids are disposable drafts in the ignored forge-work directory. The finished, self-contained PNGs are committed. The game needs no Python, generation service or credentials. To inspect finished art, install docs/asf-requirements.txt and run `node scripts/check-art.mjs`. The optional scripts/forge.py documents how the original unshipped paintings were processed, not a runtime dependency.
