import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { EntityManager } from '@mikro-orm/core'
import { ContainerLoadAnalysis } from '../../../data/entities'
import { pollJob } from '../../../lib/optimizer-client'
import { json, buildTenantWhere, CONTAINER_LOAD_TAG } from '../../_utils/helpers'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

export async function POST(_req: Request) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as EntityManager

  const where = buildTenantWhere(auth, { status: { $ne: 'done' }, externalJobId: { $ne: null } })

  const pending = await em.find(ContainerLoadAnalysis, where) as ContainerLoadAnalysis[]

  const results = await Promise.allSettled(
    pending.map(async (row) => {
      const polled = await pollJob(row.externalJobId!)
      row.resultJson = polled
      if (polled.status === 'DONE') {
        row.status = 'done'
      }
      await em.persistAndFlush(row)
      return { id: row.id, status: row.status }
    }),
  )

  const updated = results
    .filter((r): r is PromiseFulfilledResult<{ id: string; status: string }> => r.status === 'fulfilled')
    .map((r) => r.value)

  const failed = results
    .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    .map((r) => r.reason?.message ?? String(r.reason))

  return json({ updated, failed })
}

export const openApi: OpenApiRouteDoc = {
  tag: CONTAINER_LOAD_TAG,
  summary: 'Refresh pending analyses',
  methods: {
    POST: {
      summary: 'Poll external service for all non-done analyses and update results',
      tags: [CONTAINER_LOAD_TAG],
      responses: [{ status: 200, description: 'Refresh summary' }],
    },
  },
}
