'use client'
import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
// @ts-ignore – type defs included in @types/three but path may vary
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

type PlacedPackage = {
  type: string
  x: number
  y: number
  z: number
  width: number
  height: number
  depth: number
  profitPerUnit: number
}

type Container = {
  containerId: string
  width: number
  height: number
  depth: number
  placedPackages: PlacedPackage[]
  cost?: number
  packagesProfitMargin?: number
  totalProfitMargin?: number
}

type Props = {
  containers: Container[]
}

const PALETTE = [
  '#3a7fd5', '#e05252', '#4caf78', '#f5a623', '#9b59b6',
  '#1abc9c', '#e67e22', '#e91e63', '#00bcd4', '#8bc34a',
]

function getTypeColor(type: string, typeIndex: Map<string, number>): string {
  if (!typeIndex.has(type)) {
    typeIndex.set(type, typeIndex.size)
  }
  return PALETTE[typeIndex.get(type)! % PALETTE.length]
}

function buildScene(container: Container, typeIndex: Map<string, number>): THREE.Scene {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#12121e')

  // Ambient + directional light
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const dir = new THREE.DirectionalLight(0xffffff, 0.8)
  dir.position.set(container.width, container.height * 2, container.depth)
  scene.add(dir)

  // Container wireframe
  const cGeo = new THREE.BoxGeometry(container.width, container.height, container.depth)
  const cEdges = new THREE.EdgesGeometry(cGeo)
  const cLine = new THREE.LineSegments(
    cEdges,
    new THREE.LineBasicMaterial({ color: 0x3a7fd5, transparent: true, opacity: 0.4 }),
  )
  // Center the container at origin
  cLine.position.set(container.width / 2, container.height / 2, container.depth / 2)
  scene.add(cLine)

  // Packages
  for (const pkg of container.placedPackages) {
    const color = new THREE.Color(getTypeColor(pkg.type, typeIndex))
    const geo = new THREE.BoxGeometry(pkg.width, pkg.height, pkg.depth)

    // Solid fill
    const mat = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.82 })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(pkg.x + pkg.width / 2, pkg.y + pkg.height / 2, pkg.z + pkg.depth / 2)
    mesh.userData = pkg
    scene.add(mesh)

    // Edges
    const edges = new THREE.EdgesGeometry(geo)
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }),
    )
    line.position.copy(mesh.position)
    scene.add(line)
  }

  return scene
}

export function ContainerVisualizer({ containers }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; pkg: PlacedPackage } | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const frameRef = useRef<number>(0)

  const typeIndex = useRef<Map<string, number>>(new Map()).current
  // Build type index once across all containers for consistent colours
  for (const c of containers) {
    for (const p of c.placedPackages) getTypeColor(p.type, typeIndex)
  }

  const container = containers[activeIdx]

  useEffect(() => {
    const el = mountRef.current
    if (!el || !container) return

    const w = el.clientWidth
    const h = el.clientHeight

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(w, h)
    el.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // Camera
    const camera = new THREE.PerspectiveCamera(45, w / h, 1, 10000)
    const cx = container.width / 2
    const cy = container.height / 2
    const cz = container.depth / 2
    const diag = Math.sqrt(container.width ** 2 + container.height ** 2 + container.depth ** 2)
    camera.position.set(cx + diag * 0.9, cy + diag * 0.6, cz + diag * 0.9)
    camera.lookAt(cx, cy, cz)

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(cx, cy, cz)
    controls.enableDamping = true
    controls.update()

    // Scene
    const scene = buildScene(container, typeIndex)

    // Raycaster for hover
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(mouse, camera)
      const meshes = scene.children.filter((c) => c instanceof THREE.Mesh) as THREE.Mesh[]
      const hits = raycaster.intersectObjects(meshes)
      if (hits.length > 0) {
        const pkg = hits[0].object.userData as PlacedPackage
        setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, pkg })
      } else {
        setTooltip(null)
      }
    }

    renderer.domElement.addEventListener('mousemove', onMouseMove)

    // Resize
    const observer = new ResizeObserver(() => {
      const nw = el.clientWidth
      const nh = el.clientHeight
      renderer.setSize(nw, nh)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
    })
    observer.observe(el)

    // Animation loop
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(frameRef.current)
      renderer.domElement.removeEventListener('mousemove', onMouseMove)
      observer.disconnect()
      renderer.dispose()
      el.removeChild(renderer.domElement)
      rendererRef.current = null
    }
  }, [activeIdx, container])

  if (!container) return null

  // Unique package types for legend
  const types = Array.from(new Set(container.placedPackages.map((p) => p.type)))

  return (
    <div className="rounded-xl overflow-hidden border border-gray-800" style={{ background: '#12121e' }}>
      {/* Tab bar */}
      {containers.length > 1 && (
        <div
          className="flex items-stretch overflow-x-auto"
          style={{ height: 42, background: '#0b0b16', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          {containers.map((c, i) => (
            <button
              key={i}
              onClick={() => setActiveIdx(i)}
              className="flex items-center px-5 text-xs whitespace-nowrap cursor-pointer border-r transition-colors"
              style={{
                borderRight: '1px solid rgba(255,255,255,0.05)',
                borderBottom: activeIdx === i ? '2px solid #3a7fd5' : '2px solid transparent',
                color: activeIdx === i ? '#7ecfff' : '#8899aa',
                background: activeIdx === i ? 'rgba(58,127,213,0.08)' : 'transparent',
                fontFamily: 'monospace',
              }}
            >
              <span style={{ color: activeIdx === i ? '#3a7fd5' : '#556', marginRight: 7, fontSize: 10 }}>{i + 1}</span>
              {c.containerId}
            </button>
          ))}
        </div>
      )}

      {/* 3D viewport */}
      <div className="relative" style={{ height: 480 }}>
        <div ref={mountRef} className="w-full h-full" />

        {/* Info overlay */}
        <div
          className="absolute top-3 left-3 text-xs leading-relaxed pointer-events-none"
          style={{
            background: 'rgba(0,0,0,0.65)',
            padding: '11px 14px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#eee',
            fontFamily: 'monospace',
          }}
        >
          <strong style={{ color: '#7ecfff', fontSize: 13 }}>{container.containerId}</strong>
          <br />
          {container.width} × {container.height} × {container.depth} cm
          <br />
          Packages: {container.placedPackages.length}
          {container.cost != null && (
            <><br />Cost: ${container.cost.toLocaleString()}</>
          )}
          {container.totalProfitMargin != null && (
            <><br />Net margin: ${container.totalProfitMargin.toLocaleString()}</>
          )}
        </div>

        {/* Legend */}
        <div
          className="absolute top-3 right-3 text-xs"
          style={{
            background: 'rgba(0,0,0,0.65)',
            padding: '11px 14px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#eee',
            fontFamily: 'monospace',
            minWidth: 160,
          }}
        >
          <strong style={{ color: '#7ecfff', fontSize: 13, display: 'block', marginBottom: 7 }}>
            Package Types
          </strong>
          {types.map((t) => (
            <div key={t} className="flex items-center gap-2 mb-1">
              <div
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 3,
                  background: getTypeColor(t, typeIndex),
                  border: '1px solid rgba(255,255,255,0.22)',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 11 }}>{t}</span>
            </div>
          ))}
        </div>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute pointer-events-none text-xs leading-relaxed"
            style={{
              left: tooltip.x + 12,
              top: tooltip.y + 12,
              background: 'rgba(0,0,0,0.82)',
              color: '#fff',
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.15)',
              fontFamily: 'monospace',
            }}
          >
            <strong style={{ color: '#7ecfff' }}>{tooltip.pkg.type}</strong>
            <br />
            {tooltip.pkg.width} × {tooltip.pkg.height} × {tooltip.pkg.depth} cm
            <br />
            Pos: ({tooltip.pkg.x}, {tooltip.pkg.y}, {tooltip.pkg.z})
            <br />
            Profit/unit: ${tooltip.pkg.profitPerUnit}
          </div>
        )}
      </div>
    </div>
  )
}
