/*
 * MÓDULO "MINHA TRILHA" (v2.95): o plano inteiro, do Dia 1 até a prova.
 * A lógica está em app/servicos/trilha.py; aqui é só a tela.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const botao = "px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold";
  const principal = "px-5 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black";
  const GEM = [["trilha_comecar", "Começar o dia"], ["trilha_erros", "Questões dos meus erros"], ["trilha_fechar", "Fechar o dia"], ["trilha_diario", "Contar o meu dia"], ["trilha_perdi", "Perdi dias"], ["trilha_semana", "Revisão da semana"]];
  let aba = localStorage.getItem("trilha:aba") || "hoje";   // v2.96: volta na aba onde parou

  async function fazer(alvo, fn, aviso) {
    try { await fn(); if (aviso) toast(aviso); } catch (e) { toast("⚠️ " + e.message); }
    render(alvo);
  }

  function hoje(t) {
    const atraso = t.atraso_dias
      ? `<b class="text-orange-400">${t.atraso_dias} dia(s) além do ideal</b>` : `<b class="text-emerald-400">em dia</b>`;
    return `<div class="${card} !border-yellow-500/40">
        <div class="text-4xl font-black text-white">Dia ${t.n} <span class="text-slate-500 text-2xl">de ${t.total}</span></div>
        <div class="text-yellow-400 font-bold mt-1">${esc(t.fase_nome)} · semana ${t.semana}</div>
        <div class="h-3 bg-slate-800 rounded-full mt-4"><div class="h-3 bg-yellow-500 rounded-full" style="width:${t.pct}%"></div></div>
        <div class="text-xs text-slate-500 mt-1">Dias feitos: ${t.dias_feitos} (${t.pct}%)</div>
        <p class="text-slate-200 mt-4">${esc(t.recado)}</p>
        <p class="text-sm text-slate-400 mt-3">Reta final prevista para ${M.fmtData(t.previsto_reta)} · ${atraso}. Fim da trilha: ${M.fmtData(t.previsto_fim)}.</p>
        <button data-estudar class="mt-5 ${principal}">▶ Estudar agora: ${esc(t.dia.titulo)}</button></div>
      ${bancoHoras(t.banco)}
      <div class="${card}"><h3 class="font-black text-white mb-2">Seu plano "quando... então..."</h3>
        <p class="text-sm text-slate-400 mb-3">Ex.: quando eu terminar o jantar, então abro o app e faço os flashcards.</p>
        <div class="flex gap-2 flex-wrap"><input id="tr-quando" maxlength="300" value="${esc(t.quando)}" class="flex-1 min-w-[220px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
          <button id="tr-quando-ok" class="${botao}">Salvar</button></div></div>
      <div class="${card}"><h3 class="font-black text-white mb-3">Seu professor no Gem</h3>
        <div class="flex gap-2 flex-wrap">${GEM.map(([id, n]) => `<button data-gem="${id}" class="${botao}">✨ ${n}</button>`).join("")}</div></div>`;
  }

  const hm = (m) => { m = Math.abs(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? String(r).padStart(2, "0") : ""}` : `${r}min`; };
  const DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

  // Só para consulta: a trilha não cobra horas. Fica fechado até você abrir.
  function bancoHoras(b) {
    if (!b) return "";
    const s = b.saldo_min;
    const saldo = s < 0 ? `${hm(s)} abaixo da meta` : s ? `${hm(s)} acima da meta` : "na meta";
    const plano = s < 0 ? `<p class="text-sm text-slate-400 mt-3">Se quiser recuperar até domingo: +${hm(b.extra_por_dia)} por dia
        (${b.plano_semana.map((d) => `${DIA[new Date(d.data + "T12:00").getDay()]} ${hm(d.minutos)}`).join(" · ")}), ou ${hm(b.zerar_hoje)} hoje.</p>` : "";
    return `<details class="${card}"><summary class="cursor-pointer font-black text-white">Banco de horas <span class="text-xs text-slate-500 font-normal">(opcional, só para consulta)</span></summary>
        <p class="text-slate-300 mt-3">Desde ${M.fmtData(b.desde)}, até ontem: <b>${saldo}</b> <span class="text-xs text-slate-500">(${hm(b.meta_dia)} de seg a sáb)</span></p>
        <p class="text-sm text-slate-400 mt-1">Hoje: ${hm(b.hoje_min)} estudados.</p>${plano}
        <p class="text-xs text-slate-500 mt-2">A trilha não cobra horas: se faltar, o dia espera por você.</p></details>`;
  }

  // v2.98: o que você contou ao Gemini, organizado. Só consulta e "resolvi"; nada aqui muda o plano.
  function agenda(t) {
    const itens = t.agenda || [];
    const cor = (s) => /n[ãa]o entendi|confuso/i.test(s || "") ? "text-red-300" : "text-orange-300";
    return `<div class="${card}"><h3 class="font-black text-white">Minha agenda de dificuldades</h3>
        <p class="text-sm text-slate-400 mt-1 mb-3">Aqui ficam os assuntos que você não entendeu ou deixou pela metade. Marque "Resolvi" quando voltar neles.</p>
        <button data-gem="trilha_diario" class="${principal}">🎙 Contar o meu dia ao Gemini</button></div>
      ${itens.length ? itens.map((i) => `<div class="${card} ${i.resolvido ? "opacity-50" : ""}">
          <div class="flex gap-3 items-start flex-wrap"><div class="flex-1 min-w-[220px]">
            <div class="font-black text-white">${esc(i.materia || "")} · ${esc(i.assunto || "")}
              <span class="text-xs font-bold ${cor(i.situacao)}">${esc(i.situacao || "")}</span></div>
            <div class="text-xs text-slate-500">${M.fmtData(i.data)}</div>
            ${i.o_que ? `<p class="text-slate-300 mt-2">${esc(i.o_que)}</p>` : ""}
            ${i.proximo ? `<p class="text-sm text-emerald-300 mt-1">Próximo passo: ${esc(i.proximo)}</p>` : ""}</div>
            <button data-resolvi="${i.id}" data-valor="${i.resolvido ? 0 : 1}" class="${botao}">${i.resolvido ? "Reabrir" : "✔ Resolvi"}</button></div></div>`).join("")
        : `<div class="${card} text-slate-400">Nada na agenda ainda. Depois de estudar, use o botão acima e conte como foi.</div>`}`;
  }

  function inteira(t) {
    const semanas = {};
    t.dias.forEach((d) => (semanas[d.semana] = semanas[d.semana] || []).push(d));
    return t.fases.map((f) => `<div class="${card}"><h3 class="font-black text-white">${esc(f.nome)} <span class="text-sm text-slate-500">a partir do Dia ${f.dia}${f.inicio ? " · " + M.fmtData(f.inicio) : ""}</span></h3>
      ${Object.entries(semanas).filter(([, ds]) => ds[0].fase === f.fase).map(([s, ds]) => `<details class="mt-2" ${ds.some((d) => d.atual) ? "open" : ""}>
        <summary class="cursor-pointer text-slate-300 font-bold py-1">Semana ${s} · ${ds.filter((d) => d.feito).length}/${ds.length}</summary>
        ${ds.map((d) => `<div class="flex gap-3 py-1.5 px-2 rounded-lg text-sm ${d.atual ? "bg-yellow-500/15 border border-yellow-500/40" : ""}">
          <span class="w-6">${d.feito ? "✅" : d.atual ? "▶" : ""}</span><span class="w-16 text-slate-500">Dia ${d.n}</span>
          <span class="flex-1 ${d.feito ? "text-slate-500 line-through" : "text-slate-200"}">${esc(d.titulo)}</span>
          <span class="text-xs text-slate-500">${d.minutos} min${d.data ? " · " + M.fmtData(d.data) : ""}</span></div>`).join("")}</details>`).join("")}</div>`).join("");
  }

  const manual = (t) => t.manual.map((m) => `<div class="${card}"><h3 class="font-black text-yellow-400 mb-1">${esc(m.titulo)}</h3><p class="text-slate-300">${esc(m.texto)}</p></div>`).join("");

  function ajustes(t) {
    return `<div class="${card}"><h3 class="font-black text-white mb-3">A trilha no "Estudar agora"</h3>
        <button id="tr-ligar" class="${t.ligada ? botao : principal}">${t.ligada ? "Desligar (volta às etapas da semana)" : "Ligar a trilha"}</button></div>
      <div class="${card}"><h3 class="font-black text-white mb-2">Data da prova</h3>
        <p class="text-sm text-slate-400 mb-3">Saiu o edital? Ponha a data certa: a reta final se encaixa nela.</p>
        <div class="flex gap-2 flex-wrap"><input type="date" id="tr-data" min="${M.hojeISO()}" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" style="color-scheme:dark">
          <button id="tr-edital" class="${botao}">Saiu o edital</button></div></div>
      <div class="${card}"><h3 class="font-black text-white mb-2">Refazer a partir de hoje</h3>
        <p class="text-sm text-slate-400 mb-3">Os dias feitos ficam. O resto é remontado a partir do que você já leu.</p>
        <button id="tr-refazer" class="${botao}">Refazer</button></div>
      <div class="${card}"><h3 class="font-black text-white mb-2">Se atrasar: cortes</h3>
        ${t.cortes.map((c) => `<div class="flex gap-3 items-center py-1"><span class="flex-1 text-slate-300">${esc(c.titulo)}</span>
          <button data-cortar="${c.id}" class="${botao}" ${c.feito || !c.dias ? "disabled style='opacity:.4'" : ""}>${c.feito ? "Cortado" : `Cortar (economiza ${c.dias} dias)`}</button></div>`).join("")}</div>`;
  }

  async function render(alvo) {
    const t = await P.trilhaVer();
    if (!t.existe) {
      alvo.innerHTML = `<div class="${card} text-center space-y-4"><div class="text-5xl">🧭</div>
        <h3 class="text-2xl font-black text-white">Sua trilha até a prova</h3>
        <p class="text-slate-400 max-w-xl mx-auto">Um caminho único, do Dia 1 até a prova: 6 dias por semana, 2 horas por dia. Primeiro você vê o plano inteiro; depois decide ligar.</p>
        <button id="tr-criar" class="${principal}">Montar minha trilha</button></div>`;
      alvo.querySelector("#tr-criar").onclick = () => fazer(alvo, async () => { await P.trilhaCriar(); aba = "inteira"; }, "Trilha montada. Confira e ligue.");
      return;
    }
    t.agenda = await P.trilhaDiario();
    if (!["hoje", "agenda", "inteira", "manual", "ajustes"].includes(aba)) aba = "hoje";
    const abas = [["hoje", "Hoje"], ["agenda", "Agenda"], ["inteira", "Trilha inteira"], ["manual", "Manual"], ["ajustes", "Ajustes"]];
    alvo.innerHTML = `<div class="flex gap-2 flex-wrap">${abas.map(([id, n]) => `<button data-sub="${id}" class="${id === aba ? principal : botao}">${n}</button>`).join("")}</div>
      ${t.ligada ? "" : `<div class="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 flex flex-wrap items-center gap-3 text-yellow-100">
        <span class="flex-1">A trilha está montada, mas ainda desligada.</span><button id="tr-ligar-topo" class="${principal}">Ligar a trilha</button></div>`}
      ${{ hoje, agenda, inteira, manual, ajustes }[aba](t)}`;
    alvo.querySelectorAll("[data-resolvi]").forEach((b) => (b.onclick = () => fazer(alvo, () => P.trilhaDiarioMarcar(Number(b.dataset.resolvi), b.dataset.valor === "1"))));

    const ligar = (v) => fazer(alvo, () => P.trilhaLigar(v), v ? "Trilha ligada! Abra o Estudar agora." : "Trilha desligada.");
    alvo.querySelectorAll("[data-sub]").forEach((b) => (b.onclick = () => { aba = b.dataset.sub; localStorage.setItem("trilha:aba", aba); render(alvo); }));
    alvo.querySelectorAll("[data-gem]").forEach((b) => (b.onclick = () => window.Gemini.abrir({ acao: b.dataset.gem })));
    alvo.querySelectorAll("[data-cortar]").forEach((b) => (b.onclick = () => {
      if (confirm("Tirar esses dias da trilha?")) fazer(alvo, () => P.trilhaCortar(b.dataset.cortar), "Cortado.");
    }));
    const liga = (id, fn) => { const el = alvo.querySelector(id); if (el) el.onclick = fn; };
    liga("#tr-ligar-topo", () => ligar(true));
    liga("#tr-ligar", () => ligar(!t.ligada));
    liga("[data-estudar]", () => mudarAba("aba-estudar"));
    liga("#tr-quando-ok", () => fazer(alvo, () => P.trilhaQuando(alvo.querySelector("#tr-quando").value), "Salvo."));
    liga("#tr-edital", () => {
      const data = alvo.querySelector("#tr-data").value;
      if (!data) return toast("Escolha a data.");
      fazer(alvo, () => P.trilhaSaiuEdital(data), "Data salva e trilha ajustada.");
    });
    liga("#tr-refazer", () => { if (confirm("Remontar os dias que faltam?")) fazer(alvo, () => P.trilhaRefazer(), "Trilha refeita."); });
  }

  M.registrar({ id: "trilha", ordem: 2, titulo: "Minha Trilha", icone: "fa-route", grupo: "Plano de Estudo", render,
    subtitulo: "Do Dia 1 até a prova.",
    ajuda: "O caminho completo em dias numerados. Faltou? O dia espera. Ligue a trilha para o 'Estudar agora' seguir ela." });
})();
