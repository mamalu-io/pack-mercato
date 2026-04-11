import { z } from 'zod'

export const packageInputSchema = z.object({
  type: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
  depth: z.number().positive(),
  weight: z.number().nonnegative(),
  profitPerUnit: z.number(),
  quantity: z.number().int().positive(),
})

export const containerInputSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
  depth: z.number().positive(),
  maxWeight: z.number().positive(),
  cost: z.number().nonnegative(),
})

export const analysisInputSchema = z.object({
  packages: z.array(packageInputSchema).min(1),
  containers: z.array(containerInputSchema).min(1),
})

export const createAnalysisSchema = z.object({
  name: z.string().min(1).max(255),
  input: analysisInputSchema,
})

export const updateAnalysisSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  input: analysisInputSchema.optional(),
})

export type AnalysisInput = z.infer<typeof analysisInputSchema>
export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>
export type UpdateAnalysisInput = z.infer<typeof updateAnalysisSchema>
