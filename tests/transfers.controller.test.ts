import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import transfersService from "../src/modules/transfers/transfers.service";
import { bearer, request } from "./helpers/http";

const body = {
  value: 80,
  currency: "COP",
  payeerDocument: "900000001",
  transferDate: "2026-12-30",
};

const send = (headers: Record<string, string> = {}, data: unknown = body) =>
  request("/transfer", {
    method: "POST",
    headers: { ...bearer(), ...headers },
    body: data,
  });

function mockTransfer() {
  return mock.method(transfersService, "transfer", async () => ({
    status: "success",
  }));
}

afterEach(() => mock.restoreAll());

describe("POST /transfer", () => {
  it("entrega al service el usuario, los datos y la clave", async () => {
    const transfer = mockTransfer();

    const response = await send({ "Idempotency-Key": "abc" });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { status: "success" });
    assert.deepEqual(transfer.mock.calls[0]?.arguments, ["1", body, "abc"]);
  });

  it("la clave es opcional", async () => {
    const transfer = mockTransfer();

    await send();

    assert.deepEqual(transfer.mock.calls[0]?.arguments, ["1", body, null]);
  });

  it("acepta claves de hasta 64 caracteres", async () => {
    const transfer = mockTransfer();

    const max = await send({ "Idempotency-Key": "x".repeat(64) });
    const tooLong = await send({ "Idempotency-Key": "x".repeat(65) });

    assert.equal(max.status, 200);
    assert.equal(tooLong.status, 400);
    assert.equal(transfer.mock.callCount(), 1);
  });

  it("responde 400 a datos inválidos sin llegar al service", async () => {
    const transfer = mockTransfer();

    const response = await send({}, { ...body, value: "80" });

    assert.equal(response.status, 400);
    assert.equal(transfer.mock.callCount(), 0);
  });
});

describe("GET /payees/:document", () => {
  const mockPayee = () =>
    mock.method(transfersService, "getPayee", async () => ({
      document: "900000001",
      name: "Carlos",
    }));

  it("entrega el destinatario del usuario del token", async () => {
    const getPayee = mockPayee();

    const response = await request("/payees/900000001", { headers: bearer() });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { document: "900000001", name: "Carlos" });
    assert.deepEqual(getPayee.mock.calls[0]?.arguments, ["1", "900000001"]);
  });

  it("rechaza sin token o con un documento demasiado largo", async () => {
    const getPayee = mockPayee();

    const noToken = await request("/payees/900000001");
    const tooLong = await request(`/payees/${"9".repeat(21)}`, {
      headers: bearer(),
    });

    assert.equal(noToken.status, 401);
    assert.equal(tooLong.status, 400);
    assert.equal(getPayee.mock.callCount(), 0);
  });
});
