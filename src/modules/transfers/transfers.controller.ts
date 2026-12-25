import type { RequestHandler } from "express";
import AppError from "../../shared/errors/app-error";
import createTransferSchema, { payeeDocumentSchema } from "./transfers.schema";
import transfersService from "./transfers.service";

const MAX_KEY_LENGTH = 64;

const transfer: RequestHandler = async (req, res) => {
  const input = createTransferSchema.parse(req.body);

  const idempotencyKey = req.get("Idempotency-Key") ?? null;

  //validamos la longitud maxima
  if (idempotencyKey && idempotencyKey.length > MAX_KEY_LENGTH) {
    throw new AppError(
      "La clave de idempotencia no puede superar 64 caracteres",
      400,
    );
  }

  const { userId } = res.locals;

  const result = await transfersService.transfer(userId, input, idempotencyKey);

  res.json(result);
};

const list: RequestHandler = async (_req, res) => {
  const { userId } = res.locals;

  const result = await transfersService.listTransfers(userId);

  res.status(200).json(result);
};

const getPayee: RequestHandler = async (req, res) => {
  const document = payeeDocumentSchema.parse(req.params.document);

  const { userId } = res.locals;

  const result = await transfersService.getPayee(userId, document);

  res.status(200).json(result);
};

export default {
  transfer,
  list,
  getPayee
};
