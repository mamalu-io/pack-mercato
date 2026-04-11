import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { ContainerLoadAnalysis } from '../../../../data/entities'
import { analysisInputSchema, type AnalysisInput } from '../../../../data/validators'
import { packRequest, pollJob } from '../../../../lib/optimizer-client'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

const POLL_INTERVAL_MS = 2000
const MAX_POLL_ATTEMPTS = 30

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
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
    const initial = await packRequest(parsedInput.data as AnalysisInput)

    await sleep(1500);

    row.externalJobId = initial.jobId
    row.resultJson = initial
    await em.persistAndFlush(row)

    let current = initial
    let attempts = 0

    while (current.status === 'RUNNING' && attempts < MAX_POLL_ATTEMPTS) {
      await sleep(POLL_INTERVAL_MS)
      current = await pollJob(initial.jobId)
      row.resultJson = current
      await em.persistAndFlush(row)
      attempts++
    }

    if (current.status === 'DONE') {
      row.status = 'done'
    } else {
      row.status = 'failed'
      row.errorMessage = 'Analysis did not complete within timeout'
    }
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
