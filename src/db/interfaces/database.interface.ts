export interface DatabaseConnection {
    execute<T = unknown>(
        sql: string,
        params?: unknown[]
    ): Promise<T>;

    beginTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    release(): void;
}

export interface DatabaseAdapter {
    query<T = unknown>(
        sql: string,
        params?: unknown[]
    ): Promise<T>;


    getConnection(): Promise<DatabaseConnection>;

    close(): Promise<void>;
}