// Uso: node testes.js   (na mesma pasta do app.js)
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/app.js", "utf8");
const src = html.slice(html.indexOf("/*LOGIC_START*/"), html.indexOf("/*LOGIC_END*/"));
const L = new Function(src + "; return { calcINSS, calcIRRF, parseBR, calcFerias, calcDecimo, calcRescisao, calcFin, calcRendaFixa, simDividas, calcMEI, caixaResumo, parseISO, INSS, IR, MEI };")();
let falhas = 0;
const eq = (nome, got, want, tol = 0.011) => { const ok = Math.abs(got - want) <= tol; if (!ok) falhas++; console.log((ok ? "ok    " : "FALHOU") + " " + nome + " -> " + got + (ok ? "" : " (esperado " + want + ")")); };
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
const check = (nome, ok) => { if (!ok) falhas++; console.log((ok ? "ok    " : "FALHOU") + " " + nome); };
const pages = fs.readdirSync(__dirname).filter(name => name.endsWith(".html"));
const plain = text => text.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
for (const page of pages) {
  const source = fs.readFileSync(__dirname + "/" + page, "utf8");
  check(`${page}: favicon`, source.includes('rel="icon" type="image/svg+xml" href="favicon.svg"'));
  check(`${page}: Open Graph image`, source.includes('property="og:image" content="https://doctorbhr.github.io/conta-clara/og.png"'));
  check(`${page}: Twitter card`, source.includes('name="twitter:card" content="summary_large_image"'));
}
const calculators = ["index.html", "decimo-terceiro.html", "rescisao.html", "financiamento.html", "cdb-ou-poupanca.html", "dividas.html", "limite-mei.html", "meu-caixa.html"];
for (const page of calculators) {
  const source = fs.readFileSync(__dirname + "/" + page, "utf8");
  const view = source.match(/<html[^>]*data-view="([^"]+)"/)[1];
  const section = source.match(new RegExp(`<section class="view" id="v-${view}"[\\s\\S]*?<\\/section>`))[0];
  const expectedFaq = [...section.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(([, question, answer]) => [plain(question), plain(answer)]);
  const scripts = [...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  let graph = [];
  try { graph = JSON.parse(scripts[0][1])["@graph"]; } catch {}
  const application = graph.find(item => item["@type"] === "WebApplication");
  const faq = graph.find(item => item["@type"] === "FAQPage");
  check(`${page}: JSON-LD valid`, scripts.length === 1 && Array.isArray(graph));
  check(`${page}: free Portuguese finance app`, application?.applicationCategory === "FinanceApplication" && application?.inLanguage === "pt-BR" && application?.offers?.price === "0" && application?.offers?.priceCurrency === "BRL");
  check(`${page}: FAQ matches selected calculator`, JSON.stringify(faq?.mainEntity?.map(item => [item.name, item.acceptedAnswer.text])) === JSON.stringify(expectedFaq));
}
const pro = fs.readFileSync(__dirname + "/pro.html", "utf8");
check("pro.html: remains noindex without JSON-LD", pro.includes('<meta name="robots" content="noindex">') && !pro.includes('type="application/ld+json"'));
const sitemap = fs.readFileSync(__dirname + "/sitemap.xml", "utf8");
const sitemapUrls = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)];
check("sitemap: every URL has lastmod", sitemapUrls.length === 8 && sitemapUrls.every(([, url]) => /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(url)));
const og = fs.readFileSync(__dirname + "/og.png");
check("og.png: 1200x630 PNG", og.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && og.readUInt32BE(16) === 1200 && og.readUInt32BE(20) === 630);
console.log(falhas ? "\n" + falhas + " teste(s) falharam" : "\nTodos os testes passaram");
process.exit(falhas ? 1 : 0);
