import { OrbitControls, Stars } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SITE_PROFILES } from '../data/sites'
import { useGameStore } from '../store/gameStore'

function latLonToVec3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

function MarsMesh() {
  const mesh = useRef<THREE.Mesh>(null)
  const atmosphere = useRef<THREE.Mesh>(null)

  const texture = useMemo(() => {
    const size = 1024
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    const img = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4
        const nx = x / size
        const ny = y / size
        const lat = 90 - ny * 180
        // Procedural Mars-like banding + noise
        const n =
          Math.sin(nx * 18 + Math.cos(ny * 12) * 2) * 0.5 +
          Math.sin(nx * 47 + ny * 31) * 0.25 +
          Math.sin((nx + ny) * 90) * 0.1
        const polar = Math.abs(lat) > 65 ? (Math.abs(lat) - 65) / 25 : 0
        const r = Math.floor(120 + n * 50 + polar * 80)
        const g = Math.floor(55 + n * 30 + polar * 90)
        const b = Math.floor(35 + n * 20 + polar * 110)
        img.data[i] = Math.min(255, r)
        img.data[i + 1] = Math.min(255, g)
        img.data[i + 2] = Math.min(255, b)
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    // Dust streaks
    ctx.globalAlpha = 0.15
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = i % 2 ? '#c4895a' : '#7a2a16'
      ctx.beginPath()
      ctx.moveTo(Math.random() * size, Math.random() * size)
      ctx.quadraticCurveTo(Math.random() * size, Math.random() * size, Math.random() * size, Math.random() * size)
      ctx.stroke()
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])

  useFrame((_, dt) => {
    if (mesh.current) mesh.current.rotation.y += dt * 0.03
    if (atmosphere.current) atmosphere.current.rotation.y += dt * 0.02
  })

  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshStandardMaterial map={texture} roughness={0.92} metalness={0.08} />
      </mesh>
      <mesh ref={atmosphere} scale={1.045}>
        <sphereGeometry args={[2, 48, 48]} />
        <meshBasicMaterial color="#c46840" transparent opacity={0.12} side={THREE.BackSide} />
      </mesh>
      <mesh scale={1.08}>
        <sphereGeometry args={[2, 32, 32]} />
        <meshBasicMaterial color="#b84326" transparent opacity={0.05} side={THREE.BackSide} />
      </mesh>
    </group>
  )
}

function SiteMarker({
  lat,
  lon,
  color,
  founded,
  selected,
  onSelect,
}: {
  lat: number
  lon: number
  color: string
  founded: boolean
  selected: boolean
  onSelect: () => void
}) {
  const pos = useMemo(() => latLonToVec3(lat, lon, 2.08), [lat, lon])
  const ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (ref.current) {
      const s = selected ? 1.35 + Math.sin(clock.elapsedTime * 3) * 0.08 : founded ? 1 : 0.7
      ref.current.scale.setScalar(s)
    }
  })

  return (
    <group position={pos}>
      <mesh
        ref={ref}
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
      >
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshBasicMaterial color={selected ? '#e8a838' : color} />
      </mesh>
      {founded && (
        <mesh>
          <ringGeometry args={[0.09, 0.12, 24]} />
          <meshBasicMaterial color={color} transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

function GlobeContent() {
  const game = useGameStore((s) => s.game)
  const selectSite = useGameStore((s) => s.selectSite)

  if (!game) return null

  return (
    <>
      <color attach="background" args={['#06080c']} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 3, 2]} intensity={1.4} color="#fff2e0" />
      <directionalLight position={[-4, -2, -3]} intensity={0.25} color="#7ec8e3" />
      <Stars radius={80} depth={40} count={4000} factor={3} saturation={0} fade speed={0.4} />
      <MarsMesh />
      {SITE_PROFILES.map((p) => {
        const site = game.sites[p.id]
        return (
          <SiteMarker
            key={p.id}
            lat={p.latitude}
            lon={p.longitude}
            color={p.color}
            founded={site.founded}
            selected={game.selectedSiteId === p.id}
            onSelect={() => selectSite(p.id)}
          />
        )
      })}
      <OrbitControls
        enablePan={false}
        minDistance={3.2}
        maxDistance={8}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  )
}

export function MarsGlobe() {
  return (
    <Canvas camera={{ position: [0, 1.2, 5.2], fov: 42 }} dpr={[1, 1.75]}>
      <GlobeContent />
    </Canvas>
  )
}
