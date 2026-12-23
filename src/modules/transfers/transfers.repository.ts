import { db } from "../../db/pool";
import type { DatabaseConnection } from "../../db/interfaces/database.interface";

interface Payee {
  document: string;
  name: string;
}

interface NewTransfer {
  accountId: number;
  value: number;
  currency: string;
  payeeDocument: string;
  payeeName: string;
  transferDate: string;
  status: "scheduled" | "completed";
  idempotencyKey: string | null;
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

async function createTransfer(
  connection: DatabaseConnection,
  transfer: NewTransfer,
): Promise<void> {
  await connection.execute(
    `
        INSERT INTO transfers (
          account_id,
          value,
          currency,
          payee_document,
          payee_name,
          transfer_date,
          status,
          idempotency_key
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
    [
      transfer.accountId,
      transfer.value,
      transfer.currency,
      transfer.payeeDocument,
      transfer.payeeName,
      transfer.transferDate,
      transfer.status,
      transfer.idempotencyKey,
    ],
  );
}

export default {
  findPayeeByDocument,
  createTransfer,
};
