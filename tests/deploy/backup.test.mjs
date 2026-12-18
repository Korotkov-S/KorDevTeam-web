import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync, realpathSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createHash } from 'node:crypto';

const preMigrationTableCounts = { 'drizzle.__drizzle_migrations': '1', 'public.admin_users': '2', 'public.content_entries': '5', 'public.content_relations': '3', 'public.content_revisions': '8', 'public.mcp_tokens': '0', 'public.media_assets': '4', 'public.redirects': '2', 'public.site_settings': '1' };
const postMigrationTableCounts = {
  ...preMigrationTableCounts,
  'drizzle.__drizzle_migrations': '29',
  'public.traffic_daily': '0',
  'public.content_view_totals': '0',
  'public.content_view_sessions': '0',
  'public.content_view_receipts': '0',
  'public.content_view_rate_limits': '0',
  'public.leads': '0',
  'public.lead_attachments': '0',
  'public.lead_delivery_jobs': '0',
  'public.lead_rate_limits': '0',
  'public.admin_sessions': '0',
  'public.admin_auth_limits': '0',
  'public.admin_password_reset_requests': '0',
  'public.content_media_refs': '0',
  'public.content_release_items': '0',
  'public.content_release_runs': '0',
  'public.seo_changes': '0',
  'public.seo_change_evaluations': '0',
  'public.seo_recommendation_history': '0',
  'public.seo_recommendation_executions': '0',
  'public.seo_competitor_reports': '0',
  'public.seo_collection_runs': '0',
  'public.seo_daily_metrics': '0',
  'public.seo_index_observations': '0',
  'public.seo_queries': '0',
  'public.seo_rank_checks': '0',
  'public.seo_rank_runs': '0',
  'public.seo_rank_jobs': '0',
  'public.seo_rank_submissions': '0',
  'public.seo_recommendations': '0',
  'public.seo_regions': '9',
  'public.seo_sources': '3',
  'public.seo_traffic_metrics': '0',
  'public.geo_topics': '0',
  'public.geo_entities': '0',
  'public.geo_prompts': '0',
  'public.geo_runs': '0',
  'public.geo_coverage_cycles': '0',
  'public.geo_collection_jobs': '0',
  'public.geo_collection_leases': '0',
  'public.geo_collection_attempts': '0',
  'public.geo_observations': '0',
  'public.geo_observation_mentions': '0',
  'public.geo_citations': '0',
  'public.geo_fanout_queries': '0',
  'public.geo_referral_daily_metrics': '0',
  'public.geo_crawler_checks': '0',
  'public.geo_experiments': '0',
  'public.geo_experiment_prompts': '0',
  'public.ad_research_sources': '0',
  'public.ad_market_signals': '0',
  'public.ad_hypotheses': '0',
  'public.ad_experiments': '0',
  'public.ad_experiment_variants': '0',
  'public.ad_metric_snapshots': '0',
  'public.ad_lead_attributions': '0',
  'public.ad_experiment_events': '0',
  'public.ad_learnings': '0',
  'public.ad_command_receipts': '0',
  'public.ad_vk_oauth_states': '0',
  'public.ad_vk_sync_runs': '0',
  'public.ad_vk_accounts': '0',
  'public.ad_vk_campaigns': '0',
  'public.ad_vk_ad_groups': '0',
  'public.ad_vk_ads': '0',
  'public.ad_vk_creative_versions': '0',
  'public.ad_vk_daily_metrics': '0',
  'public.ad_vk_experiment_links': '0',
};
const preMigrationHistory = [
  { hash: createHash('sha256').update(readFileSync('drizzle/0000_content_foundation.sql')).digest('hex'), created_at: '1789122602054' },
];
const migrationHistory = [
  ...preMigrationHistory,
  { hash: createHash('sha256').update(readFileSync('drizzle/0001_lead_intake.sql')).digest('hex'), created_at: '1789370977706' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0002_lead_delivery_resilience.sql')).digest('hex'), created_at: '1789387439441' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0003_admin_media.sql')).digest('hex'), created_at: '1789631643667' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0004_mcp_tokens.sql')).digest('hex'), created_at: '1790326122473' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0005_seo_monitoring.sql')).digest('hex'), created_at: '1790333729506' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0006_content_release.sql')).digest('hex'), created_at: '1790350786115' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0007_yandex_control_ranks.sql')).digest('hex'), created_at: '1790441434598' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0008_seo_semantic_core.sql')).digest('hex'), created_at: '1790453494948' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0009_yandex_metrika.sql')).digest('hex'), created_at: '1790482078740' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0010_yandex_metrika_source.sql')).digest('hex'), created_at: '1790484327389' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0011_geo_ai_visibility.sql')).digest('hex'), created_at: '1790493945985' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0012_geo_run_prompt_sets.sql')).digest('hex'), created_at: '1790499950906' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0013_advertising_knowledge.sql')).digest('hex'), created_at: '1790573403259' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0014_vk_ads_readonly_sync.sql')).digest('hex'), created_at: '1790608600969' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0015_admin_password_reset.sql')).digest('hex'), created_at: '1790673808500' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0016_yandex_ctr_over_100.sql')).digest('hex'), created_at: '1791012016606' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0017_seo_rank_queue.sql')).digest('hex'), created_at: '1791196018427' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0018_geo_coverage_queue.sql')).digest('hex'), created_at: '1791196847588' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0019_seo_index_observations.sql')).digest('hex'), created_at: '1791444600000' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0020_seo_change_evaluations.sql')).digest('hex'), created_at: '1791448200000' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0021_seo_recommendation_history.sql')).digest('hex'), created_at: '1791451800000' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0022_geo_experiment_cohorts.sql')).digest('hex'), created_at: '1791455400000' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0023_content_telegram_identity.sql')).digest('hex'), created_at: '1791459000000' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0024_seo_recommendation_executions.sql')).digest('hex'), created_at: '1791538444216' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0025_content_views.sql')).digest('hex'), created_at: '1792602914145' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0026_seo_competitor_matrix.sql')).digest('hex'), created_at: '1794221760232' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0027_seo_competitor_ai_analysis.sql')).digest('hex'), created_at: '1794222573178' },
  { hash: createHash('sha256').update(readFileSync('drizzle/0028_traffic_daily.sql')).digest('hex'), created_at: '1797577961251' },
];
const tableCounts = postMigrationTableCounts;
function inventoryQuery(sql, tables = tableCounts) {
  if (sql.includes('pg_catalog.pg_class')) return { rows: Object.keys(tables).map(name => ({ schema: name.split('.')[0], name: name.split('.')[1] })) };
  if (sql.includes('GROUP BY status')) return { rows: [{ status: 'draft', count: '3' }, { status: 'published', count: '2' }] };
  const match = /SELECT count\(\*\)::text AS count FROM "([^"]+)"\."([^"]+)"/.exec(sql);
  if (match) return { rows: [{ count: tables[`${match[1]}.${match[2]}`] }] };
}

test('backup holds a snapshot through dump, encrypts manifest and uploads only encrypted files privately', async t => {
  const { backupDatabase } = await import('../../scripts/postgres-backup.mjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'backup-fixture-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const events = [], uploads = [];
  const client = { async query(sql) {
    events.push(sql);
    if (inventoryQuery(sql)) return inventoryQuery(sql);
    if (sql.includes('pg_export_snapshot')) return { rows: [{ snapshot: '0001-0002-1' }] };
    if (sql.includes('GROUP BY')) return { rows: [{ kind: 'article', count: '2' }] };
    return { rows: [] };
  }};
  const run = async (command, args, options = {}) => {
    events.push(command);
    if (command === 'pg_dump') {
      assert.ok(args.includes('--snapshot=0001-0002-1'));
      writeFileSync(args[args.indexOf('--file') + 1], 'PGDMP fixture');
    } else if (command === 'tar') {
      const manifest = JSON.parse(readFileSync(path.join(options.cwd, 'manifest.json')));
      assert.deepEqual(manifest.publishedCounts, { article: 2 });
      assert.deepEqual(manifest.inventory.tables, tableCounts);
      assert.deepEqual(manifest.inventory.contentStatuses, { draft: '3', published: '2' });
      assert.match(manifest.dumpSha256, /^[a-f0-9]{64}$/);
      writeFileSync(args[1], 'archive fixture');
    } else if (command === 'age') writeFileSync(args[args.indexOf('-o')+1], 'encrypted fixture');
    else if (command === 'aws') {
      assert.ok(args.includes('private')); uploads.push(args.find(a => a.startsWith('s3://')));
      assert.ok(args.some(a => a.endsWith('.age') || a.endsWith('.age.sha256')));
    } else throw Error('Unexpected external command');
    return '';
  };
  await backupDatabase({ directory: dir, recipient: 'age1fixture', s3Uri: 's3://private/private/backups', endpoint: 'https://s3.twcstorage.ru', databaseUrl: 'postgresql://u:secret@db/team', reason: 'daily' }, client, run);
  assert.ok(events.indexOf('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY') < events.indexOf('pg_dump'));
  assert.ok(events.indexOf('COMMIT') > events.indexOf('pg_dump'));
  assert.equal(uploads.length, 2);
});

test('pre-release backup accepts the current pre-migration schema before a new migration is applied', async t => {
  const { backupDatabase } = await import('../../scripts/postgres-backup.mjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'backup-pre-migration-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let archivedManifest;
  const client = { async query(sql) {
    const inventory = inventoryQuery(sql, preMigrationTableCounts);
    if (inventory) return inventory;
    if (sql.includes('pg_export_snapshot')) return { rows: [{ snapshot: '0001-0002-2' }] };
    if (sql.includes('GROUP BY kind')) return { rows: [{ kind: 'article', count: '2' }] };
    if (sql.includes('SELECT hash, created_at')) return { rows: preMigrationHistory };
    return { rows: [] };
  } };
  const run = async (command, args, options = {}) => {
    if (command === 'pg_dump') writeFileSync(args[args.indexOf('--file') + 1], 'PGDMP fixture');
    else if (command === 'tar') {
      archivedManifest = JSON.parse(readFileSync(path.join(options.cwd, 'manifest.json')));
      writeFileSync(args[1], 'archive fixture');
    } else if (command === 'age') writeFileSync(args[args.indexOf('-o') + 1], 'encrypted fixture');
    else if (command !== 'aws') throw Error(`Unexpected external command: ${command}`);
    return '';
  };

  await backupDatabase({ directory: dir, recipient: 'age1fixture', s3Uri: 's3://private/private/backups', endpoint: 'https://s3.twcstorage.ru', databaseUrl: 'postgresql://u:secret@db/team', reason: 'pre-release' }, client, run);

  assert.deepEqual(archivedManifest.migrations, preMigrationHistory);
  assert.deepEqual(archivedManifest.inventory.tables, preMigrationTableCounts);
});

test('database inventory counts all actual tables and fails when a required table is missing', async () => {
  const { databaseInventory } = await import('../../scripts/postgres-backup.mjs');
  const client = { query: async sql => inventoryQuery(sql) };
  assert.deepEqual(await databaseInventory(client), { tables: tableCounts, contentStatuses: { draft: '3', published: '2' } });
  for (const missing of [
    'seo_daily_metrics', 'content_release_items', 'content_release_runs', 'geo_runs', 'ad_hypotheses',
    'ad_vk_oauth_states', 'ad_vk_sync_runs', 'ad_vk_accounts', 'ad_vk_campaigns', 'ad_vk_ad_groups',
    'ad_vk_ads', 'ad_vk_creative_versions', 'ad_vk_daily_metrics', 'ad_vk_experiment_links',
    'admin_password_reset_requests',
    'seo_recommendation_executions',
    'seo_competitor_reports',
  ]) {
    await assert.rejects(databaseInventory({ query: async sql => {
      const result = inventoryQuery(sql);
      if (sql.includes('pg_catalog.pg_class')) result.rows = result.rows.filter(row => row.name !== missing);
      return result;
    }}), /required|inventory/i);
  }
});
test('restore rejects a bad archive checksum before decrypt or database mutation', async t => {
  const { restoreDatabase } = await import('../../scripts/postgres-backup.mjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'restore-fixture-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const commands = [];
  const run = async (command, args) => {
    commands.push(command);
    const target = args[args.indexOf('cp')+2];
    writeFileSync(target, target.endsWith('.sha256') ? `${'0'.repeat(64)}  backup.tar.age\n` : 'corrupt');
  };
  await assert.rejects(restoreDatabase({ directory: dir, objectKey: 'private/backups/backup.tar.age', s3Uri: 's3://private/private/backups', endpoint: 'https://s3.twcstorage.ru', identity: '/fixture/key', targetUrl: 'postgresql://u:p@localhost/team_restore' }, run), /checksum/i);
  assert.deepEqual(commands, ['aws', 'aws']);
});

test('restore accepts only an explicit different non-production database and rejects libpq overrides', async () => {
  const { validateRestoreTarget } = await import('../../scripts/postgres-backup.mjs');
  const production = 'postgresql://user:secret@production/team';
  assert.equal(validateRestoreTarget('postgresql://user:secret@localhost/team_restore', production, 'non-production'), 'team_restore');
  for (const target of [production, 'postgresql://user:secret@elsewhere/team', 'postgresql://user:secret@localhost/team_restore?dbname=team', 'postgresql://user:secret@localhost/team_restore?service=production']) {
    assert.throws(() => validateRestoreTarget(target, production, 'non-production'));
  }
  assert.throws(() => validateRestoreTarget('postgresql://u:p@localhost/team_restore', production, 'yes'));
});
test('restore verifies dump, existing migration history, schema and published counts around migrations', async t => {
  const { restoreDatabase } = await import('../../scripts/postgres-backup.mjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'restore-success-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dump = 'PGDMP valid fixture', encrypted = 'encrypted fixture';
  const digest = value => createHash('sha256').update(value).digest('hex');
  const events = [];
  const manifest = { version: 2, createdAt: '2026-09-13T00:00:00.000Z', reason: 'daily', dumpSha256: digest(dump), publishedCounts: { article: 2 }, migrations: preMigrationHistory, inventory: { tables: preMigrationTableCounts, contentStatuses: { draft: '3', published: '2' } } };
  const run = async (command, args) => {
    events.push(command);
    if (command === 'aws') {
      const target = args[args.indexOf('cp')+2];
      writeFileSync(target, target.endsWith('.sha256') ? `${digest(encrypted)}  backup.tar.age\n` : encrypted);
    } else if (command === 'age') writeFileSync(args[args.indexOf('-o')+1], 'tar fixture');
    else if (command === 'tar' && args[0] === '-tf') return 'backup.dump\nmanifest.json\n';
    else if (command === 'tar') {
      writeFileSync(`${dir}/backup.dump`, dump); writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest));
    } else if (command === 'pg_restore') {
      assert.ok(args.includes('--single-transaction')); assert.ok(args.includes('--exit-on-error'));
      assert.equal(args[args.indexOf('--dbname')+1], 'team_restore');
    } else throw Error('Unexpected command');
    return '';
  };
  let migrationsApplied = false;
  const client = { async query(sql) {
    events.push(sql);
    if (sql.includes('FROM "public"."new_empty_table"')) return { rows: [{ count: '0' }] };
    const inventory = inventoryQuery(sql, migrationsApplied ? postMigrationTableCounts : preMigrationTableCounts);
    if (inventory) {
      if (migrationsApplied && sql.includes('pg_catalog.pg_class')) inventory.rows.push({ schema: 'public', name: 'new_empty_table' });
      const result = inventory;
      return result;
    }
    if (sql.includes('current_database')) return { rows: [{ name: 'team_restore' }] };
    if (sql.includes('information_schema')) return { rows: [{ count: '0' }] };
    if (sql.includes('GROUP BY')) return { rows: [{ kind: 'article', count: '2' }] };
    if (sql.includes('__drizzle_migrations')) return { rows: migrationsApplied ? migrationHistory : preMigrationHistory };
    return { rows: [{ name: 'table' }] };
  }, async end() { events.push('closed'); } };
  const evidenceFile = path.join(realpathSync(dir), 'report.json');
  const config = { directory: dir, objectKey: 'private/backups/backup.tar.age', s3Uri: 's3://private/private/backups', endpoint: 'https://s3.twcstorage.ru', identity: '/fixture/key', targetUrl: 'postgresql://u:supersecret@localhost/team_restore', evidenceFile, toolingSha: 'a'.repeat(40) };
  await restoreDatabase(config, run, async () => client, async () => { assert.equal(existsSync(evidenceFile), false); migrationsApplied = true; events.push('migrate'); });
  assert.ok(events.indexOf('pg_restore') < events.indexOf('migrate'));
  assert.equal(events.filter(e => e.includes('GROUP BY kind')).length, 2);
  assert.equal(events.filter(e => e.includes('pg_catalog.pg_class')).length, 2);
  assert.equal(events.filter(e => e.includes('SELECT hash, created_at')).length, 2);
  assert.equal(events.at(-1), 'closed');
  assert.equal(existsSync(evidenceFile), true, 'successful restore must write measured evidence');
  const evidence = JSON.parse(readFileSync(evidenceFile));
  assert.equal(statSync(evidenceFile).mode & 0o777, 0o600);
  assert.equal(evidence.result, 'verified');
  assert.equal(evidence.objectKey, 'private/backups/backup.tar.age');
  assert.equal(evidence.transferSha256, digest(encrypted));
  assert.deepEqual(evidence.manifest, { version: 2, createdAt: '2026-09-13T00:00:00.000Z', reason: 'daily', dumpSha256: digest(dump) });
  assert.deepEqual(evidence.beforeMigrations.inventory.tables, preMigrationTableCounts);
  assert.deepEqual(evidence.afterMigrations.inventory.tables, { ...postMigrationTableCounts, 'public.new_empty_table': '0' });
  assert.deepEqual(evidence.afterMigrations.inventory.contentStatuses, { draft: '3', published: '2' });
  assert.deepEqual(evidence.afterMigrations.publishedCounts, { article: 2 });
  assert.deepEqual(evidence.beforeMigrations.migrations, preMigrationHistory);
  assert.deepEqual(evidence.afterMigrations.migrations, migrationHistory);
  assert.equal(evidence.afterMigrations.lastMigrationHash, migrationHistory.at(-1).hash);
  assert.equal(evidence.toolingSha, 'a'.repeat(40));
  assert.doesNotMatch(JSON.stringify(evidence), /supersecret|postgresql|s3:\/\/|twcstorage|fixture\/key/);

  for (const failure of ['migrations', 'post-count', 'close']) {
    events.length = 0;
    migrationsApplied = false;
    let migrated = false;
    const failedEvidence = path.join(realpathSync(dir), `failed-${failure}.json`);
    const failedClient = { ...client, query: async sql => {
      if (failure === 'post-count' && migrated && sql.includes('GROUP BY kind')) return { rows: [{ kind: 'article', count: '1' }] };
      return client.query(sql);
    }, end: async () => { if (failure === 'close') throw Error('private connection detail'); } };
    await assert.rejects(restoreDatabase({ ...config, evidenceFile: failedEvidence }, run, async () => failedClient, async () => {
      migrated = true;
      if (failure === 'migrations') throw Error('private migration detail');
      migrationsApplied = true;
    }), failure === 'post-count' ? /verification mismatch/ : /private/);
    assert.equal(migrated, true, `${failure} fixture must reach the migration boundary`);
    assert.equal(existsSync(failedEvidence), false);
  }
  events.length = 0;
  migrationsApplied = false;
  const withoutSha = await restoreDatabase({ ...config, evidenceFile: undefined, toolingSha: 'secret-not-a-sha' }, run, async () => client, async () => { migrationsApplied = true; });
  assert.equal(Object.hasOwn(withoutSha, 'toolingSha'), false);
  for (const changes of [{ reason: 'secret reason' }, { createdAt: 'secret date' }, { migrations: [{ hash: 'secret hash', created_at: '123' }] }]) {
    events.length = 0;
    const invalidFile = path.join(realpathSync(dir), 'invalid-manifest.json');
    const original = structuredClone(manifest);
    Object.assign(manifest, changes);
    await assert.rejects(restoreDatabase({ ...config, evidenceFile: invalidFile }, run, async () => { throw Error('connection reached'); }), /manifest mismatch/);
    assert.equal(existsSync(invalidFile), false);
    Object.assign(manifest, original);
  }
});

test('restore rejects unsafe evidence paths and object keys before external commands', async t => {
  const { restoreDatabase } = await import('../../scripts/postgres-backup.mjs');
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'restore-evidence-path-')));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(`${directory}/actual`); symlinkSync(`${directory}/actual`, `${directory}/linked`);
  writeFileSync(`${directory}/private.json`, 'untouched', { mode: 0o600 }); symlinkSync(`${directory}/private.json`, `${directory}/link.json`);
  let calls = 0;
  const config = { directory, objectKey: 'private/backups/backup.tar.age', s3Uri: 's3://private/private/backups' };
  for (const evidenceFile of ['relative.json', '/', `${directory}/linked/report.json`, `${directory}/link.json`, `${directory}/missing/report.json`]) {
    await assert.rejects(restoreDatabase({ ...config, evidenceFile }, async () => { calls++; throw Error('external boundary reached'); }));
  }
  for (const objectKey of ['private/backups/../bad.tar.age', 'another/backup.tar.age', 'private/backups/secret?password.tar.age']) {
    await assert.rejects(restoreDatabase({ ...config, objectKey }, async () => { calls++; throw Error('external boundary reached'); }));
  }
  assert.equal(calls, 0, 'invalid report path/key must fail before download');
  assert.equal(readFileSync(`${directory}/private.json`, 'utf8'), 'untouched');
});

test('restore verification rejects lost drafts, revisions, media, missing tables and wrong last migration after migration', async t => {
  const { verifyRestoreState } = await import('../../scripts/postgres-backup.mjs');
  const manifest = { inventory: { tables: tableCounts, contentStatuses: { draft: '3', published: '2' } }, publishedCounts: { article: 2 }, migrations: migrationHistory };
  for (const stage of [false, true]) for (const damage of ['drafts', 'revisions', 'media', 'missing-table', 'missing-index-evidence', 'history']) await t.test(`${stage ? 'after' : 'before'}:${damage}`, async () => {
    const client = { async query(sql) {
      if (sql.includes('SELECT hash, created_at')) return { rows: damage === 'history' ? [{ ...migrationHistory[0], hash: 'wrong-last-hash' }] : migrationHistory };
      if (sql.includes('GROUP BY kind')) return { rows: [{ kind: 'article', count: '2' }] };
      const result = inventoryQuery(sql);
      if (damage === 'drafts' && sql.includes('GROUP BY status')) result.rows[0].count = '2';
      if (damage === 'revisions' && sql.includes('FROM "public"."content_revisions"')) result.rows[0].count = '7';
      if (damage === 'media' && sql.includes('FROM "public"."media_assets"')) result.rows[0].count = '0';
      if (damage === 'missing-table' && sql.includes('pg_catalog.pg_class')) result.rows = result.rows.filter(row => row.name !== 'redirects');
      if (damage === 'missing-index-evidence' && sql.includes('pg_catalog.pg_class')) result.rows = result.rows.filter(row => row.name !== 'seo_index_observations');
      return result;
    }};
    await assert.rejects(verifyRestoreState(client, manifest, stage), /inventory|verification/i);
  });
});
