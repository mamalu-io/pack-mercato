import type { AnalysisInput } from '../data/validators'

const OPTIMIZER_BASE_URL =
  process.env.OPTIMIZER_BASE_URL ??
  'https://hackaton-container-optimizer-249eea7962bb.herokuapp.com'

export type ExternalJobStatus = 'RUNNING' | 'DONE'

export type ExternalJobResponse = {
  jobId: string
  status: ExternalJobStatus
  detailedPlan: unknown | null
}

export async function packRequest(input: AnalysisInput): Promise<ExternalJobResponse> {
  const response = await fetch(`${OPTIMIZER_BASE_URL}/pack`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) {
    throw new Error(`Optimizer /pack returned ${response.status}: ${await response.text()}`)
  }
  return response.json() as Promise<ExternalJobResponse>
}

export async function pollJob(jobId: string): Promise<ExternalJobResponse> {
  const response = await fetch(`${OPTIMIZER_BASE_URL}/pack/${encodeURIComponent(jobId)}`)
  if (!response.ok) {
    throw new Error(`Optimizer poll returned ${response.status}: ${await response.text()}`)
  }
  return response.json() as Promise<ExternalJobResponse>
}
