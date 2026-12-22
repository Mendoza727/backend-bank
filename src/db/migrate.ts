import { runMigrations } from "./migration-runner";

runMigrations()
  .then(() => {
    console.log("Migration process finished.");
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("Migration process failed:", error);
    process.exit(1);
  });