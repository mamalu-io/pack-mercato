"use client"
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Page, PageHeader, PageBody } from '@open-mercato/ui/backend/Page'
import { DataTable } from '@open-mercato/ui/backend/DataTable'
import { Button } from '@open-mercato/ui/primitives/button'
import { RowActions } from '@open-mercato/ui/backend/RowActions'
import { EnumBadge, type EnumBadgeMap } from '@open-mercato/ui/backend/ValueIcons'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { useConfirmDialog } from '@open-mercato/ui/backend/confirm-dialog'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'

type AnalysisRow = {
  id: string
  name: string
  status: 'draft' | 'running' | 'done' | 'failed'
  externalJobId: string | null
  createdAt: string | null
  updatedAt: string | null
}

type AnalysesResponse = {
  items: AnalysisRow[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

const STATUS_MAP: EnumBadgeMap = {
  draft: { label: 'Draft', className: 'border-gray-200 text-gray-600 bg-gray-50' },
  running: { label: 'Running', className: 'border-blue-200 text-blue-700 bg-blue-50' },
  done: { label: 'Done', className: 'border-green-200 text-green-700 bg-green-50' },
  failed: { label: 'Failed', className: 'border-red-200 text-red-700 bg-red-50' },
}

const PAGE_SIZE = 25

export default function ContainerLoadAnalysesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, ConfirmDialogElement } = useConfirmDialog()
  const [page, setPage] = React.useState(1)

  const { data, isLoading } = useQuery<AnalysesResponse>({
    queryKey: ['clo', 'analyses', page],
    queryFn: () =>
      apiCall<AnalysesResponse>(
        `/api/container_load_optimizer/analyses?page=${page}&pageSize=${PAGE_SIZE}`,
      ).then((res) => res.result!),
  })

  const rows = data?.items ?? []

  const columns = React.useMemo<ColumnDef<AnalysisRow>[]>(() => [
    {
      accessorKey: 'name',
      header: 'Name',
      meta: { priority: 1 },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      meta: { priority: 2 },
      cell: ({ getValue }) => (
        <EnumBadge value={getValue() as string} map={STATUS_MAP} />
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      meta: { priority: 3 },
      cell: ({ getValue }) => {
        const val = getValue() as string | null
        return val ? new Date(val).toLocaleString() : '—'
      },
    },
  ], [])

  async function handleDelete(row: AnalysisRow) {
    const confirmed = await confirm({
      title: 'Delete analysis',
      text: `Are you sure you want to delete "${row.name}"? This action cannot be undone.`,
      variant: 'destructive',
    })
    if (!confirmed) return
    try {
      await apiCall(`/api/container_load_optimizer/analyses/${row.id}`, { method: 'DELETE' })
      flash('Analysis deleted', 'success')
      queryClient.invalidateQueries({ queryKey: ['clo', 'analyses'] })
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to delete analysis', 'error')
    }
  }

  const toolbar = (
    <Button asChild>
      <Link href="/backend/analyses/new">New analysis</Link>
    </Button>
  )

  return (
    <Page>
      <PageHeader title="Container load analyses" actions={toolbar} />
      <PageBody>
        <DataTable
          columns={columns}
          data={rows}
          isLoading={isLoading}
          perspective={{ tableId: 'container_load_optimizer.analyses.list' }}
          rowActions={(row) => (
            <RowActions
              items={[
                {
                  id: 'delete',
                  label: 'Delete',
                  destructive: true,
                  onSelect: () => handleDelete(row),
                },
              ]}
            />
          )}
          onRowClick={(row) => router.push(`/backend/container_load_optimizer/analyses/${row.id}`)}
          pagination={{
            page,
            pageSize: PAGE_SIZE,
            total: data?.total ?? 0,
            totalPages: data?.totalPages ?? 0,
            onPageChange: setPage,
          }}
        />
      </PageBody>
      {ConfirmDialogElement}
    </Page>
  )
}
