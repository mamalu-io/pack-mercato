export const PALETTE = [
  '#3a7fd5', '#e05252', '#4caf78', '#f5a623', '#9b59b6',
  '#1abc9c', '#e67e22', '#e91e63', '#00bcd4', '#8bc34a',
]

export type PayloadDimensions = {
  width: number
  height: number
  depth: number
  color: string
}

export const CLO_INBOUND_PAYLOAD_DIMENSIONS: Record<string, PayloadDimensions> = {
  EURO_PALLET:     { width: 120, height: 100, depth: 140, color: '#3a7fd5' },
  HALF_PALLET:     { width: 80,  height: 60,  depth: 120, color: '#4caf78' },
  WOODEN_CRATE_SM: { width: 60,  height: 60,  depth: 60,  color: '#f5a623' },
  WOODEN_CRATE_LG: { width: 100, height: 80,  depth: 100, color: '#9b59b6' },
  INDUSTRIAL_DRUM: { width: 60,  height: 90,  depth: 60,  color: '#e05252' },
}

/**
 * Returns the colour for a given package type.
 * Known types use the fixed colour from CLO_INBOUND_PAYLOAD_DIMENSIONS.
 * Unknown types fall back to the shared PALETTE, assigned by insertion order
 * into the provided `typeIndex` map (pass the same map instance across all calls
 * to keep colours consistent within a render session).
 */
export function getPackageTypeColor(type: string, typeIndex: Map<string, number>): string {
  const known = CLO_INBOUND_PAYLOAD_DIMENSIONS[type]
  if (known) return known.color

  if (!typeIndex.has(type)) {
    typeIndex.set(type, typeIndex.size)
  }
  return PALETTE[typeIndex.get(type)! % PALETTE.length]
}
