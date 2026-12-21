import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import './style.css'

const canvas = document.querySelector('#scene')
const enter = document.querySelector('#enter')
const message = document.querySelector('#message')
const hint = document.querySelector('#hint')
const mobile = matchMedia('(pointer: coarse)').matches
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(34, 16 / 9, .1, 100)
camera.position.set(0, 0, 12)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2))
renderer.autoClear = false
renderer.setClearColor(0x03010a, 1)
const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(1280, 720), .34, .30, .76)
composer.addPass(bloom)

const card = new THREE.Group()
scene.add(card)
let viewport = { x: 0, y: 0, width: 1, height: 1 }
let startTime = performance.now()
let entered = false

function random(min, max) {
  return min + Math.random() * (max - min)
}

function setOverlayLayout() {
  const landscape = viewport.width > viewport.height
  if (landscape) {
    message.style.left = `${viewport.x + viewport.width * .745}px`
    message.style.top = `${viewport.y + viewport.height * .345}px`
    message.style.width = `${viewport.width * .23}px`
  } else {
    message.style.left = `${viewport.x + viewport.width * .5}px`
    message.style.top = `${viewport.y + viewport.height * .12}px`
    message.style.width = `${viewport.width * .82}px`
  }
  hint.style.left = `${viewport.x}px`
  hint.style.bottom = `${innerHeight - viewport.y - viewport.height + viewport.height * .055}px`
  hint.style.width = `${viewport.width}px`
}

const vertexShader = `
attribute vec3 aTarget;
attribute vec3 aSource;
attribute vec3 aHeart;
attribute float aSeed;
attribute float aType;
uniform float uTime;
uniform float uForm;
uniform float uHeart;
uniform float uRise;
varying float vGlow;
varying float vType;
void main() {
  float wobble = sin(uTime * 1.6 + aSeed * 37.0) * 0.025;
  vec3 source = aSource;
  source.xy += vec2(cos(uTime + aSeed * 29.0), sin(uTime * 1.3 + aSeed * 17.0)) * 0.12;
  vec3 tree = mix(source, aTarget, uForm);
  vec3 position = mix(tree, aHeart, uHeart);
  position.y += wobble * uForm;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (0.85 + 1.25 * fract(aSeed * 91.7)) * (1.0 + uForm * .12) + aType * .3;
  vGlow = .48 + .52 * sin(uTime * 2.7 + aSeed * 30.0);
  vType = aType;
}
`
const fragmentShader = `
uniform vec3 uPink;
uniform vec3 uViolet;
varying float vGlow;
varying float vType;
void main() {
  vec2 uv = gl_PointCoord - .5;
  float d = length(uv);
  float a = smoothstep(.5, .12, d) * (.22 + .20 * vGlow);
  if (a < .02) discard;
  vec3 treeColor = mix(uViolet, uPink, gl_PointCoord.y + vGlow * .2);
  vec3 color = mix(treeColor, vec3(1.0, .74, .92), vType * .22);
  gl_FragColor = vec4(color * .72, a);
}
`

function particleTree() {
  const count = mobile ? 5200 : 13000
  const target = new Float32Array(count * 3)
  const source = new Float32Array(count * 3)
  const heart = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const types = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const outer = i < count * .7
    const u = Math.random()
    const level = outer ? Math.pow(u, 1.6) : Math.pow(u, 1.9)
    const branchWave = Math.max(0, Math.sin((level * 5.8 + .15) * Math.PI * 2))
    const shellRadius = Math.pow(1 - level, 1.1) * (outer ? 2.18 : 2.9) * (1 + .58 * branchWave)
    const angle = outer ? u * Math.PI * 18 + random(-.22, .22) : Math.random() * Math.PI * 2
    const radius = outer ? shellRadius * random(.86, 1.06) : shellRadius * Math.sqrt(Math.random())
    target[i * 3] = Math.cos(angle) * radius
    target[i * 3 + 1] = -2.65 + level * 5.25 + random(-.035, .035)
    target[i * 3 + 2] = Math.sin(angle) * radius * .33
    const spiral = level * Math.PI * 10.8 + random(-.16, .16)
    const cloudRadius = 2.08 * (1 - level) + .04 + random(-.08, .08)
    source[i * 3] = Math.cos(spiral) * cloudRadius
    source[i * 3 + 1] = -2.35 + level * 4.8 + Math.sin(spiral * 1.8) * .25
    source[i * 3 + 2] = Math.sin(spiral) * cloudRadius * .24
    const heartLoop = 1 + Math.floor(Math.random() * 5)
    const heartT = Math.random() * Math.PI * 2
    const heartScale = .030 + heartLoop * .021 + random(-.004, .004)
    heart[i * 3] = 16 * Math.pow(Math.sin(heartT), 3) * heartScale
    heart[i * 3 + 1] = .15 + (13 * Math.cos(heartT) - 5 * Math.cos(heartT * 2) - 2 * Math.cos(heartT * 3) - Math.cos(heartT * 4)) * heartScale
    heart[i * 3 + 2] = random(-.11, .11)
    seeds[i] = Math.random()
    types[i] = outer ? 1 : 0
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(target, 3))
  geometry.setAttribute('aTarget', new THREE.BufferAttribute(target, 3))
  geometry.setAttribute('aSource', new THREE.BufferAttribute(source, 3))
  geometry.setAttribute('aHeart', new THREE.BufferAttribute(heart, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  geometry.setAttribute('aType', new THREE.BufferAttribute(types, 1))
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { uTime: { value: 0 }, uForm: { value: 0 }, uHeart: { value: 0 }, uPink: { value: new THREE.Color('#cf65b7') }, uViolet: { value: new THREE.Color('#7250b6') } }, vertexShader, fragmentShader })
  return new THREE.Points(geometry, material)
}
const particles = particleTree()
card.add(particles)

function createRibbon() {
  const points = [new THREE.Vector3(0, -2.5, 0), new THREE.Vector3(.32, -2.48, 0)]
  for (let i = 0; i <= 560; i++) {
    const t = i / 560
    const angle = t * Math.PI * 10.8
    const radius = 2.08 * (1 - t) + .04
    points.push(new THREE.Vector3(Math.cos(angle) * radius, -2.6 + t * 5.22, Math.sin(angle) * radius * .34))
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points)
  const material = new THREE.LineBasicMaterial({ color: '#ffd98c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
  return new THREE.Line(geometry, material)
}
const ribbon = createRibbon()
card.add(ribbon)

function heartCurve() {
  const points = []
  for (let i = 0; i <= 150; i++) {
    const t = i / 150 * Math.PI * 2
    const x = 16 * Math.pow(Math.sin(t), 3) * .025
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .025
    points.push(new THREE.Vector3(x, 2.98 + y, 0))
  }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#ff85cc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending }))
}
const heart = heartCurve()
card.add(heart)

const auroraMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
    varying vec2 vUv; uniform float uTime;
    float n(vec2 p){return fract(sin(dot(p,vec2(41.23,127.1)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+vec2(1.)),f.x),f.y);}
    void main(){float wave=sin(vUv.x*8.+uTime*.38)*.08+sin(vUv.x*17.-uTime*.25)*.035;float grain=noise(vUv*8.+uTime*.03);float band=smoothstep(.58+wave,.12+wave,vUv.y)*smoothstep(.0,.46,vUv.y);vec3 col=mix(vec3(.22,.05,.45),vec3(.08,.7,.58),vUv.x*.5+grain*.35);gl_FragColor=vec4(col*band*.20,band*.18);}
  `,
})
const aurora = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), auroraMaterial)
aurora.position.set(0, .4, -3.2)
scene.add(aurora)

const stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#f7d9ff', size: .022, transparent: true, opacity: .72, blending: THREE.AdditiveBlending }))
const starPositions = new Float32Array(340 * 3)
for (let i = 0; i < 340; i++) { starPositions[i * 3] = (Math.random() - .5) * 15; starPositions[i * 3 + 1] = (Math.random() - .3) * 8; starPositions[i * 3 + 2] = -3.1 }
stars.geometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
scene.add(stars)

function resize() {
  const aspect = innerWidth / innerHeight
  if (aspect > 16 / 9) { viewport.height = innerHeight; viewport.width = innerHeight * 16 / 9; viewport.x = (innerWidth - viewport.width) / 2; viewport.y = 0 } else { viewport.width = innerWidth; viewport.height = innerWidth * 9 / 16; viewport.x = 0; viewport.y = (innerHeight - viewport.height) / 2 }
  renderer.setSize(viewport.width, viewport.height, false)
  composer.setSize(viewport.width, viewport.height)
  camera.aspect = 16 / 9
  camera.updateProjectionMatrix()
  document.documentElement.style.setProperty('--card-left', `${viewport.x}px`)
  document.documentElement.style.setProperty('--card-top', `${viewport.y}px`)
  document.documentElement.style.setProperty('--card-width', `${viewport.width}px`)
  document.documentElement.style.setProperty('--card-height', `${viewport.height}px`)
  setOverlayLayout()
}

function clamp01(value) { return Math.max(0, Math.min(1, value)) }
function smooth(value) { value = clamp01(value); return value * value * (3 - 2 * value) }
function replay() { startTime = performance.now(); message.classList.remove('visible'); hint.classList.remove('visible') }
async function enterExperience() { entered = true; enter.classList.add('hidden'); try { await document.documentElement.requestFullscreen() } catch {} try { await screen.orientation?.lock('landscape') } catch {} replay() }
enter.addEventListener('click', enterExperience)
canvas.addEventListener('pointerdown', () => { if (entered) replay() })

function render(now) {
  requestAnimationFrame(render)
  const t = ((now - startTime) / 1000) % 18
  const ribbonDraw = smooth((t - .15) / 3.35)
  const form = smooth((t - .75) / 3.0)
  const overhead = smooth((t - 5.2) / 1.6)
  const returnView = smooth((t - 9.0) / 1.8)
  const topHeartForm = overhead * (1 - returnView)
  const hold = smooth((t - 10.6) / 1.0)
  const reveal = smooth((t - 11.0) / 1.0)
  particles.material.uniforms.uTime.value = t
  particles.material.uniforms.uForm.value = form
  ribbon.geometry.setDrawRange(0, Math.floor(ribbon.geometry.attributes.position.count * ribbonDraw))
  ribbon.material.opacity = ribbonDraw * .76
  heart.material.opacity = 0
  auroraMaterial.uniforms.uTime.value = t
  aurora.material.opacity = .58 * hold
  card.position.x = -1.45
  card.rotation.y = Math.sin(t * .42) * .23
  card.rotation.x = -.08 - overhead * .88 + returnView * .72
  card.position.y = Math.sin(t * .7) * .035
  star.material.opacity = 1 - topHeartForm
  topHeart.material.opacity = topHeartForm
  topHeart.scale.setScalar(.32 * (1 + Math.sin(t * 5.2) * .10 * topHeartForm))
  gift.scale.setScalar(1 + Math.max(0, Math.sin((t - .2) * 5)) * .12 * (1 - ribbonDraw))
  message.classList.toggle('visible', entered && t > 11.6)
  hint.classList.toggle('visible', entered && t > 14.4)
  composer.render()
}

addEventListener('resize', resize)
resize()
requestAnimationFrame(render)
