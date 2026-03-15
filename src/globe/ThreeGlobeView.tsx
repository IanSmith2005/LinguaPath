import { useRef, useState, useEffect, useMemo, useCallback, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { feature as topoFeature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { GlobeViewProps, GlobeZoomLevel } from './IGlobeView'
import type { ChapterNode } from '../types/chapter'

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'
const R = 1 // globe radius

// ISO 3166-1 numeric → chapter IDs
const STORY_ISO: Record<string, string[]> = {
  '620': ['pt-ch-001', 'pt-ch-002'],
  '724': ['pt-ch-003'],
  '380': ['pt-ch-004'],
  '528': ['pt-ch-005'],
  '056': ['pt-ch-006'],
  '076': ['pt-ch-007', 'pt-ch-008'],
  '840': ['pt-ch-009'],
  '250': ['pt-ch-010'],
  '484': ['pt-ch-011'],
  '032': ['pt-ch-012'],
  '504': ['pt-ch-013'],
  '792': ['pt-ch-014'],
  '392': ['pt-ch-015'],
  '124': ['pt-ch-016'],
  '036': ['pt-ch-017'],
  '404': ['pt-ch-018'],
  '276': ['pt-ch-019'],
  '752': ['pt-ch-020'],
  '784': ['pt-ch-021'],
  '356': ['pt-ch-022'],
  '710': ['pt-ch-023'],
  '156': ['pt-ch-024'],
  '826': ['pt-ch-025'],
  '702': ['pt-ch-026'],
  '756': ['pt-ch-027'],
  '410': ['pt-ch-028'],
}

type CountryState = 'active' | 'completed' | 'future' | 'context'

const STATE_COLOR: Record<CountryState, number> = {
  active:    0xFF6B35,  // vivid coral-orange — current country
  completed: 0x4FC882,  // bright fresh green  — visited
  future:    0x4a3a28,  // dark warm brown     — unexplored/locked story countries
  context:   0x2e2a24,  // near-black brown    — non-story world (fog of war)
}

function darkenColor(hex: number, amount = 0.22): number {
  const r = Math.round(((hex >> 16) & 0xff) * (1 - amount))
  const g = Math.round(((hex >> 8)  & 0xff) * (1 - amount))
  const b = Math.round((hex         & 0xff) * (1 - amount))
  return (r << 16) | (g << 8) | b
}

type ZoomLevel = 'world' | 'region' | 'country'

const ZOOM_DISTANCE: Record<ZoomLevel, number> = {
  world:   2.5,
  region:  1.75,
  country: 1.35,
}


// ─── Geometry helpers ─────────────────────────────────────────────────────────

function ll2xyz(lat: number, lng: number, r = R): THREE.Vector3 {
  const φ = (lat * Math.PI) / 180
  const θ = (lng * Math.PI) / 180
  return new THREE.Vector3(
    r * Math.cos(φ) * Math.sin(θ),
    r * Math.sin(φ),
    r * Math.cos(φ) * Math.cos(θ),
  )
}

const MAX_EDGE_COS = Math.cos((3 * Math.PI) / 180)

function addSubdivided(
  a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3,
  r: number, depth: number, out: number[],
): void {
  if (depth > 0) {
    const ab = a.dot(b) / r / r
    const bc = b.dot(c) / r / r
    const ca = c.dot(a) / r / r
    if (ab < MAX_EDGE_COS || bc < MAX_EDGE_COS || ca < MAX_EDGE_COS) {
      const mab = a.clone().add(b).normalize().multiplyScalar(r)
      const mbc = b.clone().add(c).normalize().multiplyScalar(r)
      const mca = c.clone().add(a).normalize().multiplyScalar(r)
      addSubdivided(a,   mab, mca, r, depth - 1, out)
      addSubdivided(mab, b,   mbc, r, depth - 1, out)
      addSubdivided(mca, mbc, c,   r, depth - 1, out)
      addSubdivided(mab, mbc, mca, r, depth - 1, out)
      return
    }
  }
  out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
}

function buildFillGeo(rings: number[][][]): THREE.BufferGeometry | null {
  if (!rings[0] || rings[0].length < 3) return null
  const r = R + 0.001

  const outer = rings[0].map(([lng, lat]) => new THREE.Vector2(lng, lat))
  const holes  = rings.slice(1).map(ring => ring.map(([lng, lat]) => new THREE.Vector2(lng, lat)))

  let indices: number[][]
  try {
    indices = THREE.ShapeUtils.triangulateShape(outer, holes)
  } catch {
    return null
  }
  if (!indices.length) return null

  const all2D = [...outer, ...holes.flat()]
  const positions: number[] = []

  for (const [a, b, c] of indices) {
    const va = all2D[a], vb = all2D[b], vc = all2D[c]
    if (!va || !vb || !vc) continue
    addSubdivided(
      ll2xyz(va.y, va.x, r),
      ll2xyz(vb.y, vb.x, r),
      ll2xyz(vc.y, vc.x, r),
      r, 5, positions,
    )
  }
  if (!positions.length) return null

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

function buildAllBordersGeo(features: GeoJSON.Feature[]): THREE.BufferGeometry {
  const r = R + 0.002
  const segs: number[] = []

  const addRings = (rings: number[][][]) => {
    rings.forEach(ring => {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ll2xyz(ring[i][1],     ring[i][0],     r)
        const b = ll2xyz(ring[i + 1][1], ring[i + 1][0], r)
        segs.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    })
  }

  features.forEach(f => {
    const g = f.geometry as GeoJSON.Geometry
    if (g.type === 'Polygon') addRings(g.coordinates as number[][][])
    else if (g.type === 'MultiPolygon')
      (g.coordinates as number[][][][]).forEach(p => addRings(p))
  })

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3))
  return geo
}

// ─── Surface orientation helper ───────────────────────────────────────────────

function surfaceQuat(lat: number, lng: number, yawDeg = 0): THREE.Quaternion {
  const n    = ll2xyz(lat, lng, 1)
  const base = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)
  if (yawDeg === 0) return base
  const yawQ = new THREE.Quaternion().setFromAxisAngle(n, (yawDeg * Math.PI) / 180)
  return yawQ.multiply(base)
}

// ─── GLB landmark models ──────────────────────────────────────────────────────

function EiffelTower() {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/eiffel_tower.glb`)
  const model = useMemo(() => scene.clone(), [scene])
  const pos   = useMemo(() => ll2xyz(48.858, 2.295, R + 0.003), [])
  const quat  = useMemo(() => surfaceQuat(48.858, 2.295, 0),     [])
  return <primitive object={model} position={pos} quaternion={quat} scale={0.0012} />
}

// ─── Arc helpers ───────────────────────────────────────────────────────────────

const DOT_STEP_DEG = 1

function arcPoints(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
  steps: number, r: number,
): THREE.Vector3[] {
  const v1    = ll2xyz(lat1, lng1, 1).normalize()
  const v2    = ll2xyz(lat2, lng2, 1).normalize()
  const omega = Math.acos(Math.max(-1, Math.min(1, v1.dot(v2))))
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    if (omega < 0.001) return v1.clone().multiplyScalar(r)
    return v1.clone()
      .multiplyScalar(Math.sin((1 - t) * omega) / Math.sin(omega))
      .addScaledVector(v2, Math.sin(t * omega) / Math.sin(omega))
      .normalize()
      .multiplyScalar(r)
  })
}

function buildArcLineGeo(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
  r: number,
): THREE.BufferGeometry {
  const v1       = ll2xyz(lat1, lng1, 1).normalize()
  const v2       = ll2xyz(lat2, lng2, 1).normalize()
  const omegaDeg = Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * (180 / Math.PI)
  const steps    = Math.max(4, Math.round(omegaDeg * 3))
  const pts      = arcPoints(lat1, lng1, lat2, lng2, steps, r)
  const positions = pts.flatMap(p => [p.x, p.y, p.z])
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geo
}

// ─── Journey trail — solid arcs between completed chapters ────────────────────

function JourneyTrail({ chapterNodes }: { chapterNodes: ChapterNode[] }) {
  const lines = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({ color: 0x4FC882, transparent: true, opacity: 0.75 })
    const result: { key: string; line: THREE.Line }[] = []
    for (let i = 0; i < chapterNodes.length - 1; i++) {
      const a = chapterNodes[i]
      const b = chapterNodes[i + 1]
      if (a.state !== 'completed') continue
      const geo  = buildArcLineGeo(
        a.chapter.location.lat, a.chapter.location.lng,
        b.chapter.location.lat, b.chapter.location.lng,
        R + 0.012,
      )
      result.push({ key: `trail-${i}`, line: new THREE.Line(geo, mat) })
    }
    return result
  }, [chapterNodes])

  return (
    <group>
      {lines.map(({ key, line }) => (
        <primitive key={key} object={line} />
      ))}
    </group>
  )
}

// ─── Animated pulsing ring at active location ─────────────────────────────────

function ActivePulse({ lat, lng }: { lat: number; lng: number }) {
  const rings = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const phaseOffsets = [0, 0.33, 0.66]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    rings.forEach((ref, i) => {
      if (!ref.current) return
      const phase = ((t * 0.5 + phaseOffsets[i]) % 1)
      const s = 0.008 + phase * 0.032
      ref.current.scale.setScalar(s)
      ;(ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.6
    })
  })

  const pos  = useMemo(() => ll2xyz(lat, lng, R + 0.003), [lat, lng])
  const quat = useMemo(() => surfaceQuat(lat, lng, 0), [lat, lng])

  return (
    <group position={pos} quaternion={quat}>
      {/* Rotate π/2 around X so rings lie flat on the globe surface */}
      <group rotation={[Math.PI / 2, 0, 0]}>
        {rings.map((ref, i) => (
          <mesh key={i} ref={ref}>
            <ringGeometry args={[1, 1.35, 48]} />
            <meshBasicMaterial color={0xFF6B35} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        ))}
        {/* Static centre dot */}
        <mesh scale={[0.008, 0.008, 0.001]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color={0xFFFFFF} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}

// ─── Animated marching-ants route line ────────────────────────────────────────

function RouteLine({
  fromLat, fromLng, toLat, toLng,
}: {
  fromLat: number; fromLng: number; toLat: number; toLng: number
}) {
  const marchRef = useRef(0)
  const groupRef = useRef<THREE.Group>(null)

  const steps = useMemo(() => {
    const v1       = ll2xyz(fromLat, fromLng, 1).normalize()
    const v2       = ll2xyz(toLat,   toLng,   1).normalize()
    const omegaDeg = Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * (180 / Math.PI)
    return Math.max(2, Math.round(omegaDeg / DOT_STEP_DEG))
  }, [fromLat, fromLng, toLat, toLng])

  const pts = useMemo(
    () => arcPoints(fromLat, fromLng, toLat, toLng, steps, R + 0.018),
    [fromLat, fromLng, toLat, toLng, steps],
  )

  // Advance march offset (~3 dots/sec)
  useFrame((_, delta) => { marchRef.current = (marchRef.current + delta * 3) % 4 })

  const dotGeo = useMemo(() => new THREE.SphereGeometry(1, 5, 5), [])

  return (
    <group ref={groupRef}>
      {pts.map((pos, i) => {
        if (i === 0) return null
        // marching-ants: show every other dot offset by animated phase
        const phase = Math.floor(marchRef.current)
        if ((i + phase) % 4 >= 2) return null
        return (
          <mesh key={i} position={pos} scale={[0.005, 0.005, 0.005]}>
            <primitive object={dotGeo} attach="geometry" />
            <meshBasicMaterial color={0x88aaff} />
          </mesh>
        )
      })}
      {/* Destination waypoint — pulsing */}
      <mesh position={pts[steps]} scale={[0.014, 0.014, 0.014]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color={0x88aaff} />
      </mesh>
    </group>
  )
}

// ─── Countries — with hover darkening ────────────────────────────────────────

function Countries({
  chapterNodes,
  activeChapterId,
  devUnlockAll,
  onChapterSelect,
  onHoverChange,
}: {
  chapterNodes: ChapterNode[]
  activeChapterId: string | null
  devUnlockAll: boolean
  onChapterSelect: (chapterId: string) => void
  onHoverChange: (info: { chapterId: string; label: string; x: number; y: number } | null) => void
}) {
  const [features,    setFeatures]    = useState<GeoJSON.Feature[] | null>(null)
  const [hoveredIso,  setHoveredIso]  = useState<string | null>(null)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetch(GEO_URL)
      .then(r => r.json())
      .then((topo: Topology<{ countries: GeometryCollection }>) => {
        const fc = topoFeature(topo, topo.objects.countries) as GeoJSON.FeatureCollection
        setFeatures(fc.features)
      })
  }, [])

  const stateMap = useMemo(() => {
    const m: Record<string, CountryState> = {}
    for (const [iso, ids] of Object.entries(STORY_ISO)) {
      if (devUnlockAll) { m[iso] = 'completed'; continue }
      const nodes     = ids.map(id => chapterNodes.find(n => n.chapter.id === id)).filter(Boolean) as ChapterNode[]
      const hasActive = nodes.some(n => n.chapter.id === activeChapterId)
      const hasDone   = nodes.some(n => n.state === 'completed')
      m[iso] = hasActive ? 'active' : hasDone ? 'completed' : 'future'
    }
    return m
  }, [chapterNodes, activeChapterId, devUnlockAll])

  // Map ISO → first matching chapter node for click/tooltip
  const isoChapterMap = useMemo(() => {
    const m: Record<string, ChapterNode> = {}
    for (const [iso, ids] of Object.entries(STORY_ISO)) {
      const node = ids.map(id => chapterNodes.find(n => n.chapter.id === id)).find(Boolean)
      if (node) m[iso] = node
    }
    return m
  }, [chapterNodes])

  // Memoize only geometries — color is computed at render time to support hover
  const fillGeos = useMemo(() => {
    if (!features) return []
    const result: { key: string; iso: string; geo: THREE.BufferGeometry }[] = []
    features.forEach(f => {
      const iso = String(f.id ?? '')
      const g   = f.geometry as GeoJSON.Geometry
      const addPolygon = (rings: number[][][], idx: number) => {
        const geo = buildFillGeo(rings)
        if (geo) result.push({ key: `${iso}-${idx}`, iso, geo })
      }
      if (g.type === 'Polygon') addPolygon(g.coordinates as number[][][], 0)
      else if (g.type === 'MultiPolygon')
        (g.coordinates as number[][][][]).forEach((p, i) => addPolygon(p, i))
    })
    return result
  }, [features])

  const bordersGeo = useMemo(() => {
    if (!features) return null
    return buildAllBordersGeo(features)
  }, [features])

  const handleEnter = useCallback((iso: string, x: number, y: number) => {
    if (leaveTimer.current) { clearTimeout(leaveTimer.current); leaveTimer.current = null }
    setHoveredIso(iso)
    const node = isoChapterMap[iso]
    if (node) onHoverChange({ chapterId: node.chapter.id, label: node.chapter.title, x, y })
  }, [isoChapterMap, onHoverChange])

  const handleMove = useCallback((iso: string, x: number, y: number) => {
    const node = isoChapterMap[iso]
    if (node) onHoverChange({ chapterId: node.chapter.id, label: node.chapter.title, x, y })
  }, [isoChapterMap, onHoverChange])

  const handleLeave = useCallback(() => {
    leaveTimer.current = setTimeout(() => {
      setHoveredIso(null)
      onHoverChange(null)
    }, 30)
  }, [onHoverChange])

  const handleClick = useCallback((iso: string) => {
    const node = isoChapterMap[iso]
    if (node && node.state !== 'locked') onChapterSelect(node.chapter.id)
  }, [isoChapterMap, onChapterSelect])

  return (
    <group>
      {fillGeos.map(({ key, iso, geo }) => {
        const state   = stateMap[iso] ?? 'context'
        const base    = STATE_COLOR[state]
        const isStory = !!STORY_ISO[iso]
        const color   = hoveredIso === iso ? darkenColor(base) : base
        return (
          <mesh
            key={key}
            geometry={geo}
            renderOrder={2}
            onPointerEnter={isStory ? (e) => handleEnter(iso, e.nativeEvent.clientX, e.nativeEvent.clientY) : undefined}
            onPointerMove={isStory ? (e) => handleMove(iso, e.nativeEvent.clientX, e.nativeEvent.clientY) : undefined}
            onPointerLeave={isStory ? handleLeave : undefined}
            onClick={isStory ? () => handleClick(iso) : undefined}
          >
            <meshToonMaterial color={color} side={THREE.DoubleSide} />
          </mesh>
        )
      })}
      {bordersGeo && (
        <lineSegments geometry={bordersGeo}>
          <lineBasicMaterial color={0xffffff} opacity={0.28} transparent />
        </lineSegments>
      )}
    </group>
  )
}

// ─── Camera controller ────────────────────────────────────────────────────────

const ORBIT_D     = 0.55
const ORBIT_R     = ORBIT_D / Math.SQRT2
const ORBIT_H     = ORBIT_D / Math.SQRT2
const ORBIT_SPEED = (2 * Math.PI) / 35

function smootherstep(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

interface PivotTransition {
  fromDir:  THREE.Vector3
  toDir:    THREE.Vector3
  axis:     THREE.Vector3
  omega:    number
  elapsed:  number
  duration: number
}

function CameraController({
  targetLat,
  targetLng,
  zoomLevel,
}: {
  targetLat: number
  targetLng: number
  zoomLevel: ZoomLevel
}) {
  const { camera } = useThree()

  const sph = useRef({
    azimuth:   (targetLng * Math.PI) / 180,
    elevation: (targetLat * Math.PI) / 180 + 0.08,
    distance:  ZOOM_DISTANCE.world,
  })
  const sphTarget      = useRef({ ...sph.current })
  const orbitAngle     = useRef(0)
  const pivotDir       = useRef<THREE.Vector3 | null>(null)
  const pivotTx        = useRef<PivotTransition | null>(null)
  const lastTargetDir  = useRef<THREE.Vector3 | null>(null)
  const props          = useRef({ targetLat, targetLng, zoomLevel })

  useEffect(() => { props.current = { targetLat, targetLng, zoomLevel } }, [targetLat, targetLng, zoomLevel])

  useEffect(() => {
    sphTarget.current = {
      azimuth:   (targetLng * Math.PI) / 180,
      elevation: (targetLat * Math.PI) / 180 + 0.08,
      distance:  ZOOM_DISTANCE[zoomLevel],
    }
    if (zoomLevel !== 'country') {
      pivotDir.current      = null
      pivotTx.current       = null
      lastTargetDir.current = null
      const p    = camera.position
      const dist = p.length()
      sph.current = {
        distance:  dist,
        elevation: Math.asin(Math.max(-1, Math.min(1, p.y / dist))),
        azimuth:   Math.atan2(p.x, p.z),
      }
    }
  }, [targetLat, targetLng, zoomLevel, camera])

  useFrame((_, delta) => {
    const { targetLat: lat, targetLng: lng, zoomLevel: zl } = props.current

    if (zl === 'country') {
      orbitAngle.current += delta * ORBIT_SPEED
      const targetDir = ll2xyz(lat, lng, 1)

      if (!pivotDir.current) {
        pivotDir.current      = camera.position.clone().normalize()
        lastTargetDir.current = null
        const n0   = pivotDir.current
        const ref0 = Math.abs(n0.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
        const tR0  = new THREE.Vector3().crossVectors(n0, ref0).normalize()
        const tF0  = new THREE.Vector3().crossVectors(n0, tR0).normalize()
        const off  = camera.position.clone().sub(n0.clone().multiplyScalar(R))
        orbitAngle.current = Math.atan2(off.dot(tF0), off.dot(tR0))
      }

      if (!lastTargetDir.current || lastTargetDir.current.distanceTo(targetDir) > 0.001) {
        lastTargetDir.current = targetDir.clone()
        const dot   = Math.max(-1, Math.min(1, pivotDir.current.dot(targetDir)))
        const omega = Math.acos(dot)
        if (omega > 0.001) {
          const axis     = new THREE.Vector3().crossVectors(pivotDir.current, targetDir).normalize()
          const duration = Math.max(2.0, Math.min(4.0, omega * 2.5))
          pivotTx.current = { fromDir: pivotDir.current.clone(), toDir: targetDir.clone(), axis, omega, duration, elapsed: 0 }
        }
      }

      if (pivotTx.current) {
        const tx = pivotTx.current
        tx.elapsed += delta
        const rawT   = Math.min(tx.elapsed / tx.duration, 1)
        const angle  = smootherstep(rawT) * tx.omega
        pivotDir.current!
          .copy(tx.fromDir)
          .applyQuaternion(new THREE.Quaternion().setFromAxisAngle(tx.axis, angle))
          .normalize()
        if (rawT >= 1) { pivotDir.current!.copy(tx.toDir); pivotTx.current = null }
      }

      const n      = pivotDir.current!
      const refUp  = Math.abs(n.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
      const tRight = new THREE.Vector3().crossVectors(n, refUp).normalize()
      const tFwd   = new THREE.Vector3().crossVectors(n, tRight).normalize()
      const θ           = orbitAngle.current
      const pivotWorld  = n.clone().multiplyScalar(R)
      camera.position.copy(
        new THREE.Vector3()
          .copy(pivotWorld)
          .addScaledVector(tRight, Math.cos(θ) * ORBIT_R)
          .addScaledVector(tFwd,   Math.sin(θ) * ORBIT_R)
          .addScaledVector(n,      ORBIT_H),
      )
      camera.up.copy(n)
      camera.lookAt(pivotWorld)
    } else {
      const α = Math.min(delta * 2.8, 1)
      const s = sph.current
      const t = sphTarget.current
      let da = t.azimuth - s.azimuth
      while (da >  Math.PI) da -= 2 * Math.PI
      while (da < -Math.PI) da += 2 * Math.PI
      s.azimuth   += da * α
      s.elevation += (t.elevation - s.elevation) * α
      s.distance  += (t.distance  - s.distance)  * α

      // Slow idle drift once settled — feels like the world is alive
      const settled = Math.abs(da) < 0.002 && Math.abs(t.elevation - s.elevation) < 0.002
      if (settled) {
        const driftSpeed = zl === 'world' ? 0.018 : 0.008
        s.azimuth          += delta * driftSpeed
        t.azimuth          += delta * driftSpeed
      }

      camera.up.set(0, 1, 0)
      camera.position.set(
        s.distance * Math.cos(s.elevation) * Math.sin(s.azimuth),
        s.distance * Math.sin(s.elevation),
        s.distance * Math.cos(s.elevation) * Math.cos(s.azimuth),
      )
      camera.lookAt(0, 0, 0)
    }
  })

  return null
}

// ─── Render-order utility ─────────────────────────────────────────────────────

function OrderedGroup({ order, children }: { order: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useEffect(() => { ref.current?.traverse(o => { o.renderOrder = order }) })
  return <group ref={ref}>{children}</group>
}

// ─── Globe scene ──────────────────────────────────────────────────────────────

function GlobeScene({
  chapterNodes,
  activeChapterId,
  zoomLevel,
  devUnlockAll,
  onChapterSelect,
  onHoverChange,
}: Omit<GlobeViewProps, 'onChapterSelect'> & {
  zoomLevel: ZoomLevel
  devUnlockAll: boolean
  onChapterSelect: (id: string) => void
  onHoverChange: (info: { chapterId: string; label: string; x: number; y: number } | null) => void
}) {
  const activeIndex = chapterNodes.findIndex(n => n.chapter.id === activeChapterId)
  const activeNode  = activeIndex >= 0 ? chapterNodes[activeIndex] : undefined
  const nextNode    = activeIndex >= 0 ? chapterNodes[activeIndex + 1] : undefined
  const targetLat   = activeNode?.chapter.location.lat ?? 20
  const targetLng   = activeNode?.chapter.location.lng ?? 0

  return (
    <>
      <ambientLight intensity={0.80} />
      <directionalLight position={[4, 6, 4]}   intensity={0.95} />
      <directionalLight position={[-4, -2, -4]} intensity={0.20} />

      {/* Depth-mask sphere */}
      <mesh renderOrder={0}>
        <sphereGeometry args={[R, 64, 64]} />
        <meshBasicMaterial colorWrite={false} />
      </mesh>

      {/* Ocean — deep navy */}
      <mesh renderOrder={1}>
        <sphereGeometry args={[R, 64, 64]} />
        <meshToonMaterial color={0x1a3a5c} depthTest={false} depthWrite={false} />
      </mesh>

      {/* Atmosphere glow — slightly larger translucent sphere */}
      <mesh renderOrder={0}>
        <sphereGeometry args={[R * 1.022, 64, 64]} />
        <meshBasicMaterial color={0x4488cc} transparent opacity={0.07} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      <Countries
        chapterNodes={chapterNodes}
        activeChapterId={activeChapterId}
        devUnlockAll={devUnlockAll}
        onChapterSelect={onChapterSelect}
        onHoverChange={onHoverChange}
      />

      <OrderedGroup order={3}>
        <Suspense fallback={null}><EiffelTower /></Suspense>
        {/* Completed journey trail */}
        <JourneyTrail chapterNodes={chapterNodes} />
        {/* Active location pulse */}
        {activeNode && (
          <ActivePulse
            lat={activeNode.chapter.location.lat}
            lng={activeNode.chapter.location.lng}
          />
        )}
        {/* Marching-ants route to next chapter */}
        {activeNode && nextNode && (
          <RouteLine
            fromLat={activeNode.chapter.location.lat}
            fromLng={activeNode.chapter.location.lng}
            toLat={nextNode.chapter.location.lat}
            toLng={nextNode.chapter.location.lng}
          />
        )}
      </OrderedGroup>

      <CameraController targetLat={targetLat} targetLng={targetLng} zoomLevel={zoomLevel} />
    </>
  )
}

// ─── Zoom toggle UI ───────────────────────────────────────────────────────────

const ZOOM_BUTTONS: { level: ZoomLevel; label: string }[] = [
  { level: 'world',   label: '🌍  World'  },
  { level: 'region',  label: '🗺️  Region' },
  { level: 'country', label: '🔍  Local'  },
]

// ─── Public component ─────────────────────────────────────────────────────────

export function ThreeGlobeView({
  chapterNodes,
  activeChapterId,
  zoomLevel: zoomProp,
  onZoomChange,
  onChapterSelect,
}: GlobeViewProps) {
  const [zoomLevel, setZoomLevelInternal] = useState<ZoomLevel>(zoomProp ?? 'world')
  const [devUnlockAll, setDevUnlockAll] = useState<boolean>(() => {
    try { return localStorage.getItem('lpa:devUnlock') === '1' } catch { return false }
  })
  const [tooltip, setTooltip] = useState<{ label: string; x: number; y: number } | null>(null)

  const toggleDevUnlock = () => {
    setDevUnlockAll(v => {
      const next = !v
      try { localStorage.setItem('lpa:devUnlock', next ? '1' : '0') } catch {}
      return next
    })
  }

  useEffect(() => {
    if (zoomProp && zoomProp !== zoomLevel) setZoomLevelInternal(zoomProp)
  }, [zoomProp]) // eslint-disable-line react-hooks/exhaustive-deps

  const setZoomLevel = (z: GlobeZoomLevel) => {
    setZoomLevelInternal(z)
    onZoomChange?.(z)
  }

  const handleHoverChange = useCallback((info: { chapterId: string; label: string; x: number; y: number } | null) => {
    setTooltip(info ? { label: info.label, x: info.x, y: info.y } : null)
  }, [])

  return (
    <div className="relative w-full h-full" style={{ background: '#050e1a' }}>
      <Canvas
        camera={{ position: [0, 1, 2.5], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <GlobeScene
          chapterNodes={chapterNodes}
          activeChapterId={activeChapterId}
          zoomLevel={zoomLevel}
          devUnlockAll={devUnlockAll}
          onChapterSelect={onChapterSelect}
          onHoverChange={handleHoverChange}
        />
      </Canvas>

      {/* Country hover tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none fixed z-50 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg"
          style={{
            left: tooltip.x + 14,
            top:  tooltip.y - 10,
            background: 'rgba(20,12,6,0.88)',
            color: '#fef9f0',
            backdropFilter: 'blur(4px)',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          {tooltip.label}
        </div>
      )}

      <div
        className="absolute top-1/2 -translate-y-1/2 right-4 flex flex-col gap-1 rounded-full px-1 py-1"
        style={{
          background:    'rgba(254,249,240,0.90)',
          border:        '1px solid #e8d5a3',
          boxShadow:     '0 2px 12px rgba(74,55,40,0.18)',
          backdropFilter:'blur(4px)',
        }}
      >
        {ZOOM_BUTTONS.map(({ level, label }) => (
          <button
            key={level}
            onClick={() => setZoomLevel(level)}
            style={{
              background:   zoomLevel === level ? '#4a3728' : 'transparent',
              color:        zoomLevel === level ? '#fef9f0' : '#6b4c2a',
              border:       'none',
              borderRadius: 20,
              padding:      '4px 14px',
              fontFamily:   'Georgia, serif',
              fontSize:     11,
              fontWeight:   zoomLevel === level ? 'bold' : 'normal',
              cursor:       'pointer',
              transition:   'all 0.2s',
              whiteSpace:   'nowrap',
            }}
          >
            {label}
          </button>
        ))}
        <div style={{ height: 1, background: '#d4b896', margin: '2px 4px' }} />
        <button
          onClick={toggleDevUnlock}
          title="Dev: unlock all countries"
          style={{
            background:   devUnlockAll ? '#c0392b' : 'transparent',
            color:        devUnlockAll ? '#fef9f0' : '#9b7043',
            border:       'none',
            borderRadius: 20,
            padding:      '4px 14px',
            fontFamily:   'Georgia, serif',
            fontSize:     10,
            fontWeight:   devUnlockAll ? 'bold' : 'normal',
            cursor:       'pointer',
            transition:   'all 0.2s',
            whiteSpace:   'nowrap',
          }}
        >
          {devUnlockAll ? '🔓 DEV' : '🔒 DEV'}
        </button>
      </div>
    </div>
  )
}
