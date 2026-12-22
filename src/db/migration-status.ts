
import { db } from "./pool";

async function showStatus() {
  try {
    const rows = await db.query(
      `SELECT version, filename, applied_at, execution_time_ms
       FROM schema_migrations
       ORDER BY version ASC`
    );

    console.table(rows);
  } catch (error) {
    console.error("Could not retrieve migration status:", error);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

showStatus();
