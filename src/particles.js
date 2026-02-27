const PALETTE = [
  [126, 184, 247],  // soft blue
  [247, 168, 126],  // warm orange
  [168, 247, 126],  // fresh green
  [247, 126, 168],  // rose pink
  [168, 126, 247],  // lavender
  [126, 247, 218],  // mint
  [247, 232, 126],  // soft yellow
  [247, 126, 126],  // coral
]

function randomColor() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)]
}

const TARGET_COVERAGE = 0.12
const AVG_RADIUS = 18
const MAX_PARTICLES = 300
const POP_DURATION = 0.25 // seconds

function createBubble(w, h, spawning) {
  const radius = 12 + Math.random() * 14
  return {
    x: radius + Math.random() * (w - radius * 2),
    y: radius + Math.random() * (h - radius * 2),
    vx: (Math.random() - 0.5) * 1.2,
    vy: (Math.random() - 0.5) * 1.2,
    radius,
    mass: radius * radius,
    color: randomColor(),
    glow: 0,
    popping: false,
    popProgress: 0,
    spawning,
    spawnProgress: spawning ? 0 : 1,
  }
}

export function createParticles(w, h) {
  const screenArea = w * h
  const avgArea = Math.PI * AVG_RADIUS * AVG_RADIUS
  const count = Math.min(MAX_PARTICLES, Math.max(10, Math.round((TARGET_COVERAGE * screenArea) / avgArea)))
  const particles = []
  for (let i = 0; i < count; i++) particles.push(createBubble(w, h, false))
  return particles
}

export function updateParticles(particles, w, h, dt) {
  // Advance pop / spawn animations and replace finished pops
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    if (p.popping) {
      p.popProgress += dt / POP_DURATION
      if (p.popProgress >= 1) particles[i] = createBubble(w, h, true)
      continue
    }
    if (p.spawning) {
      p.spawnProgress += dt * 2.5 // grow in ~0.4 s
      if (p.spawnProgress >= 1) { p.spawnProgress = 1; p.spawning = false }
    }
  }

  const n = particles.length

  // Move
  for (const p of particles) {
    if (p.popping) continue
    const scale = p.spawning ? p.spawnProgress : 1
    const r = p.radius * scale

    p.x += p.vx
    p.y += p.vy
    p.glow *= 0.94

    if (p.x - r < 0) { p.x = r; p.vx = Math.abs(p.vx) }
    if (p.x + r > w) { p.x = w - r; p.vx = -Math.abs(p.vx) }
    if (p.y - r < 0) { p.y = r; p.vy = Math.abs(p.vy) }
    if (p.y + r > h) { p.y = h - r; p.vy = -Math.abs(p.vy) }
  }

  // Collisions (skip popping / tiny spawning)
  for (let i = 0; i < n; i++) {
    const a = particles[i]
    if (a.popping || a.spawnProgress < 0.5) continue
    for (let j = i + 1; j < n; j++) {
      const b = particles[j]
      if (b.popping || b.spawnProgress < 0.5) continue

      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      const minDist = a.radius + b.radius

      if (dist < minDist && dist > 0.01) {
        const nx = dx / dist
        const ny = dy / dist
        const overlap = minDist - dist
        const totalMass = a.mass + b.mass
        a.x -= nx * overlap * (b.mass / totalMass)
        a.y -= ny * overlap * (b.mass / totalMass)
        b.x += nx * overlap * (a.mass / totalMass)
        b.y += ny * overlap * (a.mass / totalMass)

        const dvx = a.vx - b.vx
        const dvy = a.vy - b.vy
        const dot = dvx * nx + dvy * ny
        if (dot > 0) {
          const imp = (2 * dot) / totalMass
          a.vx -= imp * b.mass * nx
          a.vy -= imp * b.mass * ny
          b.vx += imp * a.mass * nx
          b.vy += imp * a.mass * ny
        }

        a.glow = Math.min(a.glow + 0.25, 1)
        b.glow = Math.min(b.glow + 0.25, 1)
      }
    }
  }

  // Speed cap
  for (const p of particles) {
    if (p.popping) continue
    const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
    if (spd > 3) { p.vx = (p.vx / spd) * 3; p.vy = (p.vy / spd) * 3 }
  }
}

// ---------- drawing ----------

function easeOutBack(t) {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

function drawBubble(ctx, p, radius) {
  const [r, g, b] = p.color

  // Glow halo
  if (p.glow > 0.05) {
    const grad = ctx.createRadialGradient(p.x, p.y, radius * 0.5, p.x, p.y, radius * 2.5)
    grad.addColorStop(0, `rgba(${r},${g},${b},${p.glow * 0.2})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius * 2.5, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
  }

  // Body — translucent gradient
  const bg = ctx.createRadialGradient(
    p.x - radius * 0.3, p.y - radius * 0.3, radius * 0.05,
    p.x, p.y, radius,
  )
  bg.addColorStop(0, `rgba(${Math.min(r + 80, 255)},${Math.min(g + 80, 255)},${Math.min(b + 80, 255)},0.7)`)
  bg.addColorStop(0.7, `rgba(${r},${g},${b},0.45)`)
  bg.addColorStop(1, `rgba(${r * 0.7 | 0},${g * 0.7 | 0},${b * 0.7 | 0},0.55)`)

  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = bg
  ctx.fill()

  // Rim
  ctx.strokeStyle = `rgba(${r},${g},${b},0.35)`
  ctx.lineWidth = 1
  ctx.stroke()

  // Specular highlight
  const hx = p.x - radius * 0.3
  const hy = p.y - radius * 0.35
  const hr = radius * 0.35
  const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr)
  hg.addColorStop(0, 'rgba(255,255,255,0.55)')
  hg.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.beginPath()
  ctx.arc(hx, hy, hr, 0, Math.PI * 2)
  ctx.fillStyle = hg
  ctx.fill()
}

function drawPoppingBubble(ctx, p) {
  const [r, g, b] = p.color
  const t = p.popProgress
  const alpha = 1 - t
  const scale = 1 + t * 1.5
  const radius = p.radius * scale

  // Expanding ring
  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.6})`
  ctx.lineWidth = 2 * (1 - t)
  ctx.stroke()

  // Fading fill
  const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius)
  grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.3})`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // Tiny burst fragments
  const count = 6
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + p.radius // pseudo-random offset
    const dist = radius * 0.5 + t * radius * 0.8
    const bx = p.x + Math.cos(angle) * dist
    const by = p.y + Math.sin(angle) * dist
    const bs = p.radius * 0.15 * (1 - t)
    if (bs > 0.3) {
      ctx.beginPath()
      ctx.arc(bx, by, bs, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.7})`
      ctx.fill()
    }
  }
}

export function drawParticles(ctx, particles, w, h) {
  ctx.fillStyle = '#0a0a1a'
  ctx.fillRect(0, 0, w, h)

  for (const p of particles) {
    if (p.popping) { drawPoppingBubble(ctx, p); continue }

    const scale = p.spawning ? easeOutBack(p.spawnProgress) : 1
    const drawR = p.radius * scale
    if (drawR < 0.5) continue
    drawBubble(ctx, p, drawR)
  }
}

// ---------- interaction ----------

export function handleInteraction(particles, x, y) {
  let popCount = 0
  for (const p of particles) {
    if (p.popping || (p.spawning && p.spawnProgress < 0.7)) continue
    const dx = p.x - x
    const dy = p.y - y
    if (dx * dx + dy * dy < (p.radius + 5) * (p.radius + 5)) {
      p.popping = true
      p.popProgress = 0
      popCount++
    }
  }
  return popCount
}
