import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FALLBACK_INCLUSION_FEE, inclusionFee, inclusionFeeFor, MAX_INCLUSION_FEE, MIN_INCLUSION_FEE } from "./inclusion-fee";

describe("the inclusion fee bid", () => {
  it("is twice the network's p90", () => {
    assert.equal(inclusionFeeFor("200"), "400");
    assert.equal(inclusionFeeFor(1234), "2468");
  });

  it("is never below the minimum or above the cap", () => {
    assert.equal(inclusionFeeFor("10"), String(MIN_INCLUSION_FEE));
    assert.equal(inclusionFeeFor("1000000"), String(MAX_INCLUSION_FEE));
  });

  it("falls back when the statistics are missing or unreadable", async () => {
    assert.equal(inclusionFeeFor("not a number"), String(FALLBACK_INCLUSION_FEE));
    assert.equal(inclusionFeeFor("0"), String(FALLBACK_INCLUSION_FEE));
    const failing = { getFeeStats: () => Promise.reject(new Error("429")) };
    assert.equal(await inclusionFee(failing), String(FALLBACK_INCLUSION_FEE));
    const ok = { getFeeStats: () => Promise.resolve({ sorobanInclusionFee: { p90: "200" } }) };
    assert.equal(await inclusionFee(ok), "400");
  });
});
