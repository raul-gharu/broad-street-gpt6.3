# Broad Street: First Light

## Comparing the two builds

I inspected the source and opened both games in Chromium. The comparison is between [Opus at 052bd75](https://github.com/raul-gharu/broad-street-opus/blob/052bd7501955d7967e23ebdd9e0136d906dbc892/README.md) and [the original GPT-6.3 release at 4788eb3](https://github.com/raul-gharu/broad-street-gpt6.3/blob/4788eb39e2892d1f8e84cb08543eb97caf53a3cc/README.md). The two are separate implementations. No Opus source or artwork was imported.

| Area | What stood out | Decision for First Light |
| :-- | :-- | :-- |
| Combat | [Opus](https://github.com/raul-gharu/broad-street-opus) rewards a well-timed dodge with a guaranteed critical and has a sustained grab. [Kade’s original kit](https://github.com/raul-gharu/broad-street-gpt6.3/blob/4788eb39e2892d1f8e84cb08543eb97caf53a3cc/README.md) uses close-range strikes, backward throws and a Focus reward. | Keep Kade’s one-input throw. Add a last-moment glint and a short critical window after a perfect dodge. Preserve the lane and ground warnings. |
| Readability | [Opus’s field notes](https://github.com/raul-gharu/broad-street-opus/blob/main/docs/playtest-notes.md) explain how move names and floating labels can compete for the same pixels. | Use a separate screen state for speech. Move the phone controls outside the action. A phase label and health-bar ticks identify Voss’s three rounds without a second health bar. |
| Progress | [The original GPT-6.3 version](https://github.com/raul-gharu/broad-street-gpt6.3/blob/4788eb39e2892d1f8e84cb08543eb97caf53a3cc/README.md) already had arena checkpoints and settings. Both games ended in Digbeth. | A prior win unlocks Erdington without invalidating an existing checkpoint. The final district has six arenas and restores a little health twice. |
| Mobile | [Opus touch input](https://github.com/raul-gharu/broad-street-opus/blob/main/src/ui/touch.ts) handles individual contacts. The original GPT-6.3 full-screen icon was in the top bar rather than beside Pause. | Add an in-fight full-screen toggle, home screen manifest, expanded fallback and local gesture suppression. Do not use a blanket ban on user zoom. |
| Testing | Opus documents [whole-stage bot checks and a display matrix](https://github.com/raul-gharu/broad-street-opus/blob/main/docs/playtest-notes.md). These are its author's results, not a new benchmark. | Exercise all six routes, both builds, eight touch dimensions, rapid taps, a two-contact spread, cold starts, card dismissal, defeat and retry. See [the current checks](playtests.md). |

## How the story fits

Kade is looking for one receipt. At the Bullring he discovers a second set of bills, in Digbeth he finds the printer, in Erdington he learns who kept a copy, and on Ladypool Road he earns the keeper’s trust. By the time he finds Voss, the breakfast show is live. The ending returns to the boxing gym rather than another skyline.

- **Writing:** [Ink’s named knots](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md) suggested keeping one small story unit per gate. The [Yarn Spinner repository](https://github.com/YarnSpinnerTool/YarnSpinner) separates written lines from commands to the game. Here the script contains only a speaker key, text and scene context. The simulation does not know the text or run an extra clock.
- **Presentation:** [Dialogic](https://github.com/dialogic-godot/dialogic) is a useful reference for organising portraits and character dialogue. This implementation uses its own art, angled paper cutouts and typography, without a new engine or third-party dialogue dependency. The [script](../src/rules/script.ts) and [reader](../src/view/reading.ts) can be edited independently.
- **Pacing:** Two lines per early boss and three per later one. Each can advance automatically, on a single tap or with Enter. Escape skips the whole exchange. No voices. The entire story presentation is optional.

## Street research and interpretation

These are compressed, original side-on compositions, not georeferenced facsimiles. The anonymous shop signs, dialogue, ledger, fighters and incidents are fictional. No shop or landmark is alleged to be connected with any crime.

### Erdington

The [local history of the library](https://placehistory.co.uk/places/west-midlands/erdington/) describes its Orphanage Road setting, banded pillars and arched canopy. The [town-centre account](https://en.wikipedia.org/wiki/Erdington) puts Wilton Market between Sutton New Road and the High Street. The [church’s history](https://www.stbarnabaserdington.org.uk/history) identifies the face of its clock looking onto the High Street. These became a brick-and-pillar opening, shuttered market, cooler teal paving and a clock-tower encounter. Chime’s second shockwave answers the first like a peal.

### Ladypool Road

The [council’s road scheme](https://www.birminghambeheard.org.uk/economy/ladypoolrd2/) identifies Alder Road, Birchwood Road and the contraflow lane. [Define’s street study](https://www.wearedefine.com/journal/place-research-balsall-health/) describes the long restaurant corridor. [BirminghamLive’s reporting](https://www.birminghammail.co.uk/news/midlands-news/dessert-triangle-people-flock-ladypool-16770849) describes dessert parlours, jewellery, fabric and colourful shop windows. That mix informs the independent frontages, striped stall, strings of bulbs and wet pink and gold reflections. Sable is protecting the names in the ledger. The local cast uses separate costume drawings, not different damage rules based on appearance.

### Broad Street

The [Metro corridor and its stops](https://en.wikipedia.org/wiki/Broad_Street,_Birmingham) informed the route from Five Ways through Brindleyplace towards the library. [Westside BID](https://westsidebid.co.uk/2022/04/29/the-boys-are-back-in-town-the-golden-boys-that-is/) places the concert hall and civic sculpture in the final stretch. The [council’s library factsheet](https://www.birmingham.gov.uk/download/downloads/id/8788/library_of_birmingham_facts_and_figures.pdf) describes the overlapping circles of aluminium. The street opens into Centenary Square at sunrise, with a new arrangement, a returning musical phrase from the park and three distinct combat phases.

## Artwork

The new sources were generated as original cel paintings and separate keyed pose grids. [First Light’s finishing script](../scripts/firstlight.py) uses the same Agent Sprite Forge routines as the earlier art. The working paintings stay out of the release; [the manifest](asset-manifest.json) describes the actual exports. The new portraits, four Night Kitchen performers, three bosses, Wild Card, travelling bus and tram, bulbs, stall, new floors and dawn illustration are bundled locally.
