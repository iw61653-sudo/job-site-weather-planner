import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';

export type SqlParam = string | number | null;

export interface QueryResultRow {
  [key: string]: unknown;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private sqlite: DatabaseSync | null = null;
  private pool: Pool | null = null;
  private readonly usePostgres: boolean;
  private ready: Promise<void> | null = null;

  constructor() {
    this.usePostgres = Boolean(process.env.DATABASE_URL?.trim());
    const published = Boolean(process.env.CURSOR_APP_ID?.trim());
    if (published && !this.usePostgres) {
      throw new Error('DATABASE_URL is not set for the published app.');
    }
  }

  async onModuleInit(): Promise<void> {
    await this.ensureReady();
  }

  async ensureReady(): Promise<void> {
    if (!this.ready) {
      this.ready = this.start().catch((error: unknown) => {
        this.ready = null;
        throw error;
      });
    }
    await this.ready;
  }

  async onModuleDestroy(): Promise<void> {
    this.sqlite?.close();
    this.sqlite = null;
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  async all<T extends QueryResultRow>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    await this.ensureReady();
    return this.allNow<T>(sql, params);
  }

  async get<T extends QueryResultRow>(sql: string, params: SqlParam[] = []): Promise<T | undefined> {
    const rows = await this.all<T>(sql, params);
    return rows[0];
  }

  async run(sql: string, params: SqlParam[] = []): Promise<void> {
    await this.ensureReady();
    await this.runNow(sql, params);
  }

  async exec(sql: string): Promise<void> {
    await this.ensureReady();
    await this.execNow(sql);
  }

  private async start(): Promise<void> {
    await this.connect();
    await this.migrate();
  }

  private async connect(): Promise<void> {
    if (this.usePostgres) {
      this.pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
      return;
    }

    const dbPath = process.env.DATABASE_PATH?.trim() || join(process.cwd(), 'data', 'weather.db');
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.sqlite = new DatabaseSync(dbPath);
    this.sqlite.exec('PRAGMA foreign_keys = ON');
  }

  private async migrate(): Promise<void> {
    await this.execNow(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
    );
    const applied = new Set(
      (await this.allNow<{ name: string }>('SELECT name FROM schema_migrations')).map((row) => row.name),
    );
    const migrationsDir = resolveMigrationsDir();
    const files = readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      const sql = readFileSync(join(migrationsDir, file), 'utf8');
      await this.execNow(sql);
      await this.runNow('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)', [
        file,
        new Date().toISOString(),
      ]);
    }
  }

  private async allNow<T extends QueryResultRow>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    if (this.pool) {
      const result = await this.pool.query(toPostgres(sql), params);
      return result.rows as T[];
    }
    const rows = this.requireSqlite().prepare(sql).all(...params);
    return rows as T[];
  }

  private async runNow(sql: string, params: SqlParam[] = []): Promise<void> {
    if (this.pool) {
      await this.pool.query(toPostgres(sql), params);
      return;
    }
    this.requireSqlite().prepare(sql).run(...params);
  }

  private async execNow(sql: string): Promise<void> {
    if (this.pool) {
      await this.pool.query(sql);
      return;
    }
    this.requireSqlite().exec(sql);
  }

  private requireSqlite(): DatabaseSync {
    if (!this.sqlite) {
      throw new Error('SQLite database is not open');
    }
    return this.sqlite;
  }
}

function resolveMigrationsDir(): string {
  const candidates = [
    join(__dirname, '..', '..', 'migrations'),
    join(process.cwd(), 'migrations'),
    join(process.cwd(), 'backend', 'migrations'),
  ];
  for (const candidate of candidates) {
    try {
      readdirSync(candidate);
      return candidate;
    } catch {
      // Try the next layout. Compiled, ts-jest, and hosted starts use different working directories.
    }
  }
  throw new Error('Could not find the SQL migrations directory.');
}

function toPostgres(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}
