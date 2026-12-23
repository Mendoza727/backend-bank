import { db } from "../../db/pool";

interface Account {
  balance: string
  currency: string;
}

async function findAccountByUserId(userId: string): Promise<Account | null> {
  const rows = await db.query<Account[]>(
    `
            SELECT 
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

export default {
    findAccountByUserId
};