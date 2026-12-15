import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import { AdditiveBlending, BackSide, MathUtils, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { Place } from '@/entities/place'
import { landPoints, toSphere } from '../lib/globe-points'

const SAMPLES = 26_000
const DRAG_SPEED = 0.006
const MAX_TILT = 1.2
const GLOW_SCALE = 1.16

interface GlobeProps { place: Place; drag: React.RefObject<{ x: number; y: number }>; still: boolean }

function Globe({ place, drag, still }: GlobeProps) {
  const group = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const viewport = useThree((s) => s.viewport)
  const fit = Math.min(1, Math.min(viewport.width, viewport.height) / (2 * GLOW_SCALE))
  const points = useMemo(() => landPoints(SAMPLES), [])

  useFrame(({ clock }, delta) => {
    if (!group.current) return
    const { rotation } = group.current
    const x = MathUtils.clamp(MathUtils.degToRad(place.latitude) + drag.current.y, -MAX_TILT, MAX_TILT)
    const y = -MathUtils.degToRad(place.longitude) + drag.current.x
    // Go the short way round.
    const turn = MathUtils.euclideanModulo(y - rotation.y + Math.PI, Math.PI * 2) - Math.PI
    rotation.x = still ? x : MathUtils.damp(rotation.x, x, 4, delta)
    rotation.y = still ? y : MathUtils.damp(rotation.y, rotation.y + turn, 4, delta)
    if (ring.current && !still) {
      const pulse = (clock.elapsedTime * 0.6) % 1
      ring.current.scale.setScalar(1 + pulse * 2.5)
      ;(ring.current.material as MeshBasicMaterial).opacity = 1 - pulse
    }
  })

  return (
    <group scale={fit}>
      <mesh scale={GLOW_SCALE}>
        <sphereGeometry args={[1, 48, 48]} />
        <shaderMaterial
          transparent depthWrite={false} side={BackSide} blending={AdditiveBlending}
          vertexShader="varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader="varying vec3 vN; void main(){ float rim = pow(clamp(-vN.z * 1.7, 0., 1.), 3.); gl_FragColor = vec4(.3, .65, 1., rim * .9); }"
        />
      </mesh>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[0.99, 64, 64]} />
          <meshBasicMaterial color="#0b2a44" />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.013} color="#a9d3f2" sizeAttenuation />
        </points>
        {/* Turned so its +Z axis points away from the centre at the chosen place. */}
        <group position={toSphere(place.latitude, place.longitude, 1.01)} rotation={[-MathUtils.degToRad(place.latitude), MathUtils.degToRad(place.longitude), 0, 'YXZ']}>
          <mesh>
            <circleGeometry args={[0.022, 24]} />
            <meshBasicMaterial color="#ffcf5a" />
          </mesh>
          <mesh ref={ring}>
            <ringGeometry args={[0.026, 0.032, 32]} />
            <meshBasicMaterial color="#ffcf5a" transparent />
          </mesh>
        </group>
      </group>
    </group>
  )
}

export default function PlaceGlobe({ place }: { place: Place }) {
  const still = useReducedMotion() ?? false
  const drag = useRef({ x: 0, y: 0 })
  useEffect(() => {
    drag.current = { x: 0, y: 0 }
  }, [place.id])

  return (
    <div
      className="size-full cursor-grab touch-none active:cursor-grabbing"
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        drag.current.x += e.movementX * DRAG_SPEED
        drag.current.y += e.movementY * DRAG_SPEED
      }}
    >
      <Canvas camera={{ position: [0, 0, 3.1], fov: 45 }} dpr={[1, 2]} aria-hidden fallback={null}>
        <Globe place={place} drag={drag} still={still} />
      </Canvas>
    </div>
  )
}
