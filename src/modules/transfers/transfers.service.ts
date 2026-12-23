import { z } from "zod";

import { db } from "../../db/pool";
import AppError from "../../shared/errors/app-error";
import accountsRepository from "../accounts/accounts.repository";
import transfersRepository from "./transfers.repository";
import createTransferSchema from "./transfers.schema";

type TransferInput = z.infer<typeof createTransferSchema>;

async function transfer(
  userId: string,
  input: TransferInput,
  idempotencyKey: string | null,
) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
  }).format(new Date());

  // 1. Si la fecha ya pasó → 400
  if (input.transferDate < today) {
    throw new AppError("La fecha de transferencia ya pasó", 400);
  }

  // 2. Buscar al destinatario; si no existe → 400
  const payee = await transfersRepository.findPayeeByDocument(
    input.payeerDocument,
  );

  if (!payee) {
    throw new AppError("El destinatario no existe", 400);
  }

  // 3. Buscar la cuenta; si no existe → 404
  const account = await accountsRepository.findAccountByUserId(userId);

  if (!account) {
    throw new AppError("No hay ninguna cuenta asociada a este usuario", 404);
  }

  // 4. Si la moneda no es la de la cuenta → 400
  if (account.currency !== input.currency) {
    throw new AppError(
      "La moneda de la transferencia no coincide con la de la cuenta",
      400,
    );
  }

  // Determinar el estado antes de iniciar la transacción.
  const status = input.transferDate === today ? "completed" : "scheduled";

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await accountsRepository.lockAccount(connection, userId);

    // Comprobar si la transferencia ya fue procesada.
    if (idempotencyKey) {
      const existing = await transfersRepository.findTransferByKey(
        connection,
        account.id,
        idempotencyKey,
      );

      if (existing) {
        const isSameTransfer =
          Number(existing.value) === input.value &&
          existing.payee_document === input.payeerDocument &&
          existing.transfer_date === input.transferDate;

        if (!isSameTransfer) {
          throw new AppError(
            "La clave de idempotencia ya fue utilizada para otra transferencia",
            400,
          );
        }

        await connection.commit();

        return {
          status: "success",
        };
      }
    }

    await transfersRepository.createTransfer(connection, {
      accountId: account.id,
      value: input.value,
      currency: input.currency,
      payeeDocument: input.payeerDocument,
      payeeName: payee.name,
      transferDate: input.transferDate,
      status,
      idempotencyKey,
    });

    // Solo descontamos dinero cuando la transferencia es para hoy.
    if (status === "completed") {
      const debited = await accountsRepository.debitAccount(
        connection,
        userId,
        input.value,
      );

      if (!debited) {
        throw new AppError("Saldo insuficiente", 400);
      }
    }

    await connection.commit();

    return {
      status: "success",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listTransfers(userId: string) {
  const account = await accountsRepository.findAccountByUserId(userId);

  if (!account) {
    throw new AppError("No hay ninguna cuenta asociada a este usuario", 404);
  }

  const transfers = await transfersRepository.findTransfersByAccountId(
    account.id,
  );

  return transfers.map((transfer) => ({
    value: Number(transfer.value),
    date: transfer.transfer_date,
    currency: transfer.currency,
    payeer: {
      document: transfer.payee_document,
      name: transfer.payee_name,
    },
  }));
}

export default {
  transfer,
  listTransfers,
};
