// Uso: node testes.js   (na mesma pasta do app.js)
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/app.js", "utf8");
const src = html.slice(html.indexOf("/*LOGIC_START*/"), html.indexOf("/*LOGIC_END*/"));
const L = new Function(src + "; return { calcINSS, calcIRRF, parseBR, calcFerias, calcDecimo, calcRescisao, calcFin, calcRendaFixa, simDividas, calcMEI, caixaResumo, parseISO, INSS, IR, MEI };")();
let falhas = 0;
const eq = (nome, got, want, tol = 0.011) => { const ok = Math.abs(got - want) <= tol; if (!ok) falhas++; console.log((ok ? "ok    " : "FALHOU") + " " + nome + " -> " + got + (ok ? "" : " (esperado " + want + ")")); };
const check = (nome, ok, got, want) => { if (!ok) falhas++; console.log((ok ? "ok    " : "FALHOU") + " " + nome + " -> " + got + (ok ? "" : " (esperado " + want + ")")); };
// Valores esperados calculados a mão a partir das tabelas atuais. Se atualizar as tabelas, recalcule de forma independente.
eq("INSS sobre 1621,00", L.calcINSS(1621), 121.58, 0.02);
eq("INSS sobre 3000", L.calcINSS(3000), 248.60);
eq("INSS no teto", L.calcINSS(99999), L.calcINSS(L.INSS.teto));
eq("IRRF 3000 (isento)", L.calcIRRF(3000, L.calcINSS(3000), 0), 0);
eq("IRRF 5000 (isento pela redução)", L.calcIRRF(5000, L.calcINSS(5000), 0), 0);
eq("Férias 3000: líquido", L.calcFerias({ salario: 3000, extras: 0, vender: false, deps: 0 }).liquido, 3631.40);
eq("13º 3000: 2ª parcela", L.calcDecimo({ salario: 3000, extras: 0, meses: 12, deps: 0 }).p2, 1251.40);
eq("Price 40 mil, 48x, 1,5% a.m.: parcela", L.calcFin({ valor: 50000, entrada: 10000, meses: 48, taxa: 1.5, unidade: "mes", sistema: "price", extra: 0 }).primeira, 1175.00, 0.5);
eq("MEI 45 mil: usado", L.calcMEI({ fat: 45000, meses: 12, restam: 2, sm: 1621, tipo: "comercio" }).usado, 45000 / 81000, 0.0001);
eq("parseBR 3.500,50", L.parseBR("3.500,50"), 3500.5);
eq("parseBR 1.234.567", L.parseBR("1.234.567"), 1234567);
const rescisao = L.calcRescisao({
  salario: 1000, extras: 0, adm: { y: 2025, m: 1, d: 1 }, dem: { y: 2025, m: 1, d: 31 },
  tipo: "sem_justa", aviso: "trab", vencidas: 0, fgts: 0
});
eq("Rescisão 1000: saldo", rescisao.saldo, 1000);
eq("Rescisão 1000: líquido", rescisao.liquido, 1113.19);
const rescisaoZero = L.calcRescisao({
  salario: 0, extras: 0, adm: { y: 2025, m: 1, d: 1 }, dem: { y: 2025, m: 1, d: 1 },
  tipo: "justa", aviso: "trab", vencidas: 0, fgts: 0
});
eq("Rescisão salário zero: líquido", rescisaoZero.liquido, 0);

const rendaFixa = L.calcRendaFixa({ valor: 1000, meses: 12, cdi: 12, pctCdi: 100, selic: 10 });
eq("Renda fixa 1000, 12 meses: CDB líquido", rendaFixa.liqCdb, 1096);
eq("Renda fixa 1000, 12 meses: poupança", rendaFixa.poup, 1061.68);
const rendaFixaZero = L.calcRendaFixa({ valor: 0, meses: 12, cdi: 12, pctCdi: 100, selic: 10 });
eq("Renda fixa valor zero: CDB líquido", rendaFixaZero.liqCdb, 0);
eq("Renda fixa valor zero: poupança", rendaFixaZero.poup, 0);

const divida = L.simDividas([{ nome: "Cartão", saldo: 100, i: 0.1, min: 60 }], 0, "avalanche");
eq("Dívida 100 a 10%: meses", divida.meses, 2);
eq("Dívida 100 a 10%: juros", divida.juros, 15);
check("Dívida 100 a 10%: ordem", divida.ordem.join(", ") === "Cartão (mês 2)", divida.ordem.join(", "), "Cartão (mês 2)");
const dividasVazias = L.simDividas([], 0, "avalanche");
eq("Dívidas vazias: meses", dividasVazias.meses, 0);
eq("Dívidas vazias: juros", dividasVazias.juros, 0);
check("Dívidas vazias: quitada", dividasVazias.quitada, dividasVazias.quitada, true);

const caixa = L.caixaResumo([
  { id: 1, data: "2026-03-10", tipo: "entrada", valor: 100 },
  { id: 2, data: "2026-03-10", tipo: "saida", valor: 30 },
  { id: 3, data: "2026-02-01", tipo: "entrada", valor: 200 },
  { id: 4, data: "2026-04-02", tipo: "entrada", valor: 50 }
], "2026-03");
eq("Caixa março: entradas", caixa.ent, 100);
eq("Caixa março: saídas", caixa.sai, 30);
eq("Caixa ano: entradas", caixa.entAno, 350);
check("Caixa março: ordem", caixa.mes.map(it => it.id).join(",") === "2,1", caixa.mes.map(it => it.id).join(","), "2,1");
const caixaVazio = L.caixaResumo([], "2026-03");
eq("Caixa vazio: saldo", caixaVazio.saldo, 0);
eq("Caixa vazio: entradas no ano", caixaVazio.entAno, 0);
check("Caixa vazio: mês sem itens", caixaVazio.mes.length === 0, caixaVazio.mes.length, 0);
console.log(falhas ? "\n" + falhas + " teste(s) falharam" : "\nTodos os testes passaram");
process.exit(falhas ? 1 : 0);
