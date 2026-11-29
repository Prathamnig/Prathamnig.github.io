import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  NoColorSpace,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector3,
  type Texture,
} from 'three'
import { FOV, PORTRAIT, RINGS, cameraDistance, portraitCenterY, ringPoint } from './orbitMath'

/** What the stage shares with the 3D scene every frame. */
export type OrbitState = {
  phase: number
  rx: number
  ry: number
  colour: number // 0 = black and white portrait, 1 = full colour
  aspect: number
}

type Props = {
  state: RefObject<OrbitState>
  photoUrl: string
  running: boolean
  onReady: () => void
  onContextLost: () => void
}

function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return new Color(v || fallback)
}

const BEADS = 7 // small markers per ring that show the rings turning

const PORTRAIT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// The texture is read as raw sRGB and written out unchanged, so skin tones
// match the photo exactly (no tone mapping, no lights). Black and white mode
// mixes toward a slightly contrasty grey, like the reference post.
const PORTRAIT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uColour;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    float g = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    g = clamp((g - 0.5) * 1.18 + 0.47, 0.0, 1.0);
    vec3 col = mix(vec3(g), c.rgb, uColour);
    // Fade out toward the bottom edge, like the cut-off in the post.
    // Soften the cut edges: the bottom fades away like the post, the sides
    // feather where the photo was cropped.
    float d = length((vUv - vec2(0.5, 0.64)) / vec2(0.6, 0.7));
    float fade = (1.0 - smoothstep(0.72, 1.0, d)) * smoothstep(0.08, 0.5, vUv.y) * smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float a = c.a * fade;
    if (a < 0.02) discard;
    gl_FragColor = vec4(col, a);
  }
`

function Scene({ state, photoUrl, onReady }: Omit<Props, 'running' | 'onContextLost'>) {
  const group = useRef<Group>(null)
  const beads = useRef<Mesh[][]>(RINGS.map(() => []))
  const { camera, size, gl } = useThree()
  const W = Math.max(1, size.width)
  const H = Math.max(1, size.height)
  const ink = useMemo(() => cssColor('--scene-ring', '#141414'), [])

  // Camera matches orbitMath exactly, so HTML nodes line up with the rings.
  useEffect(() => {
    camera.position.set(0, 0, cameraDistance(W, H))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera, W, H])

  const texture = useMemo(() => {
    const t = new TextureLoader().load(photoUrl, () => onReady())
    t.colorSpace = NoColorSpace
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    return t as Texture
  }, [photoUrl, gl, onReady])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uMap: { value: texture }, uColour: { value: 0 } },
        vertexShader: PORTRAIT_VERT,
        fragmentShader: PORTRAIT_FRAG,
        toneMapped: false,
        transparent: true,
      }),
    [texture],
  )

  const tubes = useMemo(
    () =>
      RINGS.map((_, ri) => {
        const pts: Vector3[] = []
        for (let a = 0; a < 360; a += 4) pts.push(new Vector3(...ringPoint(ri, a, W, H)))
        return new TubeGeometry(new CatmullRomCurve3(pts, true), 180, 0.011, 6, true)
      }),
    [W, H],
  )
  useEffect(() => () => tubes.forEach((t) => t.dispose()), [tubes])

  useFrame(() => {
    const s = state.current
    if (!s) return
    const g = group.current
    if (g) {
      g.rotation.set(s.rx, s.ry, 0, 'YXZ')
    }
    material.uniforms.uColour.value = s.colour
    RINGS.forEach((R, ri) => {
      beads.current[ri].forEach((m, bi) => {
        if (!m) return
        const deg = (bi * 360) / BEADS + 23 * ri + s.phase * R.speed
        m.position.set(...ringPoint(ri, deg, W, H))
      })
    })
  })

  const ph = PORTRAIT.height
  return (
    <group ref={group}>
      <mesh position={[0, portraitCenterY(W, H), 0]} material={material}>
        <planeGeometry args={[ph * PORTRAIT.aspect, ph]} />
      </mesh>
      {tubes.map((geo, ri) => (
        <mesh key={ri} geometry={geo}>
          <meshBasicMaterial color={ink} toneMapped={false} />
        </mesh>
      ))}
      {RINGS.map((_, ri) =>
        Array.from({ length: BEADS }, (_, bi) => (
          <mesh
            key={`${ri}-${bi}`}
            ref={(m) => {
              if (m) beads.current[ri][bi] = m
            }}
          >
            <sphereGeometry args={[bi % 3 === 0 ? 0.045 : 0.026, 12, 12]} />
            <meshBasicMaterial color={ink} toneMapped={false} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** The 3D hero: the portrait on a plane with three rings around it. Loaded
 * lazily, after the page text has painted. */
export default function World({ state, photoUrl, running, onReady, onContextLost }: Props) {
  const lost = useRef(onContextLost)
  lost.current = onContextLost
  return (
    <Canvas
      className="orbit-canvas"
      dpr={[1, 2]}
      frameloop={running ? 'always' : 'demand'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.1, far: 100, position: [0, 0, 11] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace
        gl.setClearColor(0x000000, 0)
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          lost.current()
        })
      }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <Scene state={state} photoUrl={photoUrl} onReady={onReady} />
    </Canvas>
  )
}
