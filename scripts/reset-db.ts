/**
 * Empties every table in the public schema except `migrations`, so the schema stays at
 * its current version and `npm run seed` can start from nothing. Users, sign-in data,
 * bookings, notifications, reviews and the trip catalogue all go.
 *
 *   npm run reset-db                 # dry run: prints row counts, deletes nothing
 *   npm run reset-db -- --yes        # empties every table
 *
 * Against prod: node --env-file=.env.prod dist-scripts/scripts/reset-db.js [--yes]
 * Take a Neon branch snapshot first and stop the API and worker.
 *
 * One TRUNCATE ... RESTART IDENTITY over every table at once, so foreign keys between
 * them never block it and no CASCADE is needed. One transaction: all or nothing.
 */
import pg from 'pg';

const KEEP = new Set(['migrations']);

async function main() {
  const confirm = process.argv.includes('--yes');

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set.');
  const target = `${new URL(url).hostname}${new URL(url).pathname}`;

  const client = new pg.Client({
    connectionString: url,
    ssl:
      process.env.ENV === 'production' ? { rejectUnauthorized: true } : false,
  });
  await client.connect();

  try {
    const { rows } = await client.query<{ name: string }>(
      `SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    );
    const tables = rows.map((r) => r.name).filter((t) => !KEEP.has(t));

    const counts: Record<string, number> = {};
    for (const table of tables) {
      const res = await client.query<{ n: string }>(
        `SELECT COUNT(*) AS n FROM "${table}"`,
      );
      counts[table] = Number(res.rows[0].n);
    }

    console.log(`Target: ${target} (ENV=${process.env.ENV ?? 'unset'})`);
    console.table(counts);

    if (!confirm) {
      console.log(
        `Dry run. Re-run with --yes to empty ${tables.length} tables (keeps: ${[...KEEP].join(', ')}).`,
      );
      return;
    }

    await client.query('BEGIN');
    await client.query(
      `TRUNCATE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY`,
    );
    await client.query('COMMIT');

    console.log(`Emptied ${tables.length} tables. Now run the seed.`);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
