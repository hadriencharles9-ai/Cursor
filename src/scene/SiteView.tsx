import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getSiteProfile } from '../data/sites'
import { useGameStore } from '../store/gameStore'
import type { ModuleKind, PlacedModule } from '../simulation/types'

const MODULE_GEOM: Partial<Record<ModuleKind, [number, number, number]>> = {
  habitat: [1.2, 0.55, 0.8],
  solar: [1.4, 0.05, 0.7],
  battery: [0.5, 0.4, 0.5],
  rtg: [0.35, 0.7, 0.35],
  nuclear: [0.8, 0.9, 0.8],
  o2_scrubber: [0.6, 0.65, 0.6],
  greenhouse: [1.5, 0.5, 0.9],
  ice_miner: [0.7, 0.45, 0.9],
  water_recycler: [0.55, 0.5, 0.55],
  isru_atmo: [0.9, 0.7, 0.7],
  isru_propellant: [1, 0.8, 0.8],
  workshop: [1.1, 0.6, 1],
  landing_pad: [2.2, 0.08, 2.2],
  radiator: [0.15, 1.1, 0.8],
  warehouse: [1, 0.7, 1.2],
}

function ModuleMesh({ mod, index }: { mod: PlacedModule; index: number }) {
  const size = MODULE_GEOM[mod.kind] ?? [0.5, 0.5, 0.5]
  const col = useMemo(() => {
    const map: Partial<Record<ModuleKind, string>> = {
      habitat: '#c4895a',
      solar: '#1a3040',
      battery: '#2a3a4e',
      greenhouse: '#3d6b55',
      nuclear: '#8a6a30',
      rtg: '#6a5040',
      landing_pad: '#4a4038',
      ice_miner: '#7ec8e3',
      o2_scrubber: '#5a8a9a',
    }
    return map[mod.kind] ?? '#8a6048'
  }, [mod.kind])

  const angle = (index / 8) * Math.PI * 2
  const radius = 2.2 + (index % 3) * 0.9
  const x = Math.cos(angle) * radius
  const z = Math.sin(angle) * radius

  return (
    <mesh position={[x, size[1] / 2, z]} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={col}
        roughness={0.75}
        metalness={0.2}
        emissive={mod.online ? '#b84326' : '#000'}
        emissiveIntensity={mod.online ? 0.08 : 0}
      />
    </mesh>
  )
}

function Terrain({ archetype }: { archetype: string }) {
  const color = archetype === 'polar_ice' ? '#8a9aa8' : archetype === 'equatorial_solar' ? '#a85a32' : '#8a4830'
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
      <circleGeometry args={[14, 64]} />
      <meshStandardMaterial color={color} roughness={0.95} metalness={0.05} />
    </mesh>
  )
}

function DustParticles({ opacity }: { opacity: number }) {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const arr = new Float32Array(400 * 3)
    for (let i = 0; i < 400; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 20
      arr[i * 3 + 1] = Math.random() * 6
      arr[i * 3 + 2] = (Math.random() - 0.5) * 20
    }
    return arr
  }, [])

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.05 * opacity
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#c4895a" size={0.06} transparent opacity={opacity * 0.5} depthWrite={false} />
    </points>
  )
}

function SiteContent() {
  const game = useGameStore((s) => s.game)
  const siteId = game?.selectedSiteId
  if (!game || !siteId) return null
  const site = game.sites[siteId]
  if (!site?.founded) return null
  const profile = getSiteProfile(siteId)

  return (
    <>
      <color attach="background" args={['#1a100c']} />
      <fog attach="fog" args={['#1a100c', 8, 28]} />
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[6, 10, 4]}
        intensity={1.2 + (1 - site.dustOpacity) * 0.6}
        color="#ffe0c0"
        castShadow
      />
      <hemisphereLight args={['#6a8090', '#4a2818', 0.35]} />
      <Terrain archetype={profile.archetype} />
      <ContactShadows opacity={0.45} scale={24} blur={2.5} far={8} />
      {site.modules.map((m, i) => (
        <ModuleMesh key={m.id} mod={m} index={i} />
      ))}
      <DustParticles opacity={site.dustOpacity} />
      <OrbitControls
        target={[0, 0.5, 0]}
        minDistance={5}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.15}
        enablePan={false}
      />
    </>
  )
}

export function SiteView() {
  return (
    <Canvas shadows camera={{ position: [7, 5, 9], fov: 40 }} dpr={[1, 1.75]}>
      <SiteContent />
    </Canvas>
  )
}
