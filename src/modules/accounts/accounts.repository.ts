import type { ResultSetHeader } from "mysql2";
import type { DatabaseConnection } from "../../db/interfaces/database.interface";

import { db } from "../../db/pool";

interface Account {
  id: number;
  balance: string;
  currency: string;
}

async function findAccountByUserId(userId: string): Promise<Account | null> {
  const rows = await db.query<Account[]>(
    `
            SELECT 
                id,
                currency, 
                balance
            FROM accounts
            WHERE user_id = ?
            LIMIT 1
        `,
    [userId],
  );

  return rows[0] ?? null;
}

async function debitAccount(
  connection: DatabaseConnection,
  userId: string,
  value: number,
): Promise<boolean> {
  const result = await connection.execute<ResultSetHeader>(
    `
      UPDATE accounts
      SET balance = balance - ?
      WHERE user_id = ?
        AND balance >= ?
    `,
    [value, userId, value],
  );

  return result.affectedRows === 1;
}

export default {
    findAccountByUserId,
    debitAccount
};