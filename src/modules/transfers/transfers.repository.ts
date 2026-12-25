import { db } from "../../db/pool";
import type { DatabaseConnection } from "../../db/interfaces/database.interface";
import type { ResultSetHeader } from "mysql2";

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

export interface DueTransfer {
  id: number;
  user_id: number;
  value: string;
}

async function findPayeeByDocument(
  userId: string,
  document: string,
): Promise<Payee | null> {
  const rows = await db.query<Payee[]>(
    `
            SELECT 
                document,
                name 
            FROM payees
            WHERE user_id = ? AND document = ?
            LIMIT 1
        `,
    [userId, document],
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

async function findDueTransfers(today: string): Promise<DueTransfer[]> {
  return db.query<DueTransfer[]>(
    `
      SELECT t.id, a.user_id, t.value
      FROM transfers t
      JOIN accounts a ON a.id = t.account_id
      WHERE t.status = 'scheduled'
        AND t.transfer_date <= ?
      ORDER BY t.id
    `,
    [today],
  );
}

async function finishTransfer(
  connection: DatabaseConnection,
  id: number,
  status: "completed" | "failed",
): Promise<boolean> {
  const result = await connection.execute<ResultSetHeader>(
    `
      UPDATE transfers
      SET status = ?
      WHERE id = ? AND status = 'scheduled'
    `,
    [status, id],
  );

  return result.affectedRows === 1;
}

export default {
  findPayeeByDocument,
  createTransfer,
  findTransferByKey,
  findTransfersByAccountId,
  findDueTransfers,
  finishTransfer
};
