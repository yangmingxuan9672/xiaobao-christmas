import * as THREE from 'three'
import './style.css'

const mobile = matchMedia('(pointer: coarse)').matches
const quality = mobile ? 0.72 : 1
const scene = new THREE.Scene()
scene.fog = new THREE.FogExp2(0x12091c, 0.028)
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100)
camera.position.set(0, 1.35, 11.8)
const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.8))
renderer.setSize(innerWidth, innerHeight)
renderer.setClearColor(0x12091c)
document.querySelector('#app').appendChild(renderer.domElement)

const root = new THREE.Group()
const tree = new THREE.Group()
root.add(tree)
scene.add(root)
const clock = new THREE.Clock()
const palettes = { rose: [0xff5d99, 0xffacd0, 0xffe5bb], ice: [0x6be8ff, 0x9d94ff, 0xffd7ed] }
let colors = palettes.rose
let burst = 0
let burstTarget = 0
let yaw = -0.25
let pitch = 0.1
let distance = 11.8

function pointMaterial(size, opacity = 1) {
  return new THREE.PointsMaterial({ size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true })
}

function pointCloud(count, positionAt, cloudColors, size, parent = tree) {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const base = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const p = positionAt(i, count)
    positions.set(p, i * 3)
    base.set(p, i * 3)
    c.setHex(cloudColors[i % cloudColors.length])
    color.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
  geometry.userData.base = base
  const points = new THREE.Points(geometry, pointMaterial(size))
  parent.add(points)
  return points
}

const body = pointCloud(Math.round(13500 * quality), () => {
  const y = -2.25 + Math.pow(Math.random(), 0.72) * 5.2
  const radius = (2.35 * (1 - (y + 2.25) / 5.45) + 0.08) * Math.sqrt(Math.random())
  const angle = Math.random() * Math.PI * 2
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
}, colors, 0.047)

pointCloud(Math.round(2400 * quality), (i, count) => {
  const t = i / count
  const angle = t * Math.PI * 15
  const radius = 2.34 * (1 - t) + 0.11
  return [Math.cos(angle) * radius, -2.16 + t * 5, Math.sin(angle) * radius]
}, [0xffcf76, 0xfff4cf], 0.064)

const ornaments = new THREE.Group()
tree.add(ornaments)
for (let i = 0; i < (mobile ? 54 : 100); i++) {
  const t = 0.08 + Math.random() * 0.85
  const angle = Math.random() * Math.PI * 2
  const radius = 2.25 * (1 - t)
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.075 + Math.random() * 0.055, 10, 8), new THREE.MeshBasicMaterial({ color: colors[i % 3], transparent: true, opacity: 0.92 }))
  mesh.position.set(Math.cos(angle) * radius, -2.25 + t * 5.15, Math.sin(angle) * radius)
  mesh.userData.phase = Math.random() * Math.PI * 2
  ornaments.add(mesh)
}

const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: 0xfff1bd }))
star.position.y = 3.13
tree.add(star)

function backgroundCloud(count, range, height, cloudColors, size, yStart = -2) {
  return pointCloud(count, () => [(Math.random() - 0.5) * range, yStart + Math.random() * height, -8 - Math.random() * 20], cloudColors, size, scene)
}
const snow = backgroundCloud(Math.round(920 * quality), 15, 9, [0xffd8ed, 0xb8cbff], 0.036)
backgroundCloud(Math.round(1200 * quality), 40, 18, [0xffffff, 0xffb7dc, 0xaec9ff], 0.042, 0)

const floor = new THREE.Mesh(new THREE.CircleGeometry(6.8, 80), new THREE.MeshBasicMaterial({ color: 0x8f2c78, transparent: true, opacity: 0.15, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))
floor.rotation.x = -Math.PI / 2
floor.position.y = -2.42
scene.add(floor)
const aurora = new THREE.Mesh(new THREE.PlaneGeometry(28, 13), new THREE.MeshBasicMaterial({ color: 0x6f348e, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending }))
aurora.position.set(0, 3, -10)
scene.add(aurora)

const fireworks = []
function firework(x, y) {
  const count = 210
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const velocity = []
  for (let i = 0; i < count; i++) {
    positions.set([x, y, 0], i * 3)
    const angle = Math.random() * Math.PI * 2
    const speed = 0.018 + Math.random() * 0.05
    velocity.push(new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, (Math.random() - 0.5) * speed))
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: colors[Math.floor(Math.random() * colors.length)], size: 0.08, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  scene.add(points)
  fireworks.push({ points, velocity, age: 0 })
}

let pointer = null
let pinch = 0
renderer.domElement.addEventListener('pointerdown', event => {
  pointer = { x: event.clientX, y: event.clientY, yaw, pitch }
  renderer.domElement.setPointerCapture(event.pointerId)
})
renderer.domElement.addEventListener('pointermove', event => {
  if (!pointer) return
  yaw = pointer.yaw + (event.clientX - pointer.x) * 0.007
  pitch = THREE.MathUtils.clamp(pointer.pitch + (event.clientY - pointer.y) * 0.004, -0.25, 0.55)
})
renderer.domElement.addEventListener('pointerup', event => {
  if (!pointer) return
  const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y)
  pointer = null
  if (moved < 10) firework((event.clientX / innerWidth - 0.5) * 5, (0.5 - event.clientY / innerHeight) * 3.2 + 0.5)
})
renderer.domElement.addEventListener('wheel', event => { distance = THREE.MathUtils.clamp(distance + event.deltaY * 0.008, 7.5, 16) }, { passive: true })
renderer.domElement.addEventListener('touchstart', event => { if (event.touches.length === 2) pinch = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY) }, { passive: true })
renderer.domElement.addEventListener('touchmove', event => {
  if (event.touches.length !== 2 || !pinch) return
  const next = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY)
  distance = THREE.MathUtils.clamp(distance * pinch / next, 7.5, 16)
  pinch = next
}, { passive: true })

document.querySelector('#scatter').addEventListener('click', () => {
  burstTarget = burstTarget > 0.5 ? 0 : 1
  document.querySelector('#hint').textContent = burstTarget ? '星尘正在为你绽放' : '轻点屏幕放烟花 · 拖动环绕星树'
})
document.querySelector('#theme').addEventListener('click', () => {
  colors = colors === palettes.rose ? palettes.ice : palettes.rose
  ornaments.children.forEach((ornament, index) => ornament.material.color.setHex(colors[index % 3]))
  scene.fog.color.setHex(colors === palettes.rose ? 0x12091c : 0x061424)
  renderer.setClearColor(scene.fog.color)
  firework(0, 1.7)
})
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})

function animate() {
  requestAnimationFrame(animate)
  const time = clock.getElapsedTime()
  burst += (burstTarget - burst) * 0.045
  root.rotation.y += 0.0018
  tree.rotation.y = yaw
  tree.rotation.x = pitch
  camera.position.z += (distance - camera.position.z) * 0.06
  camera.lookAt(0, 0.25, 0)
  star.rotation.y = time * 1.5
  star.scale.setScalar(1 + Math.sin(time * 3) * 0.1)
  floor.material.opacity = 0.11 + Math.sin(time * 0.8) * 0.035
  aurora.material.opacity = 0.09 + Math.sin(time * 0.32) * 0.05
  const position = body.geometry.attributes.position
  const base = body.geometry.userData.base
  for (let i = 0; i < position.count; i++) {
    const j = i * 3
    const bx = base[j]
    const by = base[j + 1]
    const bz = base[j + 2]
    const angle = Math.atan2(bz, bx) + time * 0.42
    const spread = burst * (1.8 + Math.sin(i * 12.3) * 0.45)
    position.array[j] = bx + Math.cos(angle) * spread
    position.array[j + 1] = by + Math.sin(time * 1.8 + i) * burst * 0.28
    position.array[j + 2] = bz + Math.sin(angle) * spread
  }
  position.needsUpdate = true
  ornaments.children.forEach(ornament => {
    ornament.scale.setScalar(1 + Math.sin(time * 2 + ornament.userData.phase) * 0.16)
    ornament.material.opacity = 0.65 + Math.sin(time * 3 + ornament.userData.phase) * 0.25
  })
  const flakes = snow.geometry.attributes.position
  for (let i = 0; i < flakes.count; i++) {
    flakes.array[i * 3 + 1] -= 0.018 + (i % 5) * 0.003
    if (flakes.array[i * 3 + 1] < -3) flakes.array[i * 3 + 1] = 7
    flakes.array[i * 3] += Math.sin(time + i) * 0.002
  }
  flakes.needsUpdate = true
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const firework = fireworks[i]
    firework.age += 0.016
    const points = firework.points.geometry.attributes.position
    for (let j = 0; j < points.count; j++) {
      const velocity = firework.velocity[j]
      points.array[j * 3] += velocity.x
      points.array[j * 3 + 1] += velocity.y - firework.age * 0.0015
      points.array[j * 3 + 2] += velocity.z
    }
    points.needsUpdate = true
    firework.points.material.opacity = Math.max(0, 1 - firework.age * 0.7)
    if (firework.age > 1.45) { scene.remove(firework.points); fireworks.splice(i, 1) }
  }
  renderer.render(scene, camera)
}
animate()
