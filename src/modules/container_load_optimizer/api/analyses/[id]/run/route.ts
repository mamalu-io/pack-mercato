import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { EntityManager } from '@mikro-orm/core'
import { analysisInputSchema, type AnalysisInput } from '../../../../data/validators'
import { packRequest } from '../../../../lib/optimizer-client'
import { json, loadOwnedAnalysis, CONTAINER_LOAD_TAG } from '../../../_utils/helpers'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['container_load_optimizer.analyses.manage'] },
}

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const auth = await getAuthFromCookies()
  if (!auth) return json({ error: 'Unauthorized' }, 401)

  const { resolve } = await createRequestContainer()
  const em = resolve('em') as EntityManager

  const result = await loadOwnedAnalysis(ctx.params.id, auth, em)
  if ('error' in result) return result.error
  const { row } = result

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
    row.externalJobId = initial.jobId
    row.resultJson = initial
    await em.persistAndFlush(row)

    return json({ id: row.id, status: row.status, externalJobId: row.externalJobId })
  } catch (err) {
    row.status = 'failed'
    row.errorMessage = err instanceof Error ? err.message : String(err)
    await em.persistAndFlush(row)
    return json({ error: 'Optimizer call failed', message: row.errorMessage }, 502)
  }
}

export const openApi: OpenApiRouteDoc = {
  tag: CONTAINER_LOAD_TAG,
  summary: 'Run a container load analysis',
  methods: {
    POST: {
      summary: 'Submit a container load analysis to the optimizer service',
      tags: [CONTAINER_LOAD_TAG],
      responses: [
        { status: 200, description: 'Analysis submitted, status is running' },
        { status: 404, description: 'Analysis not found' },
        { status: 422, description: 'Stored input is invalid' },
        { status: 502, description: 'Optimizer service failure' },
      ],
    },
  },
}
