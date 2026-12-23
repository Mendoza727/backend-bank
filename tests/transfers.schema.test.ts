import assert from "node:assert/strict";
import { describe, it } from "node:test";
import createTransferSchema from "../src/modules/transfers/transfers.schema";

const valid = {
  value: 80.5,
  currency: "COP",
  payeerDocument: "900000001",
  transferDate: "2026-12-30",
};

describe("createTransferSchema", () => {
  it("acepta datos válidos y limpia el documento", () => {
    const result = createTransferSchema.parse({
      ...valid,
      payeerDocument: " 900000001 ",
    });

    assert.deepEqual(result, valid);
  });

  it("acepta los límites del valor", () => {
    for (const value of [0.01, 19.99, 999999999999.99]) {
      assert.ok(createTransferSchema.safeParse({ ...valid, value }).success);
    }
  });

  const invalid: Record<string, unknown[]> = {
    value: [0, -5, 1.005, "10", 1e15, undefined],
    currency: ["cop", "CO", "COPP", ""],
    payeerDocument: ["", "   ", "1".repeat(21), 900000001],
    transferDate: ["2026-02-30", "30/12/2026", ""],
  };

  for (const [field, values] of Object.entries(invalid)) {
    it(`rechaza ${field} inválido`, () => {
      for (const value of values) {
        const result = createTransferSchema.safeParse({
          ...valid,
          [field]: value,
        });
        assert.equal(result.success, false, `aceptó ${JSON.stringify(value)}`);
      }
    });
  }
});
