'use client'
import * as React from 'react'

export type UnfittedPackage = {
  type: string
  width: number
  height: number
  depth: number
  weight: number
  profitPerUnit: number
  quantity: number
}

type Props = {
  packages: UnfittedPackage[]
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

function PackageBox({ pkg, color }: { pkg: UnfittedPackage; color: string }) {
  // Scale box face for visual representation (clamp between 48–96px)
  const maxDim = Math.max(pkg.width, pkg.height, pkg.depth)
  const scale = Math.min(96, Math.max(48, (pkg.width / maxDim) * 80))
  const faceW = Math.round((pkg.width / maxDim) * scale)
  const faceH = Math.round((pkg.height / maxDim) * scale)

  return (
    <div
      className="flex flex-col items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white"
      style={{ minWidth: 160, flex: '0 0 auto' }}
    >
      {/* Isometric-ish box face */}
      <div
        style={{
          width: faceW,
          height: faceH,
          background: color,
          borderRadius: 6,
          border: `2px solid rgba(0,0,0,0.15)`,
          opacity: 0.85,
          boxShadow: `3px 3px 0 rgba(0,0,0,0.12)`,
          flexShrink: 0,
        }}
      />

      {/* Info */}
      <div className="text-center" style={{ fontFamily: 'monospace' }}>
        <p className="text-xs font-semibold text-gray-800 mb-1" style={{ wordBreak: 'break-all' }}>
          {pkg.type}
        </p>
        <p className="text-xs text-gray-500">
          {pkg.width} × {pkg.height} × {pkg.depth} cm
        </p>
        <p className="text-xs text-gray-500">
          {pkg.weight} kg
        </p>
        <p className="text-xs text-gray-500">
          Profit/unit: ${pkg.profitPerUnit.toLocaleString('en-US')}
        </p>
        <div
          className="mt-2 inline-flex items-center justify-center rounded-full text-white text-xs font-bold px-2.5 py-0.5"
          style={{ background: color, minWidth: 28 }}
        >
          ×{pkg.quantity}
        </div>
      </div>
    </div>
  )
}

export function LeftoversVisualizer({ packages }: Props) {
  const typeIndex = React.useRef<Map<string, number>>(new Map()).current

  const totalUnits = packages.reduce((s, p) => s + p.quantity, 0)
  const totalLostProfit = packages.reduce((s, p) => s + p.profitPerUnit * p.quantity, 0)

  if (packages.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
        <p className="text-sm text-gray-400">All packages were fitted — no leftovers.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">
      {/* Header bar */}
      <div
        className="flex items-center justify-between px-5 py-3 border-b border-gray-200"
        style={{ background: '#fef9f9' }}
      >
        <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">
          Unfitted packages
        </span>
        <div className="flex gap-4 text-xs" style={{ fontFamily: 'monospace', color: '#64748b' }}>
          <span>{packages.length} type{packages.length !== 1 ? 's' : ''}</span>
          <span>{totalUnits} units total</span>
          <span style={{ color: '#e05252', fontWeight: 600 }}>
            −${totalLostProfit.toLocaleString('en-US')} lost profit
          </span>
        </div>
      </div>

      {/* Box grid */}
      <div className="p-5">
        <div className="flex flex-wrap gap-4">
          {packages.map((pkg, i) => (
            <PackageBox
              key={i}
              pkg={pkg}
              color={getTypeColor(pkg.type, typeIndex)}
            />
          ))}
        </div>
      </div>

      {/* Summary table */}
      <div className="px-5 pb-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Breakdown
        </p>
        <table className="w-full text-xs" style={{ fontFamily: 'monospace', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#94a3b8' }}>
              <th className="text-left pb-2 pr-4 font-medium">Type</th>
              <th className="text-right pb-2 pr-4 font-medium">Qty</th>
              <th className="text-right pb-2 pr-4 font-medium">W × H × D (cm)</th>
              <th className="text-right pb-2 pr-4 font-medium">Weight</th>
              <th className="text-right pb-2 pr-4 font-medium">Profit / unit</th>
              <th className="text-right pb-2 font-medium">Lost profit</th>
            </tr>
          </thead>
          <tbody>
            {packages.map((pkg, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', color: '#374151' }}>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <div
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 2,
                        background: getTypeColor(pkg.type, typeIndex),
                        border: '1px solid rgba(0,0,0,0.12)',
                        flexShrink: 0,
                      }}
                    />
                    {pkg.type}
                  </div>
                </td>
                <td className="py-2 pr-4 text-right">{pkg.quantity}</td>
                <td className="py-2 pr-4 text-right">{pkg.width} × {pkg.height} × {pkg.depth}</td>
                <td className="py-2 pr-4 text-right">{pkg.weight} kg</td>
                <td className="py-2 pr-4 text-right">${pkg.profitPerUnit.toLocaleString('en-US')}</td>
                <td className="py-2 text-right font-semibold" style={{ color: '#e05252' }}>
                  −${(pkg.profitPerUnit * pkg.quantity).toLocaleString('en-US')}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '2px solid #e2e8f0', color: '#374151' }}>
              <td className="pt-2 pr-4 font-semibold">Total</td>
              <td className="pt-2 pr-4 text-right font-semibold">{totalUnits}</td>
              <td className="pt-2 pr-4" />
              <td className="pt-2 pr-4" />
              <td className="pt-2 pr-4" />
              <td className="pt-2 text-right font-semibold" style={{ color: '#e05252' }}>
                −${totalLostProfit.toLocaleString('en-US')}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
