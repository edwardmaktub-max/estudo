/*
 * SOBRE O CONCURSO (v2.26): tudo sobre o Técnico de Operação da Petrobras (e Transpetro).
 * Os dados ficam em sobre_dados.js (window.SOBRE). Aqui: as seções, a calculadora de salário, a régua de notas e o mapa.
 */
(function () {
  "use strict";
  const { esc } = window.Modulos;
  const S = () => window.SOBRE;
  let secao = "inicio", ufSel = "PE", cidSel = "ipojuca", ordem = "km", visitas = 10, formatoSim = null, radarCache = null, anoSel = "geral", diaPer = "1d", diaTag = "", diaBusca = "";
  const diaCache = {};
  const TAGS = { concurso: "📢 Concurso/vagas", producao: "🛢️ Produção", dividendos: "💰 Dividendos/ações", combustivel: "⛽ Combustível", unidades: "🏭 Refinarias/plataformas" };
  const PARADAS = new Set("petrobras de da do das dos e em no na nos nas para por com que o a os as um uma se ao à sobre após mais diz pode tem ser são até sem como entre vai após será r$ us$ bi mi 2025 2026 nova novo novos novas hoje anos após".split(" "));
  let mostrarRumor = localStorage.getItem("SobreRumor") !== "0";   // v2.29: dados não confirmados aparecem, com aviso
  const calc = { regime: "turno", anos: 0, avanco: 2.5, inflacao: 0, petros: 8, dep: 0, plr: 52000 };

  const brl = (v) => "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const brl0 = (v) => "R$ " + Math.round(v).toLocaleString("pt-BR");
  const card = "bg-slate-900/70 border border-slate-800 rounded-3xl p-6";
  const h = (t, ic) => `<h3 class="text-lg font-black text-white mb-4"><i class="fa-solid ${ic} text-[#fbbf24] mr-2"></i>${t}</h3>`;
  const CONF = { oficial: ["oficial", "bg-emerald-500/20 text-emerald-300"], imprensa: ["imprensa/sites", "bg-sky-500/20 text-sky-300"], estimativa: ["estimativa", "bg-orange-500/20 text-orange-300"], rumor: ["⚠ não confirmado", "bg-rose-500/20 text-rose-300"] };
  const vis = (x) => mostrarRumor || (x.conf || x[1]) !== "rumor";
  const selo = (c) => c && CONF[c] ? `<span class="text-[9px] font-black uppercase px-2 py-0.5 rounded ${CONF[c][1]}" title="De onde veio a informação">${CONF[c][0]}</span>` : "";
  const fonte = (k) => S().fontes[k] ? `<button data-link="${esc(S().fontes[k][1])}" class="text-[10px] text-slate-500 hover:text-[#fbbf24] underline">fonte: ${esc(S().fontes[k][0])}</button>` : "";

  const SECOES = [
    ["inicio", "Resumo", "fa-house"], ["diario", "Petrobras hoje", "fa-newspaper"], ["radar", "Radar de editais", "fa-tower-broadcast"], ["salario", "Salário e calculadora", "fa-calculator"],
    ["beneficios", "Benefícios", "fa-gift"], ["prova", "A prova e as notas", "fa-file-pen"], ["conteudo", "O que cai e seus pontos", "fa-list-check"],
    ["historico", "Editais e vagas (ano a ano)", "fa-clock-rotate-left"], ["palpites", "Palpites", "fa-wand-magic-sparkles"], ["numeros", "Petrobras em números", "fa-chart-column"],
    ["requisitos", "Cursos e requisitos", "fa-graduation-cap"], ["trabalho", "O trabalho e a rotina", "fa-helmet-safety"], ["comentarios", "O que dizem", "fa-comments"],
    ["mapa", "Onde trabalhar (mapa)", "fa-map-location-dot"], ["transpetro", "Transpetro", "fa-ship"],
    ["bizus", "Bizus", "fa-lightbulb"], ["checklist", "Checklist", "fa-square-check"], ["duvidas", "Dúvidas e glossário", "fa-circle-question"],
    ["inspiracao", "Inspiração", "fa-fire"], ["fontes", "Fontes", "fa-link"],
  ];

  // ------------------------------------------------------------------ impostos (estimativa)
  // shortcut: INSS 2025 e IRPF 2026 (isenção até R$ 5.000) fixos aqui; atualizar quando mudarem as tabelas
  function inss(b) {
    const f = [[1518, 0.075], [2793.88, 0.09], [4190.83, 0.12], [8157.41, 0.14]];
    let ant = 0, t = 0;
    for (const [lim, a] of f) { if (b > ant) t += (Math.min(b, lim) - ant) * a; ant = lim; }
    return t;
  }
  function irMensal(base, bruto) {
    const f = [[2428.8, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16], [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73]];
    const [, a, d] = f.find(([lim]) => base <= lim);
    let ir = Math.max(0, base * a - d);
    if (bruto <= 5000) ir = 0;                                                  // Lei 15.270/2025
    else if (bruto <= 7350) ir = Math.max(0, ir - (978.62 - 0.133145 * bruto));
    return ir;
  }
  function irPLR(v) {   // tabela exclusiva da PLR
    const f = [[7640.8, 0, 0], [9922.28, 0.075, 573.06], [13167, 0.15, 1317.23], [16380.38, 0.225, 2304.76], [Infinity, 0.275, 3123.78]];
    const [, a, d] = f.find(([lim]) => v <= lim);
    return Math.max(0, v * a - d);
  }
  function salarioNoAno(n) {
    const r = S().salario.regimes.find((x) => x.id === calc.regime);
    const bruto = r.total * Math.pow(1 + calc.avanco / 100, n) * Math.pow(1 + calc.inflacao / 100, n);
    const i = inss(bruto), p = bruto * calc.petros / 100;
    const ir = irMensal(Math.max(0, bruto - i - p - 189.59 * calc.dep), bruto);
    const liq = bruto - i - p - ir;
    const plr = calc.plr * Math.pow(1 + calc.inflacao / 100, n);
    const va = 2083.85 * 12;
    const anual = 13 * liq + liq / 3 + (plr - irPLR(plr)) + va;
    return { bruto, inss: i, petros: p, ir, liq, plr, va, anual, petrosEmpresa: p };
  }

  // ------------------------------------------------------------------ seções
  function inicio() {
    const s = S(), r = s.salario.regimes;
    return `<div class="${card} bg-gradient-to-br from-emerald-900/40 to-slate-900">
        <div class="text-[11px] font-black text-emerald-300 uppercase tracking-widest">Técnico(a) de Operação Júnior · Petrobras</div>
        <h2 class="text-3xl font-black text-white mt-1">Tudo sobre o seu concurso</h2>
        <p class="text-slate-300 mt-2">Pesquisado em ${esc(s.atualizado)} em editais, no acordo coletivo, na Cebraspe, na Cesgranrio e em sites de concurso. Cada informação diz de onde veio.</p>
        <div class="grid sm:grid-cols-3 gap-3 mt-5">
          ${r.map((x) => `<div class="bg-slate-950/60 rounded-2xl p-4 border border-slate-800"><div class="text-[10px] text-slate-400 uppercase font-bold">${esc(x.nome)}</div><div class="text-2xl font-black text-white mt-1">${brl0(x.total)}</div><div class="text-[10px] text-slate-500">por mês, no início (estimativa ACT 2025-27)</div></div>`).join("")}
        </div>
        <div class="grid sm:grid-cols-4 gap-3 mt-3 text-center">
          <div class="bg-slate-950/60 rounded-2xl p-3"><div class="text-xl font-black text-[#fbbf24]">R$ 52 mil</div><div class="text-[10px] text-slate-400">piso da PLR 2025</div></div>
          <div class="bg-slate-950/60 rounded-2xl p-3"><div class="text-xl font-black text-[#fbbf24]">2.286</div><div class="text-[10px] text-slate-400">vagas de Operação nos últimos 6 concursos</div></div>
          <div class="bg-slate-950/60 rounded-2xl p-3"><div class="text-xl font-black text-[#fbbf24]">14 x 21</div><div class="text-[10px] text-slate-400">escala do embarque</div></div>
          <div class="bg-slate-950/60 rounded-2xl p-3"><div class="text-xl font-black text-[#fbbf24]">17/06/2027</div><div class="text-[10px] text-slate-400">fim da validade do concurso atual</div></div>
        </div></div>
      <div class="${card}">${h("Situação agora", "fa-satellite-dish")}
        <div class="space-y-3">${s.situacao.filter(vis).map((x) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
          <div class="flex flex-wrap items-center gap-2"><b class="text-white">${esc(x.t)}</b>${selo(x.conf)}</div>
          <p class="text-sm text-slate-300 mt-1">${esc(x.d)}</p>${fonte(x.fonte)}</div>`).join("")}</div></div>`;
  }

  function salario() {
    const s = S().salario, r = salarioNoAno(calc.anos), reg = s.regimes.find((x) => x.id === calc.regime);
    const anos = [0, 1, 2, 3, 5, 10, 15, 20, 25];
    const max = salarioNoAno(25).bruto;
    const inp = (k, min, max, step, rot, suf) => `<label class="block"><span class="text-[11px] font-bold text-slate-400 uppercase">${rot}</span>
        <div class="flex items-center gap-2 mt-1"><input data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${calc[k]}" class="flex-1 accent-emerald-500">
        <span class="w-20 text-right font-black text-white">${String(calc[k]).replace(".", ",")}${suf}</span></div></label>`;
    return `<div class="${card}">${h("Calculadora de salário", "fa-calculator")}
        <div class="flex flex-wrap gap-2 mb-4">${s.regimes.map((x) => `<button data-regime="${x.id}" class="px-4 py-2 rounded-xl text-sm font-bold ${x.id === calc.regime ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${esc(x.nome)}</button>`).join("")}</div>
        <p class="text-xs text-slate-400 mb-4">${esc(reg.desc)}</p>
        <div class="grid md:grid-cols-2 gap-4">
          ${inp("anos", 0, 30, 1, "Anos de empresa", " anos")}${inp("avanco", 0, 6, 0.5, "Avanço na carreira por ano (além da inflação)", "%")}
          ${inp("inflacao", 0, 8, 0.5, "Reajuste/inflação ao ano (0 = dinheiro de hoje)", "%")}${inp("petros", 6, 11, 1, "Sua contribuição à Petros", "%")}
          ${inp("dep", 0, 5, 1, "Dependentes no IR", "")}${inp("plr", 0, 120000, 1000, "PLR do ano", "")}
        </div>
        <div class="grid sm:grid-cols-4 gap-3 mt-5">
          <div class="rounded-2xl p-4 bg-slate-950/60"><div class="text-[10px] text-slate-400 uppercase font-bold">Bruto mensal</div><div class="text-2xl font-black text-white">${brl(r.bruto)}</div></div>
          <div class="rounded-2xl p-4 bg-emerald-900/30 border border-emerald-500/30"><div class="text-[10px] text-emerald-300 uppercase font-bold">Líquido mensal (estimado)</div><div class="text-2xl font-black text-emerald-300">${brl(r.liq)}</div></div>
          <div class="rounded-2xl p-4 bg-slate-950/60"><div class="text-[10px] text-slate-400 uppercase font-bold">+ Vale-alimentação</div><div class="text-2xl font-black text-white">${brl(2083.85)}</div></div>
          <div class="rounded-2xl p-4 bg-[#f59e0b]/10 border border-[#f59e0b]/30"><div class="text-[10px] text-[#fcd34d] uppercase font-bold">Tudo no ano (líquido)</div><div class="text-2xl font-black text-[#fcd34d]">${brl0(r.anual)}</div></div>
        </div>
        <div class="text-[11px] text-slate-500 mt-2">Descontos/mês: INSS ${brl(r.inss)} · Petros ${brl(r.petros)} (a Petrobras deposita o mesmo valor na sua previdência) · IR ${brl(r.ir)}.
          Ano = 13 salários + 1/3 de férias + PLR (com o IR próprio dela) + 12 vales-alimentação. Os impostos são uma estimativa (INSS 2025, IR 2026).</div>
        <div class="mt-6"><div class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Ano a ano (bruto mensal → líquido)</div>
          <div class="space-y-1">${anos.map((n) => { const x = salarioNoAno(n); return `<div class="flex items-center gap-3 text-sm">
            <span class="w-16 text-slate-400 font-bold">${n === 0 ? "Início" : n + " anos"}</span>
            <div class="flex-1 bg-slate-950 rounded-full h-3 overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-600 to-emerald-400" style="width:${Math.round(100 * x.bruto / max)}%"></div></div>
            <span class="w-28 text-right font-mono text-white">${brl0(x.bruto)}</span><span class="w-28 text-right font-mono text-emerald-300">${brl0(x.liq)}</span></div>`; }).join("")}</div></div>
      </div>
      ${composicao(reg)}
      <div class="${card}">${h("De onde vem cada parte (quanto é cada porcentagem)", "fa-percent")}
        <div class="grid md:grid-cols-2 gap-3">${s.componentes.map((c) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
          <div class="flex justify-between gap-2"><b class="text-white">${esc(c.n)}</b><span class="text-[#fbbf24] font-black text-sm text-right">${esc(c.p)}</span></div>
          <p class="text-xs text-slate-400 mt-1">${esc(c.d)}</p></div>`).join("")}</div>
        <p class="text-xs text-slate-400 mt-4">📈 ${esc(s.reajuste)}</p>
        <p class="text-xs text-slate-300 mt-1">🧮 Com o reajuste de ${String(s.reajuste_2026).replace(".", ",")}% de set/2026, os totais ficariam perto de ${s.regimes.map((x) => `${esc(x.nome.split(" (")[0])} ${brl0(x.total * (1 + s.reajuste_2026 / 100))}`).join(" · ")} ${selo("estimativa")}</p><p class="text-xs text-slate-400 mt-1">🪜 ${esc(s.carreira)}</p>
        <p class="text-xs text-slate-500 mt-1">No edital de 2023: básico ${brl(s.edital2023.basico)} e remuneração mínima ${brl(s.edital2023.minima)} (administrativo). ${fonte("edital2023")} · ${fonte(s.fonte_regimes)}</p></div>`;
  }

  function composicao(reg) {
    const b = S().salario.edital2023.basico, adm = S().salario.regimes[0].total;
    const peric = reg.id === "adm" ? 0 : 0.3 * b, compl = Math.max(0, adm - b), adic = Math.max(0, reg.total - adm - peric);
    const partes = [["Salário básico", b, "#10b981"], ["Complemento RMNR", compl, "#38bdf8"], ["Periculosidade (30%)", peric, "#f59e0b"], ["Turno/embarque (noturno, HRA…)", adic, "#a78bfa"]].filter((x) => x[1] > 0);
    const c = S().comparativo, r = salarioNoAno(0);
    const comp = [["Você, início no regime escolhido (líquido)", r.liq, "#10b981"], ["Média salarial no Brasil (aprox.)", c.salario_medio_brasil, "#64748b"], ["Salário mínimo 2025", c.salario_minimo, "#475569"]];
    const mx = Math.max(...comp.map((x) => x[1]));
    return `<div class="${card}">${h("Como o seu salário é montado", "fa-layer-group")}
      <div class="flex h-10 rounded-xl overflow-hidden">${partes.map(([n, v, cor]) => `<div title="${n}: ${brl(v)}" style="width:${(100 * v / reg.total).toFixed(1)}%;background:${cor}" class="flex items-center justify-center text-[10px] font-black text-slate-950">${Math.round(100 * v / reg.total)}%</div>`).join("")}</div>
      <div class="grid sm:grid-cols-2 gap-2 mt-3">${partes.map(([n, v, cor]) => `<div class="flex items-center gap-2 text-sm"><i class="inline-block w-3 h-3 rounded" style="background:${cor}"></i><span class="text-slate-300 flex-1">${n}</span><b class="text-white font-mono">${brl0(v)}</b></div>`).join("")}</div>
      <p class="text-[11px] text-slate-500 mt-2">Aproximado: usa o básico do edital de 2023 e a periculosidade de 30% da lei. O resto é o que sobra até o total do regime.</p>
      <div class="mt-5 space-y-2">${comp.map(([n, v, cor]) => `<div class="flex items-center gap-3 text-sm"><span class="w-64 text-slate-300">${n}</span><div class="flex-1 bg-slate-950 rounded-full h-4 overflow-hidden"><div class="h-full" style="width:${(100 * v / mx).toFixed(1)}%;background:${cor}"></div></div><b class="w-24 text-right font-mono text-white">${brl0(v)}</b></div>`).join("")}</div></div>`;
  }

  function beneficios() {
    return `<div class="${card}">${h("Benefícios", "fa-gift")}<div class="grid md:grid-cols-2 gap-3">${S().beneficios.filter(vis).map((b) => `
      <div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800"><div class="flex flex-wrap items-center gap-2"><b class="text-white">${esc(b.n)}</b>${selo(b.conf)}</div>
        <div class="text-emerald-300 font-black mt-1">${esc(b.v)}</div><p class="text-xs text-slate-400 mt-1">${esc(b.d)}</p>${fonte(b.fonte)}</div>`).join("")}</div></div>`;
  }

  function prova() {
    const p = S().prova;
    return `<div class="${card}">${h("Como foi a última prova (2024)", "fa-file-pen")}
        <div class="divide-y divide-slate-800">${p.ultima.map(([k, v]) => `<div class="flex gap-4 py-2 text-sm"><b class="w-40 shrink-0 text-slate-400">${esc(k)}</b><span class="text-slate-200">${esc(v)}</span></div>`).join("")}</div>
        <div class="mt-2">${fonte("edital2023")} · ${fonte("resultado2024")}</div></div>
      <div class="${card}">${h("Notas de corte e maiores notas", "fa-ranking-star")}
        <div class="space-y-2">${p.notas.filter(vis).map((n) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800"><div class="flex items-center gap-2"><b class="text-white">${esc(n.polo)}</b>${selo(n.conf)}</div><p class="text-sm text-slate-300 mt-1">${esc(n.info)}</p>${fonte(n.fonte)}</div>`).join("")}</div>
        <p class="text-xs text-slate-500 mt-3">A Cebraspe não publica a nota de corte pronta. Ela é a nota do último classificado dentro das vagas de cada polo, no resultado final.</p></div>
      <div class="${card}">${h("Que nota você precisa tirar", "fa-bullseye")}
        <div id="sb-regua" class="text-sm text-slate-400">Calculando a sua nota prevista…</div>
        <div class="mt-5 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
          <div class="text-[11px] font-black text-slate-400 uppercase mb-2">Simulador: responder ou deixar em branco?</div>
          <div class="flex flex-wrap items-center gap-3 text-sm text-slate-300">Se eu responder
            <input id="sb-resp" type="number" min="0" max="100" value="85" class="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white"> itens com
            <input id="sb-pct" type="number" min="0" max="100" value="80" class="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white">% de acerto
            → <b id="sb-res" class="text-[#fbbf24] text-lg"></b></div>
          <div class="flex gap-2 mt-3">${[["certo_errado", "Cebraspe (Certo/Errado)"], ["multipla", "Cesgranrio (A a E)"]].map(([f, t]) => `<button data-fmt="${f}" class="px-3 py-1.5 rounded-lg text-xs font-bold ${formatoSim === f ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${t}</button>`).join("")}</div>
          <p id="sb-regra" class="text-[11px] text-slate-500 mt-2"></p></div></div>`;
  }

  async function regua(alvo) {
    const el = alvo.querySelector("#sb-regua");
    if (!el) return;
    let n = null;
    try { n = await programa.notaPrevista(); } catch (e) { console.warn(e); }
    const metas = S().prova.metas, voce = n ? n.nota : null;
    if (n && !formatoSim) { formatoSim = n.formato; render(alvo); return; }
    el.innerHTML = `<div class="relative h-14 mt-6 mb-2"><div class="absolute inset-x-0 top-5 h-3 rounded-full bg-gradient-to-r from-red-600 via-[#f59e0b] to-emerald-500"></div>
        ${metas.map((m) => `<div class="absolute top-0 -translate-x-1/2 text-center" style="left:${m.v}%"><div class="text-[10px] font-black" style="color:${m.cor}">${m.v}</div><div class="w-0.5 h-8 mx-auto" style="background:${m.cor}"></div></div>`).join("")}
        ${voce !== null ? `<div class="absolute top-9 -translate-x-1/2 text-center" style="left:${Math.max(0, Math.min(100, voce))}%"><div class="text-lg">▲</div><div class="text-[11px] font-black text-white whitespace-nowrap">você hoje: ${String(voce).replace(".", ",")}</div></div>` : ""}</div>
      <div class="mt-10 grid sm:grid-cols-2 gap-2">${metas.map((m) => `<div class="flex items-center gap-2 text-xs"><i class="inline-block w-3 h-3 rounded" style="background:${m.cor}"></i><span class="text-slate-300">${esc(m.n)}: <b>${m.v}</b>${voce !== null ? ` <span class="text-slate-500">(faltam ${Math.max(0, Math.round(m.v - voce))})</span>` : ""}</span></div>`).join("")}</div>
      <p class="text-xs text-slate-400 mt-3">${n ? `Sua nota prevista (a mesma da aba Motivação) é <b class="text-white">${String(n.nota).replace(".", ",")}</b> de 100, com confiança de ${n.confianca}%. ` : ""}Para disputar vaga imediata, mire em <b class="text-emerald-300">70 a 76 pontos líquidos</b>. O "corte provável de cadastro" (55) é uma estimativa do programa: nenhum site publicou esse número, e ele depende do polo e de quantos forem chamados.</p>`;
  }

  function historico() {
    const s = S();
    const ed = s.edicoes.find((e) => e.id === anoSel);
    const botoes = `<div class="flex flex-wrap gap-2 mb-4">${[["geral", "Geral"], ...s.edicoes.map((e) => [e.id, e.id.startsWith("tp") ? "Transpetro " + e.id.slice(2) : e.id])].map(([id, t]) => `<button data-ano="${id}" class="px-3 py-1.5 rounded-lg text-xs font-bold ${id === anoSel ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${t}</button>`).join("")}</div>`;
    if (ed) return `<div class="${card}">${h("Ano a ano", "fa-clock-rotate-left")}${botoes}
        <div class="text-2xl font-black text-white">${esc(ed.nome)}</div><div class="text-sm text-emerald-300 font-bold mb-3">Banca: ${esc(ed.banca)}</div>
        <div class="space-y-2">${ed.fatos.filter(vis).map(([t, c, f]) => `<div class="p-3 rounded-xl bg-slate-950/50 border ${c === "rumor" ? "border-rose-500/40" : "border-slate-800"}"><div class="flex flex-wrap items-start gap-2"><span class="text-sm text-slate-200 flex-1">${esc(t)}</span>${selo(c)}</div>${f ? fonte(f) : ""}</div>`).join("") || '<p class="text-sm text-slate-400">Só há dados não confirmados para este ano. Ligue "mostrar não confirmados" no topo.</p>'}</div></div>`;
    return `<div class="${card}">${h("Quando abriu, quem organizou e quantas vagas", "fa-clock-rotate-left")}${botoes}
        <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-[11px] uppercase text-slate-500"><th class="p-2">Ano</th><th class="p-2">Banca</th><th class="p-2">Vagas</th><th class="p-2">Observações</th><th></th></tr></thead>
        <tbody>${s.historico.filter(vis).map((x) => `<tr class="border-t border-slate-800"><td class="p-2 font-black text-white">${esc(x.ano)}</td><td class="p-2 text-slate-300">${esc(x.banca)}</td><td class="p-2 text-emerald-300 font-bold">${esc(x.vagas)}</td><td class="p-2 text-slate-400 text-xs">${esc(x.obs)}</td><td class="p-2">${selo(x.conf)}</td></tr>`).join("")}</tbody></table></div>
        <p class="text-sm text-slate-300 mt-4">💡 ${esc(s.operacao_vagas)}</p>
        <div class="mt-2">${fonte("zero1vagas")} · ${fonte("cebraspe")} · ${fonte("mixvale")} · ${fonte("estrategia26")}</div></div>
      ${linhaDoTempo()}
      <div class="${card}">${h("Previsão das próximas vagas", "fa-crystal-ball")}
        <ul class="text-sm text-slate-300 space-y-2 list-disc pl-5">
          <li>O concurso atual vale até <b>17/06/2027</b>. Enquanto isso, a Petrobras chama gente do cadastro e não precisa de edital novo.</li>
          <li>Historicamente, quando a validade acaba e o plano de negócios prevê mais produção (novas plataformas do pré-sal, refinarias ampliadas como a RNEST), sai um edital novo.</li>
          <li>As estimativas de sites falam em 1.100 a 1.400 vagas no total, ainda sem confirmação. Operação costuma ser a maior fatia.</li>
          <li><b>Para você:</b> estude como se o edital saísse no 2º semestre de 2027. Quando ele sai, o prazo até a prova costuma ser de 2 a 3 meses (em 2023/2024 foram cerca de 3 meses).</li></ul></div>`;
  }

  function linhaDoTempo() {
    const fim = new Date(2027, 5, 17), dias = Math.ceil((fim - new Date()) / 864e5);
    const vagas = [["2010", 2000], ["2012", 1116], ["2014", 6365], ["2017.1*", 468], ["2018", 108], ["2023.1", 1119], ["2023.2", 6412]], mx = 6412;
    return `<div class="${card}">${h("Linha do tempo do último concurso", "fa-timeline")}
      <div class="relative pl-6 border-l-2 border-emerald-600/50 space-y-4">${S().linha.map((x, i) => `<div class="relative">
        <div class="absolute -left-[33px] w-4 h-4 rounded-full ${i === S().linha.length - 1 ? "bg-[#f59e0b]" : "bg-emerald-500"} ring-4 ring-slate-900"></div>
        <div class="text-[11px] font-black text-emerald-300">${esc(x.d)}</div><div class="font-bold text-white">${esc(x.t)}</div><div class="text-xs text-slate-400">${esc(x.s)}</div></div>`).join("")}</div>
      <div class="mt-5 p-4 rounded-2xl bg-[#f59e0b]/10 border border-[#f59e0b]/30 text-center">
        <div class="text-4xl font-black text-[#fcd34d]">${dias > 0 ? dias : 0}</div><div class="text-xs text-[#fcd34d]">dias até o fim da validade do concurso atual (17/06/2027): o próximo edital tende a sair por volta daí</div></div></div>
    <div class="${card}">${h("Vagas por concurso (técnico, com cadastro)", "fa-chart-column")}
      <div class="flex items-end gap-4 h-48 px-2">${vagas.map(([a, v]) => `<div class="flex-1 flex flex-col items-center justify-end h-full">
        <div class="text-[11px] font-black text-white mb-1">${v.toLocaleString("pt-BR")}</div>
        <div class="w-full rounded-t-lg bg-gradient-to-t from-emerald-700 to-emerald-400" style="height:${Math.max(3, 100 * v / mx)}%"></div>
        <div class="text-[11px] text-slate-400 mt-1">${a}</div></div>`).join("")}</div>
      <p class="text-[11px] text-slate-500 mt-2">Números de sites de concurso (veja a tabela acima). Em 2014, 2023.1 e 2023.2 o total inclui o cadastro de reserva. *2017.1: só Técnico de Operação (78 + 390 de cadastro).</p></div>`;
  }

  function requisitos() {
    const s = S();
    return `<div class="${card}">${h("O que você precisa ter", "fa-id-card")}<ul class="space-y-2 text-sm text-slate-300 list-disc pl-5">${s.requisitos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${fonte("zero1cursos")}</div>
      <div class="${card}">${h("Cursos técnicos aceitos em Operação (2023)", "fa-graduation-cap")}<div class="flex flex-wrap gap-2">${s.cursos.map((c) => `<span class="px-3 py-1 rounded-full bg-slate-800 text-sm text-slate-200">${esc(c)}</span>`).join("")}</div>
        <p class="text-xs text-slate-500 mt-3">Confira o seu curso na lista do próximo edital: ela muda de um concurso para outro.</p></div>
      <div class="${card}">${h("Depois de aprovado", "fa-route")}<div class="space-y-3">${s.depois.map((d, i) => `<div class="flex gap-3"><div class="w-8 h-8 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center shrink-0">${i + 1}</div><div><b class="text-white">${esc(d.t)}</b><p class="text-sm text-slate-400">${esc(d.d)}</p></div></div>`).join("")}</div>${fonte("zero1formacao")}</div>`;
  }

  function trabalho() {
    const t = S().trabalho;
    return `<div class="${card}">${h("O que faz um técnico de operação", "fa-helmet-safety")}<ul class="space-y-2 text-sm text-slate-300 list-disc pl-5">${t.faz.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${fonte("estrategiaop")}</div>
      <div class="${card}">${h("Escalas: quanto trabalha e quanto folga", "fa-calendar-days")}
        <div class="grid md:grid-cols-3 gap-3">${t.escalas.map((e) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800"><b class="text-white">${esc(e.n)}</b><p class="text-xs text-slate-400 mt-1">${esc(e.d)}</p>${fonte(e.fonte)}</div>`).join("")}</div>
        <div class="mt-4 text-xs text-slate-400">No 14 x 21, num ano você passa cerca de <b class="text-emerald-300">146 dias embarcado e 219 em casa</b>.</div></div>
      <div class="${card}">${h("Um dia embarcado (rotina típica, ilustrativa)", "fa-sun")}
        <div class="grid md:grid-cols-2 gap-2">${S().dia.map(([q, t]) => `<div class="flex gap-3 p-3 rounded-xl bg-slate-950/50 border border-slate-800"><b class="w-20 shrink-0 text-emerald-300 text-sm">${esc(q)}</b><span class="text-sm text-slate-300">${esc(t)}</span></div>`).join("")}</div>
        <p class="text-[11px] text-slate-500 mt-2">Horários de troca de turno variam por unidade. O relato do TRT-1 cita plantões das 6h30 às 20h e das 18h30 às 8h.</p></div>
      <div class="${card}">${h("Relatos", "fa-quote-left")}<div class="space-y-3">${t.relatos.map((r) => `<blockquote class="p-4 rounded-2xl bg-slate-950/50 border-l-4 border-emerald-500"><p class="text-slate-200 italic">"${esc(r.q)}"</p><div class="text-[11px] text-slate-500 mt-1">${esc(r.de)}</div>${fonte(r.fonte)}</blockquote>`).join("")}</div>
        <p class="text-[11px] text-slate-500 mt-3">Para relatos em vídeo, veja a seção Inspiração: os links abrem buscas sempre atualizadas no YouTube.</p></div>
      <div class="grid md:grid-cols-2 gap-6"><div class="${card}">${h("Vantagens", "fa-thumbs-up")}<ul class="space-y-1 text-sm text-emerald-200 list-disc pl-5">${t.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="${card}">${h("Desvantagens", "fa-triangle-exclamation")}<ul class="space-y-1 text-sm text-rose-200 list-disc pl-5">${t.contras.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`;
  }

  function mapa() {
    const s = S(), cor = ["bg-slate-800 text-slate-500", "bg-sky-900 text-sky-200", "bg-emerald-700 text-white", "bg-emerald-500 text-slate-950"];
    const loc = s.locais[ufSel], cidUF = s.cidades.filter((c) => c.uf === ufSel);
    const maxR = Math.max(...s.regioes.map((r) => r.n));
    return `<div class="${card}">${h("Onde a Petrobras trabalha (clique num estado)", "fa-map-location-dot")}
        <div class="grid lg:grid-cols-2 gap-6">
          <div><div class="grid gap-1 mx-auto" style="grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(9,2.6rem);max-width:26rem">
            ${Object.entries(s.estados).map(([uf, [c, l, p]]) => `<button data-uf="${uf}" title="${uf}" style="grid-column:${c + 1};grid-row:${l + 1}" class="rounded-lg text-xs font-black ${cor[p]} ${uf === ufSel ? "ring-2 ring-[#fbbf24]" : uf === "RN" ? "ring-2 ring-sky-400" : ""} hover:brightness-125">${uf === "RN" ? "⭐RN" : uf}</button>`).join("")}</div>
            <div class="flex flex-wrap gap-3 justify-center mt-3 text-[10px] text-slate-400">${["quase nada", "pouca", "média", "muita"].map((t, i) => `<span><i class="inline-block w-3 h-3 rounded align-middle ${cor[i].split(" ")[0]}"></i> ${t}</span>`).join("")}</div></div>
          <div class="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <div class="text-2xl font-black text-white">${ufSel}${ufSel === "RN" ? " ⭐ sua casa" : ""}</div>
            ${cidUF.length ? `<div class="flex flex-wrap gap-2 mt-2">${cidUF.map((c) => `<button data-cid="${c.id}" class="px-2.5 py-1 rounded-lg text-xs font-bold ${c.id === cidSel ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${esc(c.nome)}</button>`).join("")}</div>` : ""}
            ${loc ? `<ul class="mt-2 space-y-1 text-sm text-slate-300 list-disc pl-5">${loc.u.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
              <div class="mt-3 text-sm"><b class="text-emerald-300">👍 Vantagens:</b> <span class="text-slate-300">${esc(loc.mais)}</span></div>
              <div class="mt-1 text-sm"><b class="text-rose-300">👎 Desvantagens:</b> <span class="text-slate-300">${esc(loc.menos)}</span></div>`
              : `<p class="text-sm text-slate-400 mt-2">Sem unidades operacionais relevantes da Petrobras hoje (só escritórios, postos BR de terceiros ou dutos).</p>`}
            <p class="text-[11px] text-slate-500 mt-3">Em 2023, os polos de Operação foram Sudeste (RJ, SP, MG, ES), Sul (PR, RS) e Ipojuca (PE).</p></div></div></div>
      ${cidadeDetalhe()}${comparador()}
      <div class="${card}">${h("Quantos empregados por região", "fa-users")}
        <div class="space-y-2">${s.regioes.map((r) => `<div class="flex items-center gap-3 text-sm"><span class="w-28 text-slate-300 font-bold">${r.r}</span>
          <div class="flex-1 bg-slate-950 rounded-full h-4 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${(100 * r.n / maxR).toFixed(1)}%"></div></div>
          <span class="w-36 text-right font-mono text-white">${r.n.toLocaleString("pt-BR")} <span class="text-slate-500">(${(100 * r.n / s.regioes_total).toFixed(1).replace(".", ",")}%)</span></span></div>`).join("")}</div>
        <p class="text-xs text-slate-500 mt-3">Total: ${s.regioes_total.toLocaleString("pt-BR")} empregados próprios. ${esc(s.regioes_fonte)} ${fonte("dadobruto")}</p></div>`;
  }

  const VAGAS_POLO = { Sudeste: 206, Sul: 22, Ipojuca: 26 };   // vagas imediatas de Operação no PSP 2023.2
  const linhaInfo = (ic, t, v) => `<div class="flex gap-3 py-2 text-sm"><span class="w-6 text-center">${ic}</span><b class="w-40 shrink-0 text-slate-400">${t}</b><span class="text-slate-200">${v}</span></div>`;

  function cidadeDetalhe() {
    const c = S().cidades.find((x) => x.id === cidSel);
    if (!c) return "";
    const r = salarioNoAno(0), custoAno = c.iv * visitas, horas = visitas * 2 * (parseFloat(c.viagem) || 0);
    return `<div class="${card}">${h(c.nome, "fa-city")}
      <div class="flex flex-wrap gap-2 mb-3"><span class="px-2 py-0.5 rounded bg-slate-800 text-xs text-slate-200">${esc(c.tipo)}</span><span class="px-2 py-0.5 rounded bg-slate-800 text-xs text-slate-200">Polo 2023.2: ${esc(c.polo)}${VAGAS_POLO[c.polo] ? ` (${VAGAS_POLO[c.polo]} vagas imediatas de Operação)` : ""}</span>${selo(c.conf)}</div>
      <div class="divide-y divide-slate-800">
        ${linhaInfo("🏭", "Onde a Petrobras está", esc(c.onde))}
        ${linhaInfo("🛣️", "Distância de Natal", c.km ? `${c.km.toLocaleString("pt-BR")} km de estrada` : "—")}
        ${linhaInfo("✈️", "Como ir para Natal", esc(c.voo))}
        ${linhaInfo("⏱️", "Porta a porta", esc(c.viagem))}
        ${linhaInfo("💸", "Ida e volta (estimativa)", c.iv ? brl0(c.iv) : "—")}
        ${linhaInfo("🏠", "Aluguel", esc(c.aluguel))}
        ${linhaInfo("🛒", "Custo de vida", "●".repeat(c.custo) + "○".repeat(5 - c.custo) + " (1 = barato, 5 = muito caro)")}
        ${linhaInfo("🌤️", "Clima", esc(c.clima))}
        ${linhaInfo("🏖️", "Turismo e lazer", esc(c.turismo))}</div>
      <div class="grid md:grid-cols-2 gap-3 mt-4"><div class="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/40"><b class="text-emerald-300">👍 Vantagens</b><ul class="mt-1 text-sm text-slate-200 list-disc pl-5">${c.mais.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="p-4 rounded-2xl bg-rose-950/30 border border-rose-800/40"><b class="text-rose-300">👎 Desvantagens</b><ul class="mt-1 text-sm text-slate-200 list-disc pl-5">${c.menos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
      ${c.iv && c.id !== "natal" ? `<div class="mt-4 p-4 rounded-2xl bg-[#f59e0b]/10 border border-[#f59e0b]/30">
        <div class="text-[11px] font-black text-[#fcd34d] uppercase mb-2">Simulador: visitar a família em Natal</div>
        <label class="flex items-center gap-3 text-sm text-slate-300">Visitas por ano <input id="sb-visitas" type="range" min="1" max="24" value="${visitas}" class="flex-1 accent-amber-500"><b class="w-8 text-white">${visitas}</b></label>
        <p class="text-[11px] text-slate-400 mt-1">No embarque 14 x 21 são cerca de 10 folgas por ano. No turno, as folgas são mais curtas: para longe, conte de 4 a 6 visitas.</p>
        <div class="grid sm:grid-cols-3 gap-3 mt-3 text-center">
          <div class="rounded-xl p-3 bg-slate-950/60"><div class="text-xl font-black text-white">${brl0(custoAno)}</div><div class="text-[10px] text-slate-400">em passagens por ano</div></div>
          <div class="rounded-xl p-3 bg-slate-950/60"><div class="text-xl font-black text-white">${Math.round(100 * custoAno / r.anual)}%</div><div class="text-[10px] text-slate-400">do que você ganha por ano (${esc(S().salario.regimes.find((x) => x.id === calc.regime).nome.split(" (")[0])}, aba Salário)</div></div>
          <div class="rounded-xl p-3 bg-slate-950/60"><div class="text-xl font-black text-white">${horas ? Math.round(horas) + " h" : "—"}</div><div class="text-[10px] text-slate-400">viajando por ano (ida e volta)</div></div></div>
        <p class="text-[11px] text-slate-500 mt-2">${esc(S().embarque_casa)}</p></div>` : ""}</div>`;
  }

  function comparador() {
    const ord = { km: (a, b) => (a.km || 9e9) - (b.km || 9e9), aluguel: (a, b) => (a.aluguelN || 9e9) - (b.aluguelN || 9e9),
                  custo: (a, b) => a.custo - b.custo, vagas: (a, b) => (VAGAS_POLO[b.polo] || 0) - (VAGAS_POLO[a.polo] || 0) };
    const lista = S().cidades.slice().sort(ord[ordem]);
    return `<div class="${card}">${h("Comparar cidades (clique numa linha)", "fa-table-list")}
      <div class="flex flex-wrap gap-2 mb-3">${[["km", "🏡 Mais perto de Natal"], ["vagas", "📈 Mais vagas"], ["aluguel", "🏠 Aluguel mais barato"], ["custo", "🛒 Custo de vida menor"]].map(([k, t]) => `<button data-ord="${k}" class="px-3 py-1.5 rounded-lg text-xs font-bold ${k === ordem ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${t}</button>`).join("")}</div>
      <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-[11px] uppercase text-slate-500"><th class="p-2">Cidade</th><th class="p-2">UF</th><th class="p-2">Trabalho</th><th class="p-2">De Natal</th><th class="p-2">Ida e volta</th><th class="p-2">Aluguel</th><th class="p-2">Custo</th><th class="p-2">Vagas do polo</th></tr></thead>
      <tbody>${lista.map((c) => `<tr data-cid="${c.id}" class="border-t border-slate-800 cursor-pointer hover:bg-slate-800/50 ${c.id === cidSel ? "bg-emerald-900/30" : ""}">
        <td class="p-2 font-bold text-white">${esc(c.nome)}</td><td class="p-2 text-slate-400">${c.uf}</td><td class="p-2 text-slate-300 text-xs">${esc(c.tipo)}</td>
        <td class="p-2 text-slate-200">${c.km ? c.km.toLocaleString("pt-BR") + " km" : "—"} <span class="text-[10px] text-slate-500">${esc(c.viagem)}</span></td>
        <td class="p-2 text-slate-200">${c.iv ? brl0(c.iv) : "—"}</td><td class="p-2 text-slate-200">${c.aluguelN ? brl0(c.aluguelN) : "—"}</td>
        <td class="p-2 text-[#fbbf24]">${"●".repeat(c.custo)}</td><td class="p-2 text-emerald-300 font-bold">${VAGAS_POLO[c.polo] ? c.polo + " · " + VAGAS_POLO[c.polo] : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="text-[11px] text-slate-500 mt-2">${esc(S().natal_nota)} As vagas são do polo inteiro em 2023.2: o Sudeste junta RJ, SP, MG e ES. ${fonte("fipezap")} · ${fonte("voosnatal")}</p></div>`;
  }

  function transpetro() {
    return `<div class="${card}">${h("Transpetro (Petrobras Transporte)", "fa-ship")}
      <div class="divide-y divide-slate-800">${S().transpetro.map(([k, v]) => `<div class="flex gap-4 py-2 text-sm"><b class="w-44 shrink-0 text-slate-400">${esc(k)}</b><span class="text-slate-200">${esc(v)}</span></div>`).join("")}</div>
      <div class="mt-2">${fonte("transpetro26")} · ${fonte("transpetroed")}</div>
      <p class="text-xs text-slate-400 mt-3">💡 O conteúdo de Química, Física e segurança serve para os dois concursos. Treinar provas da Cesgranrio prepara você para a Transpetro e, provavelmente, para a próxima Petrobras.</p></div>`;
  }

  function bizus() {
    return `<div class="${card}">${h("Bizus", "fa-lightbulb")}<div class="grid md:grid-cols-2 gap-3">${S().bizus.map((b, i) => `
      <div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800"><div class="flex gap-3"><span class="text-2xl font-black text-[#fbbf24]">${i + 1}</span><div><b class="text-white">${esc(b.t)}</b><p class="text-sm text-slate-400 mt-1">${esc(b.d)}</p></div></div></div>`).join("")}</div></div>`;
  }

  function inspiracao() {
    const s = S(), dia = Math.floor(Date.now() / 864e5);
    const f = s.frases[dia % s.frases.length], v = s.vida[dia % s.vida.length];
    return `<div class="${card} bg-gradient-to-br from-emerald-900/50 to-slate-900 text-center">
        <div class="text-[11px] font-black text-emerald-300 uppercase tracking-widest">Frase do dia</div>
        <p class="text-2xl md:text-3xl font-black text-white mt-3 leading-snug">"${esc(f)}"</p>
        <button id="sb-outra" class="mt-4 px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold">🔄 Outra frase</button></div>
      <div class="${card}">${h("Como vai ser a sua vida depois da aprovação", "fa-sun")}
        <p class="text-lg text-slate-200 italic">"${esc(v)}"</p>
        <ul class="mt-4 space-y-2 text-sm text-slate-300 list-disc pl-5">${s.vida.filter((x) => x !== v).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div class="${card}">${h("Vídeos e fotos (sempre atualizados)", "fa-play")}
        <p class="text-sm text-slate-400 mb-3">Os links abrem buscas e canais oficiais, que trazem conteúdo novo toda semana: rotina a bordo, refinarias, histórias de aprovados.</p>
        <div class="grid sm:grid-cols-2 gap-2">${s.midia.map((m) => `<button data-link="${esc(m.u)}" class="text-left px-4 py-3 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500 text-white font-bold text-sm"><i class="fa-solid fa-arrow-up-right-from-square text-emerald-400 mr-2"></i>${esc(m.n)}</button>`).join("")}</div></div>`;
  }

  function fontes() {
    return `<div class="${card}">${h("Fontes consultadas", "fa-link")}
      <p class="text-sm text-slate-400 mb-3">Pesquisa de ${esc(S().atualizado)}. Quando as fontes discordam, o texto avisa. Na dúvida, vale o edital oficial.</p>
      <div class="space-y-1">${Object.values(S().fontes).map(([n, u]) => `<button data-link="${esc(u)}" class="block text-left text-sm text-sky-300 hover:underline">${esc(n)}</button>`).join("")}</div></div>`;
  }

  function radar() {
    const r = radarCache;
    const item = (i) => `<button data-link="${esc(i.url)}" class="w-full text-left p-3 rounded-xl bg-slate-950/50 border ${i.novo ? "border-[#f59e0b]" : "border-slate-800"} hover:border-emerald-500">
        <div class="flex items-center gap-2 text-[10px] text-slate-500"><span>${esc(i.fonte)}</span>${i.data ? `<span>· ${esc(i.data.split("-").reverse().join("/"))}</span>` : ""}${i.novo ? '<span class="px-1.5 rounded bg-[#f59e0b] text-slate-950 font-black">NOVO</span>' : ""}${i.forte ? '<span class="px-1.5 rounded bg-rose-500 text-white font-black">EDITAL?</span>' : ""}</div>
        <div class="text-sm text-white font-bold mt-0.5">${esc(i.titulo)}</div></button>`;
    if (!r) return `<div class="${card}">${h("Radar de editais", "fa-tower-broadcast")}<p class="text-slate-400 text-sm">Consultando a Cesgranrio e as notícias…</p></div>`;
    const novos = new Set(r.novos.map((i) => i.id));
    const itens = r.itens.map((i) => ({ ...i, novo: novos.has(i.id) }));
    return `<div class="${card}">${h("Radar de editais", "fa-tower-broadcast")}
      <div class="flex flex-wrap items-center gap-3 mb-4"><span class="text-sm text-slate-400">Última verificação: <b class="text-white">${esc(r.ultima || "—")}</b> · ${r.novos.length ? `<b class="text-[#fcd34d]">${r.novos.length} novidade(s)</b>` : "nada novo desde a última vez"}</span>
        <button id="sb-radar" class="ml-auto px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-black">🔄 Verificar agora</button></div>
      ${r.erros && r.erros.length ? `<p class="text-xs text-orange-300 mb-3">Não consegui ler: ${esc(r.erros.join("; "))}. Sem internet? A lista abaixo é a última que deu certo.</p>` : ""}
      <p class="text-xs text-slate-500 mb-3">Olha 1× por dia a página de concursos da Cesgranrio (banca contratada até 2028) e as notícias. Quando aparece algo novo, o app avisa ao abrir. "EDITAL?" marca as manchetes que falam em edital publicado ou inscrições abertas.</p>
      <div class="grid md:grid-cols-2 gap-2">${itens.map(item).join("") || '<p class="text-slate-400 text-sm">Nada encontrado.</p>'}</div></div>`;
  }

  function conteudo() {
    return `<div class="${card}">${h("O que caiu em Operação (edital 2023.2)", "fa-list-check")}
        <div class="grid md:grid-cols-2 gap-3">${S().conteudo.map((b) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
          <b class="text-white">${esc(b.bloco)}</b>${b.itens ? ` <span class="text-xs text-emerald-300">${b.itens} itens</span>` : ""}
          <ul class="mt-2 text-sm text-slate-300 list-disc pl-5 space-y-0.5">${b.temas.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("")}</div>
        <div class="mt-2">${fonte("tecverticalizado")} · ${fonte("edital2023")}</div></div>
      <div class="${card}">${h("Onde estão os seus pontos", "fa-bullseye")}<div id="sb-pontos" class="text-sm text-slate-400">Calculando…</div></div>`;
  }

  async function pontos(alvo) {
    const el = alvo.querySelector("#sb-pontos");
    if (!el) return;
    let n;
    try { n = await programa.notaPrevista(); } catch (e) { el.textContent = "Não consegui calcular."; return; }
    const ms = n.materias.filter((m) => m.itens > 0).sort((a, b) => (b.itens - b.nota) - (a.itens - a.nota));
    el.innerHTML = `<p class="text-xs text-slate-400 mb-3">Verde = o que você já garante hoje (nota prevista). Laranja = pontos ainda em jogo na matéria. Ordenado pelo que mais pode subir a sua nota.</p>
      <div class="space-y-2">${ms.map((m) => `<div class="flex items-center gap-3 text-sm"><span class="w-24 text-slate-300 font-bold truncate">${esc(m.materia)}</span>
        <div class="flex-1 flex h-5 rounded-full overflow-hidden bg-slate-950"><div class="bg-emerald-500" style="width:${(100 * m.nota / m.itens).toFixed(1)}%"></div><div class="bg-[#f59e0b]/70" style="width:${(100 - 100 * m.nota / m.itens).toFixed(1)}%"></div></div>
        <span class="w-36 text-right text-xs"><b class="text-emerald-300">${String(m.nota).replace(".", ",")}</b> <span class="text-slate-500">de ${m.itens} · +${Math.round(m.itens - m.nota)} em jogo</span></span></div>`).join("")}</div>
      <p class="text-xs text-slate-300 mt-3">🎯 Onde há mais pontos em jogo: <b class="text-[#fcd34d]">${esc(ms.slice(0, 2).map((m) => m.materia).join(" e "))}</b>. ${ms[0] && ms[0].alavanca ? `O assunto que mais faria a nota subir: <b>${esc(ms[0].alavanca)}</b>.` : ""}</p>`;
  }

  function numeros() {
    return `<div class="${card}">${h("Petrobras em números: por que vão precisar de operadores", "fa-chart-column")}
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">${S().numeros.map((x) => `<div class="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-emerald-950/40 border border-slate-800">
        <div class="text-2xl font-black text-emerald-300">${esc(x.v)}</div><div class="text-xs font-bold text-white mt-1">${esc(x.u)}</div><div class="text-[11px] text-slate-500 mt-1">${esc(x.d)}</div></div>`).join("")}</div>
      <p class="text-sm text-slate-300 mt-4">💡 Mais plataformas e refinarias ampliadas pedem mais equipes de turno. Somado às aposentadorias, é o motivo de Operação ser sempre a ênfase com mais vagas.</p>
      <div class="mt-2">${fonte("plano2630")} · ${fonte("ilaese")} · ${fonte("dadobruto")}</div></div>`;
  }

  function checklist() {
    const feitos = JSON.parse(localStorage.getItem("SobreChecklist") || "[]");
    const itens = S().checklist, pct = Math.round(100 * feitos.length / itens.length);
    return `<div class="${card}">${h("Checklist: pronto para o edital?", "fa-square-check")}
      <div class="flex items-center gap-3 mb-4"><div class="flex-1 bg-slate-950 rounded-full h-4 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div><b class="text-white">${pct}%</b></div>
      <div class="space-y-2">${itens.map((t, i) => `<label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950/50 border border-slate-800 cursor-pointer">
        <input type="checkbox" data-ck="${i}" ${feitos.includes(i) ? "checked" : ""} class="w-5 h-5 accent-emerald-500"><span class="text-sm ${feitos.includes(i) ? "text-slate-500 line-through" : "text-slate-200"}">${esc(t)}</span></label>`).join("")}</div>
      <p class="text-[11px] text-slate-500 mt-3">Fica salvo neste computador.</p></div>`;
  }

  function duvidas() {
    return `<div class="${card}">${h("Perguntas frequentes", "fa-circle-question")}<div class="space-y-2">${S().faq.map(([q, r]) => `<details class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800"><summary class="font-bold text-white cursor-pointer">${esc(q)}</summary><p class="text-sm text-slate-300 mt-2">${esc(r)}</p></details>`).join("")}</div></div>
      <div class="${card}">${h("Glossário do petroleiro", "fa-book")}<div class="grid md:grid-cols-2 gap-2">${S().glossario.map(([t, d]) => `<div class="p-3 rounded-xl bg-slate-950/50 border border-slate-800"><b class="text-emerald-300">${esc(t)}</b><p class="text-xs text-slate-300 mt-1">${esc(d)}</p></div>`).join("")}</div></div>`;
  }

  function palpites() {
    return `<div class="${card}">${h("Palpites com base nos anos anteriores", "fa-wand-magic-sparkles")}
      <div class="space-y-3">${S().palpites.map((x) => `<div class="p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
        <div class="flex flex-wrap items-center gap-2"><b class="text-white">${esc(x.t)}</b>${selo("estimativa")}</div>
        <div class="text-lg font-black text-[#fcd34d] mt-1">${esc(x.p)}</div>
        <div class="flex items-center gap-2 mt-2"><div class="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden"><div class="h-full bg-[#f59e0b]" style="width:${x.chance}%"></div></div><span class="text-[11px] text-slate-400 w-40 text-right">confiança do palpite: ${x.chance}%</span></div>
        <p class="text-xs text-slate-400 mt-2"><b class="text-slate-300">Por quê:</b> ${esc(x.base)}</p></div>`).join("")}</div></div>`;
  }

  function comentarios() {
    const c = S().comentarios.filter(vis);
    return `<div class="${card}">${h("O que dizem sobre o concurso e o cargo", "fa-comments")}
      <div class="space-y-3">${c.map((r) => `<blockquote class="p-4 rounded-2xl bg-slate-950/50 border-l-4 ${r.conf === "rumor" ? "border-rose-500" : "border-emerald-500"}">
        <p class="text-slate-200 italic">"${esc(r.q)}"</p><div class="flex flex-wrap items-center gap-2 mt-1"><span class="text-[11px] text-slate-500">${esc(r.de)}</span>${selo(r.conf)}</div>${fonte(r.fonte)}</blockquote>`).join("")}</div>
      <p class="text-xs text-slate-500 mt-3">${esc(S().comentarios_nota)}</p></div>`;
  }

  function diario() {
    const r = diaCache[diaPer], todos = r ? r.itens : [];
    const itens = todos.filter((i) => (!diaTag || i.assuntos.includes(diaTag)) && (!diaBusca || (i.titulo + " " + (i.jornal || "")).toLowerCase().includes(diaBusca.toLowerCase())));
    const cont = {};
    todos.forEach((i) => i.titulo.toLowerCase().split(/[^a-zà-ú0-9$]+/).forEach((w) => { if (w.length > 3 && !PARADAS.has(w)) cont[w] = (cont[w] || 0) + 1; }));
    const top = Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 10), mx = top.length ? top[0][1] : 1;
    const novos = todos.filter((i) => i.novo).length;
    return `<div class="${card}">${h("O que está acontecendo com a Petrobras", "fa-newspaper")}
      <div class="flex flex-wrap gap-2 mb-3">${[["1d", "Último dia"], ["1m", "1 mês"], ["6m", "6 meses"], ["1a", "1 ano"]].map(([k, t]) => `<button data-per="${k}" class="px-3 py-1.5 rounded-lg text-xs font-bold ${k === diaPer ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${t}</button>`).join("")}</div>
      ${!r ? '<p class="text-sm text-slate-400">Buscando as manchetes…</p>' : r.erro ? `<p class="text-sm text-orange-300">Não consegui ler as notícias (${esc(r.erro)}). Sem internet?</p>` : ""}
      ${top.length ? `<div class="p-3 rounded-2xl bg-slate-950/50 border border-slate-800 mb-3"><div class="text-[11px] font-black text-slate-400 uppercase mb-2">Assuntos do período ${novos ? `· <span class="text-[#fcd34d]">${novos} manchete(s) nova(s)</span>` : ""}</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 items-baseline">${top.map(([w, n]) => `<button data-palavra="${esc(w)}" title="${n} manchetes" class="font-black text-emerald-300 hover:text-[#fbbf24]" style="font-size:${(0.8 + 0.9 * n / mx).toFixed(2)}rem">${esc(w)}</button>`).join("")}</div></div>` : ""}
      <div class="flex flex-wrap gap-2 mb-3">${[["", "Todas"], ...Object.entries(TAGS)].map(([k, t]) => `<button data-tag="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${k === diaTag ? "bg-[#f59e0b] text-slate-950" : "bg-slate-800 text-slate-300"}">${t} <span class="opacity-60">${k ? todos.filter((i) => i.assuntos.includes(k)).length : todos.length}</span></button>`).join("")}
        <input id="sb-busca" value="${esc(diaBusca)}" placeholder="🔎 Buscar nas manchetes" class="ml-auto bg-slate-950 border border-slate-700 rounded-lg px-3 py-1 text-sm text-white"></div>
      <div class="space-y-2">${itens.map((i) => `<button data-link="${esc(i.url)}" class="w-full text-left p-3 rounded-xl bg-slate-950/50 border ${i.novo ? "border-[#f59e0b]" : "border-slate-800"} hover:border-emerald-500">
        <div class="flex flex-wrap items-center gap-2 text-[10px] text-slate-500"><span>${esc(i.data.split("-").reverse().join("/"))}</span>${i.jornal ? `<b class="text-slate-300">${esc(i.jornal)}</b>` : ""}${i.novo ? '<span class="px-1.5 rounded bg-[#f59e0b] text-slate-950 font-black">NOVO</span>' : ""}${i.assuntos.map((t) => `<span>${TAGS[t].split(" ")[0]}</span>`).join("")}</div>
        <div class="text-sm text-white font-bold">${esc(i.titulo)}</div></button>`).join("") || (r ? '<p class="text-sm text-slate-400">Nenhuma manchete com esse filtro.</p>' : "")}</div>
      <p class="text-[11px] text-slate-500 mt-3">Até 25 manchetes do Google Notícias no período. Os assuntos e as etiquetas saem das palavras das manchetes (sem IA). NOVO = não tinha aparecido antes.</p></div>`;
  }

  const DESENHA = { inicio, radar, salario, beneficios, prova, conteudo, historico, numeros, requisitos, trabalho, mapa, transpetro, bizus, checklist, duvidas, inspiracao, fontes, palpites, comentarios, diario };

  function render(alvo) {
    alvo.innerHTML = `<div class="space-y-6">
      <div class="flex flex-wrap gap-2">${SECOES.map(([id, t, ic]) => `<button data-sec="${id}" class="px-3 py-2 rounded-xl text-xs font-bold ${id === secao ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}"><i class="fa-solid ${ic} mr-1"></i>${t}</button>`).join("")}</div>
      ${(() => { const m = Math.floor((Date.now() - new Date(S().atualizado_iso + "T12:00")) / (30 * 864e5));
        return m >= 3 ? `<div class="p-3 rounded-2xl bg-orange-950/40 border border-orange-700/50 text-sm text-orange-200">⏳ Estes dados foram pesquisados há ${m} meses (${esc(S().atualizado)}). Salários, impostos, notícias e previsões podem ter mudado: peça ao Claude uma atualização da aba Sobre.</div>` : ""; })()}
      <div class="flex flex-wrap items-center gap-3">
        ${S().explica[secao] ? `<details class="flex-1 min-w-[16rem] p-3 rounded-2xl bg-sky-950/30 border border-sky-800/50"><summary class="text-sm font-bold text-sky-200 cursor-pointer">📘 Entenda esta parte</summary><p class="text-sm text-slate-300 mt-2">${esc(S().explica[secao])}</p></details>` : ""}
        <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer"><input id="sb-rumor" type="checkbox" ${mostrarRumor ? "checked" : ""} class="w-4 h-4 accent-rose-500">Mostrar dados ⚠ não confirmados</label></div>
      ${DESENHA[secao]()}</div>`;
    alvo.querySelectorAll("[data-sec]").forEach((b) => (b.onclick = () => { secao = b.dataset.sec; render(alvo); }));
    alvo.querySelectorAll("[data-link]").forEach((b) => (b.onclick = () => programa.abrirLink(b.dataset.link).catch((e) => avisarFalhaGravacao("não consegui abrir o link", e))));
    alvo.querySelectorAll("[data-regime]").forEach((b) => (b.onclick = () => { calc.regime = b.dataset.regime; render(alvo); }));
    alvo.querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { calc[i.dataset.k] = Number(i.value); render(alvo); }));
    alvo.querySelectorAll("[data-k]").forEach((i) => (i.oninput = () => { i.nextElementSibling.textContent = String(i.value).replace(".", ",") + ({ anos: " anos", avanco: "%", inflacao: "%", petros: "%" }[i.dataset.k] || ""); }));
    alvo.querySelector("#sb-rumor").onchange = (e) => { mostrarRumor = e.target.checked; localStorage.setItem("SobreRumor", mostrarRumor ? "1" : "0"); render(alvo); };
    alvo.querySelectorAll("[data-ano]").forEach((b) => (b.onclick = () => { anoSel = b.dataset.ano; render(alvo); }));
    alvo.querySelectorAll("[data-uf]").forEach((b) => (b.onclick = () => { ufSel = b.dataset.uf; const c = S().cidades.find((x) => x.uf === ufSel); if (c) cidSel = c.id; render(alvo); }));
    alvo.querySelectorAll("[data-cid]").forEach((b) => (b.onclick = () => { cidSel = b.dataset.cid; ufSel = S().cidades.find((x) => x.id === cidSel).uf; render(alvo); }));
    alvo.querySelectorAll("[data-ord]").forEach((b) => (b.onclick = () => { ordem = b.dataset.ord; render(alvo); }));
    const vis_ = alvo.querySelector("#sb-visitas");
    if (vis_) vis_.onchange = () => { visitas = Number(vis_.value); render(alvo); };
    const outra = alvo.querySelector("#sb-outra");
    if (outra) outra.onclick = () => { const fr = S().frases; outra.previousElementSibling.textContent = `"${fr[Math.floor(Math.random() * fr.length)]}"`; };
    alvo.querySelectorAll("[data-ck]").forEach((c) => (c.onchange = () => {
      const f = new Set(JSON.parse(localStorage.getItem("SobreChecklist") || "[]")), i = Number(c.dataset.ck);
      c.checked ? f.add(i) : f.delete(i);
      localStorage.setItem("SobreChecklist", JSON.stringify([...f])); render(alvo);
    }));
    if (secao === "conteudo") pontos(alvo);
    alvo.querySelectorAll("[data-per]").forEach((b) => (b.onclick = () => { diaPer = b.dataset.per; render(alvo); }));
    alvo.querySelectorAll("[data-tag]").forEach((b) => (b.onclick = () => { diaTag = b.dataset.tag; render(alvo); }));
    alvo.querySelectorAll("[data-palavra]").forEach((b) => (b.onclick = () => { diaBusca = b.dataset.palavra; render(alvo); }));
    const busca = alvo.querySelector("#sb-busca");
    if (busca) busca.onchange = () => { diaBusca = busca.value.trim(); render(alvo); };
    if (secao === "diario" && !diaCache[diaPer]) { const per = diaPer; programa.noticiasPetrobras(per).then((r) => { diaCache[per] = r; if (secao === "diario") render(alvo); }).catch((e) => console.warn("noticias:", e)); }
    if (secao === "radar") {
      const b = alvo.querySelector("#sb-radar");
      if (b) b.onclick = async () => { b.disabled = true; b.textContent = "Verificando…"; radarCache = await programa.radarEdital(true).catch(() => radarCache); render(alvo); };
      if (!radarCache) programa.radarEdital(false).then((r) => { radarCache = r; if (secao === "radar") render(alvo); }).catch((e) => console.warn("radar:", e));
    }
    if (secao === "prova") {
      regua(alvo);
      const sim = () => { const k = Number(alvo.querySelector("#sb-resp").value), p = Number(alvo.querySelector("#sb-pct").value) / 100;
        const mult = formatoSim === "multipla";
        // Cesgranrio: sem desconto; o que você não sabe vira chute (1 em 5)
        alvo.querySelector("#sb-res").textContent = mult ? `${Math.round(k * p + (100 - k) * 0.2)} acertos de 100` : `${Math.round(k * (2 * p - 1))} pontos líquidos`;
        alvo.querySelector("#sb-regra").textContent = mult
          ? "Cesgranrio: nada desconta. Os itens que você não responderia viram chute (1 em 5 de chance): nunca deixe em branco."
          : "Cebraspe: certo +1, errado −1, branco 0. Responder um item em que você acerta só 50% das vezes não muda a nota em média."; };
      alvo.querySelectorAll("[data-fmt]").forEach((b) => (b.onclick = () => { formatoSim = b.dataset.fmt; render(alvo); }));
      alvo.querySelector("#sb-resp").oninput = alvo.querySelector("#sb-pct").oninput = sim; sim();
    }
  }

  // v2.28: 1× por dia, alguns segundos depois de abrir, o radar olha se saiu algo novo sobre o concurso
  setTimeout(() => programa.radarEdital(false).then((r) => {
    radarCache = r;
    const fortes = r.novos.filter((i) => i.forte || i.fonte === "Cesgranrio");
    if (!r.novos.length) return;
    const btn = document.getElementById("btn-aba-sobre");
    if (btn && !btn.querySelector(".sb-badge")) btn.insertAdjacentHTML("beforeend", `<span class="sb-badge ml-auto px-1.5 rounded-full bg-[#f59e0b] text-slate-950 text-[10px] font-black">${r.novos.length}</span>`);
    if (fortes.length && typeof mostrarToast === "function") mostrarToast(`📢 Radar de editais: ${fortes[0].titulo}`);
  }).catch((e) => console.warn("radar:", e)), 8000);

  // v2.31: ao abrir, se surgiu manchete nova de concurso/vagas da Petrobras, avisa
  setTimeout(() => programa.noticiasPetrobras("1d").then((r) => {
    diaCache["1d"] = r;
    const c = r.itens.filter((i) => i.novo && i.assuntos.includes("concurso"));
    if (c.length && typeof mostrarToast === "function") mostrarToast(`📢 Notícia nova: ${c[0].titulo}`);
  }).catch((e) => console.warn("noticias:", e)), 12000);

  window.Modulos.registrar({ id: "sobre", ordem: 0.6, titulo: "Sobre o concurso", icone: "fa-circle-info", grupo: "Plano de Estudo", render,
    subtitulo: "Salário e calculadora, a prova, notas de corte, editais, rotina, mapa, Transpetro e inspiração.",
    ajuda: "Tudo o que foi pesquisado sobre o Técnico de Operação da Petrobras. Cada informação diz de onde veio (oficial, imprensa ou estimativa) e tem o link da fonte." });
})();
