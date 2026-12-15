import { useEffect, useMemo, useRef, useState } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import { MathUtils, Vector2, type ShaderMaterial } from 'three'
import { skyFragment, skyVertex } from '../lib/sky.glsl'
import { BEFORE_DAWN, type SkyState } from '../model/sky-state'
import { Precipitation } from './Precipitation'

const KEYS = Object.keys(BEFORE_DAWN) as (keyof SkyState)[]
const HORIZON = 0.46
const SHARP: [number, number] = [1, 1.5]
/** The sky is soft, so slow devices can render it smaller without it showing much. */
const LIGHT = 0.6
/** Photosensitivity: never flash more often than this. */
const MIN_SECONDS_BETWEEN_FLASHES = 6

function Scene({ target, still }: { target: SkyState; still: boolean }) {
  const material = useRef<ShaderMaterial>(null)
  const sky = useRef<SkyState>({ ...BEFORE_DAWN })
  const flash = useRef({ level: 0, next: 4 })
  const invalidate = useThree((s) => s.invalidate)

  const uniforms = useMemo(() => ({
    uResolution: { value: new Vector2(1, 1) }, uParallax: { value: new Vector2() },
    uTime: { value: 0 }, uDrift: { value: 0 }, uFlash: { value: 0 }, uHorizon: { value: HORIZON },
    ...Object.fromEntries(KEYS.map((key) => [key, { value: BEFORE_DAWN[key] }])),
  }), [])

  useEffect(() => invalidate(), [target, invalidate])

  useFrame(({ clock, size, pointer, camera }, rawDelta) => {
    const u = material.current?.uniforms
    if (!u) return
    const delta = Math.min(rawDelta, 0.1)
    for (const key of KEYS) {
      sky.current[key] = still ? target[key] : MathUtils.damp(sky.current[key], target[key], 3.2, delta)
      u[key]!.value = sky.current[key]
    }
    ;(u.uResolution!.value as Vector2).set(size.width, size.height)
    if (still) return

    const { wind, storm } = sky.current
    u.uTime!.value = clock.elapsedTime
    u.uDrift!.value += delta * (0.012 + Math.abs(wind) * 0.09) * (Math.sign(wind) || 1)
    const parallax = u.uParallax!.value as Vector2
    parallax.set(MathUtils.damp(parallax.x, pointer.x, 2.5, delta), MathUtils.damp(parallax.y, pointer.y, 2.5, delta))
    camera.position.x = parallax.x * 0.5

    const f = flash.current
    if (storm > 0.6 && clock.elapsedTime > f.next) {
      f.level = 0.75
      f.next = clock.elapsedTime + MIN_SECONDS_BETWEEN_FLASHES + Math.random() * 7
    }
    f.level = MathUtils.damp(f.level, 0, 3.5, delta)
    u.uFlash!.value = f.level
  })

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial ref={material} vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} depthTest={false} depthWrite={false} />
      </mesh>
      {!still && <Precipitation kind="rain" sky={sky} />}
      {!still && <Precipitation kind="snow" sky={sky} />}
    </>
  )
}

export default function SkyScene({ state }: { state: SkyState | null }) {
  const still = useReducedMotion() ?? false
  const [isSlow, setIsSlow] = useState(false)
  return (
    <div className="fixed inset-0 -z-10" aria-hidden>
      <Canvas flat linear dpr={isSlow ? LIGHT : SHARP} camera={{ position: [0, 0, 5], fov: 60 }} frameloop={still ? 'demand' : 'always'} gl={{ antialias: false, powerPreference: 'high-performance' }} eventSource={document.documentElement} eventPrefix="client" fallback={null}>
        {!still && <PerformanceMonitor onDecline={() => setIsSlow(true)} />}
        <Scene target={state ?? BEFORE_DAWN} still={still} />
      </Canvas>
    </div>
  )
}
