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

interface ExistingTransfer {
  value: string;
  payee_document: string;
  transfer_date: string;
}

interface TransferRow {
  value: string;
  currency: string;
  payee_document: string;
  payee_name: string;
  transfer_date: string;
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

async function findTransferByKey(
  connection: DatabaseConnection,
  accountId: number,
  idempotencyKey: string,
): Promise<ExistingTransfer | null> {
  const rows = await connection.execute<ExistingTransfer[]>(
    `
        SELECT
          value,
          payee_document,
          DATE_FORMAT(transfer_date, '%Y-%m-%d') AS transfer_date
        FROM transfers
        WHERE account_id = ? AND idempotency_key = ?
        LIMIT 1
      `,
    [accountId, idempotencyKey],
  );

  return rows[0] ?? null;
}

async function findTransfersByAccountId(
  accountId: number,
): Promise<TransferRow[]> {
  return db.query<TransferRow[]>(
    `
      SELECT
        value,
        currency,
        payee_document,
        payee_name,
        DATE_FORMAT(transfer_date, '%Y-%m-%d') AS transfer_date
      FROM transfers
      WHERE account_id = ?
        AND status <> 'failed'
      ORDER BY id DESC
    `,
    [accountId],
  );
}

export default {
  findPayeeByDocument,
  createTransfer,
  findTransferByKey,
  findTransfersByAccountId
};
