import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { ContainerLoadAnalysis } from '../../../data/entities'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.view'] },
  DELETE: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

async function loadOwned(id: string) {
  const auth = await getAuthFromCookies()
  if (!auth) return { error: json({ error: 'Unauthorized' }, 401) } as const
  const { resolve } = await createRequestContainer()
  const em = resolve('em') as any
  const where: Record<string, unknown> = { id, deletedAt: null }
  if (auth.tenantId) where.tenantId = auth.tenantId
  if (auth.orgId) where.organizationId = auth.orgId
  const row = (await em.findOne(ContainerLoadAnalysis, where)) as ContainerLoadAnalysis | null
  if (!row) return { error: json({ error: 'Not found' }, 404) } as const
  return { em, row } as const
}

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const result = await loadOwned(ctx.params.id)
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
  const result = await loadOwned(ctx.params.id)
  if ('error' in result) return result.error
  const { em, row } = result
  row.deletedAt = new Date()
  await em.persistAndFlush(row)
  return json({ ok: true })
}

const containerLoadTag = 'Container Load Optimizer'

export const openApi: OpenApiRouteDoc = {
  tag: containerLoadTag,
  summary: 'Container load analysis detail',
  methods: {
    GET: {
      summary: 'Get a container load analysis by id',
      tags: [containerLoadTag],
      responses: [{ status: 200, description: 'Analysis detail' }],
    },
    DELETE: {
      summary: 'Soft-delete a container load analysis',
      tags: [containerLoadTag],
      responses: [{ status: 200, description: 'Deleted' }],
    },
  },
}
