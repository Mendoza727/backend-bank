
import { db } from "../../db/pool";

interface Payee {
  document: string;
  name: string;
}

async function findPayeeByDocument(document: string): Promise<Payee | null> {
  const rows = await db.query<Payee[]>(
    `
            SELECT 
                document,
                name 
            FROM payees
            WHERE document = ?
            LIMIT 1
        `,
    [document],
  );

  return rows[0] ?? null;
}

export default {
  findPayeeByDocument
};
