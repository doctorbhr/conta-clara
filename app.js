/*LOGIC_START*/
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

/* Parâmetros de referência (2026). Confira nas fontes oficiais antes de publicar. */
const INSS = { teto: 8475.55, faixas: [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]] };
const IR = {
  tabela: [[2428.80, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16], [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73]],
  simplificado: 607.20, dep: 189.59, isencaoAte: 5000, reducaoAte: 7350, redA: 978.62, redB: 0.133145
};

function calcINSS(base) {
  base = Math.min(Math.max(base, 0), INSS.teto);
  let prev = 0, t = 0;
  for (const [lim, al] of INSS.faixas) {
    if (base > prev) t += (Math.min(base, lim) - prev) * al;
    prev = lim;
  }
  return r2(t);
}

function calcIRRF(bruto, inss, deps) {
  const baseLegal = bruto - inss - deps * IR.dep;
  const baseSimp = bruto - IR.simplificado;
  const base = Math.max(0, Math.min(baseLegal, baseSimp));
  let imp = 0;
  for (const [lim, al, ded] of IR.tabela) { if (base <= lim) { imp = base * al - ded; break; } }
  imp = Math.max(0, imp);
  if (bruto <= IR.isencaoAte) imp = 0;
  else if (bruto <= IR.reducaoAte) imp = Math.max(0, imp - Math.max(0, IR.redA - IR.redB * bruto));
  return r2(imp);
}

function parseBR(s) {
  s = String(s == null ? "" : s).replace(/[R$\s]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else {
    const dots = (s.match(/\./g) || []).length;
    if (dots > 1) s = s.replace(/\./g, "");
    else if (dots === 1 && /^\d{1,3}\.\d{3}$/.test(s)) s = s.replace(".", "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function shareResultText(title, value, url) {
  return title + ": " + value + " " + url;
}

function calcFerias({ salario, extras, vender, deps }) {
  const base = salario + extras;
  const dias = vender ? 20 : 30;
  const ferias = base / 30 * dias;
  const terco = ferias / 3;
  const abono = vender ? base / 30 * 10 : 0;
  const abonoTerco = abono / 3;
  const trib = ferias + terco;
  const inss = calcINSS(trib);
  const ir = calcIRRF(trib, inss, deps);
  const bruto = trib + abono + abonoTerco;
  return { dias, ferias: r2(ferias), terco: r2(terco), abono: r2(abono), abonoTerco: r2(abonoTerco), bruto: r2(bruto), inss, ir, liquido: r2(bruto - inss - ir) };
}

function calcDecimo({ salario, extras, meses, deps }) {
  const base = salario + extras;
  const bruto = r2(base * meses / 12);
  const inss = calcINSS(bruto);
  const ir = calcIRRF(bruto, inss, deps);
  const p1 = r2(bruto / 2);
  const p2 = r2(bruto - inss - ir - p1);
  return { bruto, inss, ir, p1, p2, liquido: r2(bruto - inss - ir) };
}

/* Datas: sempre {y,m,d}, sem fuso horário */
function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) return null;
  const p = { y: +m[1], m: +m[2], d: +m[3] };
  const dt = new Date(p.y, p.m - 1, p.d);
  if (dt.getFullYear() !== p.y || dt.getMonth() !== p.m - 1 || dt.getDate() !== p.d) return null;
  return p;
}
const toDate = p => new Date(p.y, p.m - 1, p.d);
const addDays = (p, n) => { const dt = new Date(p.y, p.m - 1, p.d + n); return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() }; };
const daysInMonth = (y, m) => new Date(y, m, 0).getDate();
const cmpDate = (a, b) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);

function fullYears(a, b) {
  let y = b.y - a.y;
  if (b.m < a.m || (b.m === a.m && b.d < a.d)) y--;
  return Math.max(0, y);
}

/* 13º: cada mês com 15 dias ou mais trabalhados conta 1/12 */
function countAvos(start, end) {
  let n = 0, y = start.y, m = start.m;
  while (y < end.y || (y === end.y && m <= end.m)) {
    const first = (y === start.y && m === start.m) ? start.d : 1;
    const last = (y === end.y && m === end.m) ? end.d : daysInMonth(y, m);
    if (last - first + 1 >= 15) n++;
    m++; if (m > 12) { m = 1; y++; }
  }
  return n;
}

/* Férias proporcionais: meses completos desde o último aniversário + fração de 15 dias ou mais */
function avosFerias(start, end) {
  const e = addDays(end, 1), E = toDate(e);
  let months = (e.y - start.y) * 12 + (e.m - start.m);
  const anchor = k => new Date(start.y, start.m - 1 + k, start.d);
  while (months > 0 && anchor(months) > E) months--;
  const days = Math.round((E - anchor(months)) / 86400000);
  return months + (days >= 15 ? 1 : 0);
}

function calcRescisao(o) {
  const base = o.salario + o.extras;
  const anos = fullYears(o.adm, o.dem);
  const diasAvisoFull = Math.min(90, 30 + 3 * anos);
  let diasAviso = 0, projDias = 0, descontoAviso = 0;
  if (o.tipo === "sem_justa" && o.aviso === "indeniz") { diasAviso = diasAvisoFull; projDias = diasAvisoFull; }
  if (o.tipo === "acordo" && o.aviso === "indeniz") { diasAviso = diasAvisoFull / 2; projDias = Math.floor(diasAvisoFull / 2); }
  if (o.tipo === "pedido" && o.aviso === "indeniz") descontoAviso = base;
  const avisoVal = base / 30 * diasAviso;

  const diasSaldo = Math.min(30, o.dem.d);
  const saldo = base / 30 * diasSaldo;

  const fim = projDias > 0 ? addDays(o.dem, projDias) : o.dem;
  const temProp = o.tipo !== "justa";

  let avos13 = 0, v13 = 0, avosF = 0, vF = 0, vFterco = 0;
  if (temProp) {
    /* 13º: soma os avos de cada ano civil entre a demissão e o fim do aviso projetado */
    for (let yr = o.dem.y; yr <= fim.y; yr++) {
      const jan1 = { y: yr, m: 1, d: 1 }, dez31 = { y: yr, m: 12, d: 31 };
      const ini = cmpDate(o.adm, jan1) > 0 ? o.adm : jan1;
      const fimAno = cmpDate(fim, dez31) > 0 ? dez31 : fim;
      avos13 += countAvos(ini, fimAno);
    }
    v13 = base * avos13 / 12;
    /* Férias: parte do último aniversário de admissão antes da demissão */
    const n = fullYears(o.adm, o.dem);
    const anivDia = Math.min(o.adm.d, daysInMonth(o.adm.y + n, o.adm.m));
    const aniv = { y: o.adm.y + n, m: o.adm.m, d: anivDia };
    avosF = Math.min(24, avosFerias(aniv, fim));
    vF = base * avosF / 12;
    vFterco = vF / 3;
  }
  const vencidas = o.vencidas * base;
  const vencidasTerco = vencidas / 3;

  const pctMulta = o.tipo === "sem_justa" ? 0.4 : o.tipo === "acordo" ? 0.2 : 0;
  const multa = (o.fgts || 0) * pctMulta;

  const inssSaldo = calcINSS(saldo);
  const inss13 = calcINSS(v13);

  const proventos = saldo + avisoVal + v13 + vF + vFterco + vencidas + vencidasTerco + multa;
  const descontos = inssSaldo + inss13 + descontoAviso;
  return {
    anos, diasAvisoFull, diasAviso, diasSaldo, avos13, avosF, pctMulta,
    saldo: r2(saldo), aviso: r2(avisoVal), v13: r2(v13), vF: r2(vF), vFterco: r2(vFterco),
    vencidas: r2(vencidas), vencidasTerco: r2(vencidasTerco), multa: r2(multa),
    inssSaldo, inss13, descontoAviso: r2(descontoAviso),
    proventos: r2(proventos), descontos: r2(descontos), liquido: r2(proventos - descontos)
  };
}

function calcFin({ valor, entrada, meses, taxa, unidade, sistema, extra }) {
  const pv = valor - entrada;
  const i = unidade === "ano" ? Math.pow(1 + taxa / 100, 1 / 12) - 1 : taxa / 100;
  const rows = [];
  let saldo = pv;
  if (sistema === "price") {
    const pmt = i === 0 ? pv / meses : pv * i / (1 - Math.pow(1 + i, -meses));
    for (let k = 0; k < meses; k++) {
      const j = saldo * i, a = pmt - j; saldo -= a;
      rows.push({ j, a, p: pmt + extra });
    }
  } else {
    const a = pv / meses;
    for (let k = 0; k < meses; k++) {
      const j = saldo * i; saldo -= a;
      rows.push({ j, a, p: a + j + extra });
    }
  }
  const totalJuros = rows.reduce((s, r) => s + r.j, 0);
  const totalParcelas = rows.reduce((s, r) => s + r.p, 0);
  const anos = [];
  for (let k = 0; k < rows.length; k += 12) {
    const grp = rows.slice(k, k + 12);
    anos.push({ j: grp.reduce((s, r) => s + r.j, 0), a: grp.reduce((s, r) => s + r.a, 0), x: extra * grp.length });
  }
  return {
    pv: r2(pv), iMes: i, primeira: r2(rows[0].p), ultima: r2(rows[rows.length - 1].p),
    totalJuros: r2(totalJuros), totalParcelas: r2(totalParcelas), totalPago: r2(totalParcelas + entrada),
    razao: (totalParcelas + entrada) / valor, anos
  };
}

/* ---------- Renda fixa: CDB x poupança ---------- */
function calcRendaFixa({ valor, meses, cdi, pctCdi, selic }) {
  const dias = meses * 30;
  const aliq = dias <= 180 ? 0.225 : dias <= 360 ? 0.20 : dias <= 720 ? 0.175 : 0.15;
  const anual = cdi * pctCdi / 100;                       /* % a.a. do CDB */
  const mCdb = Math.pow(1 + anual / 100, 1 / 12) - 1;
  const brutoCdb = valor * Math.pow(1 + mCdb, meses);
  const rend = brutoCdb - valor, ir = rend * aliq;
  const liqCdb = valor + rend - ir;
  const mPoup = selic > 8.5 ? 0.005 : Math.pow(1 + 0.7 * selic / 100, 1 / 12) - 1;
  const poup = valor * Math.pow(1 + mPoup, meses);
  /* % do CDI a partir do qual o CDB líquido supera a poupança */
  const rendNec = (poup - valor) / (1 - aliq);
  const mNec = Math.pow(1 + rendNec / valor, 1 / meses) - 1;
  const anNec = (Math.pow(1 + mNec, 12) - 1) * 100;
  const pctEq = cdi > 0 ? anNec / cdi * 100 : NaN;
  return {
    aliq, brutoCdb: r2(brutoCdb), rend: r2(rend), ir: r2(ir), liqCdb: r2(liqCdb),
    poup: r2(poup), diff: r2(liqCdb - poup), pctEq, anualCdb: anual,
    regraPoup: selic > 8.5 ? "0,5% ao mês" : "70% da Selic"
  };
}

/* ---------- Dívidas: avalanche x bola de neve ---------- */
function simDividas(debts, extra, estrategia) {
  const ds = debts.map(d => ({ nome: d.nome, s: d.saldo, i: d.i, min: d.min }));
  const orcamento = ds.reduce((t, d) => t + d.min, 0) + extra;
  let meses = 0, juros = 0;
  const ordem = [];
  while (ds.some(d => d.s > 0.005) && meses < 600) {
    meses++;
    ds.forEach(d => { if (d.s > 0.005) { const j = d.s * d.i; d.s += j; juros += j; } });
    let sobra = orcamento;
    ds.forEach(d => { if (d.s > 0.005) { const p = Math.min(d.min, d.s); d.s -= p; sobra -= p; } });
    const alvo = ds.filter(d => d.s > 0.005).sort((a, b) =>
      estrategia === "avalanche" ? (b.i - a.i) || (a.s - b.s) : (a.s - b.s) || (b.i - a.i));
    for (const d of alvo) {
      if (sobra <= 0.005) break;
      const p = Math.min(sobra, d.s); d.s -= p; sobra -= p;
    }
    ds.forEach(d => { if (d.s <= 0.005 && !d.fim) { d.fim = meses; d.s = 0; ordem.push(d.nome + " (mês " + meses + ")"); } });
  }
  const quitada = !ds.some(d => d.s > 0.005);
  return { meses, juros: r2(juros), quitada, ordem };
}

/* ---------- Limite do MEI ---------- */
/* Limite anual do MEI: R$ 81 mil até 2026; LC 238/2026: R$ 110 mil em 2027 e R$ 140 mil a partir de 2028 */
const MEI = {
  limites: { 2026: 81000, 2027: 110000, 2028: 140000 },
  tolerancia: 0.20,
  limiteDoAno(ano) { return ano <= 2026 ? 81000 : ano === 2027 ? 110000 : 140000; },
  get limiteAnual() { return this.limiteDoAno(new Date().getFullYear()); }
};
function calcMEI({ fat, meses, restam, sm, tipo, ano }) {
  const limite = MEI.limiteDoAno(ano || new Date().getFullYear()) / 12 * meses;
  const usado = fat / limite;
  const restante = Math.max(0, limite - fat);
  const media = restam > 0 ? restante / restam : 0;
  const extra = tipo === "servicos" ? 5 : tipo === "ambos" ? 6 : 1;
  const das = r2(sm * 0.05 + extra);
  const excesso = Math.max(0, fat - limite);
  const zona = fat <= limite ? "dentro" : (fat <= limite * (1 + MEI.tolerancia) ? "tolerancia" : "acima");
  return { limite: r2(limite), usado, restante: r2(restante), media: r2(media), das, excesso: r2(excesso), zona, teto120: r2(limite * (1 + MEI.tolerancia)) };
}

/* ---------- Meu caixa ---------- */
function caixaResumo(items, ym) {
  const y = ym.slice(0, 4);
  let ent = 0, sai = 0, entAno = 0;
  const mes = [];
  items.forEach(it => {
    if (it.data.slice(0, 4) === y && it.tipo === "entrada") entAno += it.valor;
    if (it.data.slice(0, 7) === ym) {
      mes.push(it);
      if (it.tipo === "entrada") ent += it.valor; else sai += it.valor;
    }
  });
  mes.sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  return { ent: r2(ent), sai: r2(sai), saldo: r2(ent - sai), entAno: r2(entAno), mes };
}
/*LOGIC_END*/




(function () {
  "use strict";
  /* ===== CONFIGURAÇÃO (edite só aqui) =====
     interessadosUrl: link do formulário da lista de interessados (https://...). Opcional.
     parceriaUrl: link do formulário para contadores e empresas (https://...). Opcional.
     email: e-mail de contato. Se os links acima ficarem vazios, os botões usam este e-mail. */
  var CONFIG = window.CC_CONFIG || { interessadosUrl: "", parceriaUrl: "", email: "" };
  var $ = function (id) { return document.getElementById(id); };
  var BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var brl = function (n) { return BRL.format(n); };
  var num = function (id) { return parseBR($(id).value); };
  var opt = function (id) { var n = parseBR($(id).value); return Number.isFinite(n) ? n : 0; };
  var pct = function (n) { return (n * 100).toLocaleString("pt-BR", { maximumFractionDigits: 4 }) + "%"; };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function empty(box, title, msg, isErr) {
    box.textContent = "";
    var body = el("div", "receipt-body");
    var p = el("p", "empty");
    p.appendChild(el("strong", null, title));
    p.appendChild(document.createTextNode(msg));
    body.appendChild(p);
    if (isErr) { var e = el("p", "err", msg); p.removeChild(p.lastChild); body.appendChild(e); }
    box.appendChild(body);
    box.appendChild(el("div", "edge"));
  }

  function receipt(box, o) {
    box.textContent = "";
    var body = el("div", "receipt-body");
    body.appendChild(el("h2", null, o.title));
    var ul = el("ul", "lines");
    o.rows.forEach(function (r) {
      var li = el("li", "line " + (r.k || "plus"));
      if (r.k === "head") { li.textContent = r.label; }
      else {
        li.appendChild(el("span", "l", r.label));
        li.appendChild(el("span", "v", (r.k === "minus" ? "\u2212 " : "") + r.value));
      }
      ul.appendChild(li);
    });
    body.appendChild(ul);
    var t = el("div", "total");
    t.appendChild(el("span", "t-l", o.total.label));
    t.appendChild(el("strong", "t-v", o.total.value));
    body.appendChild(t);
    if (o.chart) body.appendChild(o.chart);
    if (o.notes && o.notes.length) {
      var n = el("ul", "notes");
      o.notes.forEach(function (x) { n.appendChild(el("li", null, x)); });
      body.appendChild(n);
    }
    if (o.share !== false) {
      var text = shareResultText(o.shareTitle || o.title, o.shareValue || o.total.value, location.href);
      var actions = el("div", "btn-row share-actions");
      var whatsapp = el("a", "btn primary", "Mandar no WhatsApp");
      whatsapp.href = "https://wa.me/?text=" + encodeURIComponent(text);
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener noreferrer";
      actions.appendChild(whatsapp);
      var copy = el("button", "btn", "Copiar resultado");
      copy.type = "button";
      var copyTimeout;
      copy.addEventListener("click", function () {
        var message = navigator.clipboard && navigator.clipboard.writeText
          ? navigator.clipboard.writeText(text).then(function () { return "Copiado"; }, function () { return "Não foi possível copiar"; })
          : Promise.resolve("Não foi possível copiar");
        message.then(function (label) {
          copy.textContent = label;
          clearTimeout(copyTimeout);
          copyTimeout = setTimeout(function () { copy.textContent = "Copiar resultado"; }, 2000);
        });
      });
      actions.appendChild(copy);
      body.appendChild(actions);
    }
    box.appendChild(body);
    box.appendChild(el("div", "edge"));
  }

  /* ---------- Férias ---------- */
  function runFerias() {
    var box = $("r-ferias"), sal = num("fe-sal");
    if (!(sal > 0)) return empty(box, "Seu holerite aparece aqui.", "Digite o salário bruto para ver a conta.");
    var r = calcFerias({ salario: sal, extras: opt("fe-ext"), vender: $("fe-vender").checked, deps: +$("fe-dep").value });
    var rows = [
      { label: "Férias (" + r.dias + " dias)", value: brl(r.ferias) },
      { label: "Um terço constitucional", value: brl(r.terco) }
    ];
    if (r.abono > 0) {
      rows.push({ label: "Abono de 10 dias vendidos", value: brl(r.abono) });
      rows.push({ label: "Um terço do abono", value: brl(r.abonoTerco) });
    }
    rows.push({ k: "sub", label: "Total bruto", value: brl(r.bruto) });
    rows.push({ k: "head", label: "Descontos estimados" });
    rows.push({ k: "minus", label: "INSS", value: brl(r.inss) });
    rows.push({ k: "minus", label: "Imposto de Renda", value: brl(r.ir) });
    var notes = ["Por lei, as férias são pagas até 2 dias antes do início do descanso."];
    if (r.abono > 0) notes.push("O abono pecuniário não tem INSS nem Imposto de Renda.");
    receipt(box, { title: "Férias", shareTitle: "Minhas férias", shareValue: brl(r.liquido) + " líquido", rows: rows, total: { label: "Você recebe, estimado", value: brl(r.liquido) }, notes: notes });
  }

  /* ---------- 13º ---------- */
  function runDecimo() {
    var box = $("r-decimo"), sal = num("dt-sal"), meses = parseInt($("dt-meses").value, 10);
    if (!(sal > 0)) return empty(box, "Seu holerite aparece aqui.", "Digite o salário bruto para ver a conta.");
    if (!(meses >= 1 && meses <= 12)) return empty(box, "Confira os meses.", "Informe de 1 a 12 meses trabalhados no ano.", true);
    var r = calcDecimo({ salario: sal, extras: opt("dt-ext"), meses: meses, deps: +$("dt-dep").value });
    receipt(box, {
      title: "13º salário",
      shareTitle: "Meu 13º salário",
      shareValue: brl(r.liquido) + " líquido",
      rows: [
        { label: "13º bruto (" + meses + "/12)", value: brl(r.bruto) },
        { k: "head", label: "Descontos estimados" },
        { k: "minus", label: "INSS", value: brl(r.inss) },
        { k: "minus", label: "Imposto de Renda", value: brl(r.ir) },
        { k: "head", label: "Como cai na conta" },
        { label: "1ª parcela, até 30 de novembro", value: brl(r.p1) },
        { label: "2ª parcela, até 20 de dezembro", value: brl(r.p2) }
      ],
      total: { label: "Total líquido, estimado", value: brl(r.liquido) },
      notes: ["A 1ª parcela vem sem descontos. Os descontos do ano inteiro saem na 2ª."]
    });
  }

  /* ---------- Rescisão ---------- */
  var AVISO_LABELS = {
    sem_justa: ["Trabalhado (cumpri o aviso)", "Indenizado (a empresa me dispensou de cumprir)"],
    acordo: ["Trabalhado (cumpri o aviso)", "Indenizado (a empresa me dispensou de cumprir)"],
    pedido: ["Cumpri o aviso", "Não cumpri o aviso"]
  };
  function syncAviso() {
    var t = $("re-tipo").value, wrap = $("re-aviso-wrap"), sel = $("re-aviso");
    if (t === "justa") { wrap.hidden = true; return; }
    wrap.hidden = false;
    var cur = sel.value || "trab", L = AVISO_LABELS[t];
    sel.textContent = "";
    [["trab", L[0]], ["indeniz", L[1]]].forEach(function (p) {
      var o = el("option", null, p[1]); o.value = p[0]; sel.appendChild(o);
    });
    sel.value = cur;
  }
  function runRescisao() {
    var box = $("r-rescisao"), tipo = $("re-tipo").value, sal = num("re-sal");
    var adm = parseISO($("re-adm").value), dem = parseISO($("re-dem").value);
    if (!adm || !dem || !(sal > 0)) return empty(box, "Seu holerite aparece aqui.", "Preencha as datas e o salário bruto para ver a conta.");
    if (cmpDate(dem, adm) < 0) return empty(box, "Confira as datas.", "A data de saída precisa ser depois da data de admissão.", true);
    var o = {
      tipo: tipo, adm: adm, dem: dem, salario: sal, extras: opt("re-ext"),
      aviso: tipo === "justa" ? "trab" : $("re-aviso").value,
      vencidas: +$("re-venc").value, fgts: opt("re-fgts")
    };
    var r = calcRescisao(o);
    var rows = [{ k: "head", label: "Verbas a receber" }];
    rows.push({ label: "Saldo de salário (" + r.diasSaldo + " dias)", value: brl(r.saldo) });
    if (r.aviso > 0) rows.push({ label: "Aviso prévio indenizado (" + String(r.diasAviso).replace(".", ",") + " dias)", value: brl(r.aviso) });
    if (tipo !== "justa") {
      rows.push({ label: "13º proporcional (" + r.avos13 + "/12)", value: brl(r.v13) });
      rows.push({ label: "Férias proporcionais (" + r.avosF + "/12)", value: brl(r.vF) });
      rows.push({ label: "Um terço das férias proporcionais", value: brl(r.vFterco) });
    }
    if (r.vencidas > 0) {
      rows.push({ label: "Férias vencidas", value: brl(r.vencidas) });
      rows.push({ label: "Um terço das férias vencidas", value: brl(r.vencidasTerco) });
    }
    if (r.pctMulta > 0) rows.push({ label: "Multa do FGTS (" + Math.round(r.pctMulta * 100) + "%)", value: brl(r.multa) });
    rows.push({ k: "sub", label: "Total bruto", value: brl(r.proventos) });
    rows.push({ k: "head", label: "Descontos estimados" });
    rows.push({ k: "minus", label: "INSS sobre o saldo de salário", value: brl(r.inssSaldo) });
    if (r.inss13 > 0) rows.push({ k: "minus", label: "INSS sobre o 13º", value: brl(r.inss13) });
    if (r.descontoAviso > 0) rows.push({ k: "minus", label: "Aviso prévio não cumprido", value: brl(r.descontoAviso) });

    var notes = ["Imposto de Renda sobre as verbas não está incluído e pode reduzir o valor."];
    if (tipo === "sem_justa") notes.push("Você pode sacar 100% do FGTS e pedir o seguro-desemprego, se cumprir os requisitos.");
    if (tipo === "acordo") notes.push("No acordo, o saque do FGTS é de até 80% e não há seguro-desemprego.");
    if (tipo === "pedido") notes.push("No pedido de demissão não há multa nem saque do FGTS.");
    if (tipo === "justa") notes.push("Na justa causa não há 13º e férias proporcionais, multa nem saque do FGTS.");
    if (r.pctMulta > 0 && !(o.fgts > 0)) notes.push("Informe o saldo do FGTS para incluir a multa na conta.");
    if (r.aviso > 0) notes.push("Com " + r.anos + (r.anos === 1 ? " ano" : " anos") + " de casa, o aviso completo seria de " + r.diasAvisoFull + " dias.");
    receipt(box, { title: "Rescisão", shareTitle: "Minha rescisão", shareValue: brl(r.liquido) + " líquido estimado antes do IR", rows: rows, total: { label: "Você recebe, antes do IR, estimado", value: brl(r.liquido) }, notes: notes });
  }

  /* ---------- Financiamento ---------- */
  function buildChart(anos) {
    var fig = el("div", "chart");
    fig.appendChild(el("p", "chart-title", "Para onde vai o dinheiro, ano a ano"));
    var max = 0;
    anos.forEach(function (a) { max = Math.max(max, a.j + a.a + a.x); });
    var bars = el("div", "bars");
    bars.setAttribute("role", "img");
    bars.setAttribute("aria-label", "Gráfico de barras com juros, amortização e tarifas pagos em cada ano. Juros no primeiro ano: " + brl(anos[0].j) + ". Juros no último ano: " + brl(anos[anos.length - 1].j) + ".");
    anos.forEach(function (a) {
      var b = el("div", "bar");
      [["seg-x", a.x], ["seg-a", a.a], ["seg-j", a.j]].forEach(function (s) {
        if (s[1] > 0) { var d = el("div", s[0]); d.style.height = (s[1] / max * 100) + "%"; b.appendChild(d); }
      });
      bars.appendChild(b);
    });
    fig.appendChild(bars);
    var ax = el("div", "axis");
    ax.appendChild(el("span", null, "Ano 1"));
    ax.appendChild(el("span", null, "Ano " + anos.length));
    fig.appendChild(ax);
    var lg = el("div", "legend");
    [["seg-a", "Principal"], ["seg-j", "Juros"]].forEach(function (p) {
      var s = el("span"); s.appendChild(el("i", p[0])); s.appendChild(document.createTextNode(p[1])); lg.appendChild(s);
    });
    fig.appendChild(lg);
    return fig;
  }
  function runFin() {
    var box = $("r-fin"), valor = num("fi-valor"), ent = opt("fi-ent"), meses = parseInt($("fi-meses").value, 10), taxa = num("fi-taxa");
    if (!(valor > 0) || !(meses >= 1) || !Number.isFinite(taxa)) return empty(box, "Seu extrato aparece aqui.", "Preencha valor, prazo e taxa de juros para ver a conta.");
    if (ent >= valor) return empty(box, "Confira a entrada.", "A entrada precisa ser menor que o valor do bem.", true);
    if (meses > 420) return empty(box, "Confira o prazo.", "Use um prazo de até 420 meses.", true);
    if (taxa < 0 || taxa > 100) return empty(box, "Confira a taxa.", "Informe uma taxa entre 0% e 100%.", true);
    var sis = $("fi-sis").value;
    var r = calcFin({ valor: valor, entrada: ent, meses: meses, taxa: taxa, unidade: $("fi-un").value, sistema: sis, extra: opt("fi-extra") });
    var rows = [
      { label: "Valor financiado", value: brl(r.pv) },
      { k: "sub", label: "Taxa mensal equivalente", value: pct(r.iMes) }
    ];
    if (sis === "price") rows.push({ label: "Parcela fixa", value: brl(r.primeira) });
    else {
      rows.push({ label: "Primeira parcela", value: brl(r.primeira) });
      rows.push({ label: "Última parcela", value: brl(r.ultima) });
    }
    rows.push({ label: "Total em juros", value: brl(r.totalJuros) });
    if (ent > 0) rows.push({ k: "sub", label: "Entrada", value: brl(ent) });
    var razao = r.razao.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    receipt(box, {
      title: "Financiamento",
      shareTitle: "Meu financiamento",
      shareValue: brl(r.totalPago) + " no total",
      rows: rows,
      total: { label: "Você paga no total, entrada inclusa", value: brl(r.totalPago) },
      chart: buildChart(r.anos),
      notes: ["Cada R$ 1,00 do bem custa R$ " + razao + " no fim do contrato.",
              "Não inclui IOF, seguros obrigatórios nem tarifas. Compare o CET de cada oferta antes de decidir."]
    });
  }


  /* ---------- Renda fixa ---------- */
  function runRF() {
    var box = $("r-rf"), valor = num("rf-valor"), meses = parseInt($("rf-meses").value, 10);
    var cdi = num("rf-cdi"), pc = num("rf-pct"), selic = num("rf-selic");
    if (!(valor > 0) || !(meses >= 1) || !Number.isFinite(cdi) || !Number.isFinite(pc) || !Number.isFinite(selic))
      return empty(box, "Sua comparação aparece aqui.", "Preencha valor, prazo, CDI, percentual do CDB e Selic.");
    if (meses > 600 || cdi < 0 || cdi > 100 || selic < 0 || selic > 100 || pc <= 0 || pc > 300)
      return empty(box, "Confira os números.", "Use prazo até 600 meses, taxas entre 0% e 100% e CDB entre 0% e 300% do CDI.", true);
    var r = calcRendaFixa({ valor: valor, meses: meses, cdi: cdi, pctCdi: pc, selic: selic });
    var vence = r.diff >= 0 ? "CDB" : "Poupança";
    var notes = [
      "Conteúdo educativo. Não é recomendação de investimento.",
      "IR do CDB neste prazo: " + (r.aliq * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "% sobre o rendimento. Regra da poupança usada: " + r.regraPoup + ".",
    ];
    if (Number.isFinite(r.pctEq)) notes.push("Neste prazo, o CDB passa a poupança a partir de cerca de " + r.pctEq.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + "% do CDI.");
    receipt(box, {
      title: "CDB x poupança",
      shareTitle: "Minha comparação CDB x poupança",
      shareValue: vence + " rende mais, diferença de " + brl(Math.abs(r.diff)),
      rows: [
        { k: "head", label: "CDB" },
        { label: "Valor bruto no fim do prazo", value: brl(r.brutoCdb) },
        { k: "sub", label: "Rendimento bruto", value: brl(r.rend) },
        { k: "minus", label: "Imposto de Renda", value: brl(r.ir) },
        { label: "Valor líquido do CDB", value: brl(r.liqCdb) },
        { k: "head", label: "Poupança" },
        { label: "Valor no fim do prazo", value: brl(r.poup) }
      ],
      total: { label: vence + " rende mais, diferença de", value: brl(Math.abs(r.diff)) },
      notes: notes
    });
  }

  /* ---------- Dívidas ---------- */
  function field(label, cls, ph, money, mode) {
    var lab = el("label", "f " + (cls || ""));
    lab.appendChild(el("span", null, label));
    var inp = el("input"); inp.placeholder = ph; inp.autocomplete = "off";
    if (mode) inp.inputMode = mode;
    if (money) { var w = el("div", "money"); w.appendChild(inp); lab.appendChild(w); } else lab.appendChild(inp);
    return { lab: lab, inp: inp };
  }
  function addDebt(nome, saldo, juros, min) {
    var row = el("div", "debt");
    var a = field("Nome da dívida", "span2", "Cartão de crédito", false);
    var b = field("Saldo devedor", "", "5.000,00", true, "decimal");
    var c = field("Juros ao mês (%)", "", "12", false, "decimal");
    var d = field("Parcela mínima por mês", "span2", "300,00", true, "decimal");
    a.inp.className = "d-nome"; b.inp.className = "d-saldo"; c.inp.className = "d-juros"; d.inp.className = "d-min";
    a.inp.value = nome || ""; b.inp.value = saldo || ""; c.inp.value = juros || ""; d.inp.value = min || "";
    var rm = el("button", "btn small", "Remover"); rm.type = "button";
    rm.addEventListener("click", function () { row.remove(); runDividas(); });
    [a, b, c, d].forEach(function (f) { row.appendChild(f.lab); });
    row.appendChild(rm);
    $("dv-list").appendChild(row);
  }
  function fmtMeses(n) {
    var a = Math.floor(n / 12), m = n % 12, p = [];
    if (a) p.push(a + (a === 1 ? " ano" : " anos"));
    if (m || !a) p.push(m + (m === 1 ? " mês" : " meses"));
    return p.join(" e ");
  }
  function runDividas() {
    var box = $("r-dividas"), debts = [], bad = false, i = 0;
    document.querySelectorAll("#dv-list .debt").forEach(function (row) {
      i++;
      var s = parseBR(row.querySelector(".d-saldo").value), j = parseBR(row.querySelector(".d-juros").value), m = parseBR(row.querySelector(".d-min").value);
      var nome = row.querySelector(".d-nome").value.trim() || ("Dívida " + i);
      if (!(s > 0) && !Number.isFinite(j) && !(m > 0)) return;
      if (!(s > 0) || !Number.isFinite(j) || j < 0 || j > 100 || !(m > 0)) { bad = true; return; }
      debts.push({ nome: nome, saldo: s, i: j / 100, min: m });
    });
    if (!debts.length && !bad) return empty(box, "Seu plano aparece aqui.", "Preencha saldo, juros e parcela mínima de pelo menos uma dívida.");
    if (bad) return empty(box, "Confira as dívidas.", "Cada dívida precisa de saldo, juros ao mês (de 0 a 100) e parcela mínima.", true);
    var extra = opt("dv-extra");
    var av = simDividas(debts, extra, "avalanche"), bn = simDividas(debts, extra, "bola");
    var base = simDividas(debts, 0, "avalanche");
    var total = debts.reduce(function (t, d) { return t + d.saldo; }, 0);
    var rows = [{ label: "Total devido hoje", value: brl(total) }];
    function block(titulo, s) {
      rows.push({ k: "head", label: titulo });
      if (!s.quitada) { rows.push({ label: "Prazo", value: "Não quita em 50 anos" }); return; }
      rows.push({ label: "Prazo para quitar", value: fmtMeses(s.meses) });
      rows.push({ label: "Juros pagos no total", value: brl(s.juros) });
    }
    block("Avalanche: juros mais altos primeiro", av);
    block("Bola de neve: menores saldos primeiro", bn);
    if (extra > 0) block("Só parcelas mínimas, sem valor extra", base);
    var best = av.quitada && (!bn.quitada || av.juros <= bn.juros) ? av : bn;
    var bestName = best === av ? "Avalanche" : "Bola de neve";
    var notes = [];
    if (!best.quitada) notes.push("Com esses valores, as parcelas não cobrem os juros. Aumente o valor extra ou negocie as taxas.");
    else {
      if (av.quitada && bn.quitada) {
        var dif = Math.abs(av.juros - bn.juros);
        notes.push(dif < 0.01 ? "Com essas dívidas, as duas estratégias dão o mesmo resultado." : "A diferença de juros entre as duas estratégias é de " + brl(dif) + ".");
      }
      if (best.ordem.length) notes.push("Ordem de quitação: " + best.ordem.join(", ") + ".");
      if (extra > 0 && base.quitada) notes.push("O valor extra economiza " + brl(base.juros - best.juros) + " em juros.");
    }
    notes.push("Antes de pagar, tente negociar taxa e prazo. Conteúdo educativo, não é aconselhamento financeiro.");
    receipt(box, {
      title: "Plano para quitar",
      shareTitle: "Meu plano para quitar dívidas",
      shareValue: best.quitada ? fmtMeses(best.meses) : "Não quita",
      rows: rows,
      total: best.quitada ? { label: "Melhor caminho: " + bestName + ", livre das dívidas em", value: fmtMeses(best.meses) } : { label: "Resultado", value: "Não quita" },
      notes: notes
    });
  }

  /* ---------- MEI ---------- */
  function runMEI() {
    var box = $("r-mei"), fat = num("mei-fat"), meses = parseInt($("mei-meses").value, 10), restam = parseInt($("mei-restam").value, 10), sm = num("mei-sm");
    if (!Number.isFinite(fat) || fat < 0) return empty(box, "Seu painel aparece aqui.", "Digite o faturamento acumulado no ano para ver a conta.");
    if (!(meses >= 1 && meses <= 12) || !(restam >= 0 && restam <= 12) || !(sm > 0)) return empty(box, "Confira os campos.", "Use de 1 a 12 meses de atividade, de 0 a 12 meses restantes e um salário mínimo válido.", true);
    var r = calcMEI({ fat: fat, meses: meses, restam: restam, sm: sm, tipo: $("mei-tipo").value });
    var rows = [
      { label: "Limite no ano", value: brl(r.limite) },
      { label: "Faturamento até agora", value: brl(fat) },
      { label: "Ainda cabe no limite", value: brl(r.restante) }
    ];
    if (restam > 0 && r.restante > 0) rows.push({ label: "Média possível por mês até dezembro", value: brl(r.media) });
    if (r.excesso > 0) rows.push({ k: "minus", label: "Acima do limite", value: brl(r.excesso) });
    rows.push({ k: "sub", label: "Limite com tolerância de 20%", value: brl(r.teto120) });
    rows.push({ k: "head", label: "DAS mensal estimado" });
    rows.push({ label: "Valor do DAS", value: brl(r.das) });
    var notes = [];
    if (r.zona === "dentro") notes.push("Você está dentro do limite.");
    if (r.zona === "tolerancia") notes.push("Acima do limite em até 20%: você continua MEI, mas paga o DAS complementar sobre o excesso.");
    if (r.zona === "acima") notes.push("Acima de 20% do limite: o desenquadramento vale desde o início do ano. Procure um contador.");
    notes.push("Confirme o limite e o salário mínimo vigentes no Portal do Empreendedor.");
    var tot = el("span"); void tot;
    receipt(box, { title: "Limite do MEI", shareTitle: "Meu limite do MEI", shareValue: (r.usado * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "% do limite usado", rows: rows, total: { label: "Você já usou do limite", value: (r.usado * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%" }, notes: notes });
    var body = box.querySelector(".total");
    var m = el("div", "meter"), bar = el("i", r.usado > 1 ? "over" : ""); bar.style.width = Math.min(100, r.usado * 100) + "%"; m.appendChild(bar);
    var cap = el("div", "meter-cap"); cap.appendChild(el("span", null, "0")); cap.appendChild(el("span", null, "Limite"));
    body.insertAdjacentElement("afterend", cap); body.insertAdjacentElement("afterend", m);
  }

  addDebt("Cartão de crédito", "", "", "");
  addDebt("Empréstimo", "", "", "");
  $("dv-add").addEventListener("click", function () {
    if (document.querySelectorAll("#dv-list .debt").length >= 8) return;
    addDebt("", "", "", ""); runDividas();
  });
  $("mei-restam").value = String(12 - new Date().getMonth());
  try { var pend = sessionStorage.getItem("cc-mei-fat"); if (pend && !$("mei-fat").value) { $("mei-fat").value = pend; sessionStorage.removeItem("cc-mei-fat"); } } catch (e) {}


  /* ---------- Meu caixa ---------- */
  var KEY = "cc-caixa-v1", itens = [], semArmazenamento = false;
  function itemOk(x) { return x && (x.tipo === "entrada" || x.tipo === "saida") && typeof x.valor === "number" && typeof x.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.data) && typeof x.id === "number"; }
  function carregar() {
    try { var s = localStorage.getItem(KEY); if (s) { var a = JSON.parse(s); if (Array.isArray(a)) itens = a.filter(itemOk).map(function (x) { return { id: x.id, tipo: x.tipo, valor: x.valor, data: x.data, cat: String(x.cat || ""), desc: String(x.desc || "") }; }); } }
    catch (e) { semArmazenamento = true; }
  }
  function salvar() { try { localStorage.setItem(KEY, JSON.stringify(itens)); } catch (e) { semArmazenamento = true; } }
  var CATS = {
    entrada: ["Vendas", "Serviços", "Outras entradas"],
    saida: ["Compras e materiais", "DAS e impostos", "Aluguel e contas", "Marketing", "Transporte", "Retirada pessoal", "Outras saídas"]
  };
  function syncCats() {
    var t = $("cx-tipo").value, sel = $("cx-cat"), cur = sel.value;
    sel.textContent = "";
    CATS[t].forEach(function (c) { var o = el("option", null, c); o.value = c; sel.appendChild(o); });
    if (CATS[t].indexOf(cur) >= 0) sel.value = cur;
  }
  function hoje() { var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function msg(t) { var m = $("cx-msg"); if (t) { m.textContent = t; m.hidden = false; } else m.hidden = true; }
  function dataBR(s) { return s.slice(8, 10) + "/" + s.slice(5, 7); }
  function runCaixa() {
    var box = $("r-caixa"), ym = $("cx-mes").value;
    if (!/^\d{4}-\d{2}$/.test(ym)) return empty(box, "Seu caixa aparece aqui.", "Escolha o mês em análise.");
    var r = caixaResumo(itens, ym);
    var lista = $("cx-list"); lista.textContent = "";
    r.mes.forEach(function (it) {
      var li = el("li");
      li.appendChild(el("span", "d", it.desc || it.cat || (it.tipo === "entrada" ? "Entrada" : "Saída")));
      li.appendChild(el("span", "val " + (it.tipo === "entrada" ? "in" : "out"), (it.tipo === "entrada" ? "+ " : "\u2212 ") + brl(it.valor)));
      li.appendChild(el("span", "m", dataBR(it.data) + (it.cat ? " \u00b7 " + it.cat : "")));
      var rm = el("button", "btn small", "Remover"); rm.type = "button";
      rm.setAttribute("aria-label", "Remover lançamento de " + brl(it.valor));
      rm.addEventListener("click", function () { itens = itens.filter(function (x) { return x.id !== it.id; }); salvar(); runCaixa(); });
      li.appendChild(rm);
      lista.appendChild(li);
    });
    $("cx-store").textContent = semArmazenamento
      ? "Este navegador não permitiu salvar. Os lançamentos somem quando você fechar a página."
      : "Seus lançamentos ficam salvos só neste navegador. Se você limpar os dados do navegador, eles somem.";
    if (!r.mes.length) {
      empty(box, "Nenhum lançamento neste mês.", "Adicione uma entrada ou uma saída para ver o saldo.");
      return;
    }
    receipt(box, {
      title: "Resumo do mês",
      share: false,
      rows: [
        { label: "Entradas", value: brl(r.ent) },
        { k: "minus", label: "Saídas", value: brl(r.sai) },
        { k: "sub", label: "Lançamentos no mês", value: String(r.mes.length) },
        { k: "head", label: "No ano" },
        { label: "Entradas no ano (faturamento)", value: brl(r.entAno) }
      ],
      total: { label: r.saldo >= 0 ? "Sobrou no mês" : "Faltou no mês", value: brl(Math.abs(r.saldo)) },
      notes: ["O faturamento do MEI conta só o que entra com venda ou serviço. Revise as entradas antes de usar no limite."]
    });
    var body = box.querySelector(".receipt-body");
    var wrap = el("div", "btn-row"), b = el("button", "btn primary small", "Levar para o Limite do MEI"); b.type = "button";
    b.addEventListener("click", function () {
      var val = r.entAno.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      try { sessionStorage.setItem("cc-mei-fat", val); } catch (e) {}
      $("mei-fat").value = val; runMEI();
      if (FORCED) location.href = "limite-mei.html"; else location.hash = "mei";
    });
    wrap.appendChild(b); body.appendChild(wrap);
  }
  $("cx-tipo").addEventListener("input", syncCats);
  $("cx-add").addEventListener("click", function () {
    var v = num("cx-valor"), data = $("cx-data").value;
    if (!(v > 0)) return msg("Digite um valor maior que zero.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !parseISO(data)) return msg("Escolha uma data válida.");
    msg("");
    itens.push({ id: Date.now() + Math.floor(Math.random() * 1000), tipo: $("cx-tipo").value, valor: r2(v), data: data, cat: $("cx-cat").value, desc: $("cx-desc").value.trim().slice(0, 80) });
    salvar();
    $("cx-valor").value = ""; $("cx-desc").value = "";
    $("cx-mes").value = data.slice(0, 7);
    runCaixa(); $("cx-valor").focus();
  });
  carregar(); syncCats();
  $("cx-data").value = hoje(); $("cx-mes").value = hoje().slice(0, 7);

  var RUN = { ferias: runFerias, decimo: runDecimo, rescisao: runRescisao, fin: runFin, rf: runRF, dividas: runDividas, mei: runMEI, caixa: runCaixa };

  document.addEventListener("input", function (e) {
    var sec = e.target.closest ? e.target.closest("[data-calc]") : null;
    if (!sec) return;
    if (e.target.id === "re-tipo") syncAviso();
    RUN[sec.getAttribute("data-calc")]();
  });

  /* Dependentes */
  ["fe-dep", "dt-dep"].forEach(function (id) {
    for (var i = 0; i <= 6; i++) { var o = el("option", null, i === 0 ? "Nenhum" : String(i)); o.value = String(i); $(id).appendChild(o); }
  });
  syncAviso();

  /* Navegação por #hash */
  var VIEWS = ["ferias", "decimo-terceiro", "rescisao", "financiamento", "renda-fixa", "dividas", "mei", "caixa", "pro"];
  var FORCED = document.documentElement.getAttribute("data-view");
  var TITLES = {
    "ferias": "Calculadora de férias",
    "decimo-terceiro": "Calculadora de 13º salário",
    "rescisao": "Calculadora de rescisão",
    "financiamento": "Calculadora de financiamento",
    "renda-fixa": "CDB ou poupança: qual rende mais",
    "dividas": "Qual dívida pagar primeiro",
    "mei": "Limite do MEI",
    "caixa": "Meu caixa",
    "pro": "Conta Clara Pro"
  };
  function route() {
    var v = FORCED || location.hash.slice(1);
    if (VIEWS.indexOf(v) < 0) v = VIEWS[0];
    VIEWS.forEach(function (id) {
      $("v-" + id).hidden = id !== v;
      var a = $("n-" + id);
      if (id === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (!FORCED) document.title = TITLES[v] + " | Conta Clara";
  }
  window.addEventListener("hashchange", route);
  route();
  /* ---------- Marca própria (versão para parceiros) ---------- */
  (function () {
    var C = window.CC_CONFIG || {}, hex = /^#[0-9a-fA-F]{6}$/, css = "";
    function setVar(name, val) {
      css += ":root,:root[data-theme=\"dark\"]{" + name + ":" + val + "}@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]){" + name + ":" + val + "}}";
    }
    if (hex.test(C.corPrincipal || "")) setVar("--accent", C.corPrincipal);
    if (hex.test(C.corDestaque || "")) setVar("--hl", C.corDestaque);
    if (css) { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }
    if (typeof C.marca === "string" && C.marca.trim()) {
      var b = document.querySelector(".brand"); if (b) b.textContent = C.marca.trim();
      document.title = document.title.replace(/Conta Clara/g, C.marca.trim());
    }
    var hide = Array.isArray(C.ocultar) ? C.ocultar : [];
    hide.forEach(function (id) { var n = $("n-" + id); if (n) n.hidden = true; });
    if (FORCED && hide.indexOf(FORCED) >= 0 && FORCED !== VIEWS[0]) location.replace("index.html");
  })();
  Object.keys(RUN).forEach(function (k) { RUN[k](); });
  (function () {
    var https = function (u) { return /^https:\/\//.test(u || ""); };
    var mail = function (subj) { return CONFIG.email ? "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent(subj) : ""; };
    var a = https(CONFIG.interessadosUrl) ? CONFIG.interessadosUrl : mail("Quero ser avisado sobre o Conta Clara Pro");
    var b = https(CONFIG.parceriaUrl) ? CONFIG.parceriaUrl : mail("Parceria: calculadoras no meu site");
    if (a) { $("pro-lista").href = a; $("pro-lista").hidden = false; }
    if (b) { $("pro-parceria").href = b; $("pro-parceria").hidden = false; }
    if (!a && !b) $("pro-soon").hidden = false;
  })();

  /* Tabelas de referência no rodapé */
  function fx(n) { return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fillTable(id, head, rows) {
    var t = $(id); t.textContent = "";
    var tr = el("tr"); head.forEach(function (h) { tr.appendChild(el("th", null, h)); }); t.appendChild(tr);
    rows.forEach(function (r) { var x = el("tr"); r.forEach(function (c) { x.appendChild(el("td", null, c)); }); t.appendChild(x); });
  }
  var prev = 0, inssRows = INSS.faixas.map(function (f) {
    var row = ["R$ " + fx(prev + (prev ? 0.01 : 0)) + " a R$ " + fx(f[0]), (f[1] * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%"];
    prev = f[0]; return row;
  });
  fillTable("tab-inss", ["INSS: faixa mensal", "Alíquota"], inssRows);
  var irRows = IR.tabela.map(function (f, i) {
    var before = i === 0 ? 0 : IR.tabela[i - 1][0] + 0.01;
    return [f[0] === Infinity ? "Acima de R$ " + fx(before - 0.01) : "R$ " + fx(before) + " a R$ " + fx(f[0]), (f[1] * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%", "R$ " + fx(f[2])];
  });
  fillTable("tab-misc", ["Outras regras", "Valor usado"], [
    ["MEI: limite anual", "R$ " + fx(MEI.limiteAnual)],
    ["MEI: tolerância sobre o limite", (MEI.tolerancia * 100) + "%"],
    ["Poupança", "0,5% ao mês se a Selic > 8,5% ao ano; senão 70% da Selic"],
    ["IR em renda fixa", "22,5% até 180 dias; 20% até 360; 17,5% até 720; 15% acima"]
  ]);
  fillTable("tab-ir", ["IR: base mensal", "Alíquota", "Parcela a deduzir"], irRows);
})();
