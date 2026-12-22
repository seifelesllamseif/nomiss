// Dot patterns of the 8 by 8 ordered dither: how bright a place must be for its dot to show.
const DITHER = Array.from({ length: 64 }, (_, i) => {
  let x = i % 8, y = (i >> 3) ^ x, n = 0
  for (let bit = 0; bit < 3; bit++, x >>= 1, y >>= 1) n = (n << 2) | ((y & 1) << 1) | (x & 1)
  return (n + 0.5) / 64
})

/** A dithered flower of a project's own: its name says how many petals and how they turn. They open one after the other, from the middle out, as `open` goes from 0 to 1. */
export function flower(name: string, ink: string, open: number) {
  const seed = [...name].reduce((n, c) => n + c.codePointAt(0)!, 0), petals = 5 + ((seed + 2) % 8), turn = (seed % 7) / 7
  const cells = 120, dot = 5, canvas = document.createElement("canvas"), g = canvas.getContext("2d")!
  canvas.width = canvas.height = cells * dot
  g.fillStyle = ink
  for (let row = 0; row < cells; row++) for (let col = 0; col < cells; col++) {
    const x = (col + 0.5) / cells * 2 - 1, y = (row + 0.5) / cells * 2 - 1, r = Math.hypot(x, y)
    let light = 0.16 * Math.exp(-r * r * 3.2)
    for (let i = 0; i < petals; i++) {
      const a = ((i + turn) / petals) * Math.PI * 2 - Math.PI / 2, long = petals % 2 || i % 2 === 0 ? 0.96 : 0.7
      const along = (x * Math.cos(a) + y * Math.sin(a)) / long, across = Math.abs(y * Math.cos(a) - x * Math.sin(a))
      if (along < 0.12 || along > 1) continue
      const width = (0.85 / petals) * Math.sin(Math.PI * along ** 0.85), t = across / width
      if (t < 1) light = Math.max(light, (along < open * petals - i ? 1 : 0.2) * (0.5 + 0.55 * along) * (1 - 0.6 * Math.exp(-((t / 0.16) ** 2)) - 0.45 * t ** 3))
    }
    if (r < 0.12) light = r < 0.045 || r > 0.095 ? 0 : 0.9
    if (light > DITHER[(row % 8) * 8 + (col % 8)]) g.fillRect(col * dot, row * dot, dot, dot)
  }
  return canvas.toDataURL()
}
