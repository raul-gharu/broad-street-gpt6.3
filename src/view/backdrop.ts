import Phaser from 'phaser'
import { W, LAST, kitchenCast } from '../rules/districts'

export const locations = ['park', 'bull', 'dig', 'erd', 'lady', 'broad']
export const characters = [
  'hero0',
  'hero1',
  'hero2',
  'hero3',
  'boxer',
  'rush',
  'iron',
  'shooter',
  'ox',
  'razor',
  'king',
  'chime',
  'sable',
  'voss',
  'wild',
  ...Object.values(kitchenCast),
]

/** All source pixels are local. Image elements also work inside an opaque preview. */
export function preload(scene: Phaser.Scene) {
  const load = scene.load
  load.setCORS('anonymous')
  for (const k of characters)
    load.spritesheet(k, './assets/cast/' + k + '.png', { frameWidth: 192, frameHeight: 136 })
  load.spritesheet('items', './assets/cast/items.png', { frameWidth: 112, frameHeight: 96 })
  for (const key of locations)
    for (const end of ['', '-floor']) load.image(key + end, './assets/world/' + key + end + '.png')
  for (let i = 0; i <= 14; i++) load.image('d' + i, './assets/world/dress' + i + '.png')
  load.image('sunrise', './assets/world/sunrise.png')
  for (const k of ['kade', 'ox', 'razor', 'king', 'chime', 'sable', 'ria', 'voss'])
    load.image('card-' + k, './assets/cards/' + k + '.png')
}

// Bake distance-field lighting once at boot. A tiny CPU fragment pass keeps the
// same additive colour ramps on Canvas2D, including phones without WebGL.
export function bake(scene: Phaser.Scene) {
  const create = (
    key: string,
    w: number,
    h: number,
    shader: (u: number, v: number) => [number, number, number, number]
  ) => {
    if (scene.textures.exists(key)) return
    const tex = scene.textures.createCanvas(key, w, h)!
    const image = tex.context.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const colour = shader((x + 0.5) / w, (y + 0.5) / h)
        image.data.set(colour, (y * w + x) * 4)
      }
    tex.context.putImageData(image, 0, 0)
    tex.refresh()
  }
  const lights: number[][] = [
    [255, 191, 80],
    [79, 204, 255],
    [255, 40, 129],
    [255, 90, 13],
  ]
  lights.forEach(([r, g, b], i) => {
    create('lamp' + i, 96, 96, (u, v) => [
      r,
      g,
      b,
      214 * Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 2.9,
    ])
    create('wet' + i, 104, 92, (u, v) => {
      const ripple = Math.sin(Math.floor(v * 46) * 32.7) * 0.135
      const shimmer = 0.34 + 0.66 * (0.5 + 0.5 * Math.sin(297 * v + Math.sin(256 * v)))
      const x = Math.abs(u - 0.5 + ripple * v)
      return [r, g, b, Math.max(0, 1 - x * 2.5) ** 3 * (1 - v) ** 1.3 * shimmer * 144]
    })
  })
  create('vignette', 240, 135, (u, v) => {
    const edge = Math.max(0, (Math.hypot((u - 0.5) * 0.9, v - 0.48) - 0.29) * 2.6)
    return [3, 6, 22, Math.min(135, 113 * edge * edge + 95 * Math.max(0, 1 - v * 6))]
  })
  create('cloud', 160, 48, (u, v) => [
    142,
    190,
    228,
    100 * Math.max(0, 1 - Math.hypot((u - 0.5) * 2, (v - 0.5) * 2)) ** 1.4,
  ])
  create('gold-edge', 240, 135, (u, v) => [
    252,
    73 + u * 106,
    31,
    140 * Math.max(0, 1 - Math.min(v, u, 1 - v, 1 - u) * 4) ** 2,
  ])
  create('danger', 240, 135, (u, v) => [
    244,
    18,
    29,
    140 * Math.max(0, 1 - Math.min(v, u, 1 - v, 1 - u) * 6) ** 2,
  ])
}

type Img = Phaser.GameObjects.Image

/** Four depth bands: painted skyline, separate dressing, the street and passing
 * foreground. Landmarks and the floor never receive non-uniform scaling.
 */
export class Backdrop {
  private air: Phaser.GameObjects.Graphics
  private train: Img[] = []
  private vehicle?: Img
  private sunrise?: Img
  private day = 0
  private bulbs: Img[] = []
  private fog: Img[] = []
  private motes: { x: number; y: number; v: number; s: number }[] = []
  private edge: Img
  private damage: Img
  private grade: Phaser.GameObjects.Rectangle
  private glare = 0
  constructor(
    private scene: Phaser.Scene,
    private stage: number
  ) {
    const art = locations[stage]
    const stamp = (key: string, x: number, y: number, scale: number, depth: number, speed = 1) =>
      scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale).setScrollFactor(speed, 1).setDepth(depth)
    const add = (i: number, x: number, bottom: number, size: number, speed = 0.81, depth = 6) =>
      stamp('d' + i, x, bottom, size, depth, speed)
    const lum = (x: number, y: number, i: number, scale: number, speed: number, wet = true) => {
      const light = stamp('lamp' + i, x, y, scale, 12, speed)
        .setOrigin(0.5)
        .setBlendMode(Phaser.BlendModes.ADD)
      this.bulbs.push(light)
      if (wet)
        this.bulbs.push(
          stamp('wet' + i, x, 314, 1.95, 15, speed)
            .setOrigin(0.5, 0)
            .setBlendMode(Phaser.BlendModes.ADD)
        )
    }
    stamp(art, -10, -8, 1.5, 0, 0.53).setOrigin(0, 0)
    // Place names on the painted fascia boards in source-pixel coordinates.
    // These are fictional premises, not labels for real businesses.
    const sign = (x: number, y: number, title: string, colour: string, size = 13) =>
      scene.add
        .text(x * 1.5 - 10, y * 1.5 - 8, title, {
          fontFamily: 'Barlow,sans-serif',
          fontStyle: '900',
          fontSize: size + 'px',
          color: colour,
          letterSpacing: 1.3,
          stroke: '#170e1f',
          strokeThickness: 1.2,
        })
        .setOrigin(0.5)
        .setDepth(1.4)
        .setScrollFactor(0.53, 1)
    for (let i = 0; i < (stage === LAST ? 5 : 4); i++) {
      stamp(art + '-floor', i * 1236 - 14, 312, 1.5, 5)
        .setOrigin(0, 0)
        .setFlipX(i % 2 === 1)
    }
    const kerb = scene.add.graphics().setDepth(5.1)
    kerb.fillStyle(stage === 0 ? 0x29211a : 0x0c1428, 0.75).fillRect(-20, 309, 5300, 6)
    kerb.fillStyle(stage === 0 ? 0xdfb471 : 0xa6b5da, 0.7).fillRect(-20, 310, 5300, 1)
    if (stage === 0) {
      add(0, -55, 314, 1.4)
      add(0, 1354, 311, 1.2)
      add(0, 2841, 314, 1.32)
      for (const x of [81, 841, 1520, 2155, 2925]) {
        add(9, x, 316, 1.53)
        lum(x, 148, 0, 1.12, 0.81, false)
      }
      for (const x of [28, 1158, 2360, 3712]) {
        add(2, x, 104, 1.45, 1.18, 580).setFlipX(x === 28)
      }
      for (const x of [45, 875, 1945, 3136]) add(1, x, 634, 1.65, 1.17, 582)
      lum(620, 107, 0, 5.25, 0.33, false)
    } else if (stage === 1) {
      add(3, 47, 312, 1.25)
      add(3, 1608, 312, 1.3)
      add(4, 2410, 310, 1.21)
      for (const x of [93, 758, 1205, 1780, 2274, 2904]) add(5, x, 319, 1.12)
      for (const x of [112, 856, 1455, 2112, 2870]) {
        add(10, x, 316, 1.91)
        lum(x + 33, 90, 1, 1.85, 0.81)
      }
      for (const x of [294, 608, 1224, 1666, 2520, 3120]) lum(x, 243, 0, 1.55, 0.67)
      for (const x of [714, 1635, 2901]) add(5, x, 584, 1.29, 1.21, 580)
    } else if (stage === 2) {
      for (let i = 0; i < 5; i++) {
        const coach = stamp('d6', 0, 94, 1.46, 1, 0.53)
        this.train.push(coach)
      }
      for (const x of [150, 475, 756, 1060, 2120, 2430, 2874]) lum(x, 132, 0, 1.36, 0.53)
      for (const x of [25, 1130, 2080, 2930]) add(7, x, 316, 1.55, 0.81)
      for (const x of [136, 348, 818, 1420, 1993, 2170, 2630, 2940])
        lum(x, 236, x % 3 === 0 ? 1 : 2, 2.17, 0.81)
      for (let i = 0; i < 4; i++) this.fog.push(stamp('cloud', 0, 0, 2.2, 140, 0.78).setAlpha(0.34))
    } else if (stage === 3) {
      sign(419, 143, 'RECORDS', '#ffe4a4', 10)
      sign(511, 142, 'REPAIRS', '#ffd292', 10)
      sign(698, 121, 'MARKET', '#ffdf87', 12)
      this.vehicle = add(12, -500, 307, 1.15, 0.67, 3)
      for (const [x, y] of [
        [104, 137],
        [541, 218],
        [780, 222],
        [1110, 173],
        [1597, 124],
        [2265, 199],
      ])
        lum(x, y, 0, 1.57, 0.53)
      for (const x of [90, 934, 1850, 2760]) {
        add(9, x, 316, 1.56)
        lum(x, 143, 0, 1.95, 0.81)
      }
      for (const x of [46, 1345, 2446]) add(1, x, 626, 1.55, 1.17, 582)
      for (const x of [1120, 1373]) add(14, x, 313, 0.87, 0.72)
      add(0, 2685, 314, 1.43)
      for (const x of [15, 3040]) add(2, x, 103, 1.61, 1.16, 585).setFlipX(x === 15)
    } else if (stage === 4) {
      sign(91, 141, 'SWEETS', '#622649', 12)
      sign(261, 141, 'GELATO', '#622349', 12)
      sign(516, 140, 'TEXTILES', '#e8bd85', 11)
      sign(863, 140, 'JEWELLERS', '#ffe48b', 11)
      sign(1077, 141, 'BALTI', '#ffe68a', 13)
      sign(1430, 135, 'NIGHT KITCHEN', '#fffcd2', 11)
      for (let i = 0; i < 10; i++) {
        const x = 156 + 354 * i
        add(13, x, 69 + (i % 2) * 18, 1.08, 0.86, 7)
        lum(x, 47 + (i % 2) * 18, i % 3 === 0 ? 2 : 0, 1.51, 0.86, false)
      }
      for (const x of [102, 333, 615, 890, 1218, 1416, 1678, 1886, 2128, 2249])
        lum(x, 239, x % 3 === 0 ? 2 : 0, 2.04, 0.53)
      for (const x of [130, 981, 2054, 2610]) add(14, x, 318, 1.01, 0.77)
      for (const x of [462, 1525, 2414, 2814]) add(5, x, 317, 1.33, 0.81)
      for (let i = 0; i < 4; i++) this.fog.push(stamp('cloud', 0, 0, 1.84, 7, 0.79).setAlpha(0.46))
    } else {
      // The clock strikes dawn as Voss runs out of road. Keep the square
      // registered to the third background plate, not the screen.
      this.sunrise = stamp('sunrise', 2174, -8, 1.5, 1, 0.53).setOrigin(0).setAlpha(0)
      this.vehicle = add(11, -600, 305, 1.36, 0.68, 3)
      for (const x of [62, 980, 1732, 2530, 3362, 4090]) {
        add(10, x, 316, 1.93, 0.81)
        lum(x + 32, 88, x % 3 === 0 ? 2 : 1, 1.68, 0.81)
      }
      for (const x of [166, 361, 523, 666, 841, 1197, 1322, 1610, 1814, 1970, 2450, 2876, 3111])
        lum(x, 244, x > 1970 || x % 2 ? 0 : 2, 1.95, 0.53)
      for (const x of [470, 723, 1145, 2050, 2442, 2865, 3086, 3742]) add(5, x, 318, 1.26, 0.81)
      for (const x of [80, 1174, 1630, 2296]) add(3, x, 317, 1.17, 0.81)
      for (const x of [110, 1900, 2985, 4350]) add(5, x, 582, 1.2, 1.16, 575)
      lum(2671, 109, 0, 5.11, 0.53, false)
      for (let i = 0; i < 3; i++) this.fog.push(stamp('cloud', 0, 0, 2.7, 8, 0.78).setAlpha(0.27))
    }
    this.air = scene.add.graphics().setScrollFactor(0).setDepth(623)
    for (let i = 0; i < (stage === 1 ? 96 : 47); i++)
      this.motes.push({
        x: (i * 731.73) % 1055,
        y: (i * 99.17) % 592,
        v: 1 + ((i * 1.94) % 2.65),
        s: ((i * 1.275) % 2) + 1,
      })
    this.grade = scene.add
      .rectangle(
        480,
        270,
        1000,
        580,
        [0xffa426, 0x214af1, 0x691459, 0x007864, 0xff6033, 0xffcc77][stage],
        0.036
      )
      .setScrollFactor(0)
      .setDepth(631)
    scene.add.image(480, 270, 'vignette').setScale(4).setScrollFactor(0).setDepth(633)
    this.damage = scene.add.image(480, 270, 'danger').setScale(4).setScrollFactor(0).setDepth(635).setAlpha(0)
    this.edge = scene.add
      .image(480, 270, 'gold-edge')
      .setScale(4)
      .setScrollFactor(0)
      .setDepth(634)
      .setAlpha(0)
  }
  hurt() {
    this.glare = 1
  }
  draw(t: number, cam: number, focus: boolean, flashing: boolean, round: number) {
    if (this.vehicle) {
      const tram = this.stage === LAST
      this.vehicle.x = tram ? 4100 - ((t * 3.1 + 2510) % 5510) : ((t * 2.65 + 1120) % 4390) - 620
      this.vehicle.visible = !tram || cam < 3370
    }
    if (this.sunrise) {
      if (round === 3) this.day = 1
      this.sunrise.alpha = Math.min(this.day, this.sunrise.alpha + 0.035)
    }
    this.glare = Math.max(0, this.glare - 0.047)
    this.damage.alpha = this.glare * (flashing ? 0.92 : 0.35)
    this.edge.alpha = focus ? (flashing ? 0.61 + Math.sin(t * 0.108) * 0.21 : 0.42) : 0
    this.grade.alpha = focus && flashing ? 0.082 + 0.04 * Math.sin(t * 0.106) : 0.045
    this.bulbs.forEach((b, i) => (b.alpha = 0.72 + Math.cos(t * 0.074 + i * 11) * 0.065))
    this.train.forEach((b, i) => {
      b.x = ((t * 2.75 + 1160) % 3160) - 180 - i * 174
      const distance = 1100 - b.x
      b.setVisible(b.x > -108 && distance > -85).setAlpha(Math.min(1, Math.max(0, distance / 100)))
    })
    this.fog.forEach((b, i) => {
      b.x = cam * 0.78 + ((i * 371 + t * 0.44) % 1380) - 212
      b.y = 309 + 22 * Math.sin(t * 0.019 + i * 91)
    })
    const g = this.air.clear()
    for (const [i, m] of this.motes.entries()) {
      if (this.stage === 1) {
        const x = ((m.x + 1000 * 300 - t * m.v * 0.92 - cam * 0.25) % 1000) - 12,
          y = ((m.y + t * m.v * 3.75) % 578) - 16
        g.lineStyle(1, 0xc7e9ff, 0.31).lineBetween(x, y, x - 3 * m.v, y + 11 * m.v)
        if (i % 4 === 0 && (t + i * 14) % 30 < 8)
          g.lineStyle(1, 0x9ed7ff, 0.4).strokeEllipse(
            m.x,
            345 + ((i * 13.6) % 180),
            4 + ((t + i * 14) % 30) * 2,
            3
          )
      } else {
        const x = ((m.x + 102400 - t * 0.17 * m.v - cam * 0.39 + 14 * Math.sin(t * 0.015 + i)) % 1024) - 18
        const y = ((m.y + 61000 + t * (this.stage === 0 ? 0.34 : -0.22) * m.v) % 610) - 21
        const a = 0.42 + Math.sin(i + t * 0.039) * 0.25
        if (this.stage === 3) {
          const ly = ((m.y + t * m.v * 0.68) % 602) - 24
          g.fillStyle(i % 2 ? 0xffc86b : 0xce7548, a).fillEllipse(x, ly, 6 + Math.cos(i + t * 0.11) * 4, 3)
          continue
        }
        g.fillStyle(
          this.stage === 0 || this.stage === LAST
            ? 0xffe590
            : i % 2
              ? 0xff7f9e
              : this.stage === 4
                ? 0xffc862
                : 0xacfdff,
          a
        ).fillRect(Math.floor(x), Math.floor(y), m.s + 1, m.s)
      }
    }
  }
}
