// The one database API: PostgreSQL through `pg` when DATABASE_URL is set, otherwise PGlite (real
// Postgres compiled to WASM, in-process) persisted under <data>/pg, or in memory for tests.
// Same SQL dialect everywhere; placeholders are $1, $2, ...
//
// Only modules/*/repo.ts (plus platform/ and the composition root) import this [S3].
//
// Transactions: `tx(fn)` runs fn on one connection inside BEGIN/COMMIT (ROLLBACK if fn throws).
// Every query issued while fn runs — through the handle it receives OR through the module-level
// query/one/exec, from any repo — joins that transaction (AsyncLocalStorage). So a route can wrap
// calls into several modules in one transaction without passing handles around. A tx() inside a
// tx() joins the outer one.
// Never await, inside a transaction, work that was started OUTSIDE it and queries the database
// (e.g. a promise created before tx() began): on PGlite (one connection) that work waits for the
// transaction to end, and the transaction waits for it — a deadlock.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import type { PGlite, Transaction as PGliteTx } from '@electric-sql/pglite';
import { gaugeFn } from './metrics';

export type Row = Record<string, unknown>;

/** The database could not be opened or migrated at startup (message is meant for the operator). */
export class DatabaseStartupError extends Error {}

export interface Queryable {
  /** Runs one parameterized statement; returns its rows. */
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  /** The first row, or null. */
  one<T = Row>(sql: string, params?: unknown[]): Promise<T | null>;
  /** Runs one or more statements without parameters (DDL, migrations). */
  exec(sql: string): Promise<void>;
}

/** A transaction-scoped handle (see tx()). */
export type Tx = Queryable;

export type DbOptions =
  /** Real Postgres. `poolSize` = max connections this process opens. */
  | { url: string; poolSize: number }
  /** PGlite persisted in `dir`, or in memory when dir is 'memory'. */
  | { pgliteDir: string | 'memory' };

interface Driver {
  readonly kind: 'pg' | 'pglite';
  query(sql: string, params: unknown[]): Promise<Row[]>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  /** Takes a session-level advisory lock without waiting; returns its release, or null if held elsewhere. */
  tryLock(key: number): Promise<(() => Promise<void>) | null>;
  close(): Promise<void>;
}

const withOne = (q: Pick<Queryable, 'query' | 'exec'>): Queryable => ({
  query: q.query,
  exec: q.exec,
  async one<T>(sql: string, params?: unknown[]) {
    return ((await q.query<T>(sql, params))[0] ?? null) as T | null;
  },
});

// ---------------------------------------------------------------------------
// Drivers
// ---------------------------------------------------------------------------

// bigint (int8) as a JS number, like PGlite does: our int8 values are counts, sizes and epochs.
const INT8_OID = 20;
const pgTypes = {
  getTypeParser: ((oid: number, format?: string) =>
    oid === INT8_OID ? (v: string) => Number(v) : pg.types.getTypeParser(oid, format as 'text')) as typeof pg.types.getTypeParser,
};

/** postgres://user:secret@host/db -> postgres://user:***@host/db (for error messages). */
export function redactUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.password) u.password = '***';
    return u.toString();
  } catch {
    return '(unparseable DATABASE_URL)';
  }
}

/** The pg pool of this process (for the pool gauges and checkout-timeout errors). */
let livePool: pg.Pool | null = null;

/**
 * What each checked-out connection is doing, so a checkout that times out names the work holding
 * the pool (the statement text only: parameters, which carry the data, are never kept).
 */
export class ConnectionHolders {
  private seq = 0;
  private readonly held = new Map<number, { kind: 'query' | 'transaction'; since: number; sql: string }>();

  start(kind: 'query' | 'transaction', sql: string, now = Date.now()): number {
    const id = ++this.seq;
    this.held.set(id, { kind, since: now, sql });
    return id;
  }

  /** The statement a transaction is running now. */
  ran(id: number, sql: string): void {
    const h = this.held.get(id);
    if (h) h.sql = sql;
  }

  end(id: number): void {
    this.held.delete(id);
  }

  /** The longest-held connections, oldest first: `transaction 41.2s at "UPDATE notes SET …"`. */
  describe(now = Date.now(), limit = 3): string {
    return [...this.held.values()]
      .sort((a, b) => a.since - b.since)
      .slice(0, limit)
      .map((h) => {
        const sql = h.sql.replace(/\s+/g, ' ').trim();
        return `${h.kind} ${((now - h.since) / 1000).toFixed(1)}s at "${sql.length > 100 ? `${sql.slice(0, 100)}…` : sql}"`;
      })
      .join('; ');
  }
}

/**
 * A pool checkout that timed out says what the pool held at that moment, so a log tells "all
 * connections busy" (and by what) from "Postgres unreachable".
 */
function withPoolState(e: unknown, pool: pg.Pool, max: number, holders: ConnectionHolders): unknown {
  if (e instanceof Error && /timeout exceeded when trying to connect/.test(e.message) && !e.message.includes('(pool:')) {
    const busy = holders.describe();
    e.message += ` (pool: ${pool.totalCount}/${max} open, ${pool.idleCount} idle, ${pool.waitingCount} waiting${busy ? `; held longest: ${busy}` : ''})`;
  }
  return e;
}

async function openPg(url: string, poolSize: number): Promise<Driver> {
  const pool = new pg.Pool({ connectionString: url, max: poolSize, connectionTimeoutMillis: 5000, types: pgTypes });
  livePool = pool;
  // A checkout that times out ("timeout exceeded when trying to connect") is either every
  // connection busy (waiting > 0 at the limit) or Postgres not answering: these tell them apart.
  gaugeFn('freero_db_pool_connections', 'Postgres connections this process holds open (busy and idle)', () => livePool?.totalCount ?? 0);
  gaugeFn('freero_db_pool_idle', 'Postgres connections open and idle', () => livePool?.idleCount ?? 0);
  gaugeFn('freero_db_pool_waiting', 'Queries waiting for a free Postgres connection', () => livePool?.waitingCount ?? 0);
  // An idle client losing its connection (Postgres restart) must not crash the process; the pool
  // replaces it on the next checkout.
  pool.on('error', (err) => console.error('[freero db] idle Postgres connection error:', err.message));
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    await pool.end().catch(() => {});
    throw new DatabaseStartupError(
      `Cannot reach Postgres at ${redactUrl(url)}: ${(e as Error).message}. ` +
        'Check DATABASE_URL (and that the database is running), or unset it to use the built-in PGlite database.',
    );
  }
  const holders = new ConnectionHolders();
  const q = (client: pg.PoolClient, onSql?: (sql: string) => void) => ({
    async query(sql: string, params: unknown[] = []) {
      onSql?.(sql);
      return (await client.query(sql, params)).rows as Row[];
    },
    async exec(sql: string) {
      onSql?.(sql);
      await client.query(sql);
    },
  });
  const locks = new LockSession(url);
  const checkout = () => pool.connect().catch((e: unknown) => Promise.reject(withPoolState(e, pool, poolSize, holders)));
  // One statement on a connection of its own, as pool.query does (a connection whose statement
  // failed is destroyed, not reused), but recorded among the holders while it runs.
  const pooled = async <T>(sql: string, run: (client: pg.PoolClient) => Promise<T>): Promise<T> => {
    const client = await checkout();
    const id = holders.start('query', sql);
    let failed: Error | undefined;
    try {
      return await run(client);
    } catch (e) {
      failed = e instanceof Error ? e : new Error(String(e));
      throw e;
    } finally {
      holders.end(id);
      client.release(failed);
    }
  };
  return {
    kind: 'pg',
    query: (sql, params) => pooled(sql, async (c) => (await c.query(sql, params)).rows as Row[]),
    exec: (sql) => pooled(sql, async (c) => void (await c.query(sql))),
    async transaction(fn) {
      const client = await checkout();
      const id = holders.start('transaction', 'BEGIN');
      let broken: Error | undefined;
      try {
        await client.query('BEGIN');
        const out = await fn(withOne(q(client, (sql) => holders.ran(id, sql)) as Queryable));
        await client.query('COMMIT');
        return out;
      } catch (e) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackErr) {
          broken = rollbackErr as Error; // connection is unusable: destroy it instead of reusing it
        }
        throw e;
      } finally {
        holders.end(id);
        client.release(broken);
      }
    },
    tryLock: (key) => locks.tryLock(key),
    close: async () => {
      if (livePool === pool) livePool = null;
      await locks.close();
      await pool.end();
    },
  };
}

/**
 * The session-level advisory locks of withAdvisoryLock (scheduled jobs, outbox consumers) live on
 * ONE connection of their own, outside the pool. Each lock used to take a pool connection for as
 * long as its job ran, and the job then needed another for its queries: a dozen consumers and jobs
 * ticking together held every pooled connection while each waited for one more, and every query of
 * the process — requests too — timed out ("timeout exceeded when trying to connect", 10/10 open, 0
 * idle). A session may hold any number of locks, and this process never asks for a key it already
 * holds (withAdvisoryLock's heldLocks), so one connection serves them all. If it drops, Postgres
 * releases its locks — as when a lock's own connection died before — and the next tryLock opens
 * another; a release meant for the lost connection does nothing.
 */
class LockSession {
  private client: pg.Client | null = null;
  private opening: Promise<pg.Client> | null = null;

  constructor(private readonly url: string) {}

  private connection(): Promise<pg.Client> {
    if (this.client) return Promise.resolve(this.client);
    this.opening ??= (async () => {
      const c = new pg.Client({ connectionString: this.url, connectionTimeoutMillis: 5000 });
      const lost = () => {
        if (this.client === c) this.client = null;
      };
      c.on('error', (err) => {
        console.error('[freero db] the advisory lock connection was lost (its locks with it):', err.message);
        lost();
      });
      c.on('end', lost);
      await c.connect();
      this.client = c;
      return c;
    })().finally(() => (this.opening = null));
    return this.opening;
  }

  async tryLock(key: number): Promise<(() => Promise<void>) | null> {
    const c = await this.connection();
    const r = await c.query('SELECT pg_try_advisory_lock($1) AS ok', [key]);
    if (r.rows[0]?.ok !== true) return null;
    return async () => {
      if (this.client !== c) return; // that connection is gone, and its locks with it
      try {
        await c.query('SELECT pg_advisory_unlock($1)', [key]);
      } catch {
        // Lost meanwhile: the lock went with it.
      }
    };
  }

  async close(): Promise<void> {
    const c = this.client;
    this.client = null;
    await c?.end().catch(() => {});
  }
}

function pidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/**
 * PGlite is single-process: a second process opening the same directory would corrupt it. Take
 * an exclusive lock file (stale locks of dead processes are taken over).
 */
function lockDir(dir: string): () => void {
  // Beside the directory, not in it: PGlite initializes a new database only in an empty directory.
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const file = `${dir}.lock`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
      return () => fs.rmSync(file, { force: true });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      const pid = Number(fs.readFileSync(file, 'utf8').trim());
      if (Number.isInteger(pid) && pid > 0 && pid !== process.pid && pidAlive(pid))
        throw new DatabaseStartupError(
          `The database in ${dir} is in use by another Freero process (pid ${pid}). The built-in PGlite ` +
            'database serves one process only: stop the other server, use another FREERO_DATA_DIR, or set ' +
            'DATABASE_URL to share a real Postgres between instances.',
        );
      fs.rmSync(file, { force: true }); // stale: its process is gone
    }
  }
  throw new Error(`Could not lock ${file}`);
}

const pgliteLocks = new Set<number>();

async function openPglite(dir: string | 'memory'): Promise<Driver> {
  const { PGlite } = await import('@electric-sql/pglite');
  const unlock = dir === 'memory' ? () => {} : lockDir(dir);
  let db: PGlite;
  try {
    db = new PGlite(dir === 'memory' ? undefined : dir.split(path.sep).join('/'));
    await db.waitReady;
  } catch (e) {
    unlock();
    throw new DatabaseStartupError(`Could not open the PGlite database in ${dir}: ${(e as Error).message}`);
  }
  const q = (h: PGlite | PGliteTx) => ({
    async query(sql: string, params: unknown[] = []) {
      return (await h.query<Row>(sql, params)).rows;
    },
    async exec(sql: string) {
      await h.exec(sql);
    },
  });
  const top = q(db);
  return {
    kind: 'pglite',
    query: top.query,
    exec: top.exec,
    transaction: (fn) => db.transaction((t) => fn(withOne(q(t) as Queryable))),
    // One process per PGlite directory (lockDir), so an in-process lock is a database-wide one.
    async tryLock(key) {
      if (pgliteLocks.has(key)) return null;
      pgliteLocks.add(key);
      return async () => void pgliteLocks.delete(key);
    },
    async close() {
      try {
        await db.close();
      } finally {
        unlock();
      }
    },
  };
}

// ---------------------------------------------------------------------------
// The connection + transaction scope
// ---------------------------------------------------------------------------

let driver: Driver | null = null;

interface Scope {
  handle: Queryable;
  open: boolean;
  /** Run once the transaction committed (afterCommit). */
  after: Array<() => void>;
}
const scope = new AsyncLocalStorage<Scope>();

export async function openDb(opts: DbOptions): Promise<void> {
  if (driver) throw new Error('Database already open');
  driver = 'url' in opts ? await openPg(opts.url, opts.poolSize) : await openPglite(opts.pgliteDir);
}

function d(): Driver {
  if (!driver) throw new Error('Database not open: main.ts opens it before modules run');
  return driver;
}

/** 'pg' (real Postgres) or 'pglite'. */
export function dbKind(): 'pg' | 'pglite' {
  return d().kind;
}

/** The transaction the caller runs in, if any (a scope outliving its transaction is ignored). */
function current(): Queryable | null {
  const s = scope.getStore();
  return s?.open ? s.handle : null;
}

let queriesRun = 0;
/** Statements run through query/one so far in this process (tests assert batched reads stay batched). */
export function queryCount(): number {
  return queriesRun;
}

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  queriesRun++;
  const t = current();
  return (t ? t.query<T>(sql, params) : d().query(sql, params)) as Promise<T[]>;
}

export async function one<T = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
  return ((await query<T>(sql, params))[0] ?? null) as T | null;
}

export async function exec(sql: string): Promise<void> {
  const t = current();
  return t ? t.exec(sql) : d().exec(sql);
}

/** Runs fn in a transaction (see the header comment). Rolls back and rethrows if fn throws. */
export async function tx<T>(fn: (t: Tx) => Promise<T>): Promise<T> {
  const outer = current();
  if (outer) return fn(outer);
  const s: Scope = { handle: null as unknown as Queryable, open: true, after: [] };
  const out = await d().transaction(async (handle) => {
    s.handle = handle;
    try {
      return await scope.run(s, () => fn(handle));
    } finally {
      // Timers/callbacks created inside fn keep this scope; they must use the pool afterwards.
      s.open = false;
    }
  });
  for (const cb of s.after) runAfterCommit(cb);
  return out;
}

function runAfterCommit(cb: () => void): void {
  try {
    cb();
  } catch (e) {
    console.error('[freero db] an after-commit callback failed:', e);
  }
}

/**
 * Runs `cb` once the caller's transaction has COMMITTED (never after a rollback), or on the next
 * tick when the caller runs outside a transaction. For nudges whose work must see the commit
 * (waking the outbox consumers); never for work that must not be lost — that belongs in the
 * transaction itself (platform/outbox.ts).
 */
export function afterCommit(cb: () => void): void {
  const s = scope.getStore();
  if (s?.open) s.after.push(cb);
  else queueMicrotask(() => runAfterCommit(cb));
}

/**
 * Runs fn while holding the Postgres advisory lock `key`, or returns null right away when another
 * instance (or another call in this one) holds it. For periodic jobs every instance schedules but
 * only one may run at a time (account purge). fn's queries use the pool as usual; the lock is held
 * on a separate connection and released when fn settles (or when that connection dies).
 */
export async function withAdvisoryLock<T>(key: number, fn: () => Promise<T>): Promise<T | null> {
  if (heldLocks.has(key)) return null;
  heldLocks.add(key);
  try {
    const release = await d().tryLock(key);
    if (!release) return null;
    try {
      return await fn();
    } finally {
      await release();
    }
  } finally {
    heldLocks.delete(key);
  }
}
const heldLocks = new Set<number>();

/** Who holds each advisory lock key this process schedules under (reserveLockKey). */
const lockOwners = new Map<number, string>();

/**
 * Claims an advisory lock key for one owner (a scheduled job, an outbox consumer) as it is
 * registered. Two owners on one key would each skip the other's runs, silently and on every
 * instance; so the second one fails here, at startup, naming both. The same owner registering
 * again (a re-init in tests) is fine.
 */
export function reserveLockKey(key: number, owner: string): void {
  const held = lockOwners.get(key);
  if (held !== undefined && held !== owner)
    throw new Error(`advisory lock key ${key} is used by both ${held} and ${owner}: give one of them a key of its own (constant across releases)`);
  lockOwners.set(key, owner);
}

/** Readiness probe. */
export async function pingDb(): Promise<void> {
  await d().query('SELECT 1', []);
}

export async function closeDb(): Promise<void> {
  const dr = driver;
  driver = null;
  await dr?.close();
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

const pgCode = (e: unknown): string | undefined => (e as { code?: unknown })?.code as string | undefined;
const pgConstraint = (e: unknown): string | undefined => (e as { constraint?: unknown })?.constraint as string | undefined;

/** A unique/primary-key violation (optionally on a specific constraint name). */
export function isUniqueViolation(e: unknown, constraint?: string): boolean {
  return pgCode(e) === '23505' && (!constraint || pgConstraint(e) === constraint);
}

/** A foreign-key violation: the referenced row (e.g. the board) does not exist (any more). */
export function isForeignKeyViolation(e: unknown): boolean {
  return pgCode(e) === '23503';
}

// ---------------------------------------------------------------------------
// Migrations
// ---------------------------------------------------------------------------

export interface Migration {
  /** '<module>/<file>' — the key recorded in _migrations. */
  id: string;
  module: string;
  /** YYYYMMDDHHMM */
  stamp: string;
  file: string;
  sql: string;
  checksum: string;
}

export const MIGRATION_FILE_RE = /^(\d{12})_([a-z0-9_]+)\.sql$/;

/** Any process starting migrations takes this Postgres advisory lock first. */
const MIGRATION_LOCK_KEY = 7_202_610_270; // arbitrary, constant across releases
reserveLockKey(MIGRATION_LOCK_KEY, 'database migrations');

/**
 * Reads modules/<m>/migrations/*.sql under `modulesDir`, plus the platform's own (the `_` tables
 * it owns, e.g. the outbox) in `platform/migrations/` next to that directory, in global order:
 * timestamp, then module ('platform' for the platform's), then file name. Fails on a file that
 * does not follow <YYYYMMDDHHMM>_<name>.sql.
 */
export function discoverMigrations(modulesDir: string): Migration[] {
  const out: Migration[] = [];
  const dirs = fs
    .readdirSync(modulesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ({ name: e.name, dir: path.join(modulesDir, e.name, 'migrations') }));
  dirs.push({ name: 'platform', dir: path.join(path.dirname(modulesDir), 'platform', 'migrations') });
  for (const mod of dirs) {
    const dir = mod.dir;
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const m = MIGRATION_FILE_RE.exec(file);
      if (!m)
        throw new DatabaseStartupError(
          `${mod.name === 'platform' ? 'platform' : `modules/${mod.name}`}/migrations/${file}: migration files are named <YYYYMMDDHHMM>_<snake_name>.sql ` +
            `(e.g. ${new Date().toISOString().replace(/\D/g, '').slice(0, 12)}_add_column.sql).`,
        );
      // Line endings depend on the checkout (git autocrlf); the checksum must not.
      const sql = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
      out.push({
        id: `${mod.name}/${file}`,
        module: mod.name,
        stamp: m[1],
        file,
        sql,
        checksum: createHash('sha256').update(sql).digest('hex'),
      });
    }
  }
  return out.sort((a, b) => a.stamp.localeCompare(b.stamp) || a.module.localeCompare(b.module) || a.file.localeCompare(b.file));
}

/**
 * Applies every migration not yet recorded in _migrations, in order, in ONE transaction holding
 * an advisory lock: instances starting at the same time wait for each other, and a failing
 * migration leaves nothing behind. Refuses to start when an applied migration was edited.
 * Returns the ids applied now.
 */
export async function migrate(migrations: Migration[]): Promise<string[]> {
  return tx(async (t) => {
    await t.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK_KEY]);
    await t.exec(`CREATE TABLE IF NOT EXISTS _migrations (
      id         text PRIMARY KEY,
      checksum   text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const applied = new Map(
      (await t.query<{ id: string; checksum: string }>('SELECT id, checksum FROM _migrations')).map((r) => [r.id, r.checksum]),
    );
    const done: string[] = [];
    for (const m of migrations) {
      const sum = applied.get(m.id);
      if (sum !== undefined) {
        if (sum !== m.checksum)
          throw new DatabaseStartupError(
            `modules/${m.module}/migrations/${m.file} was edited after it was applied to this database. ` +
              'Applied migrations are immutable: revert the edit and add a new migration with a later timestamp. ' +
              '(Local dev only: deleting the data dir starts from scratch.)',
          );
        continue;
      }
      try {
        await t.exec(m.sql);
      } catch (e) {
        throw new DatabaseStartupError(`migration modules/${m.module}/migrations/${m.file} failed: ${(e as Error).message}`, { cause: e });
      }
      await t.query('INSERT INTO _migrations (id, checksum) VALUES ($1, $2)', [m.id, m.checksum]);
      done.push(m.id);
    }
    return done;
  });
}
