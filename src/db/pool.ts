import { DatabaseAdapter } from "./interfaces/database.interface";
import { MySQLAdapter } from "./adapters/mysql.adapter";

type DatabaseType = "mysql";

const adapters: Record<DatabaseType, () => DatabaseAdapter> = {
  mysql: () => new MySQLAdapter(),
};

const databaseType: DatabaseType = "mysql";

export const db: DatabaseAdapter = adapters[databaseType]();