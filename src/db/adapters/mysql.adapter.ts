import mysql, { Pool, PoolConnection } from "mysql2/promise";

import {
  DatabaseAdapter,
  DatabaseConnection,
} from "../interfaces/database.interface";

import { environment  as env}  from "../../config/environment";

class MySQLConnection implements DatabaseConnection {
  constructor(private connection: PoolConnection) {}

  async execute<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
    const [rows] = await this.connection.execute(sql, params as any[]);

    return rows as T;
  }

  async beginTransaction(): Promise<void> {
    await this.connection.beginTransaction();
  }

  async commit(): Promise<void> {
    await this.connection.commit();
  }

  async rollback(): Promise<void> {
    await this.connection.rollback();
  }

  release(): void {
    this.connection.release();
  }
}

export class MySQLAdapter implements DatabaseAdapter {
  private pool: Pool;

  constructor() {
    this.pool = mysql.createPool({
      host: env.DATABASE.HOST,
      port: env.DATABASE.PORT,
      database: env.DATABASE.NAME,
      user: env.DATABASE.USER,
      password: env.DATABASE.PASSWORD,
      waitForConnections: true,
      allowPublicKeyRetrieval: true,
      connectionLimit: 20,
      queueLimit: 0,
    });
  }

  async query<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
    const [rows] = await this.pool.execute(sql, params as any[]);

    return rows as T;
  }

  async getConnection(): Promise<DatabaseConnection> {
    const connection = await this.pool.getConnection();
    return new MySQLConnection(connection);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
