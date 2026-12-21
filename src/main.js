import './style.css'

const canvas = document.querySelector('#scene')
const ctx = canvas.getContext('2d')
const message = document.querySelector('#message')
const hint = document.querySelector('#hint')
const enter = document.querySelector('#enter')
const compact = matchMedia('(max-width: 600px)').matches
const count = compact ? 2100 : 5200
const particles = []
let width = 0
let height = 0
let startedAt = performance.now()
let pointerX = 0
let pointerY = 0

function random(min, max) { return min + Math.random() * (max - min) }
function ease(value) { return value < .5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2 }
function mix(a, b, amount) { return a + (b - a) * amount }

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, compact ? 1.5 : 2)
  width = innerWidth
  height = innerHeight
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  buildParticles()
}

function buildParticles() {
  particles.length = 0
  const treeHeight = Math.min(height * .63, 610)
  const centerX = compact ? width * .5 : width * .4
  const baseY = compact ? height * .79 : height * .78
  for (let index = 0; index < count; index++) {
    const level = Math.pow(Math.random(), .76)
    const y = baseY - level * treeHeight
    const radius = (1 - level) * (compact ? width * .30 : width * .22)
    const angle = Math.random() * Math.PI * 2
    const radial = Math.sqrt(Math.random()) * radius
    particles.push({
      seed: Math.random(), phase: Math.random() * Math.PI * 2,
      treeX: centerX + Math.cos(angle) * radial,
      treeY: y + random(-3, 3),
      orbit: random(.1, 1),
      color: Math.random() > .2 ? '255,112,212' : '205,146,255',
    })
  }
}

function aurora(time) {
  const gradient = ctx.createLinearGradient(0, height * .2, 0, height * .72)
  gradient.addColorStop(0, 'rgba(12,4,28,0)')
  gradient.addColorStop(.38, `rgba(116,38,168,${.13 + Math.sin(time * .5) * .04})`)
  gradient.addColorStop(.58, `rgba(41,170,163,${.09 + Math.cos(time * .45) * .03})`)
  gradient.addColorStop(1, 'rgba(4,1,12,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  ctx.globalAlpha = .17
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(0, height * (.30 + i * .055))
    for (let x = 0; x <= width; x += 24) ctx.lineTo(x, height * (.30 + i * .055) + Math.sin(x * .009 + time * .7 + i) * 15)
    ctx.lineTo(width, height * (.55 + i * .04))
    ctx.lineTo(0, height * (.55 + i * .04))
    ctx.closePath()
    ctx.fillStyle = i % 2 ? '#7a34b0' : '#3fcdbd'
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawStars(time) {
  ctx.fillStyle = '#fbe9ff'
  for (let i = 0; i < 110; i++) {
    const x = (i * 97.11) % width
    const y = (i * 41.71) % (height * .7)
    const alpha = .12 + (Math.sin(time * 1.4 + i) + 1) * .16
    ctx.globalAlpha = alpha
    ctx.fillRect(x, y, i % 13 === 0 ? 2 : 1, i % 13 === 0 ? 2 : 1)
  }
  ctx.globalAlpha = 1
}

function drawRibbon(centerX, baseY, treeHeight, progress, time) {
  const turns = 5.3
  ctx.save()
  ctx.lineCap = 'round'
  for (let glow = 0; glow < 2; glow++) {
    ctx.beginPath()
    let drawing = false
    for (let step = 0; step <= 300; step++) {
      const t = step / 300
      const reveal = Math.max(0, Math.min(1, progress * 1.25 - t * .48))
      if (!reveal) continue
      const y = baseY - t * treeHeight
      const radius = (1 - t) * (compact ? width * .32 : width * .245)
      const angle = t * Math.PI * 2 * turns - time * .35
      const x = centerX + Math.cos(angle) * radius
      if (!drawing) { ctx.moveTo(x, y); drawing = true } else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = glow ? 'rgba(255,246,208,.95)' : 'rgba(255,163,218,.32)'
    ctx.lineWidth = glow ? 1.4 : 8
    ctx.shadowColor = '#ff8ed8'
    ctx.shadowBlur = glow ? 8 : 24
    ctx.stroke()
  }
  ctx.restore()
}

function drawHeart(cx, cy, size, alpha) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(cx, cy)
  ctx.beginPath()
  ctx.moveTo(0, size * .82)
  ctx.bezierCurveTo(-size * 1.6, size * .08, -size * .72, -size * .84, 0, -size * .22)
  ctx.bezierCurveTo(size * .72, -size * .84, size * 1.6, size * .08, 0, size * .82)
  ctx.strokeStyle = '#ff90d5'
  ctx.lineWidth = 1.6
  ctx.shadowColor = '#ff5bb8'
  ctx.shadowBlur = 18
  ctx.stroke()
  ctx.restore()
}

function frame(now) {
  const elapsed = ((now - startedAt) / 1000) % 17
  const form = ease(Math.min(1, Math.max(0, (elapsed - .5) / 4.5)))
  const final = ease(Math.min(1, Math.max(0, (elapsed - 6.2) / 2.2)))
  const centerX = compact ? width * .5 : width * .4
  const baseY = compact ? height * .79 : height * .78
  const treeHeight = Math.min(height * .63, 610)
  ctx.fillStyle = '#07030f'
  ctx.fillRect(0, 0, width, height)
  aurora(elapsed)
  drawStars(elapsed)
  const halo = ctx.createRadialGradient(centerX, baseY - treeHeight * .36, 0, centerX, baseY - treeHeight * .36, Math.max(width, height) * .52)
  halo.addColorStop(0, 'rgba(157,55,186,.18)')
  halo.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const particle of particles) {
    const spiral = elapsed * 1.4 + particle.phase + particle.orbit * 12
    const cloudRadius = (1.25 - particle.seed * .7) * (compact ? width * .29 : width * .24)
    const cloudX = centerX + Math.cos(spiral) * cloudRadius
    const cloudY = baseY - particle.seed * treeHeight + Math.sin(spiral * 1.3) * 35
    const x = mix(cloudX, particle.treeX, form) + (pointerX - width / 2) * .012 * form
    const y = mix(cloudY, particle.treeY, form) + (pointerY - height / 2) * .006 * form
    const twinkle = .35 + (Math.sin(elapsed * 3.5 + particle.phase) + 1) * .27
    ctx.globalAlpha = twinkle * (.2 + form * .8)
    ctx.fillStyle = `rgb(${particle.color})`
    const dot = particle.seed > .95 ? 1.7 : .72
    ctx.fillRect(x, y, dot, dot)
  }
  ctx.restore()
  drawRibbon(centerX, baseY, treeHeight, form, elapsed)
  drawHeart(centerX, baseY - treeHeight - 15, compact ? 18 : 24, final)
  message.classList.toggle('visible', elapsed > 8.2)
  hint.classList.toggle('visible', elapsed > 11.5)
  requestAnimationFrame(frame)
}

function replay() { startedAt = performance.now(); message.classList.remove('visible'); hint.classList.remove('visible') }

async function enterLandscape() {
  enter.classList.add('hidden')
  try { await document.documentElement.requestFullscreen() } catch {}
  try { await screen.orientation?.lock('landscape') } catch {}
  replay()
}

enter.addEventListener('click', enterLandscape)
canvas.addEventListener('pointermove', event => { pointerX = event.clientX; pointerY = event.clientY })
canvas.addEventListener('pointerdown', replay)
addEventListener('resize', resize)
resize()
requestAnimationFrame(frame)
