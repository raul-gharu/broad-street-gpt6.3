import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const root = '.agents/skills/'
const images = readdirSync('assets', { recursive: true })
  .filter((x) => x.endsWith('.png'))
  .sort()
  .map((name) => 'assets/' + name)
const report = JSON.parse(
  execFileSync('python3', [root + 'create-game-assets/scripts/asset_report.py', '--json', ...images], {
    encoding: 'utf8',
  })
)
assert(report.ok)
const rows = report.assets.map((a) => {
  const p = a.path,
    name = p.split('/').at(-1).split('.')[0]
  const row = {
    path: p,
    width: a.width,
    height: a.height,
    bytes: a.bytes,
    colors: a.color_count,
    technical_checks_passed: a.problems.length === 0,
  }
  assert(readFileSync(p).equals(readFileSync('public/' + p)), p + ' differs from public export')
  if (p.includes('/cast/')) {
    assert(a.transparent_pixels && a.alpha_min === 0 && a.alpha_max === 255)
    const prop = name === 'items',
      hero = name.startsWith('hero')
    const cells = prop ? [112, 96, 25, 56, 92] : [192, 136, hero ? 48 : 16, 96, 128]
    row.frame = cells.slice(0, 2)
    row.count = cells[2]
    row.pivot = cells.slice(-2)
    assert.equal(a.width * a.height, cells[0] * cells[1] * cells[2])
    if (!prop) assert(a.color_count <= 32)
    row.role = prop ? 'eleven intact/damaged pairs, then sidearm, med kit and points' : 'combat animation'
  } else if (p.includes('/faces/')) {
    assert.equal(a.width, 112)
    assert.equal(a.height, 112)
    row.role = 'HUD portrait'
  } else if (p.includes('/cards/')) {
    assert.equal(a.width, 240)
    assert.equal(a.height, 240)
    row.role = 'story cut-in'
  } else if (p.includes('/world/')) {
    row.role = name.startsWith('dress')
      ? 'cutout dressing'
      : name.includes('floor')
        ? 'street texture'
        : name.includes('preview')
          ? 'stage tile'
          : 'landmark panorama'
  } else row.role = 'menu and intermission'
  return row
})
mkdirSync('forge-work', { recursive: true })
for (const id of ['park', 'bull', 'dig', 'erd', 'lady', 'broad']) {
  const fn = 'forge-work/' + id + '-plan.json'
  // Only the landmark band scrolls at this rate; the floor uses alternating mirrored tiles.
  const spec = {
    schema: 'generate2dmap.parallax_plan.v1',
    viewport: [960, 308],
    camera: { x: [0, id === 'broad' ? 4240 : 2540], y: [0, 0], zoom: [1, 1] },
    layers: [
      {
        id: 'back',
        role: 'sky',
        image: '../assets/world/' + id + '.png',
        alpha: 'opaque',
        scale: 1.5,
        offset: [-10, -8],
        scroll_factor: [0.53, 0],
      },
    ],
  }
  writeFileSync(fn, JSON.stringify(spec))
  execFileSync(
    'python3',
    [root + 'generate2dmap/scripts/validate_parallax.py', '--spec', fn, '--aspects', '16:9'],
    { encoding: 'utf8' }
  )
}
const result = {
  format: 'broad-street/2',
  project: 'Broad Street',
  engine: 'Phaser 4.3.0',
  camera: '960 x 540 fixed. X right. Y street depth, Z over floor. All collisions use src/rules.',
  generation:
    'Original host-generated cel art and key drawings. Stills and actor keys finished in Agent Sprite Forge with majority downsampling, shared per-actor palettes, isolated pixel cleanup and derived outlines. No third party game art or video captures.',
  art_source: 'host_image',
  effects:
    'Procedural weather, spatial lighting, hit-stop, feedback and UI masks. Tiers use deterministic masked colour ramps.',
  review:
    'Contact sheet, native-size registration and poses, individual silhouettes and parallax coverage checked. See docs/playtests.md for runtime checks.',
  districts: ['Handsworth Park', 'The Bullring', 'Digbeth', 'Erdington', 'Ladypool Road', 'Broad Street'],
  audio: 'src/engine/score.ts: original Web Audio composition, no external samples.',
  assets: rows,
}
writeFileSync('docs/asset-manifest.json', JSON.stringify(result, null, 2) + '\n')
console.log(
  rows.length +
    ' distinct approved images; 6 parallax sweeps passed; source and shipping files are identical.'
)
