import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import accountsRepository from "../src/modules/accounts/accounts.repository";
import { bearer, request } from "./helpers/http";

afterEach(() => mock.restoreAll());

describe("manejo de errores", () => {
  it("responde 400 a un JSON mal formado", async () => {
    const response = await request("/login", { method: "POST", body: "{roto" });

    assert.equal(response.status, 400);
    assert.equal(response.body.status, "error");
  });

  it("oculta el detalle de un error interno y lo registra", async () => {
    const log = mock.method(console, "error", () => {});
    mock.method(accountsRepository, "findAccountByUserId", async () => {
      throw new Error("Table 'accounts' doesn't exist");
    });

    const response = await request("/balance", { headers: bearer() });

    assert.equal(response.status, 500);
    assert.doesNotMatch(JSON.stringify(response.body), /accounts/);
    assert.equal(log.mock.callCount(), 1);
  });

  it("GET /health es público", async () => {
    const response = await request("/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "OK");
  });
});
