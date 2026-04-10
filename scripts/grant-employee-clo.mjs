import { Client } from 'pg'
import { readFileSync } from 'node:fs'

const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8')
const match = envText.match(/^DATABASE_URL=(.+)$/m)
if (!match) throw new Error('DATABASE_URL not found in .env')
const connectionString = match[1].trim()

const FEATURE = 'container_load_optimizer.*'

const client = new Client({ connectionString })
await client.connect()
try {
  const { rows: before } = await client.query(
    `SELECT ra.id, ra.tenant_id, r.name, ra.features_json
       FROM role_acls ra
       JOIN roles r ON r.id = ra.role_id
      WHERE r.name = 'employee'`
  )
  console.log('Before:')
  for (const row of before) console.log(' ', row.id, row.tenant_id, JSON.stringify(row.features_json))

  const res = await client.query(
    `UPDATE role_acls ra
        SET features_json = (
              SELECT jsonb_agg(DISTINCT f)
                FROM jsonb_array_elements_text(
                       COALESCE(ra.features_json, '[]'::jsonb) || $1::jsonb
                     ) f
            ),
            updated_at = now()
       FROM roles r
      WHERE ra.role_id = r.id
        AND r.name = 'employee'
        AND NOT (COALESCE(ra.features_json, '[]'::jsonb) @> $1::jsonb)
      RETURNING ra.id, ra.tenant_id, ra.features_json`,
    [JSON.stringify([FEATURE])]
  )
  console.log(`Updated ${res.rowCount} row(s).`)
  for (const row of res.rows) console.log(' ', row.id, row.tenant_id, JSON.stringify(row.features_json))
} finally {
  await client.end()
}
