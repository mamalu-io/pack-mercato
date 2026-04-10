import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { z } from 'zod'
import { ContainerLoadAnalysis } from '../../data/entities'
import { createAnalysisSchema } from '../../data/validators'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.view'] },
  POST: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

const listQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(25),
}).passthrough()

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function serialize(row: ContainerLoadAnalysis) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    externalJobId: row.externalJobId ?? null,
    errorMessage: row.errorMessage ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? null,
    updatedAt: row.updatedAt?.toISOString?.() ?? null,
  }
}

export async function GET(request: Request) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const url = new URL(request.url)
  const parsed = listQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()))
  if (!parsed.success) return json({ error: 'Invalid query' }, 400)
  const { page, pageSize } = parsed.data

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as any

  const where: Record<string, unknown> = { deletedAt: null }
  if (auth.tenantId) where.tenantId = auth.tenantId
  if (auth.orgId) where.organizationId = auth.orgId

  const [rows, total] = await em.findAndCount(ContainerLoadAnalysis, where, {
    orderBy: { createdAt: 'desc' },
    limit: pageSize,
    offset: (page - 1) * pageSize,
  })

  return json({
    items: rows.map(serialize),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  })
}

export async function POST(request: Request) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const parsed = createAnalysisSchema.safeParse(body)
  if (!parsed.success) {
    return json({ error: 'Validation failed', details: parsed.error.flatten() }, 400)
  }

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as any

  const row = em.create(ContainerLoadAnalysis, {
    name: parsed.data.name,
    status: 'draft',
    inputJson: parsed.data.input,
    tenantId: auth.tenantId ?? null,
    organizationId: auth.orgId ?? null,
  })
  await em.persistAndFlush(row)

  return json(serialize(row), 201)
}

const containerLoadTag = 'Container Load Optimizer'

export const openApi: OpenApiRouteDoc = {
  tag: containerLoadTag,
  summary: 'Container load analyses',
  methods: {
    GET: {
      summary: 'List container load analyses',
      tags: [containerLoadTag],
      responses: [{ status: 200, description: 'Paged list of analyses' }],
    },
    POST: {
      summary: 'Create a container load analysis',
      tags: [containerLoadTag],
      responses: [{ status: 201, description: 'Analysis created' }],
    },
  },
}
