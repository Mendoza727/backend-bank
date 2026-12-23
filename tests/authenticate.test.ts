import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import accountsRepository from "../src/modules/accounts/accounts.repository";
import { bearer, request } from "./helpers/http";

const account = { id: 10, currency: "COP", balance: "1500.75" };

afterEach(() => mock.restoreAll());

describe("rutas protegidas", () => {
  it("usa el usuario del token e ignora el de la URL", async () => {
    const find = mock.method(
      accountsRepository,
      "findAccountByUserId",
      async () => account,
    );

    const response = await request("/balance?userId=99", { headers: bearer() });

    assert.equal(response.status, 200);
    assert.deepEqual(find.mock.calls[0]?.arguments, ["1"]);
  });

  const rejected: Record<string, Record<string, string>> = {
    "sin token": {},
    "con otro esquema": { Authorization: "Basic abc" },
    "con un token ilegible": { Authorization: "Bearer abc" },
    "con un token vencido": bearer({ sub: "1" }, undefined, -5),
    "firmado con otro secreto": bearer({ sub: "1" }, "x".repeat(40)),
    "sin usuario en el token": bearer({}),
  };

  for (const [name, headers] of Object.entries(rejected)) {
    it(`responde 401 ${name}`, async () => {
      const find = mock.method(
        accountsRepository,
        "findAccountByUserId",
        async () => account,
      );

      const response = await request("/balance", { headers });

      assert.equal(response.status, 401);
      assert.equal(find.mock.callCount(), 0);
    });
  }

  it("protege también las transferencias", async () => {
    const create = await request("/transfer", { method: "POST", body: {} });
    const list = await request("/transferlist");

    assert.equal(create.status, 401);
    assert.equal(list.status, 401);
  });
});
