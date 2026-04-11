import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { EntityManager } from '@mikro-orm/core'
import { json, loadOwnedAnalysis, CONTAINER_LOAD_TAG } from '../../_utils/helpers'

export const metadata = {
  GET:    { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.view'] },
  DELETE: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as EntityManager

  const result = await loadOwnedAnalysis(ctx.params.id, auth, em)
  if ('error' in result) return result.error

  const { row } = result
  return json({
    id: row.id,
    name: row.name,
    status: row.status,
    input: row.inputJson,
    result: row.resultJson ?? null,
    externalJobId: row.externalJobId ?? null,
    errorMessage: row.errorMessage ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? null,
    updatedAt: row.updatedAt?.toISOString?.() ?? null,
  })
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as EntityManager

  const result = await loadOwnedAnalysis(ctx.params.id, auth, em)
  if ('error' in result) return result.error

  // Soft delete — preserves the record for audit purposes
  result.row.deletedAt = new Date()
  await em.persistAndFlush(result.row)

  return json({ ok: true })
}

export const openApi: OpenApiRouteDoc = {
  tag: CONTAINER_LOAD_TAG,
  summary: 'Container load analysis detail',
  methods: {
    GET: {
      summary: 'Get a container load analysis by id',
      tags: [CONTAINER_LOAD_TAG],
      responses: [{ status: 200, description: 'Analysis detail' }],
    },
    DELETE: {
      summary: 'Soft-delete a container load analysis',
      tags: [CONTAINER_LOAD_TAG],
      responses: [{ status: 200, description: 'Deleted' }],
    },
  },
}
