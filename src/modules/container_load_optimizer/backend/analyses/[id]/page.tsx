"use client"
import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Page, PageHeader, PageBody } from '@open-mercato/ui/backend/Page'
import { ErrorMessage } from '@open-mercato/ui/backend/detail'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { ContainerVisualizer } from './ContainerVisualizer'
import { AnalysisStatusBadge } from '../../_components/AnalysisStatusBadge'
import { ContainerLoadingAnimation } from '../../_components/LoadingAnimation'
import { type AnalysisStatus } from '../_shared'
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

type AnalysisDetail = {
  id: string
  name: string
  status: AnalysisStatus
  input: { packages: unknown[]; containers: InputContainer[] } | null
  result: { detailedPlan?: DetailedPlan } | null
  externalJobId: string | null
  errorMessage: string | null
  createdAt: string | null
  updatedAt: string | null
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
            {['No.', 'ID', 'Type', 'Packages', 'Volume fill', 'Cost', 'Net margin'].map((h) => (
              <th key={h} className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {containers.map((c, i) => {
            const containerVol = c.width * c.height * c.depth
            const usedVol = c.placedPackages.reduce((sum, p) => sum + p.width * p.height * p.depth, 0)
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
      <div className="flex flex-wrap gap-4">
        <StatCard label="Containers filled" value={filledContainers.length} sub={`of ${submittedContainers.length} submitted`} />
        <StatCard label="Containers submitted" value={submittedContainers.length} />
        <StatCard label="Total net margin" value={`$${totalNetMargin.toLocaleString('pl-PL')}`} />
        <StatCard label="Total container cost" value={`$${totalCost.toLocaleString('pl-PL')}`} />
      </div>

      {filledContainers.length > 0 && (
        <NetMarginChart containers={filledContainers} typeById={typeById} />
      )}

      <FilledContainersTable containers={filledContainers} typeById={typeById} />

      {filledContainers.length === 0 && (
        <p className="text-sm text-gray-400">No containers were filled in this analysis.</p>
      )}
    </div>
  )
}

function RunningState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <ContainerLoadingAnimation />
      <p className="text-sm text-gray-500">Optimization in progress — results will appear automatically.</p>
    </div>
  )
}

export default function AnalysisDetailPage({ params }: { params: { id: string } }) {
  const id = params.id
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = React.useState<Tab>('summary')

  const { data, isLoading, isError } = useQuery<AnalysisDetail>({
    queryKey: ['clo', 'analyses', id],
    queryFn: () =>
      apiCall<AnalysisDetail>(`/api/container_load_optimizer/analyses/${id}`)
        .then((res) => res.result!),
    enabled: !!id,
  })

  // Auto-poll the refresh endpoint while the analysis is running
  React.useEffect(() => {
    if (data?.status !== 'running') return

    const interval = setInterval(async () => {
      try {
        await apiCall('/api/container_load_optimizer/analyses/refresh', { method: 'POST' })
        queryClient.invalidateQueries({ queryKey: ['clo', 'analyses', id] })
      } catch {
        // silent — next tick will retry
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [data?.status, id, queryClient])

  const tabs: { id: Tab; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'visualizer', label: 'Visualizer' },
  ]

  return (
    <Page>
      <PageHeader
        title={data?.name ?? 'Analysis detail'}
        actions={data ? <AnalysisStatusBadge value={data.status} /> : undefined}
      />
      <PageBody>
        {isLoading && <ContainerLoadingAnimation />}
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
            {data.status === 'running' && <RunningState />}

            {data.status !== 'running' && activeTab === 'summary' && (
              <SummaryTab analysis={data} />
            )}

            {data.status !== 'running' && activeTab === 'visualizer' && data.result?.detailedPlan?.containers && data.result.detailedPlan.containers.length > 0 && (() => {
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

            {data.status !== 'running' && activeTab === 'visualizer' && (!data.result?.detailedPlan?.containers || data.result.detailedPlan.containers.length === 0) && (
              <p className="text-sm text-gray-400">No visualizer data available.</p>
            )}
          </div>
        )}
      </PageBody>
    </Page>
  )
}
