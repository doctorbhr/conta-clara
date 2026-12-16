// Uso: node testes.js   (na mesma pasta do app.js)
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/app.js", "utf8");
const src = html.slice(html.indexOf("/*LOGIC_START*/"), html.indexOf("/*LOGIC_END*/"));
const L = new Function(src + "; return { calcINSS, calcIRRF, calcSalarioLiquido, parseBR, calcFerias, calcDecimo, calcRescisao, calcFin, calcRendaFixa, simDividas, calcMEI, caixaResumo, parseISO, INSS, IR, MEI };")();
let falhas = 0;
const eq = (nome, got, want, tol = 0.011) => { const ok = Math.abs(got - want) <= tol; if (!ok) falhas++; console.log((ok ? "ok    " : "FALHOU") + " " + nome + " -> " + got + (ok ? "" : " (esperado " + want + ")")); };
// Valores esperados calculados a mão a partir das tabelas atuais. Se atualizar as tabelas, recalcule de forma independente.
eq("INSS sobre 1621,00", L.calcINSS(1621), 121.58, 0.02);
eq("INSS sobre 3000", L.calcINSS(3000), 248.60);
eq("INSS no teto", L.calcINSS(99999), L.calcINSS(L.INSS.teto));
eq("IRRF 3000 (isento)", L.calcIRRF(3000, L.calcINSS(3000), 0), 0);
eq("IRRF 5000 (isento pela redução)", L.calcIRRF(5000, L.calcINSS(5000), 0), 0);
const salarioLiquido = L.calcSalarioLiquido({ salario: 6000, extras: 500, deps: 1, outrosDescontos: 100 });
eq("Salário líquido 6.000 + 500: bruto", salarioLiquido.bruto, 6500);
eq("Salário líquido 6.000 + 500: INSS", salarioLiquido.inss, 711.51);
eq("Salário líquido 6.000 + 500: IRRF", salarioLiquido.ir, 517.79);
eq("Salário líquido 6.000 + 500: outros descontos", salarioLiquido.outrosDescontos, 100);
eq("Salário líquido 6.000 + 500: líquido", salarioLiquido.liquido, 5170.70);
eq("Férias 3000: líquido", L.calcFerias({ salario: 3000, extras: 0, vender: false, deps: 0 }).liquido, 3631.40);
eq("13º 3000: 2ª parcela", L.calcDecimo({ salario: 3000, extras: 0, meses: 12, deps: 0 }).p2, 1251.40);
eq("Price 40 mil, 48x, 1,5% a.m.: parcela", L.calcFin({ valor: 50000, entrada: 10000, meses: 48, taxa: 1.5, unidade: "mes", sistema: "price", extra: 0 }).primeira, 1175.00, 0.5);
eq("MEI 45 mil: usado", L.calcMEI({ fat: 45000, meses: 12, restam: 2, sm: 1621, tipo: "comercio" }).usado, 45000 / 81000, 0.0001);
eq("parseBR 3.500,50", L.parseBR("3.500,50"), 3500.5);
eq("parseBR 1.234.567", L.parseBR("1.234.567"), 1234567);
console.log(falhas ? "\n" + falhas + " teste(s) falharam" : "\nTodos os testes passaram");
process.exit(falhas ? 1 : 0);
