import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { db } from "../src/db/pool";
import transfersRepository from "../src/modules/transfers/transfers.repository";

afterEach(() => mock.restoreAll());

describe("transfersRepository.findPayeeByDocument", () => {
  it("la consulta filtra por usuario y documento", async () => {
    const query = mock.method(db, "query", async () => []);

    await transfersRepository.findPayeeByDocument("7", "900000001");

    const [sql, params] = query.mock.calls[0]?.arguments as unknown[];
    assert.match(String(sql), /user_id = \? AND document = \?/);
    assert.deepEqual(params, ["7", "900000001"]);
  });
});
