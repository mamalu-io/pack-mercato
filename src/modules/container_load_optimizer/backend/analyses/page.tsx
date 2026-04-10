"use client"
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Page, PageBody } from '@open-mercato/ui/backend/Page'
import { DataTable } from '@open-mercato/ui/backend/DataTable'
import { Button } from '@open-mercato/ui/primitives/button'
import { RowActions } from '@open-mercato/ui/backend/RowActions'
import { EnumBadge, useSeverityPreset } from '@open-mercato/ui/backend/ValueIcons'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { useConfirmDialog } from '@open-mercato/ui/backend/confirm-dialog'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'

type AnalysisRow = {
  id: string
  name: string
  status: 'draft' | 'running' | 'done' | 'failed'
  externalJobId: string | null
  errorMessage: string | null
  createdAt: string | null
  updatedAt: string | null
}

type ListResponse = {
  items: AnalysisRow[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

const STATUS_LABELS: Record<AnalysisRow['status'], string> = {
  draft: 'Draft',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
}

export default function ContainerLoadAnalysesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, ConfirmDialogElement } = useConfirmDialog()
  const severityPreset = useSeverityPreset()
  const [page, setPage] = React.useState(1)
  const pageSize = 25

  const statusBadgeMap = React.useMemo(() => ({
    draft: { ...severityPreset.low, label: STATUS_LABELS.draft },
    running: { ...severityPreset.normal, label: STATUS_LABELS.running },
    done: { ...severityPreset.high, label: STATUS_LABELS.done },
    failed: { ...severityPreset.critical, label: STATUS_LABELS.failed },
  }), [severityPreset])

  const { data, isLoading, error } = useQuery<ListResponse>({
    queryKey: ['container-load-analyses', page],
    queryFn: async () => {
      const result = await apiCall<ListResponse>(
        `/api/container_load_optimizer/analyses?page=${page}&pageSize=${pageSize}`,
      )
      if (!result.ok || !result.result) {
        throw new Error(result.error || 'Failed to load analyses')
      }
      return result.result
    },
  })

  const columns = React.useMemo<ColumnDef<AnalysisRow>[]>(() => [
    { accessorKey: 'name', header: 'Name', meta: { priority: 1 } },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <EnumBadge value={String(getValue() ?? '')} map={statusBadgeMap} />
      ),
      meta: { priority: 2 },
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return v ? new Date(v).toLocaleString() : '—'
      },
      meta: { priority: 3 },
    },
  ], [statusBadgeMap])

  if (error) {
    return (
      <Page>
        <PageBody>
          <div className="text-sm text-destructive">
            {(error as Error).message || 'Failed to load analyses'}
          </div>
        </PageBody>
      </Page>
    )
  }

  return (
    <Page>
      <PageBody>
        <DataTable
          title="Container load analyses"
          actions={(
            <Button asChild>
              <Link href="/backend/analyses/new">New analysis</Link>
            </Button>
          )}
          columns={columns}
          data={data?.items ?? []}
          isLoading={isLoading}
          onRowClick={(row) => router.push(`/backend/analyses/${row.id}`)}
          rowActions={(row) => (
            <RowActions
              items={[
                { label: 'Open', href: `/backend/analyses/${row.id}` },
                {
                  label: 'Delete',
                  destructive: true,
                  onSelect: async () => {
                    const confirmed = await confirm({
                      title: 'Delete this analysis?',
                      variant: 'destructive',
                    })
                    if (!confirmed) return
                    const result = await apiCall(
                      `/api/container_load_optimizer/analyses/${row.id}`,
                      { method: 'DELETE' },
                    )
                    if (result.ok) {
                      flash('Analysis deleted', 'success')
                      queryClient.invalidateQueries({ queryKey: ['container-load-analyses'] })
                    } else {
                      flash(result.error || 'Delete failed', 'error')
                    }
                  },
                },
              ]}
            />
          )}
          pagination={{
            page,
            pageSize,
            total: data?.total ?? 0,
            totalPages: data?.totalPages ?? 0,
            onPageChange: setPage,
          }}
        />
        {ConfirmDialogElement}
      </PageBody>
    </Page>
  )
}
