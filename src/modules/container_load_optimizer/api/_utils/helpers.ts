import type { EntityManager } from '@mikro-orm/core'
import { ContainerLoadAnalysis } from '../../data/entities'

export const CONTAINER_LOAD_TAG = 'Container Load Optimizer'

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

export function serializeRow(row: ContainerLoadAnalysis) {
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

export type RouteAuth = {
  tenantId?: string | null
  orgId?: string | null
}

export function buildTenantWhere(
  auth: RouteAuth,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  const where: Record<string, unknown> = { deletedAt: null, ...extra }
  if (auth.tenantId) where.tenantId = auth.tenantId
  if (auth.orgId) where.organizationId = auth.orgId
  return where
}

export async function loadOwnedAnalysis(
  id: string,
  auth: RouteAuth,
  em: EntityManager,
): Promise<{ error: Response } | { row: ContainerLoadAnalysis }> {
  const where = buildTenantWhere(auth, { id })
  const row = await em.findOne(ContainerLoadAnalysis, where)
  if (!row) return { error: json({ error: 'Not found' }, 404) }
  return { row }
}
