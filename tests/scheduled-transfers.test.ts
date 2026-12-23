import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { db } from "../src/db/pool";
import accountsRepository from "../src/modules/accounts/accounts.repository";
import transfersRepository from "../src/modules/transfers/transfers.repository";
import transfersService from "../src/modules/transfers/transfers.service";

const first = { id: 1, user_id: 7, value: "80.50" };
const second = { id: 2, user_id: 8, value: "20.00" };

let steps: string[];

const step = (name: string) => async () => void steps.push(name);

function mockFinish(result = true) {
  return mock.method(transfersRepository, "finishTransfer", async () => {
    steps.push("finish");
    return result;
  });
}

function mockDue(...transfers: (typeof first)[]) {
  return mock.method(
    transfersRepository,
    "findDueTransfers",
    async () => transfers,
  );
}

function mockDebit(result: boolean) {
  return mock.method(accountsRepository, "debitAccount", async () => {
    steps.push("debit");
    return result;
  });
}

beforeEach(() => {
  steps = [];
  mock.method(db, "getConnection", async () => ({
    execute: async () => assert.fail("consulta no simulada"),
    beginTransaction: step("begin"),
    commit: step("commit"),
    rollback: step("rollback"),
    release: () => void steps.push("release"),
  }));
  mock.method(accountsRepository, "lockAccount", step("lock"));
});

afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

describe("transfersService.processDueTransfers", () => {
  it("busca las vencidas con la fecha de Bogotá", async () => {
    // En UTC ya es día 24.
    mock.timers.enable({
      apis: ["Date"],
      now: new Date("2026-12-24T01:30:00Z"),
    });
    const find = mockDue();

    await transfersService.processDueTransfers();

    assert.deepEqual(find.mock.calls[0]?.arguments, ["2026-12-23"]);
    assert.deepEqual(steps, []);
  });

  it("descuenta y completa en una transacción", async () => {
    mockDue(first);
    const debit = mockDebit(true);
    const finish = mockFinish();

    await transfersService.processDueTransfers();

    assert.deepEqual(steps, [
      "begin",
      "lock",
      "debit",
      "finish",
      "commit",
      "release",
    ]);
    assert.deepEqual((debit.mock.calls[0]?.arguments as unknown[]).slice(1), [
      "7",
      80.5,
    ]);
    assert.deepEqual((finish.mock.calls[0]?.arguments as unknown[]).slice(1), [
      1,
      "completed",
    ]);
  });

  it("registra como fallida la que no tiene saldo", async () => {
    mockDue(first);
    mockDebit(false);
    const finish = mockFinish();

    await transfersService.processDueTransfers();

    assert.equal(
      (finish.mock.calls[0]?.arguments as unknown[])[2],
      "failed",
    );
    assert.ok(steps.includes("commit"));
  });

  it("deshace el descuento si otro proceso ya la cerró", async () => {
    mockDue(first);
    mockDebit(true);
    mockFinish(false);

    await transfersService.processDueTransfers();

    assert.deepEqual(steps.slice(-2), ["rollback", "release"]);
    assert.ok(!steps.includes("commit"));
  });

  it("continúa con las demás si una falla", async () => {
    const log = mock.method(console, "error", () => {});
    mockDue(first, second);
    mockFinish();
    mock.method(
      accountsRepository,
      "debitAccount",
      async (_connection: unknown, userId: string) => {
        if (userId === "7") throw new Error("conexión perdida");
        return true;
      },
    );

    await transfersService.processDueTransfers();

    assert.equal(log.mock.callCount(), 1);
    assert.deepEqual(steps, [
      "begin",
      "lock",
      "rollback",
      "release",
      "begin",
      "lock",
      "finish",
      "commit",
      "release",
    ]);
  });
});
