'use client'
import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
// @ts-ignore – type defs included in @types/three but path may vary
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LeftoversVisualizer, type UnfittedPackage } from './LeftoversVisualizer'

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
  containerType?: string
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
  unfittedPackages?: UnfittedPackage[]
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
  scene.background = new THREE.Color('#ffffff')

  // Ambient + directional light
  scene.add(new THREE.AmbientLight(0xffffff, 0.7))
  const dir = new THREE.DirectionalLight(0xffffff, 0.8)
  dir.position.set(container.width, container.height * 2, container.depth)
  scene.add(dir)

  // Container wireframe
  const cGeo = new THREE.BoxGeometry(container.width, container.height, container.depth)
  const cEdges = new THREE.EdgesGeometry(cGeo)
  const cLine = new THREE.LineSegments(
    cEdges,
    new THREE.LineBasicMaterial({ color: 0x3a7fd5, transparent: true, opacity: 0.6 }),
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

const LEFTOVERS_IDX = -1

export function ContainerVisualizer({ containers, unfittedPackages = [] }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  // activeIdx: 0..n-1 = container tabs, LEFTOVERS_IDX = left overs tab
  const [activeIdx, setActiveIdx] = useState(0)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; pkg: PlacedPackage } | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const frameRef = useRef<number>(0)

  const typeIndex = useRef<Map<string, number>>(new Map()).current
  // Build type index once across all containers for consistent colours
  for (const c of containers) {
    for (const p of c.placedPackages) getTypeColor(p.type, typeIndex)
  }

  const isLeftovers = activeIdx === LEFTOVERS_IDX
  const container = isLeftovers ? null : containers[activeIdx]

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

  // Unique package types for legend (only relevant when a container tab is active)
  const types = container
    ? Array.from(new Set(container.placedPackages.map((p) => p.type)))
    : []

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">
      {/* Tab bar — always visible */}
      <div
        className="flex items-stretch overflow-x-auto border-b border-gray-200"
        style={{ height: 42, background: '#f8fafc' }}
      >
        {containers.map((c, i) => (
          <button
            key={i}
            onClick={() => setActiveIdx(i)}
            className="flex items-center px-5 text-xs whitespace-nowrap cursor-pointer transition-colors"
            style={{
              borderRight: '1px solid #e2e8f0',
              borderBottom: activeIdx === i ? '2px solid #3a7fd5' : '2px solid transparent',
              color: activeIdx === i ? '#1d4ed8' : '#64748b',
              background: activeIdx === i ? '#eff6ff' : 'transparent',
              fontFamily: 'monospace',
            }}
          >
            <span style={{ color: activeIdx === i ? '#3a7fd5' : '#94a3b8', marginRight: 7, fontSize: 10 }}>{i + 1}</span>
            {c.containerType ?? c.containerId}
            <span style={{ color: activeIdx === i ? '#93c5fd' : '#cbd5e1', marginLeft: 4 }}>
              ({c.containerId.slice(0, 3)})
            </span>
          </button>
        ))}
        {/* Left overs tab */}
        <button
          onClick={() => setActiveIdx(LEFTOVERS_IDX)}
          className="flex items-center px-5 text-xs whitespace-nowrap cursor-pointer transition-colors"
          style={{
            borderRight: '1px solid #e2e8f0',
            borderBottom: isLeftovers ? '2px solid #e05252' : '2px solid transparent',
            color: isLeftovers ? '#b91c1c' : '#64748b',
            background: isLeftovers ? '#fff1f2' : 'transparent',
            fontFamily: 'monospace',
          }}
        >
          <span style={{ marginRight: 6, fontSize: 11 }}>⚠</span>
          Left overs
          {unfittedPackages.length > 0 && (
            <span
              className="ml-2 inline-flex items-center justify-center rounded-full text-white text-xs font-bold"
              style={{ background: '#e05252', minWidth: 18, height: 18, fontSize: 10, padding: '0 5px' }}
            >
              {unfittedPackages.reduce((s, p) => s + p.quantity, 0)}
            </span>
          )}
        </button>
      </div>

      {/* Left overs content */}
      {isLeftovers && (
        <div className="p-4">
          <LeftoversVisualizer packages={unfittedPackages} />
        </div>
      )}

      {/* 3D viewport — only when a container tab is active */}
      {!isLeftovers && container && (
        <>
          <div className="relative" style={{ height: 480, borderBottom: '1px solid #e2e8f0' }}>
            <div ref={mountRef} className="w-full h-full" />

            {/* Info overlay */}
            <div
              className="absolute top-3 left-3 text-xs leading-relaxed pointer-events-none"
              style={{
                background: 'rgba(255,255,255,0.92)',
                padding: '11px 14px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                color: '#374151',
                fontFamily: 'monospace',
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              }}
            >
              <strong style={{ color: '#1d4ed8', fontSize: 13 }}>{container.containerType ?? container.containerId}</strong>
              <br />
              {container.width} × {container.height} × {container.depth} cm
              <br />
              Packages: {container.placedPackages.length}
              {container.cost != null && (
                <><br />Cost: ${container.cost.toLocaleString('en-US')}</>
              )}
              {container.totalProfitMargin != null && (
                <><br />Net margin: ${container.totalProfitMargin.toLocaleString('en-US')}</>
              )}
            </div>

            {/* Legend */}
            <div
              className="absolute top-3 right-3 text-xs"
              style={{
                background: 'rgba(255,255,255,0.92)',
                padding: '11px 14px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                color: '#374151',
                fontFamily: 'monospace',
                minWidth: 160,
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              }}
            >
              <strong style={{ color: '#1d4ed8', fontSize: 13, display: 'block', marginBottom: 7 }}>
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
                      border: '1px solid rgba(0,0,0,0.12)',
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
                  background: 'rgba(255,255,255,0.95)',
                  color: '#1e293b',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  fontFamily: 'monospace',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                }}
              >
                <strong style={{ color: '#1d4ed8' }}>{tooltip.pkg.type}</strong>
                <br />
                {tooltip.pkg.width} × {tooltip.pkg.height} × {tooltip.pkg.depth} cm
                <br />
                Pos: ({tooltip.pkg.x}, {tooltip.pkg.y}, {tooltip.pkg.z})
                <br />
                Profit/unit: ${tooltip.pkg.profitPerUnit}
              </div>
            )}
          </div>
          {/* Packages table */}
          <PackagesTable packages={container.placedPackages} typeIndex={typeIndex} />
        </>
      )}
    </div>
  )
}

function PackagesTable({ packages, typeIndex }: { packages: PlacedPackage[]; typeIndex: Map<string, number> }) {
  type Row = PlacedPackage & { count: number; totalProfit: number }
  const rows = React.useMemo<Row[]>(() => {
    const map = new Map<string, Row>()
    for (const pkg of packages) {
      const key = `${pkg.type}__${pkg.width}x${pkg.height}x${pkg.depth}__${pkg.profitPerUnit}`
      if (map.has(key)) {
        const r = map.get(key)!
        r.count += 1
        r.totalProfit += pkg.profitPerUnit
      } else {
        map.set(key, { ...pkg, count: 1, totalProfit: pkg.profitPerUnit })
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalProfit - a.totalProfit)
  }, [packages])

  if (rows.length === 0) return null

  const totalCount = rows.reduce((s, r) => s + r.count, 0)
  const totalProfit = rows.reduce((s, r) => s + r.totalProfit, 0)

  return (
    <div className="px-5 py-4">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Packed packages — {totalCount} pcs
      </p>
      <table className="w-full text-xs" style={{ fontFamily: 'monospace', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#94a3b8' }}>
            <th className="text-left pb-2 pr-4 font-medium">Type</th>
            <th className="text-right pb-2 pr-4 font-medium">Qty</th>
            <th className="text-right pb-2 pr-4 font-medium">W × H × D (cm)</th>
            <th className="text-right pb-2 pr-4 font-medium">Profit / unit</th>
            <th className="text-right pb-2 font-medium">Total profit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              style={{ borderBottom: '1px solid #f1f5f9', color: '#374151' }}
            >
              <td className="py-2 pr-4">
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: 2,
                      background: getTypeColor(r.type, typeIndex),
                      border: '1px solid rgba(0,0,0,0.12)',
                      flexShrink: 0,
                    }}
                  />
                  {r.type}
                </div>
              </td>
              <td className="py-2 pr-4 text-right">{r.count}</td>
              <td className="py-2 pr-4 text-right">{r.width} × {r.height} × {r.depth}</td>
              <td className="py-2 pr-4 text-right">${r.profitPerUnit.toLocaleString('en-US')}</td>
              <td className="py-2 text-right font-semibold" style={{ color: '#1d4ed8' }}>
                ${r.totalProfit.toLocaleString('en-US')}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ borderTop: '2px solid #e2e8f0', color: '#374151' }}>
            <td className="pt-2 pr-4 font-semibold">Total</td>
            <td className="pt-2 pr-4 text-right font-semibold">{totalCount}</td>
            <td className="pt-2 pr-4" />
            <td className="pt-2 pr-4" />
            <td className="pt-2 text-right font-semibold" style={{ color: '#1d4ed8' }}>
              ${totalProfit.toLocaleString('en-US')}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
