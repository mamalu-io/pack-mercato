import type { AnalysisInput } from '../data/validators'

export type OptimizerResult = {
  jobId: string
  status: 'DONE' | 'FAILED'
  detailedPlan: unknown
}

export interface OptimizerClient {
  runAnalysis(input: AnalysisInput): Promise<OptimizerResult>
}

const MOCK_RESPONSE: OptimizerResult = {
  jobId: '537c11c9-8cee-46db-abec-f1310b151720',
  status: 'DONE',
  detailedPlan: {
    jobId: '537c11c9-8cee-46db-abec-f1310b151720',
    totalCost: 3800.0,
    containers: [
      {
        containerId: 'ISO_40HQ',
        width: 1200.0,
        height: 234.0,
        depth: 270.0,
        placedPackages: [
          {
            "type": "EURO_PALLET",
            "x": 0.0,
            "y": 0.0,
            "z": 0.0,
            "width": 120.0,
            "height": 140.0,
            "depth": 100.0,
            "profitPerUnit": 270.0
          },
        ],
        cost: 3800.0,
        packagesProfitMargin: 6495.0,
        totalProfitMargin: 2695.0,
      },
    ],
  },
}

export class MockOptimizerClient implements OptimizerClient {
  async runAnalysis(_input: AnalysisInput): Promise<OptimizerResult> {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    return MOCK_RESPONSE
  }
}

export function createOptimizerClient(): OptimizerClient {
  return new MockOptimizerClient()
}
