import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { ContainerLoadAnalysis } from '../../../../data/entities'
import { analysisInputSchema, type AnalysisInput } from '../../../../data/validators'
import { createOptimizerClient } from '../../../../lib/mock-optimizer-client'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as any

  const where: Record<string, unknown> = { id: ctx.params.id, deletedAt: null }
  if (auth.tenantId) where.tenantId = auth.tenantId
  if (auth.orgId) where.organizationId = auth.orgId
  const row = (await em.findOne(ContainerLoadAnalysis, where)) as ContainerLoadAnalysis | null
  if (!row) return json({ error: 'Not found' }, 404)

  const parsedInput = analysisInputSchema.safeParse(row.inputJson)
  if (!parsedInput.success) {
    row.status = 'failed'
    row.errorMessage = 'Stored analysis input is invalid'
    await em.persistAndFlush(row)
    return json({ error: 'Stored analysis input is invalid' }, 422)
  }

  row.status = 'running'
  row.errorMessage = null
  await em.persistAndFlush(row)

  try {
    const client = createOptimizerClient()
    const response = await client.runAnalysis(parsedInput.data as AnalysisInput)
    row.status = response.status === 'DONE' ? 'done' : 'failed'
    row.externalJobId = response.jobId
    row.resultJson = response
    await em.persistAndFlush(row)
    return json({
      id: row.id,
      status: row.status,
      externalJobId: row.externalJobId,
      result: row.resultJson,
    })
  } catch (err) {
    row.status = 'failed'
    row.errorMessage = err instanceof Error ? err.message : String(err)
    await em.persistAndFlush(row)
    return json({ error: 'Optimizer call failed', message: row.errorMessage }, 502)
  }
}

const containerLoadTag = 'Container Load Optimizer'

export const openApi: OpenApiRouteDoc = {
  tag: containerLoadTag,
  summary: 'Run a container load analysis',
  methods: {
    POST: {
      summary: 'Execute a container load analysis against the optimizer service',
      tags: [containerLoadTag],
      responses: [
        { status: 200, description: 'Analysis completed' },
        { status: 404, description: 'Analysis not found' },
        { status: 422, description: 'Stored input is invalid' },
        { status: 502, description: 'Optimizer service failure' },
      ],
    },
  },
}
