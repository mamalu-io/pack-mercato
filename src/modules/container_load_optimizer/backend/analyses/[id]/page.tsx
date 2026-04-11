"use client"
import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Page, PageHeader, PageBody } from '@open-mercato/ui/backend/Page'
import { ErrorMessage } from '@open-mercato/ui/backend/detail'
import { EnumBadge, type EnumBadgeMap } from '@open-mercato/ui/backend/ValueIcons'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { ContainerVisualizer } from './ContainerVisualizer'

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

type DetailedPlan = {
  containers: ContainerPlan[]
  totalCost?: number
}

type AnalysisDetail = {
  id: string
  name: string
  status: 'draft' | 'running' | 'done' | 'failed'
  input: unknown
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

export default function AnalysisDetailPage({ params }: { params: { id: string } }) {
  const id = params.id

  const { data, isLoading, isError } = useQuery<AnalysisDetail>({
    queryKey: ['clo', 'analyses', id],
    queryFn: () =>
      apiCall<AnalysisDetail>(
        `/api/container_load_optimizer/analyses/${id}`,
      ).then((res) => res.result!),
    enabled: !!id,
  })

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
            {/* 3D Container Visualizer */}
            {data.result?.detailedPlan?.containers && data.result.detailedPlan.containers.length > 0 && (
              <ContainerVisualizer containers={data.result.detailedPlan.containers} />
            )}

            {/* Meta info */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm">
              <div>
                <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">ID</span>
                <p className="font-mono text-xs mt-0.5 text-gray-700">{data.id}</p>
              </div>
              {data.externalJobId && (
                <div>
                  <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">External job ID</span>
                  <p className="font-mono text-xs mt-0.5 text-gray-700">{data.externalJobId}</p>
                </div>
              )}
              {data.createdAt && (
                <div>
                  <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">Created</span>
                  <p className="text-gray-700 mt-0.5">{new Date(data.createdAt).toLocaleString()}</p>
                </div>
              )}
              {data.updatedAt && (
                <div>
                  <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">Updated</span>
                  <p className="text-gray-700 mt-0.5">{new Date(data.updatedAt).toLocaleString()}</p>
                </div>
              )}
              {data.errorMessage && (
                <div className="col-span-2">
                  <span className="text-red-400 text-xs font-medium uppercase tracking-wide">Error</span>
                  <p className="text-red-600 mt-0.5">{data.errorMessage}</p>
                </div>
              )}
            </div>

            {/* Result JSON */}
            <div>
              <h2 className="text-sm font-semibold text-gray-700 mb-2">Result</h2>
              <textarea
                readOnly
                className="w-full h-96 font-mono text-xs p-3 border border-gray-200 rounded-lg bg-gray-50 resize-y focus:outline-none focus:ring-1 focus:ring-ring"
                value={data.result != null ? JSON.stringify(data.result, null, 2) : '(no result yet)'}
              />
            </div>
          </div>
        )}
      </PageBody>
    </Page>
  )
}
