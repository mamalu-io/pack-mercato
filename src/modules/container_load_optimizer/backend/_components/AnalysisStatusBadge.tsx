'use client'
import { EnumBadge } from '@open-mercato/ui/backend/ValueIcons'
import { STATUS_MAP } from '../analyses/_shared'

type Props = { value: string }

export function AnalysisStatusBadge({ value }: Props) {
  return <EnumBadge value={value} map={STATUS_MAP} />
}
