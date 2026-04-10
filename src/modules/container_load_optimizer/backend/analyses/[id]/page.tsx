"use client"
import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Page, PageBody, PageHeader } from '@open-mercato/ui/backend/Page'
import { Button } from '@open-mercato/ui/primitives/button'
import { Label } from '@open-mercato/ui/primitives/label'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'

type AnalysisDetail = {
  id: string
  name: string
  status: 'draft' | 'running' | 'done' | 'failed'
  input: unknown
  result: unknown | null
  externalJobId: string | null
  errorMessage: string | null
  createdAt: string | null
  updatedAt: string | null
}

export default function ContainerLoadAnalysisDetailPage() {
  const params = useParams<{ id?: string; slug?: string[] }>()
  let id: string | undefined
  if (params?.slug && Array.isArray(params.slug)) {
    const idx = params.slug.indexOf('analyses')
    id = idx >= 0 ? params.slug[idx + 1] : params.slug[params.slug.length - 1]
  } else if (params?.id) {
    id = Array.isArray(params.id) ? params.id[0] : params.id
  }
  const queryClient = useQueryClient()
  const [rerunning, setRerunning] = React.useState(false)

  const { data, isLoading, error, refetch } = useQuery<AnalysisDetail>({
    queryKey: ['container-load-analysis', id],
    enabled: !!id,
    queryFn: async () => {
      const result = await apiCall<AnalysisDetail>(`/api/container_load_optimizer/analyses/${id}`)
      if (!result.ok || !result.result) throw new Error(result.error || 'Failed to load')
      return result.result
    },
  })

  const handleRerun = async () => {
    if (!id) return
    setRerunning(true)
    const response = await apiCall(`/api/container_load_optimizer/analyses/${id}/run`, {
      method: 'POST',
    })
    setRerunning(false)
    if (!response.ok) {
      flash(response.error || 'Optimizer run failed', 'error')
    } else {
      flash('Analysis completed', 'success')
    }
    queryClient.invalidateQueries({ queryKey: ['container-load-analysis', id] })
    refetch()
  }

  if (isLoading) {
    return (
      <Page>
        <PageBody>
          <div className="text-sm text-muted-foreground">Loading…</div>
        </PageBody>
      </Page>
    )
  }

  console.log(error, data);

  if (error || !data) {
    return (
      <Page>
        <PageBody>
          <div className="text-sm text-destructive">
            {(error as Error)?.message || 'Analysis not found'}
          </div>
          <div className="mt-3">
            <Button variant="outline" asChild>
              <Link href="/backend/analyses">Back to list</Link>
            </Button>
          </div>
        </PageBody>
      </Page>
    )
  }

  const isRunning = data.status === 'running' || rerunning
  const inputJson = JSON.stringify(data.input, null, 2)
  const resultJson = data.result ? JSON.stringify(data.result, null, 2) : ''

  return (
    <Page>
      <PageHeader
        title={data.name}
        description={`Status: ${data.status}${data.externalJobId ? ` · Job ${data.externalJobId}` : ''}`}
        actions={(
          <div className="flex gap-2">
            <Button onClick={handleRerun} disabled={isRunning}>
              {isRunning ? 'Running…' : 'Re-run analysis'}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/backend/analyses">Back to list</Link>
            </Button>
          </div>
        )}
      />
      <PageBody>
        {isRunning && (
          <div className="mb-4 flex items-center gap-3 rounded-md border p-3 text-sm">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted border-t-primary" />
            Waiting for the optimizer service…
          </div>
        )}

        {data.errorMessage && (
          <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {data.errorMessage}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Input payload</Label>
            <textarea
              readOnly
              value={inputJson}
              className="w-full h-[520px] rounded-md border bg-muted/30 p-3 font-mono text-xs"
            />
          </div>
          <div className="space-y-2">
            <Label>Optimizer result</Label>
            <textarea
              readOnly
              value={resultJson || '(no result yet)'}
              className="w-full h-[520px] rounded-md border bg-muted/30 p-3 font-mono text-xs"
            />
          </div>
        </div>

        <div className="mt-4 text-xs text-muted-foreground">
          Created: {data.createdAt ? new Date(data.createdAt).toLocaleString() : '—'}
          {' · '}
          Updated: {data.updatedAt ? new Date(data.updatedAt).toLocaleString() : '—'}
        </div>
      </PageBody>
    </Page>
  )
}
