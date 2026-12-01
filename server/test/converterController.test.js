import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { renderOutput } from "../controllers/converterController.js";

const tx = [{ date: "11/03/2026", description: "STARBUCKS", amount: -5.75 }];

describe("renderOutput", () => {
  test("OFX carries the statement currency", () => {
    const out = renderOutput("ofx", tx, { currency: "USD" });
    assert.match(out.buffer.toString(), /<CURDEF>USD\n/);
  });

  test("OFX defaults to BRL", () => {
    assert.match(renderOutput("ofx", tx).buffer.toString(), /<CURDEF>BRL\n/);
  });

  test("CSV still follows the site language", () => {
    const out = renderOutput("csv", tx, { locale: "en" });
    assert.match(out.buffer.toString(), /"date","description","amount"/);
  });

  test("currency never becomes a CSV column", () => {
    const out = renderOutput("csv", tx, { currency: "USD" });
    assert.doesNotMatch(out.buffer.toString(), /currency/);
  });
});
