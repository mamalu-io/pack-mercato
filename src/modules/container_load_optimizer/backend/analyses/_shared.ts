import type { EnumBadgeMap } from '@open-mercato/ui/backend/ValueIcons'

export type AnalysisStatus = 'draft' | 'running' | 'done' | 'failed'

export const STATUS_MAP: EnumBadgeMap = {
  draft:   { label: 'Draft',   className: 'border-gray-200 text-gray-600 bg-gray-50' },
  running: { label: 'Running', className: 'border-blue-200 text-blue-700 bg-blue-50' },
  done:    { label: 'Done',    className: 'border-green-200 text-green-700 bg-green-50' },
  failed:  { label: 'Failed',  className: 'border-red-200 text-red-700 bg-red-50' },
}

export type AnalysisRow = {
  id: string
  name: string
  status: AnalysisStatus
  externalJobId: string | null
  createdAt: string | null
  updatedAt: string | null
}
