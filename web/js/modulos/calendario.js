/*
 * v2.36: CALENDÁRIO (aba Evolução > Calendário). Os dias em que você estudou, com os horários de cada bloco,
 * como você estava (trabalhou? sono, motivação, cansaço) e insights cruzando tudo (app/servicos/calendario.py).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const ESCALAS = {
    sono: ["Sono", ["Péssimo", "Ruim", "Normal", "Bom", "Perfeito"]],
    motivacao: ["Motivação", ["Zero", "Baixa", "Normal", "Alta", "Foco total"]],
    cansaco: ["Cansaço", ["Exausto", "Cansado", "Moderado", "Leve", "Inteiro"]],
  };
  let dados = null, mes = null, sel = null;

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);
  function calor(min) {   // mais minutos, verde mais forte (orange/emerald não mudam com o tema)
    if (!min) return "bg-slate-100 dark:bg-slate-800/50 text-slate-400";
    if (min < 30) return "bg-emerald-900/40 text-emerald-200";
    if (min < 60) return "bg-emerald-700/60 text-white";
    if (min < 120) return "bg-emerald-600 text-white";
    return "bg-emerald-500 text-white";
  }

  function grade() {
    const [a, m] = mes;
    const primeiro = new Date(a, m, 1), dias = new Date(a, m + 1, 0).getDate();
    const vazio = (primeiro.getDay() + 6) % 7;
    let totalMes = 0, diasMes = 0;
    let html = SEMANA.map((s) => `<div class="text-center text-[10px] font-black uppercase text-slate-500">${s}</div>`).join("");
    for (let i = 0; i < vazio; i++) html += "<div></div>";
    for (let d = 1; d <= dias; d++) {
      const k = iso(new Date(a, m, d)), x = dados.dias[k] || {};
      const min = x.minutos || 0;
      if (min >= 5) { totalMes += min; diasMes++; }
      const icones = [x.trabalhou === true ? "💼" : x.trabalhou === false ? "🏖️" : "", (x.sono && x.sono <= 2) ? "😴" : "", (x.motivacao && x.motivacao >= 4) ? "🔥" : ""].join("");
      html += `<button data-dia="${k}" title="${k}: ${min ? hm(min) + " de estudo" : "sem estudo"}" class="relative h-16 rounded-xl p-1.5 text-left transition hover:scale-105 ${calor(min)} ${k === sel ? "ring-2 ring-blue-500" : ""} ${k === dados.hoje ? "outline outline-2 outline-yellow-500" : ""}">
          <div class="text-[11px] font-black">${d}</div>
          ${min ? `<div class="text-[10px] font-bold">${hm(min)}</div>` : ""}
          <div class="absolute bottom-1 right-1 text-[10px] leading-none">${icones}</div></button>`;
    }
    return { html, totalMes, diasMes };
  }

  function detalhe() {
    if (!sel) return `<p class="text-sm text-slate-500">Clique num dia para ver os horários e marcar como você estava.</p>`;
    const x = dados.dias[sel] || { minutos: 0, blocos: [] };
    const [a, m, d] = sel.split("-");
    const botoes = (campo, i) => `<div class="flex gap-1">${ESCALAS[campo][1].map((t, n) => `<button data-campo="${campo}" data-v="${n + 1}" title="${t}" class="flex-1 py-1.5 rounded-lg text-[11px] font-black ${x[campo] === n + 1 ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}">${n + 1}</button>`).join("")}</div>
      <div class="text-[10px] text-slate-500 mt-0.5">${x[campo] ? ESCALAS[campo][1][x[campo] - 1] : "—"}</div>`;
    return `<div class="flex justify-between items-baseline mb-3"><h4 class="font-black text-slate-900 dark:text-white">${d}/${m}/${a}</h4>
        <span class="text-sm font-black text-emerald-500">${x.minutos ? hm(x.minutos) : "sem estudo"}</span></div>
      <div class="space-y-2 mb-4">${(x.blocos || []).map((b) => `<div class="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm">
          <span class="font-mono font-black text-slate-800 dark:text-white whitespace-nowrap">${b.aprox ? "≈ " : ""}${b.inicio} → ${b.fim}</span>
          <span class="text-emerald-500 font-black whitespace-nowrap">${b.min} min</span>
          <span class="text-slate-500 text-xs truncate">${esc(b.materia || "")} · ${esc(b.origem)}</span></div>`).join("") || '<p class="text-xs text-slate-500">Nenhum bloco de estudo neste dia.</p>'}</div>
      ${(x.blocos || []).some((b) => b.aprox) ? '<p class="text-[10px] text-slate-500 mb-3">≈ = dia antigo: só o total foi guardado, o horário de fim é estimado. A partir de agora cada bloco fica com início e fim reais.</p>' : ""}
      <div class="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
        <div><div class="text-xs font-black uppercase text-slate-500 mb-1">Trabalhou neste dia?</div>
          <div class="flex gap-2">${[[true, "💼 Sim"], [false, "🏖️ Não"], [null, "—"]].map(([v, t]) => `<button data-trab="${v}" class="flex-1 py-1.5 rounded-lg text-xs font-black ${x.trabalhou === v ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}">${t}</button>`).join("")}</div></div>
        ${Object.keys(ESCALAS).map((c) => `<div><div class="text-xs font-black uppercase text-slate-500 mb-1">${ESCALAS[c][0]} (1–5)</div>${botoes(c)}</div>`).join("")}
        <input id="cal-nota" maxlength="200" placeholder="Nota do dia (opcional): ex. plantão, viagem, prova..." value="${esc(x.nota || "")}" class="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm">
        <button id="cal-salvar" class="w-full py-2.5 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar o dia</button>
        ${x.do_checkin ? '<p class="text-[10px] text-slate-500">Sono, motivação e cansaço vieram do check-in do Boss Fight. Você pode corrigir aqui.</p>' : ""}
      </div>`;
  }

  function graficos() {
    const hora = Array(24).fill(0), sem = Array(7).fill(0);
    for (const [k, x] of Object.entries(dados.dias)) {
      sem[(new Date(k + "T12:00").getDay() + 6) % 7] += x.minutos;
      for (const b of x.blocos) {
        let [h, mi] = b.inicio.split(":").map(Number), resto = b.min;
        while (resto > 0) { const cabe = Math.min(resto, 60 - mi); hora[h % 24] += cabe; resto -= cabe; h++; mi = 0; }
      }
    }
    const mh = Math.max(1, ...hora), ms = Math.max(1, ...sem);
    return `<div class="grid md:grid-cols-2 gap-6">
      <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Em que horário você estuda (minutos no total)</div>
        <div class="flex items-end gap-0.5 h-32">${hora.map((v, h) => `<div class="flex-1 flex flex-col justify-end h-full" title="${h}h: ${Math.round(v)} min"><div class="rounded-t bg-blue-500" style="height:${(100 * v) / mh}%"></div></div>`).join("")}</div>
        <div class="flex justify-between text-[10px] text-slate-500 mt-1"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div></div>
      <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Em que dia da semana (minutos no total)</div>
        <div class="flex items-end gap-2 h-32">${sem.map((v, i) => `<div class="flex-1 flex flex-col items-center justify-end h-full" title="${Math.round(v)} min"><div class="text-[10px] text-slate-500">${hm(Math.round(v))}</div><div class="w-full rounded-t-lg bg-emerald-500" style="height:${(100 * v) / ms}%"></div><div class="text-[10px] font-bold text-slate-500 mt-1">${SEMANA[i]}</div></div>`).join("")}</div></div></div>`;
  }

  // ---- perguntas rápidas: um toque grava (responderDia) ----
  const PERG = { trabalhou: "Trabalhou?", sono: "Sono", motivacao: "Motivação", cansaco: "Cansaço" };
  function rotuloDia(p) { return p.k === 0 ? "Hoje" : p.k === 1 ? "Ontem" : `${p.dia[0].toUpperCase() + p.dia.slice(1)} ${p.data.slice(8)}/${p.data.slice(5, 7)}`; }
  function botoesPergunta(p, campo) {
    if (campo === "trabalhou") return [[true, "💼 Sim"], [false, "🏖️ Não"]].map(([v, t]) => `<button data-resp="${p.data}|trabalhou|${v}" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-black">${t}</button>`).join("");
    return [1, 2, 3, 4, 5].map((n) => `<button data-resp="${p.data}|${campo}|${n}" title="${ESCALAS[campo][1][n - 1]}" class="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-black">${n}</button>`).join("");
  }
  function perguntas() {
    if (!dados.pendentes.length) return "";
    return `<div class="${card} !border-blue-500/40"><h3 class="font-black text-slate-900 dark:text-white text-lg">⚡ Perguntas rápidas</h3>
      <p class="text-xs text-slate-500 mb-3">Um toque cada. Quanto mais dias respondidos, mais confiáveis ficam os insights e a previsão. (Cansaço: 1 = exausto, 5 = inteiro.)</p>
      <div class="space-y-3">${dados.pendentes.map((p) => `<div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"><b class="w-24 text-slate-800 dark:text-white">${rotuloDia(p)}</b>
        ${p.falta.map((c) => `<span class="flex items-center gap-1"><span class="text-[11px] text-slate-500 mr-1">${PERG[c]}</span>${botoesPergunta(p, c)}</span>`).join("")}</div>`).join("")}</div></div>`;
  }
  async function responder(alvo, txt) {
    const [d, campo, v] = txt.split("|");
    try { await P.responderDia(d, campo, campo === "trabalhou" ? v === "true" : Number(v)); M.toast("Anotado!"); await carregar(alvo); }
    catch (e) { M.toast("Não consegui salvar: " + e.message); }
  }

  // ---- previsão ----
  const CONF = { alta: "bg-emerald-500/20 text-emerald-300", "média": "bg-orange-500/20 text-orange-300", baixa: "bg-slate-500/20 text-slate-400" };
  const selo = (c) => `<span class="text-[9px] uppercase font-black px-1.5 py-0.5 rounded ${CONF[c]}" title="Confiança: quanto mais dias de dados, maior">${c}</span>`;
  function previsao() {
    const p = dados.previsao;
    if (!p) return "";
    const a = p.amanha, t = p.mes.tendencia;
    const corChance = a.chance >= 60 ? "text-emerald-400" : a.chance >= 30 ? "text-orange-400" : "text-rose-400";
    return `<div class="${card}"><div class="flex justify-between items-center mb-3"><h3 class="font-black text-slate-900 dark:text-white text-lg">🔮 Previsão (se nada mudar)</h3>${selo(p.conf)}</div>
      <div class="grid md:grid-cols-3 gap-3">
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60"><div class="text-[11px] uppercase font-black text-slate-500">Amanhã (${a.dia})</div>
          <div class="text-3xl font-black ${corChance}">${a.chance}%</div><div class="text-xs text-slate-500">de chance de você estudar${a.se_estudar ? `; se estudar, ~${hm(a.se_estudar)}` : ""}.
          ${a.hoje_estudou ? "Você estudou hoje: isso aumenta a chance." : "Você ainda não estudou hoje: estudar hoje é o que mais sobe essa chance."}</div></div>
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60"><div class="text-[11px] uppercase font-black text-slate-500">Próximos 7 dias</div>
          <div class="text-3xl font-black text-slate-900 dark:text-white">~${hm(p.semana.minutos)}</div><div class="text-xs text-slate-500">Nas últimas 8 semanas você fez entre ${hm(p.semana.faixa[0])} e ${hm(p.semana.faixa[1])} por semana.</div></div>
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60"><div class="text-[11px] uppercase font-black text-slate-500">Próximos 30 dias</div>
          <div class="text-3xl font-black text-slate-900 dark:text-white">~${hm(p.mes.minutos)}</div><div class="text-xs text-slate-500">${t === null ? "Pelo ritmo das últimas 4 semanas." : `Ritmo das últimas 4 semanas ${t >= 0 ? "subiu" : "caiu"} ${Math.abs(t)}% em relação às 4 anteriores.`}
          ${p.ate_prova_h != null ? ` Nesse ritmo, até a prova (${p.dias_prova} dias) seriam <b>${p.ate_prova_h}h</b>.` : ""}</div></div>
      </div>
      <div class="flex flex-wrap items-center gap-3 mt-4"><span class="text-sm text-slate-600 dark:text-slate-300">A previsão não é destino: ela muda no dia em que você estuda.</span>
        <button data-aquecer class="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black text-sm hover:scale-105 transition">🔥 Quebrar a previsão: 2 min agora</button></div></div>`;
  }
  function insights() {
    const ordem = { inercia: 0, padrao: 1 };
    const lista = [...dados.insights].sort((a, b) => ordem[a.tipo] - ordem[b.tipo]);
    return `<div class="${card}"><h3 class="font-black text-slate-900 dark:text-white text-lg mb-3">💡 O que os seus dias mostram</h3>
        <div class="grid md:grid-cols-2 gap-2">${lista.map((f) => `<div class="p-3 rounded-xl ${f.tipo === "inercia" ? "bg-orange-500/10 border-orange-500/40" : "bg-blue-500/10 border-blue-500/30"} border text-sm text-slate-700 dark:text-slate-100">
          <div class="flex justify-between gap-2 mb-1"><span class="text-[10px] uppercase font-black ${f.tipo === "inercia" ? "text-orange-400" : "text-blue-400"}">${f.tipo === "inercia" ? "🧲 inércia" : "📊 padrão"}</span>${selo(f.conf)}</div>${esc(f.t)}</div>`).join("")}</div>
        <p class="text-[11px] text-slate-500 mt-3">Confiança = quantos dias sustentam a frase (baixa: menos de 7 · média: 7 a 14 · alta: 15 ou mais). Responda as perguntas rápidas para subir a confiança.</p></div>`;
  }

  function montar(alvo) {
    const g = grade();
    alvo.innerHTML = `${perguntas()}${previsao()}${insights()}
      <div class="grid lg:grid-cols-5 gap-6">
        <div class="${card} lg:col-span-3">
          <div class="flex items-center justify-between mb-4">
            <button data-mes="-1" class="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-white"><i class="fa-solid fa-chevron-left"></i></button>
            <div class="text-center"><div class="font-black text-slate-900 dark:text-white text-lg">${MESES[mes[1]]} ${mes[0]}</div>
              <div class="text-[11px] text-slate-500">${g.diasMes} dias estudados · ${hm(g.totalMes)} no mês</div></div>
            <button data-mes="1" class="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-white"><i class="fa-solid fa-chevron-right"></i></button></div>
          <div class="grid grid-cols-7 gap-1.5">${g.html}</div>
          <div class="flex flex-wrap gap-3 text-[10px] text-slate-500 mt-3"><span>Cor = tempo de estudo (mais verde, mais tempo)</span><span>💼 trabalhou</span><span>🏖️ folga</span><span>😴 dormiu mal</span><span>🔥 muito motivado</span></div></div>
        <div class="${card} lg:col-span-2" id="cal-detalhe">${detalhe()}</div>
      </div>
      <div class="${card}">${graficos()}<p class="text-[10px] text-slate-500 mt-3">Boss Fight: o início é calculado pelo tempo de foco (as pausas não entram).</p></div>`;

    alvo.querySelectorAll("[data-mes]").forEach((b) => (b.onclick = () => { const d = new Date(mes[0], mes[1] + Number(b.dataset.mes), 1); mes = [d.getFullYear(), d.getMonth()]; montar(alvo); }));
    alvo.querySelectorAll("[data-dia]").forEach((b) => (b.onclick = () => { sel = b.dataset.dia; montar(alvo); }));
    alvo.querySelectorAll("[data-resp]").forEach((b) => (b.onclick = () => responder(alvo, b.dataset.resp)));
    alvo.querySelector("[data-aquecer]")?.addEventListener("click", () => window.Aquecimento?.abrir());
    if (!sel) return;
    const x = (dados.dias[sel] = dados.dias[sel] || { minutos: 0, blocos: [], trabalhou: null, sono: null, motivacao: null, cansaco: null, nota: "" });
    const det = alvo.querySelector("#cal-detalhe");
    det.querySelectorAll("[data-trab]").forEach((b) => (b.onclick = () => { x.trabalhou = JSON.parse(b.dataset.trab); x.do_checkin = false; montar(alvo); }));
    det.querySelectorAll("[data-campo]").forEach((b) => (b.onclick = () => { x[b.dataset.campo] = Number(b.dataset.v); x.do_checkin = false; montar(alvo); }));
    det.querySelector("#cal-salvar").onclick = async () => {
      try {
        await P.salvarDiaEstudo(sel, { trabalhou: x.trabalhou, sono: x.sono, motivacao: x.motivacao, cansaco: x.cansaco, nota: det.querySelector("#cal-nota").value });
        M.toast("Dia salvo!"); await carregar(alvo);
      } catch (e) { M.toast("Não consegui salvar: " + e.message); }
    };
  }

  async function carregar(alvo) {
    dados = await P.calendarioEstudo();
    if (!mes) { const h = new Date(dados.hoje + "T12:00"); mes = [h.getFullYear(), h.getMonth()]; sel = dados.hoje; }
    montar(alvo);
  }

  // Ao abrir o programa (1× por dia, depois de 20 s): até 4 perguntas de um toque sobre ontem/hoje.
  async function perguntarAoAbrir() {
    const hoje = M.hojeISO();
    if (localStorage.getItem("PerguntaRapidaDia") === hoje) return;
    let r;
    try { r = await P.calendarioEstudo(); } catch (_) { return; }
    const fila = r.pendentes.filter((p) => p.k <= 1).flatMap((p) => p.falta.map((c) => [p, c])).slice(0, 4);
    if (!fila.length) return;
    localStorage.setItem("PerguntaRapidaDia", hoje);
    const box = document.createElement("div");
    box.className = "fixed bottom-6 left-1/2 -translate-x-1/2 z-[350] w-[min(92vw,460px)] p-4 rounded-2xl bg-slate-900 border border-blue-500/50 shadow-2xl text-white";
    document.body.appendChild(box);
    const passo = (i) => {
      if (i >= fila.length) { box.innerHTML = '<div class="text-center font-black">Valeu! 📊 Seus insights ficaram mais confiáveis.</div>'; return setTimeout(() => box.remove(), 2500); }
      const [p, c] = fila[i];
      box.innerHTML = `<div class="flex justify-between items-center mb-2"><span class="text-[11px] uppercase font-black text-blue-300">⚡ Pergunta rápida ${i + 1}/${fila.length}</span>
          <button data-pular class="text-slate-400 hover:text-white text-xs">pular</button></div>
        <div class="font-black mb-3">${rotuloDia(p)}: ${c === "trabalhou" ? "você trabalhou?" : c === "cansaco" ? "como estava o cansaço? (1 exausto · 5 inteiro)" : `como estava ${c === "sono" ? "o sono" : "a motivação"}? (1 a 5)`}</div>
        <div class="flex gap-2 justify-center">${botoesPergunta(p, c)}</div>`;
      box.querySelector("[data-pular]").onclick = () => box.remove();
      box.querySelectorAll("[data-resp]").forEach((b) => (b.onclick = async () => {
        const [d, campo, v] = b.dataset.resp.split("|");
        try { await P.responderDia(d, campo, campo === "trabalhou" ? v === "true" : Number(v)); } catch (_) {}
        passo(i + 1);
      }));
    };
    passo(0);
  }
  // v2.71 layout novo: a pergunta não pula na tela sozinha; vem logo depois do check-in (cronometro.js)
  if (!document.documentElement.classList.contains("novo")) setTimeout(perguntarAoAbrir, 20000);

  window.Calendario = { perguntarAoAbrir, render: (alvo) => { alvo.innerHTML = '<p class="text-slate-500 p-6">Montando o calendário...</p>'; return carregar(alvo); } };
})();
