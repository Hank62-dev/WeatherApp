import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, type ShaderMaterial } from 'three'
import { fallFragment, fallVertex } from '../lib/sky.glsl'
import type { SkyState } from '../model/sky-state'

const KINDS = {
  rain: { count: 2600, speed: 13, length: 0.55, sway: 0, pointSize: 1, color: '#cfe6f7' },
  snow: { count: 1800, speed: 1.1, length: 0, sway: 0.35, pointSize: 70, color: '#ffffff' },
}
/** R4 low-discrepancy sequence: evenly spread, and the same on every load. */
const R4 = [0.8566748838545029, 0.733891856627126, 0.6287067210378087, 0.5385972572236101]

/** Rain is drawn as line segments and snow as points. Positions are computed on the GPU. */
export function Precipitation({ kind, sky }: { kind: keyof typeof KINDS; sky: RefObject<SkyState> }) {
  const config = KINDS[kind]
  const material = useRef<ShaderMaterial>(null)

  const geometry = useMemo(() => {
    const ends = kind === 'rain' ? 2 : 1
    const seeds = new Float32Array(config.count * ends * 4)
    const end = new Float32Array(config.count * ends)
    for (let i = 0; i < config.count; i++) {
      const seed = R4.map((step) => (0.5 + step * (i + 1)) % 1)
      for (let e = 0; e < ends; e++) {
        seeds.set(seed, (i * ends + e) * 4)
        end[i * ends + e] = e
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(config.count * ends * 3), 3))
    g.setAttribute('aSeed', new BufferAttribute(seeds, 4))
    g.setAttribute('aEnd', new BufferAttribute(end, 1))
    return g
  }, [kind, config])

  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uAmount: { value: 0 }, uWind: { value: 0 }, uSpeed: { value: config.speed }, uLength: { value: config.length },
    uSway: { value: config.sway }, uPointSize: { value: config.pointSize }, uColor: { value: new Color(config.color) }, uRound: { value: kind === 'snow' ? 1 : 0 },
  }), [kind, config])

  useFrame(({ clock }) => {
    const u = material.current?.uniforms
    if (!u) return
    u.uTime!.value = clock.elapsedTime
    u.uAmount!.value = sky.current[kind]
    u.uWind!.value = sky.current.wind
  })

  const shader = <shaderMaterial ref={material} vertexShader={fallVertex} fragmentShader={fallFragment} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
  return kind === 'rain'
    ? <lineSegments geometry={geometry} frustumCulled={false}>{shader}</lineSegments>
    : <points geometry={geometry} frustumCulled={false}>{shader}</points>
}
