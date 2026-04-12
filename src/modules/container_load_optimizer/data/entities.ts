import { Entity, PrimaryKey, Property, Index } from '@mikro-orm/core'

export type ContainerLoadAnalysisStatus = 'draft' | 'running' | 'done' | 'failed'

@Entity({ tableName: 'container_load_analyses' })
export class ContainerLoadAnalysis {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Index()
  @Property({ name: 'tenant_id', type: 'uuid', nullable: true })
  tenantId?: string | null

  @Index()
  @Property({ name: 'organization_id', type: 'uuid', nullable: true })
  organizationId?: string | null

  @Property({ type: 'text' })
  name!: string

  @Property({ type: 'text', default: 'draft' })
  status: ContainerLoadAnalysisStatus = 'draft'

  @Property({ name: 'input_json', type: 'json' })
  inputJson!: unknown

  @Property({ name: 'result_json', type: 'json', nullable: true })
  resultJson?: unknown | null

  @Property({ name: 'external_job_id', type: 'text', nullable: true })
  externalJobId?: string | null

  @Property({ name: 'error_message', type: 'text', nullable: true })
  errorMessage?: string | null

  @Property({ name: 'created_at', type: Date, onCreate: () => new Date() })
  createdAt: Date = new Date()

  @Property({ name: 'updated_at', type: Date, onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @Property({ name: 'deleted_at', type: Date, nullable: true })
  deletedAt?: Date | null
}
