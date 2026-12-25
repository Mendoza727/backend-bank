import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { db } from "../src/db/pool";
import accountsRepository from "../src/modules/accounts/accounts.repository";
import transfersRepository from "../src/modules/transfers/transfers.repository";
import transfersService from "../src/modules/transfers/transfers.service";

const input = {
  value: 80,
  currency: "COP",
  payeerDocument: "900000001",
  transferDate: "2026-12-23",
};

// Orden en que el service usa la base de datos.
let steps: string[];

const step =
  <T>(name: string, result: T) =>
  async () => {
    steps.push(name);
    return result;
  };

function mockDebit(result: boolean) {
  return mock.method(
    accountsRepository,
    "debitAccount",
    step("debit", result),
  );
}

beforeEach(() => {
  steps = [];

  // 8:30 p. m. del 23 en Bogotá; en UTC ya es día 24.
  mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-12-24T01:30:00Z"),
  });

  mock.method(db, "getConnection", async () => ({
    execute: async () => assert.fail("consulta no simulada"),
    beginTransaction: step("begin", undefined),
    commit: step("commit", undefined),
    rollback: step("rollback", undefined),
    release: () => void steps.push("release"),
  }));

  mock.method(accountsRepository, "findAccountByUserId", async () => ({
    id: 10,
    currency: "COP",
    balance: "100.00",
  }));
  mock.method(accountsRepository, "lockAccount", step("lock", undefined));
  mock.method(transfersRepository, "findPayeeByDocument", async () => ({
    document: "900000001",
    name: "Carlos",
  }));
  mock.method(transfersRepository, "findTransferByKey", step("find", null));
});

afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

describe("transfersService.transfer", () => {
  it("guarda y descuenta en una transacción si es para hoy", async () => {
    const create = mock.method(
      transfersRepository,
      "createTransfer",
      step("create", undefined),
    );
    const debit = mockDebit(true);

    const result = await transfersService.transfer("1", input, null);

    assert.deepEqual(result, { status: "success" });
    assert.deepEqual(steps, [
      "begin",
      "lock",
      "create",
      "debit",
      "commit",
      "release",
    ]);
    assert.deepEqual((create.mock.calls[0]?.arguments as unknown[])[1], {
      accountId: 10,
      value: 80,
      currency: "COP",
      payeeDocument: "900000001",
      payeeName: "Carlos",
      transferDate: "2026-12-23",
      status: "completed",
      idempotencyKey: null,
    });
    assert.deepEqual((debit.mock.calls[0]?.arguments as unknown[]).slice(1), [
      "1",
      80,
    ]);
  });

  it("agenda sin descontar si es para otro día", async () => {
    const create = mock.method(
      transfersRepository,
      "createTransfer",
      step("create", undefined),
    );
    mockDebit(true);

    await transfersService.transfer(
      "1",
      { ...input, transferDate: "2026-12-24" },
      null,
    );

    const saved = (create.mock.calls[0]?.arguments as unknown[])[1];
    assert.equal((saved as { status: string }).status, "scheduled");
    assert.deepEqual(steps, ["begin", "lock", "create", "commit", "release"]);
  });

  it("deshace todo si el saldo no alcanza", async () => {
    mock.method(
      transfersRepository,
      "createTransfer",
      step("create", undefined),
    );
    mockDebit(false);

    await assert.rejects(transfersService.transfer("1", input, null), {
      status: 400,
      message: "Saldo insuficiente",
    });
    assert.deepEqual(steps.slice(-2), ["rollback", "release"]);
    assert.ok(!steps.includes("commit"));
  });

  it("deshace todo y conserva el error si falla la base", async () => {
    mock.method(transfersRepository, "createTransfer", async () => {
      throw new Error("conexión perdida");
    });

    await assert.rejects(transfersService.transfer("1", input, null), {
      message: "conexión perdida",
    });
    assert.deepEqual(steps, ["begin", "lock", "rollback", "release"]);
  });

  it("rechaza una fecha pasada, otra moneda o un destinatario inexistente", async () => {
    await assert.rejects(
      transfersService.transfer(
        "1",
        { ...input, transferDate: "2026-12-22" },
        null,
      ),
      { status: 400 },
    );
    await assert.rejects(
      transfersService.transfer("1", { ...input, currency: "USD" }, null),
      { status: 400 },
    );

    mock.method(transfersRepository, "findPayeeByDocument", async () => null);
    await assert.rejects(transfersService.transfer("1", input, null), {
      status: 400,
    });

    assert.deepEqual(steps, []);
  });

  it("falla con 404 si el usuario no tiene cuenta", async () => {
    mock.method(accountsRepository, "findAccountByUserId", async () => null);

    await assert.rejects(transfersService.transfer("1", input, null), {
      status: 404,
    });
    assert.deepEqual(steps, []);
  });
});

describe("idempotencia", () => {
  const existing = {
    value: "80.00",
    payee_document: "900000001",
    transfer_date: "2026-12-23",
  };

  it("no cobra de nuevo un reintento y cierra la transacción", async () => {
    mock.method(
      transfersRepository,
      "findTransferByKey",
      step("find", existing),
    );

    const result = await transfersService.transfer("1", input, "clave");

    assert.deepEqual(result, { status: "success" });
    assert.deepEqual(steps, ["begin", "lock", "find", "commit", "release"]);
  });

  it("rechaza la misma clave con otros datos", async () => {
    for (const change of [
      { value: "10.00" },
      { payee_document: "900000002" },
      { transfer_date: "2026-12-24" },
    ]) {
      mock.method(
        transfersRepository,
        "findTransferByKey",
        step("find", { ...existing, ...change }),
      );

      await assert.rejects(transfersService.transfer("1", input, "clave"), {
        status: 400,
      });
    }

    assert.ok(!steps.includes("create"));
    assert.ok(!steps.includes("debit"));
  });
});

describe("destinatarios del usuario", () => {
  it("entrega el documento y el nombre, buscando solo entre los suyos", async () => {
    const find = mock.method(
      transfersRepository,
      "findPayeeByDocument",
      async () => ({ document: "900000001", name: "Carlos" }),
    );

    const payee = await transfersService.getPayee("7", "900000001");

    assert.deepEqual(payee, { document: "900000001", name: "Carlos" });
    assert.deepEqual(find.mock.calls[0]?.arguments, ["7", "900000001"]);
  });

  it("falla con 404 si el usuario no tiene ese destinatario", async () => {
    mock.method(transfersRepository, "findPayeeByDocument", async () => null);

    await assert.rejects(transfersService.getPayee("7", "900000001"), {
      status: 404,
      message: "El destinatario no existe",
    });
  });

  it("transferir también busca solo entre los del usuario", async () => {
    const find = mock.method(
      transfersRepository,
      "findPayeeByDocument",
      async () => null,
    );

    await assert.rejects(transfersService.transfer("7", input, null), {
      status: 400,
    });
    assert.deepEqual(find.mock.calls[0]?.arguments, ["7", "900000001"]);
  });
});

describe("transfersService.listTransfers", () => {
  it("entrega cada transferencia con la forma del contrato", async () => {
    mock.method(transfersRepository, "findTransfersByAccountId", async () => [
      {
        value: "80.50",
        currency: "COP",
        payee_document: "900000001",
        payee_name: "Carlos",
        transfer_date: "2026-12-23",
      },
    ]);

    assert.deepEqual(await transfersService.listTransfers("1"), [
      {
        value: 80.5,
        date: "2026-12-23",
        currency: "COP",
        payeer: { document: "900000001", name: "Carlos" },
      },
    ]);
  });

  it("devuelve una lista vacía si no hay transferencias", async () => {
    mock.method(
      transfersRepository,
      "findTransfersByAccountId",
      async () => [],
    );

    assert.deepEqual(await transfersService.listTransfers("1"), []);
  });
});
