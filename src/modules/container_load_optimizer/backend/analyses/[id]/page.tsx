"use client"
import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Page, PageHeader, PageBody } from '@open-mercato/ui/backend/Page'
import { ErrorMessage } from '@open-mercato/ui/backend/detail'
import { EnumBadge, type EnumBadgeMap } from '@open-mercato/ui/backend/ValueIcons'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { ContainerVisualizer } from './ContainerVisualizer'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts'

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

type ContainerPlan = {
  containerId: string
  width: number
  height: number
  depth: number
  placedPackages: PlacedPackage[]
  cost?: number
  packagesProfitMargin?: number
  totalProfitMargin?: number
}

type UnfittedPackage = {
  type: string
  width: number
  height: number
  depth: number
  weight: number
  profitPerUnit: number
  quantity: number
}

type DetailedPlan = {
  containers: ContainerPlan[]
  totalCost?: number
  unfittedPackages?: UnfittedPackage[]
}

type InputContainer = {
  id: string
  type: string
  width: number
  height: number
  depth: number
  maxWeight: number
  cost: number
}

type AnalysisInput = {
  packages: unknown[]
  containers: InputContainer[]
}

type AnalysisDetail = {
  id: string
  name: string
  status: 'draft' | 'running' | 'done' | 'failed'
  input: AnalysisInput | null
  result: { detailedPlan?: DetailedPlan } | null
  externalJobId: string | null
  errorMessage: string | null
  createdAt: string | null
  updatedAt: string | null
}

const STATUS_MAP: EnumBadgeMap = {
  draft: { label: 'Draft', className: 'border-gray-200 text-gray-600 bg-gray-50' },
  running: { label: 'Running', className: 'border-blue-200 text-blue-700 bg-blue-50' },
  done: { label: 'Done', className: 'border-green-200 text-green-700 bg-green-50' },
  failed: { label: 'Failed', className: 'border-red-200 text-red-700 bg-red-50' },
}

type Tab = 'summary' | 'visualizer'

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 p-5 rounded-xl border border-gray-200 bg-white min-w-44">
      <span className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</span>
      <span className="text-3xl font-bold text-gray-900">{value}</span>
      {sub && <span className="text-xs text-gray-400">{sub}</span>}
    </div>
  )
}

function NetMarginChart({ containers, typeById }: { containers: ContainerPlan[]; typeById: Record<string, string> }) {
  const data = containers.map((c, i) => ({
    label: `#${i + 1} ${typeById[c.containerId] ?? c.containerId} (${c.containerId.slice(0, 3)})`,
    margin: c.totalProfitMargin ?? 0,
  }))

  const max = Math.max(...data.map((d) => Math.abs(d.margin)), 1)
  const yDomain: [number, number] = [
    Math.min(0, ...data.map((d) => d.margin)) - max * 0.1,
    Math.max(0, ...data.map((d) => d.margin)) + max * 0.1,
  ]

  return (
    <div className="p-5 rounded-xl border border-gray-200 bg-white">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
        Net margin per container
      </p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 32 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fontFamily: 'monospace', fill: '#64748b' }}
            angle={-30}
            textAnchor="end"
            interval={0}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
          />
          <YAxis
            tick={{ fontSize: 11, fontFamily: 'monospace', fill: '#64748b' }}
            tickFormatter={(v) => `$${(v as number).toLocaleString('pl-PL')}`}
            tickLine={false}
            axisLine={false}
            domain={yDomain}
          />
          <Tooltip
            formatter={(value: number) => [`$${value.toLocaleString('pl-PL')}`, 'Net margin']}
            contentStyle={{
              fontSize: 12,
              fontFamily: 'monospace',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          />
          <ReferenceLine y={0} stroke="#e2e8f0" strokeWidth={1} />
          <Bar dataKey="margin" radius={[4, 4, 0, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.margin >= 0 ? '#3a7fd5' : '#e05252'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function FilledContainersTable({ containers, typeById }: { containers: ContainerPlan[]; typeById: Record<string, string> }) {
  if (containers.length === 0) return null

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 pt-5 pb-3">
        Filled containers
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-t border-gray-100 bg-gray-50">
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              No.
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              ID
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              Type
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              Packages
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              Volume fill
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              Cost
            </th>
            <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
              Net margin
            </th>
          </tr>
        </thead>
        <tbody>
          {containers.map((c, i) => {
            const containerVol = c.width * c.height * c.depth
            const usedVol = c.placedPackages.reduce(
              (sum, p) => sum + p.width * p.height * p.depth,
              0,
            )
            const utilPct = containerVol > 0 ? Math.round((usedVol / containerVol) * 100) : 0
            const margin = c.totalProfitMargin ?? 0

            return (
              <tr key={i} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3 font-mono text-xs text-gray-700">#{i + 1}</td>
                <td className="px-5 py-3 font-mono text-xs text-gray-400">{c.containerId.slice(0, 3)}</td>
                <td className="px-5 py-3 font-mono text-xs text-gray-700">{typeById[c.containerId] ?? c.containerId}</td>
                <td className="px-5 py-3 text-gray-700">{c.placedPackages.length}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${utilPct}%`,
                          background: utilPct > 80 ? '#22c55e' : utilPct > 50 ? '#3a7fd5' : '#f59e0b',
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono text-gray-600">{utilPct}%</span>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-gray-700">
                  ${(c.cost ?? 0).toLocaleString('pl-PL')}
                </td>
                <td className="px-5 py-3 font-mono text-xs">
                  <span className={margin >= 0 ? 'text-green-700' : 'text-red-600'}>
                    ${margin.toLocaleString('pl-PL')}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function SummaryTab({ analysis }: { analysis: AnalysisDetail }) {
  const filledContainers = analysis.result?.detailedPlan?.containers ?? []
  const submittedContainers = analysis.input?.containers ?? []
  const totalNetMargin = filledContainers.reduce((sum, c) => sum + (c.totalProfitMargin ?? 0), 0)
  const totalCost = analysis.result?.detailedPlan?.totalCost
    ?? filledContainers.reduce((sum, c) => sum + (c.cost ?? 0), 0)

  const typeById = Object.fromEntries(submittedContainers.map((c) => [c.id, c.type]))

  return (
    <div className="flex flex-col gap-6">
      {/* KPI cards */}
      <div className="flex flex-wrap gap-4">
        <StatCard
          label="Containers filled"
          value={filledContainers.length}
          sub={`of ${submittedContainers.length} submitted`}
        />
        <StatCard
          label="Containers submitted"
          value={submittedContainers.length}
        />
        <StatCard
          label="Total net margin"
          value={`$${totalNetMargin.toLocaleString('pl-PL')}`}
        />
        <StatCard
          label="Total container cost"
          value={`$${totalCost.toLocaleString('pl-PL')}`}
        />
      </div>

      {/* Bar chart */}
      {filledContainers.length > 0 && (
        <NetMarginChart containers={filledContainers} typeById={typeById} />
      )}

      {/* Filled containers table */}
      <FilledContainersTable containers={filledContainers} typeById={typeById} />

      {filledContainers.length === 0 && (
        <p className="text-sm text-gray-400">No containers were filled in this analysis.</p>
      )}
    </div>
  )
}

export default function AnalysisDetailPage({ params }: { params: { id: string } }) {
  const id = params.id
  const [activeTab, setActiveTab] = React.useState<Tab>('summary')

  const { data, isLoading, isError } = useQuery<AnalysisDetail>({
    queryKey: ['clo', 'analyses', id],
    queryFn: () =>
      apiCall<AnalysisDetail>(
        `/api/container_load_optimizer/analyses/${id}`,
      ).then((res) => res.result!),
    enabled: !!id,
  })

  const tabs: { id: Tab; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'visualizer', label: 'Visualizer' },
  ]

  return (
    <Page>
      <PageHeader
        title={data?.name ?? 'Analysis detail'}
        actions={data ? <EnumBadge value={data.status} map={STATUS_MAP} /> : undefined}
      />
      <PageBody>
        {isLoading && (
          <div className="py-20 flex flex-col items-center justify-center gap-4">
            <svg width="120" height="100" viewBox="0 0 120 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Big box — isometric style */}
              {/* Left face */}
              <polygon points="10,55 60,70 60,95 10,80" fill="#CBD5E1" />
              {/* Right face */}
              <polygon points="60,70 110,55 110,80 60,95" fill="#94A3B8" />
              {/* Top face */}
              <polygon points="10,55 60,40 110,55 60,70" fill="#E2E8F0" />
              {/* Box outline */}
              <polyline points="10,55 60,40 110,55 60,70 10,55" stroke="#64748B" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
              <line x1="60" y1="70" x2="60" y2="95" stroke="#64748B" strokeWidth="1.5" />
              <line x1="10" y1="55" x2="10" y2="80" stroke="#64748B" strokeWidth="1.5" />
              <line x1="110" y1="55" x2="110" y2="80" stroke="#64748B" strokeWidth="1.5" />
              <polyline points="10,80 60,95 110,80" stroke="#64748B" strokeWidth="1.5" fill="none" strokeLinejoin="round" />

              {/* Small box — drops in */}
              <g>
                <animateTransform
                  attributeName="transform"
                  attributeType="XML"
                  type="translate"
                  values="0,0; 0,0; 0,20; 0,20; 0,0"
                  keyTimes="0; 0.15; 0.45; 0.7; 1"
                  dur="2s"
                  repeatCount="indefinite"
                  calcMode="spline"
                  keySplines="0 0 0.2 1; 0.4 0 0.6 1; 0 0 1 1; 0.4 0 1 1"
                />
                <animate
                  attributeName="opacity"
                  values="1; 1; 1; 0; 0; 1"
                  keyTimes="0; 0.15; 0.55; 0.65; 0.85; 1"
                  dur="2s"
                  repeatCount="indefinite"
                />
                {/* Left face small */}
                <polygon points="38,22 60,30 60,46 38,38" fill="#BFDBFE" />
                {/* Right face small */}
                <polygon points="60,30 82,22 82,38 60,46" fill="#93C5FD" />
                {/* Top face small */}
                <polygon points="38,22 60,14 82,22 60,30" fill="#DBEAFE" />
                {/* Outline small */}
                <polyline points="38,22 60,14 82,22 60,30 38,22" stroke="#3B82F6" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
                <line x1="60" y1="30" x2="60" y2="46" stroke="#3B82F6" strokeWidth="1.2" />
                <line x1="38" y1="22" x2="38" y2="38" stroke="#3B82F6" strokeWidth="1.2" />
                <line x1="82" y1="22" x2="82" y2="38" stroke="#3B82F6" strokeWidth="1.2" />
                <polyline points="38,38 60,46 82,38" stroke="#3B82F6" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
              </g>
            </svg>
            <p className="text-sm text-gray-400 animate-pulse">Loading analysis…</p>
          </div>
        )}
        {isError && (
          <ErrorMessage
            label="Failed to load analysis"
            description="Please refresh the page and try again."
          />
        )}
        {data && (
          <div className="flex flex-col gap-6">
            {/* Tab navigation */}
            <div className="flex border-b border-gray-200">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="px-5 py-2.5 text-sm font-medium transition-colors"
                  style={{
                    borderBottom: activeTab === tab.id ? '2px solid #3a7fd5' : '2px solid transparent',
                    color: activeTab === tab.id ? '#1d4ed8' : '#64748b',
                    background: 'transparent',
                    marginBottom: -1,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {activeTab === 'summary' && <SummaryTab analysis={data} />}

            {activeTab === 'visualizer' && data.result?.detailedPlan?.containers && data.result.detailedPlan.containers.length > 0 && (() => {
              const inputTypeById = Object.fromEntries((data.input?.containers ?? []).map((c) => [c.id, c.type]))
              const enriched = data.result.detailedPlan.containers.map((c) => ({
                ...c,
                containerType: inputTypeById[c.containerId],
              }))
              return (
                <ContainerVisualizer
                  containers={enriched}
                  unfittedPackages={data.result.detailedPlan.unfittedPackages ?? []}
                />
              )
            })()}

            {activeTab === 'visualizer' && (!data.result?.detailedPlan?.containers || data.result.detailedPlan.containers.length === 0) && (
              <p className="text-sm text-gray-400">No visualizer data available.</p>
            )}
          </div>
        )}
      </PageBody>
    </Page>
  )
}
