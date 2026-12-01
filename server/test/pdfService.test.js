import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { detectCurrency, parseBankStatementStr } from "../services/pdfService.js";

// All statement text below is fictitious.
const parse = (...lines) => parseBankStatementStr(lines.join("\n"));
const pick = (txs) => txs.map(({ date, description, amount }) => ({ date, description, amount }));

describe("Brazilian statements (current behaviour, must not change)", () => {
  test("full date, description and pt-BR amount", () => {
    assert.deepEqual(pick(parse("05/11/2026 PIX ENVIADO JOAO -1.234,56")), [
      { date: "05/11/2026", description: "PIX ENVIADO JOAO", amount: -1234.56 },
    ]);
  });

  test("card bill date without year", () => {
    assert.deepEqual(pick(parse("15/03 IFOOD RESTAURANTE 45,90")), [
      { date: "15/03", description: "IFOOD RESTAURANTE", amount: 45.9 },
    ]);
  });

  test("card bill date with Portuguese month", () => {
    assert.deepEqual(pick(parse("15 MAR UBER VIAGEM 12,30")), [
      { date: "15 MAR", description: "UBER VIAGEM", amount: 12.3 },
    ]);
  });

  test("debit written with a trailing minus", () => {
    assert.equal(parse("10/11/2026 TARIFA PACOTE 9,90-")[0].amount, -9.9);
  });

  test("balance and total lines are skipped", () => {
    assert.deepEqual(parse("SALDO ANTERIOR 1.000,00", "TOTAL DA FATURA 2.345,67"), []);
  });

  test("installment is detected", () => {
    const [tx] = parse("02/10 LOJA ONLINE PARC 02/10 150,00");
    assert.equal(tx.installment, "2/10");
    assert.equal(tx.amount, 150);
  });

  test("running balance at the end of the line stays out of the description", () => {
    assert.deepEqual(pick(parse("05/11/2026 PIX RECEBIDO MARIA 1.500,00 2.500,00")), [
      { date: "05/11/2026", description: "PIX RECEBIDO MARIA", amount: 1500 },
    ]);
  });

  test("amount over 1000 without a thousands separator", () => {
    assert.equal(parse("05/11/2026 ALUGUEL APTO 1234,56")[0].amount, 1234.56);
  });

  test("R$ prefix stays out of the description", () => {
    assert.deepEqual(pick(parse("05/11/2026 MERCADO BOM PRECO R$ 89,90")), [
      { date: "05/11/2026", description: "MERCADO BOM PRECO", amount: 89.9 },
    ]);
  });

  test("date on the previous line", () => {
    assert.deepEqual(pick(parse("06/11/2026", "PIX RECEBIDO MARIA 300,00")), [
      { date: "06/11/2026", description: "PIX RECEBIDO MARIA", amount: 300 },
    ]);
  });
});

describe("US and international statements", () => {
  test("amount with $ and thousands comma", () => {
    assert.deepEqual(pick(parse("11/04/2026 PAYROLL DEPOSIT ACME CORP $2,500.00")), [
      { date: "11/04/2026", description: "PAYROLL DEPOSIT ACME CORP", amount: 2500 },
    ]);
  });

  test("debit written as -$", () => {
    assert.deepEqual(pick(parse("11/05/2026 AMAZON MKTPLACE -$42.10")), [
      { date: "11/05/2026", description: "AMAZON MKTPLACE", amount: -42.1 },
    ]);
  });

  test("debit written as $-", () => {
    assert.equal(parse("11/05/2026 AMAZON MKTPLACE $-42.10")[0].amount, -42.1);
  });

  test("debit in parentheses", () => {
    assert.deepEqual(pick(parse("11/06/2026 SHELL OIL ($38.00)")), [
      { date: "11/06/2026", description: "SHELL OIL", amount: -38 },
    ]);
  });

  test("debit in parentheses without currency symbol", () => {
    assert.equal(parse("11/06/2026 SHELL OIL (1,038.00)")[0].amount, -1038);
  });

  test("running balance with $ stays out of the description", () => {
    assert.deepEqual(pick(parse("11/03/2026 STARBUCKS STORE 1234 -5.75 $1,994.25")), [
      { date: "11/03/2026", description: "STARBUCKS STORE 1234", amount: -5.75 },
    ]);
  });

  test("month name before the day", () => {
    assert.deepEqual(pick(parse("Nov 07 UBER TRIP 12.30")), [
      { date: "Nov 07", description: "UBER TRIP", amount: 12.3 },
    ]);
  });

  test("month name before the day with year", () => {
    assert.equal(parse("Nov 7, 2026 UBER TRIP 12.30")[0].date, "Nov 7, 2026");
  });

  test("ISO date", () => {
    assert.deepEqual(pick(parse("2026-11-07 NETFLIX.COM 15.49")), [
      { date: "2026-11-07", description: "NETFLIX.COM", amount: 15.49 },
    ]);
  });

  test("pound and euro amounts", () => {
    assert.equal(parse("07/11/2026 TESCO STORES -£23.40")[0].amount, -23.4);
    assert.equal(parse("07/11/2026 CARREFOUR -€1.234,50")[0].amount, -1234.5);
  });

  test("European date with dots is not read as an amount", () => {
    assert.deepEqual(pick(parse("07.11.2026 LIDL FILIALE -12,40")), [
      { date: "07.11.2026", description: "LIDL FILIALE", amount: -12.4 },
    ]);
  });

  test("US balance lines are skipped", () => {
    assert.deepEqual(parse("Beginning Balance $1,000.00", "Ending balance $2,345.67"), []);
  });
});

describe("detectCurrency", () => {
  test("Brazilian real", () => assert.equal(detectCurrency("MERCADO R$ 89,90\nPADARIA R$ 12,00"), "BRL"));
  test("US dollar", () => assert.equal(detectCurrency("AMAZON -$42.10\nPAYROLL $2,500.00"), "USD"));
  test("US$ prefix", () => assert.equal(detectCurrency("COMPRA US$ 15.00"), "USD"));
  test("euro", () => assert.equal(detectCurrency("CARREFOUR -€1.234,50"), "EUR"));
  test("pound", () => assert.equal(detectCurrency("TESCO -£23.40"), "GBP"));
  test("no symbol defaults to real", () => assert.equal(detectCurrency("05/11/2026 PIX 50,00"), "BRL"));
  test("the most frequent symbol wins", () =>
    assert.equal(detectCurrency("A $1.00\nB $2.00\nIOF R$ 0,38"), "USD"));
});
