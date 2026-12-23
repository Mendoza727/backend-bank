import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import accountsRepository from "../src/modules/accounts/accounts.repository";
import accountsService from "../src/modules/accounts/accounts.service";

afterEach(() => mock.restoreAll());

describe("accountsService.getBalance", () => {
  it("entrega el saldo como número y conserva los decimales", async () => {
    mock.method(accountsRepository, "findAccountByUserId", async () => ({
      id: 10,
      currency: "COP",
      balance: "1500.75",
    }));

    assert.deepEqual(await accountsService.getBalance("1"), {
      currency: "COP",
      accountBalance: 1500.75,
    });
  });

  it("falla con 404 si el usuario no tiene cuenta", async () => {
    mock.method(accountsRepository, "findAccountByUserId", async () => null);

    await assert.rejects(accountsService.getBalance("1"), { status: 404 });
  });
});
