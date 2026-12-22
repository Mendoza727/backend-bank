
import mysql, { RowDataPacket } from "mysql2/promise";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { environment } from "../config/environment";

interface MigrationRow extends RowDataPacket {
  version: string;
  filename: string;
  checksum: string;
}

interface Migration {
  version: string;
  filename: string;
  sql: string;
  checksum: string;
}

export async function runMigrations(): Promise<void> {
  const connection = await mysql.createConnection({
    host: environment.DATABASE.HOST,
    port: environment.DATABASE.PORT,
    database: environment.DATABASE.NAME,
    user: environment.DATABASE.USER,
    password: environment.DATABASE.PASSWORD,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });

  try {
    // Evita dos procesos migrando simultáneamente.
    const [lockRows] = await connection.query<RowDataPacket[]>(
      "SELECT GET_LOCK('bancoxyz_migrations', 10) AS acquired"
    );

    if (Number(lockRows[0]?.acquired) !== 1) {
      throw new Error("Could not acquire migration lock");
    }

    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          version VARCHAR(100) NOT NULL UNIQUE,
          filename VARCHAR(255) NOT NULL,
          checksum CHAR(64) NOT NULL,
          execution_time_ms INT UNSIGNED,
          applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;
      `);

      const [rows] = await connection.query<MigrationRow[]>(
        "SELECT version, filename, checksum FROM schema_migrations"
      );

      const applied = new Map(
        rows.map((row) => [row.version, row])
      );

      const migrationsDir = path.resolve(
        process.cwd(),
        "src/db/migrations"
      );

      const filenames = (await readdir(migrationsDir))
        .filter((file) => /^\d+.*\.sql$/.test(file))
        .sort();

      const migrations: Migration[] = [];

      for (const filename of filenames) {
        const version = filename.split("_")[0];

        const sql = await readFile(
          path.join(migrationsDir, filename),
          "utf8"
        );

        const checksum = createHash("sha256")
          .update(sql)
          .digest("hex");

        migrations.push({
          version,
          filename,
          sql,
          checksum,
        });
      }

      // Detectar archivos ya aplicados que fueron modificados.
      for (const migration of migrations) {
        const previous = applied.get(migration.version);

        if (!previous) continue;

        if (
          previous.filename !== migration.filename ||
          previous.checksum !== migration.checksum
        ) {
          throw new Error(
            `Migration modified after execution: ${migration.filename}`
          );
        }
      }

      // Ejecutar migraciones pendientes.
      for (const migration of migrations) {
        if (applied.has(migration.version)) {
          console.log(`SKIPPED: ${migration.filename}`);
          continue;
        }

        console.log(`RUNNING: ${migration.filename}`);

        const startedAt = Date.now();

        await connection.query(migration.sql);

        const executionTime = Date.now() - startedAt;

        await connection.execute(
          `INSERT INTO schema_migrations
           (version, filename, checksum, execution_time_ms)
           VALUES (?, ?, ?, ?)`,
          [
            migration.version,
            migration.filename,
            migration.checksum,
            executionTime,
          ]
        );

        console.log(
          `APPLIED: ${migration.filename} (${executionTime}ms)`
        );
      }

      console.log("All migrations completed.");
    } finally {
      await connection.query(
        "SELECT RELEASE_LOCK('bancoxyz_migrations')"
      );
    }
  } finally {
    await connection.end();
  }
}
