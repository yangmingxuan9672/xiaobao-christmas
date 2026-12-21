import './style.css'

const canvas = document.querySelector('#scene')
const context = canvas.getContext('2d', { alpha: false })
const enter = document.querySelector('#enter')
const message = document.querySelector('#message')
const hint = document.querySelector('#hint')
const renderError = document.querySelector('#render-error')
const isMobile = matchMedia('(pointer: coarse)').matches
const density = isMobile ? 2600 : 4200
const particles = []
const snowflakes = []
let card = { x: 0, y: 0, width: 1, height: 1 }
let start = performance.now()
let entered = false

function random(min, max) { return min + Math.random() * (max - min) }
function clamp(value) { return Math.max(0, Math.min(1, value)) }
function smooth(value) { value = clamp(value); return value * value * (3 - 2 * value) }
function heart(angle) {
  return [16 * Math.pow(Math.sin(angle), 3), 13 * Math.cos(angle) - 5 * Math.cos(angle * 2) - 2 * Math.cos(angle * 3) - Math.cos(angle * 4)]
}

function makeScene() {
  particles.length = 0
  for (let i = 0; i < density; i++) {
    const layer = Math.floor(Math.random() * 8)
    const level = (layer + random(.1, .92)) / 8
    const angle = random(0, Math.PI * 2)
    const outline = Math.random() < .72
    const fill = outline ? random(.87, 1.05) : Math.sqrt(Math.random())
    const scale = (.114 * (1 - level) + .015) * fill
    const [hx, hz] = heart(angle)
    const radius = 2.0 * (1 - level) + .05
    const spiral = level * Math.PI * 10.8 + random(-.18, .18)
    particles.push({
      x: hx * scale,
      y: -2.58 + level * 5.05 + random(-.045, .045),
      z: hz * scale * .72,
      sx: Math.cos(spiral) * radius,
      sy: -2.48 + level * 4.9 + Math.sin(spiral * 1.6) * .18,
      sz: Math.sin(spiral) * radius * .42,
      phase: random(0, Math.PI * 2),
      edge: outline,
    })
  }
  snowflakes.length = 0
  for (let i = 0; i < 56; i++) snowflakes.push({ x: Math.random(), y: Math.random(), z: random(.35, 1), speed: random(.04, .14), drift: random(-.04, .04) })
}

function layout() {
  const ratio = Math.min(devicePixelRatio || 1, isMobile ? 1 : 1.5)
  const aspect = innerWidth / innerHeight
  if (aspect > 16 / 9) card = { width: innerHeight * 16 / 9, height: innerHeight, x: (innerWidth - innerHeight * 16 / 9) / 2, y: 0 }
  else card = { width: innerWidth, height: innerWidth * 9 / 16, x: 0, y: (innerHeight - innerWidth * 9 / 16) / 2 }
  canvas.width = Math.round(card.width * ratio)
  canvas.height = Math.round(card.height * ratio)
  canvas.style.left = `${card.x}px`
  canvas.style.top = `${card.y}px`
  canvas.style.width = `${card.width}px`
  canvas.style.height = `${card.height}px`
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  message.style.left = `${card.x + card.width * .755}px`
  message.style.top = `${card.y + card.height * .345}px`
  message.style.width = `${card.width * .21}px`
  hint.style.left = `${card.x}px`
  hint.style.bottom = `${innerHeight - card.y - card.height + card.height * .055}px`
  hint.style.width = `${card.width}px`
}

function project(point, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cx = Math.cos(pitch), sx = Math.sin(pitch)
  const rx = point.x * cy - point.z * sy
  const rz = point.x * sy + point.z * cy
  const ry = point.y * cx - rz * sx
  const depth = rz * cx + point.y * sx + 9
  const scale = card.height * .64 / depth
  return { x: card.width * .42 + rx * scale, y: card.height * .60 - ry * scale, depth, scale }
}

function drawAurora(time, alpha) {
  context.save()
  context.globalAlpha = alpha
  for (let band = 0; band < 3; band++) {
    const gradient = context.createLinearGradient(0, card.height * .18, 0, card.height * .68)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(.45, band === 1 ? 'rgba(61,207,175,.22)' : 'rgba(135,66,202,.22)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.beginPath()
    context.moveTo(0, card.height * (.28 + band * .075))
    for (let x = 0; x < card.width + 25; x += 25) context.lineTo(x, card.height * (.28 + band * .075) + Math.sin(x * .012 + time * .8 + band * 2) * 17)
    context.lineTo(card.width, card.height * (.60 + band * .035))
    context.lineTo(0, card.height * (.60 + band * .035))
    context.closePath()
    context.fill()
  }
  context.restore()
}

function drawBackground(time, auroraAlpha) {
  context.fillStyle = '#080310'
  context.fillRect(0, 0, card.width, card.height)
  const glow = context.createRadialGradient(card.width * .39, card.height * .57, 0, card.width * .39, card.height * .57, card.width * .53)
  glow.addColorStop(0, 'rgba(134,47,150,.25)')
  glow.addColorStop(1, 'rgba(2,0,7,0)')
  context.fillStyle = glow
  context.fillRect(0, 0, card.width, card.height)
  drawAurora(time, auroraAlpha)
  context.fillStyle = '#e8d7fb'
  for (let i = 0; i < 105; i++) {
    const x = (i * 71.3) % card.width
    const y = (i * 43.7) % (card.height * .72)
    context.globalAlpha = .18 + .24 * (Math.sin(time * 1.4 + i) + 1) * .5
    context.fillRect(x, y, i % 17 === 0 ? 2 : 1, i % 17 === 0 ? 2 : 1)
  }
  context.globalAlpha = 1
}

function drawGift(time, ribbon) {
  const x = card.width * .42, y = card.height * .785
  const jump = Math.max(0, Math.sin((time - .1) * 6)) * (1 - ribbon) * 10
  context.save()
  context.translate(x, y - jump)
  context.fillStyle = '#8d3d91'
  context.fillRect(-15, -12, 30, 24)
  context.fillStyle = '#ffd68b'
  context.fillRect(-2, -12, 4, 24)
  context.fillRect(-15, -2, 30, 4)
  context.strokeStyle = '#ffe2a3'
  context.lineWidth = 2
  context.beginPath(); context.arc(-6, -13, 7, 0, Math.PI * 2); context.arc(6, -13, 7, 0, Math.PI * 2); context.stroke()
  context.restore()
}

function drawRibbon(progress, yaw, pitch) {
  if (progress <= 0) return
  context.save()
  context.lineCap = 'round'
  for (let pass = 0; pass < 2; pass++) {
    context.beginPath()
    let started = false
    const end = Math.floor(520 * progress)
    for (let i = 0; i <= end; i++) {
      const t = i / 520
      const angle = t * Math.PI * 10.8
      const point = project({ x: Math.cos(angle) * (2.04 * (1 - t) + .04), y: -2.53 + t * 5.08, z: Math.sin(angle) * (2.04 * (1 - t) + .04) * .55 }, yaw, pitch)
      if (!started) { context.moveTo(point.x, point.y); started = true } else context.lineTo(point.x, point.y)
    }
    context.strokeStyle = pass ? 'rgba(255,238,182,.9)' : 'rgba(255,127,206,.25)'
    context.lineWidth = pass ? 1.2 : 7
    context.shadowColor = '#ff93d7'
    context.shadowBlur = pass ? 8 : 18
    context.stroke()
  }
  context.restore()
}

function drawTopper(time, heartMode, yaw, pitch) {
  const point = project({ x: 0, y: 2.72, z: 0 }, yaw, pitch)
  const pulse = 1 + Math.sin(time * 5.5) * .12 * heartMode
  context.save()
  context.translate(point.x, point.y)
  context.scale(point.scale * .72 * pulse, point.scale * .72 * pulse)
  context.strokeStyle = '#ffe6a2'
  context.fillStyle = '#ffe9ad'
  context.shadowColor = '#ffb9e4'
  context.shadowBlur = 13
  if (heartMode < .5) {
    context.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? .12 : .28; const x = Math.cos(a) * r; const y = Math.sin(a) * r; if (!i) context.moveTo(x, y); else context.lineTo(x, y) }
    context.closePath(); context.fill()
  } else {
    context.beginPath()
    for (let i = 0; i <= 80; i++) { const [x, y] = heart(i / 80 * Math.PI * 2); if (!i) context.moveTo(x * .018, -y * .018); else context.lineTo(x * .018, -y * .018) }
    context.strokeStyle = '#ff86cd'; context.lineWidth = .035; context.stroke()
  }
  context.restore()
}

function drawSnow(time) {
  context.save()
  context.fillStyle = '#fff4ff'
  snowflakes.forEach(flake => {
    const y = (flake.y + time * flake.speed) % 1
    const x = (flake.x + Math.sin(time + flake.y * 20) * flake.drift + 1) % 1
    context.globalAlpha = .18 + flake.z * .42
    context.fillRect(x * card.width, y * card.height, flake.z > .75 ? 2 : 1, flake.z > .75 ? 2 : 1)
  })
  context.restore()
}

function replay() { start = performance.now(); message.classList.remove('visible'); hint.classList.remove('visible') }
async function enterExperience() { entered = true; enter.classList.add('hidden'); try { await document.documentElement.requestFullscreen() } catch {} try { await screen.orientation?.lock('landscape') } catch {} replay() }
enter.addEventListener('click', enterExperience)
canvas.addEventListener('pointerdown', () => { if (entered) replay() })

function render(now) {
  requestAnimationFrame(render)
  const t = ((now - start) / 1000) % 18
  const ribbon = smooth((t - .15) / 3.25)
  const form = smooth((t - .6) / 3.1)
  const overhead = smooth((t - 5.0) / 1.8) * (1 - smooth((t - 9.0) / 1.6))
  const aurora = smooth((t - 10.0) / 1.2)
  const yaw = -.34 + Math.sin(t * .42) * .2
  const pitch = -.10 - overhead * 1.08
  drawBackground(t, aurora)
  const drawList = particles.map(particle => {
    const x = particle.sx + (particle.x - particle.sx) * form
    const y = particle.sy + (particle.y - particle.sy) * form
    const z = particle.sz + (particle.z - particle.sz) * form
    return { particle, projected: project({ x, y, z }, yaw, pitch) }
  }).sort((a, b) => b.projected.depth - a.projected.depth)
  context.save()
  drawList.forEach(({ particle, projected }) => {
    const twinkle = .58 + .26 * Math.sin(t * 2.8 + particle.phase)
    context.globalAlpha = twinkle * (.20 + form * .66)
    context.fillStyle = particle.edge ? '#ef92d2' : '#9f79d8'
    const size = Math.max(.7, Math.min(2.15, projected.scale * .016 + (particle.edge ? .45 : 0)))
    context.fillRect(projected.x, projected.y, size, size)
  })
  context.restore()
  drawGift(t, ribbon)
  drawRibbon(ribbon, yaw, pitch)
  drawTopper(t, overhead, yaw, pitch)
  drawSnow(t)
  message.classList.toggle('visible', entered && t > 11.2)
  hint.classList.toggle('visible', entered && t > 14.2)
}

addEventListener('resize', layout)
canvas.addEventListener('contextlost', () => renderError.classList.add('visible'))
layout()
makeScene()
requestAnimationFrame(render)
