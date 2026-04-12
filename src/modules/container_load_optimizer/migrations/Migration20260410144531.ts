import { Migration } from '@mikro-orm/migrations';

export class Migration20260410144531 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "container_load_analyses" ("id" uuid not null default gen_random_uuid(), "tenant_id" uuid null, "organization_id" uuid null, "name" text not null, "status" text not null default 'draft', "input_json" jsonb not null, "result_json" jsonb null, "external_job_id" text null, "error_message" text null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, constraint "container_load_analyses_pkey" primary key ("id"));`);
    this.addSql(`create index "container_load_analyses_tenant_id_index" on "container_load_analyses" ("tenant_id");`);
    this.addSql(`create index "container_load_analyses_organization_id_index" on "container_load_analyses" ("organization_id");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "container_load_analyses" cascade;`);
  }

}
