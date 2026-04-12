export type ContainerSpec = {
  type: string
  width: number
  height: number
  depth: number
  maxWeight: number
  cost: number
}

export const CONTAINER_SPECS: ContainerSpec[] = [
  { type: 'ISO_20ST', width: 589,  height: 239, depth: 235, maxWeight: 28200, cost: 2200.0 },
  { type: 'ISO_40ST', width: 1203, height: 239, depth: 235, maxWeight: 26680, cost: 3200.0 },
  { type: 'ISO_40HQ', width: 1200, height: 270, depth: 234, maxWeight: 26500, cost: 3800.0 },
  { type: 'ISO_45HQ', width: 1351, height: 270, depth: 235, maxWeight: 27700, cost: 4200.0 },
]

export const CONTAINER_SPEC_BY_TYPE = Object.fromEntries(
  CONTAINER_SPECS.map((c) => [c.type, c]),
) as Record<string, ContainerSpec>
