import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { convertToOfx, toOfxDate } from "../services/conversionService.js";

const NOW = new Date("2026-12-01T12:00:00Z");
const postedDates = (ofx) => [...ofx.matchAll(/<DTPOSTED>(\d{8})/g)].map((m) => m[1]);

describe("toOfxDate (current Brazilian behaviour, must not change)", () => {
  test("day/month/year", () => assert.equal(toOfxDate("05/11/2026", NOW), "20261105"));
  test("day/month/two-digit year", () => assert.equal(toOfxDate("05/11/26", NOW), "20261105"));
  test("day and Portuguese month", () => assert.equal(toOfxDate("15 MAR 2026", NOW), "20260315"));
  test("day/month without year uses the current year", () => assert.equal(toOfxDate("15/03", NOW), "20260315"));
  test("unknown text", () => assert.equal(toOfxDate("ontem", NOW), null));
});

describe("toOfxDate (international formats)", () => {
  test("ISO date", () => assert.equal(toOfxDate("2026-11-07", NOW), "20261107"));
  test("European date with dots", () => assert.equal(toOfxDate("07.11.2026", NOW), "20261107"));
  test("month name first with year", () => assert.equal(toOfxDate("Nov 7, 2026", NOW), "20261107"));
  test("month name first without year", () => assert.equal(toOfxDate("Nov 07", NOW), "20261107"));
  test("month/day/year when asked for month first", () =>
    assert.equal(toOfxDate("11/03/2026", NOW, { monthFirst: true }), "20261103"));
});

describe("convertToOfx date order", () => {
  test("a day above 12 in second position marks the statement as month/day", () => {
    const ofx = convertToOfx(
      [
        { date: "11/03/2026", description: "STARBUCKS", amount: -5.75 },
        { date: "11/25/2026", description: "PAYROLL", amount: 2500 },
      ],
      NOW,
    );
    assert.deepEqual(postedDates(ofx), ["20261103", "20261125"]);
  });

  test("Brazilian statements stay day/month", () => {
    const ofx = convertToOfx(
      [
        { date: "03/11/2026", description: "PADARIA", amount: -5.75 },
        { date: "25/11/2026", description: "SALARIO", amount: 2500 },
      ],
      NOW,
    );
    assert.deepEqual(postedDates(ofx), ["20261103", "20261125"]);
  });

  test("ambiguous dates default to day/month", () => {
    const ofx = convertToOfx([{ date: "03/11/2026", description: "X", amount: 1 }], NOW);
    assert.deepEqual(postedDates(ofx), ["20261103"]);
  });
});

describe("convertToOfx currency", () => {
  const tx = [{ date: "11/03/2026", description: "STARBUCKS", amount: -5.75 }];
  test("defaults to Brazilian real in Portuguese", () => {
    const ofx = convertToOfx(tx, NOW);
    assert.match(ofx, /<CURDEF>BRL\n/);
    assert.match(ofx, /<LANGUAGE>POR\n/);
  });
  test("uses the statement currency", () => {
    const ofx = convertToOfx(tx, NOW, { currency: "USD" });
    assert.match(ofx, /<CURDEF>USD\n/);
    assert.match(ofx, /<LANGUAGE>ENG\n/);
  });
});
