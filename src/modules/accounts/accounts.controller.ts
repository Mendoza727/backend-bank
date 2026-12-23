import type { RequestHandler } from "express";
import accountsService from "./accounts.service";

const getAccount: RequestHandler = async (_req, res) => {
  const { userId } = res.locals;

  const result = await accountsService.getBalance(userId);

  res.json(result);
};

export default {
  getAccount,
};