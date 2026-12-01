/*
 * MÓDULO "ESTUDAR AGORA": o seu dia, passo a passo.
 * Você cadastra as etapas (uma vez) e o programa mostra a etapa atual com cronômetro,
 * "Concluí, próxima etapa" e atalhos para a ferramenta certa (flashcards, treino, Boss Fight...).
 * Matéria pode usar {bloco1} e {bloco2}: vira a matéria do seu Cronograma naquele dia.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";

  const ACOES = [["", "Nenhuma"], ["flashcards", "Flashcards"], ["treino", "Treino de questões"], ["resumos", "Resumos"],
    ["mapas", "Mapas mentais"], ["prioridades", "Prioridades e revisões"], ["cronometro", "Boss Fight (cronômetro)"], ["erros", "Caderno de erros"], ["simulados", "Simulados"], ["roteiro", "Roteiro"]];
  const NOME_ACAO = Object.fromEntries(ACOES);

  let plano = null, atual = null;
  const timer = { etapa: null, restante: 0, rodando: false, int: null };

  function irPara(acao, materia) {
    M.cache.filtroMateria = materia || "";
    if (acao === "cronometro") { if (typeof abrirCheckinEnergia === "function") abrirCheckinEnergia(); else mudarAba("aba-cronometro"); return; }
    if (["erros", "simulados", "roteiro"].includes(acao)) return mudarAba("aba-" + acao);
    if (acao) M.abrir(acao);
  }

  M.irPara = irPara;   // v2.8: usado pelo botão "Estudar agora" do topo (diagnostico.js)

  function fmtTempo(s) { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }

  function tique(n = 1) {
    if (!timer.rodando) return;
    if (timer.conta) TempoExtra.somar(timer.materia, Math.min(n, timer.restante), "etapa");
    timer.restante = Math.max(0, timer.restante - n);
    const el = document.getElementById("ea-relogio");
    if (el) el.textContent = fmtTempo(timer.restante);
    if (timer.restante <= 0) {
      pararTimer();
      try { document.getElementById("audio-alerta")?.play(); } catch (_) {}
      toast("⏰ Tempo da etapa terminou!");
      const b = document.getElementById("ea-iniciar"); if (b) b.textContent = "▶ Continuar mesmo assim";
    }
  }
  function pararTimer() {
    const rodava = timer.rodando;
    timer.rodando = false; clearInterval(timer.int); timer.int = null;
    TempoExtra.definirEtapaRodando(false);
    if (rodava) TempoExtra.gravar();
  }

  // Data da prova: sem ela não há contagem regressiva nem ritmo. Pergunta aqui, uma vez; "Ainda não sei" some por 30 dias.
  async function faixaDaProva() {
    const [cfg, adiado] = await Promise.all([P.provaConfig(), P.lerConfig("data_prova_adiada", "")]);
    if (cfg.data_prova) {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      const dias = Math.round((new Date(cfg.data_prova + "T00:00:00") - hoje) / 86400000);
      if (dias < 0) return "";
      const faltam = (db.roteiro || []).filter((r) => r.status !== "CONCLUÍDO").length;
      const semanas = Math.max(1, dias / 7);
      return `<div class="${card} !p-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-300">
        <span><b class="text-2xl text-yellow-400 font-black">${dias}</b> dias até a prova${cfg.data_estimada ? " (data estimada)" : ""} · ${M.fmtData(cfg.data_prova)}</span>
        <span>${faltam ? `Faltam <b class="text-white">${faltam}</b> aulas do roteiro: <b class="text-white">${Math.ceil(faltam / semanas * 10) / 10}</b> por semana para fechar a tempo.` : "Roteiro completo. Agora é revisão e questões."}</span></div>`;
    }
    if (adiado && adiado > M.hojeISO()) return "";
    return `<div class="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 flex flex-wrap items-center gap-3 text-sm text-yellow-100" id="ea-pede-data">
      <span class="flex-1 min-w-[220px]"><b>Qual é a data da prova?</b> Com ela o programa mostra quantos dias faltam e quantas aulas por semana você precisa. Sem edital ainda? Ponha um palpite.</span>
      <input type="date" id="ea-data" min="${M.hojeISO()}" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" style="color-scheme:dark">
      <label class="flex items-center gap-2"><input type="checkbox" id="ea-estimada" checked> é palpite</label>
      <button id="ea-data-ok" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar</button>
      <button id="ea-data-depois" class="text-slate-400 font-bold">Ainda não sei</button></div>`;
  }
  function ligarFaixaDaProva(alvo) {
    if (!alvo.querySelector("#ea-pede-data")) return;
    alvo.querySelector("#ea-data-ok").onclick = async () => {
      const data = alvo.querySelector("#ea-data").value;
      if (!data) return toast("Escolha a data.");
      const cfg = await P.provaConfig();
      await P.salvarConfig("prova", { ...cfg, data_prova: data, data_estimada: alvo.querySelector("#ea-estimada").checked });
      toast("Data da prova salva!"); render(alvo);
    };
    alvo.querySelector("#ea-data-depois").onclick = async () => {
      const d = new Date(); d.setDate(d.getDate() + 30);
      await P.salvarConfig("data_prova_adiada", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
      toast("Ok, pergunto de novo em 30 dias."); render(alvo);
    };
  }

  // v2.21: prévia de amanhã (plano inteligente + as suas etapas daquele dia da semana)
  const BOTAO_AMANHA = `<div class="flex justify-end"><button data-amanha class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-sm font-bold">📅 O que estudo amanhã</button></div>`;
  async function verAmanha() {
    let r;
    try { r = await P.planoAmanha(); } catch (e) { return toast("Não consegui montar amanhã: " + e.message); }
    const d = r.dia, ets = r.etapas.etapas;
    const fundo = document.createElement("div");
    fundo.className = "fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
      <div class="flex items-start gap-3"><div class="text-2xl">📅</div><div class="flex-1"><h3 class="text-lg font-black text-white">Amanhã · ${esc(d.dia)}, ${M.fmtData(d.data)}</h3>
        <div class="text-xs text-slate-400">${d.folga ? "Descanso no plano" : `${d.minutos} min no plano`} · previsão: muda conforme o que você fizer hoje</div></div>
        <button data-fechar class="text-slate-500 hover:text-white text-xl"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4"><div class="text-xs font-black text-sky-300 uppercase mb-2">Plano inteligente</div>
        ${d.blocos.length ? d.blocos.map((b) => `<div class="flex gap-3 py-1.5 text-sm"><span class="font-mono text-sky-300 w-14 shrink-0">${b.minutos} min</span>
          <span class="text-slate-200"><b>${esc(b.titulo)}</b>${b.materia ? ` · ${esc(b.materia)}` : ""}<span class="block text-[11px] text-slate-500">${esc(b.meta || "")}</span></span></div>`).join("")
          : `<div class="text-sm text-slate-400">Nada planejado.</div>`}</div>
      <div class="rounded-2xl border border-slate-700 p-4"><div class="text-xs font-black text-slate-400 uppercase mb-2">Suas etapas de ${esc(r.etapas.dia_semana)}</div>
        ${ets.length ? ets.map((e) => `<div class="flex gap-3 py-1 text-sm"><span class="font-mono text-slate-400 w-14 shrink-0">${e.minutos || 0} min</span>
          <span class="text-slate-200">${esc(e.titulo)}${e.materia_resolvida ? ` · <span class="text-blue-300">${esc(e.materia_resolvida)}</span>` : ""}</span></div>`).join("")
          : `<div class="text-sm text-slate-400">Nenhuma etapa cadastrada para este dia da semana.</div>`}</div>
    </div>`;
    document.body.appendChild(fundo);
    fundo.addEventListener("click", (ev) => { if (ev.target === fundo || ev.target.closest("[data-fechar]")) fundo.remove(); });
  }

  async function render(alvo) {
    const [planoNovo, faixa] = await Promise.all([P.planoDoDia(), faixaDaProva()]);
    plano = planoNovo;
    const ets = plano.etapas;
    if (!plano.total_cadastradas) {
      alvo.innerHTML = `<div class="${card} text-center space-y-4">
        <div class="text-5xl">🗺️</div><h3 class="text-xl font-black text-white">Monte o seu dia de estudo</h3>
        <p class="text-slate-400 max-w-xl mx-auto">Cadastre as etapas do seu dia (ex.: flashcards, bloco 1, pausa, questões...). Depois é só abrir esta aba e seguir o passo a passo.</p>
        <div class="flex gap-3 justify-center flex-wrap">
          <button id="ea-modelo" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Criar um dia-modelo para eu ajustar</button>
          <button id="ea-nova" class="px-5 py-3 rounded-xl bg-slate-800 text-white font-bold">Criar etapa do zero</button></div>
        <p class="text-xs text-slate-500">O dia-modelo usa as matérias dos Blocos 1 e 2 do seu Cronograma. Você pode editar tudo depois.</p></div>`;
      alvo.querySelector("#ea-modelo").onclick = async () => { await P.criarModeloDia(); render(alvo); };
      alvo.querySelector("#ea-nova").onclick = () => editarEtapa({}, alvo);
      return;
    }
    if (!ets.length) {
      alvo.innerHTML = `${faixa}${BOTAO_AMANHA}<div id="ea-plano"></div><div class="${card} text-center"><h3 class="text-xl font-black text-white">${esc(plano.dia_semana)}: sem etapas para hoje</h3>
        <p class="text-slate-400 mt-2">Nenhuma etapa está marcada para este dia da semana. Dia de simulado ou descanso?</p>
        <button id="ea-gerenciar" class="mt-4 px-5 py-3 rounded-xl bg-slate-800 text-white font-bold">Gerenciar etapas</button></div>`;
      alvo.querySelector("#ea-gerenciar").onclick = () => gerenciar(alvo);
      alvo.querySelector("[data-amanha]").onclick = verAmanha;
      ligarFaixaDaProva(alvo);
      PlanoInteligente.montar(alvo.querySelector("#ea-plano"), irPara);
      return;
    }
    if (!atual || !ets.some((e) => e.id === atual)) atual = (ets.find((e) => !e.feito) || ets[ets.length - 1]).id;
    const idx = ets.findIndex((e) => e.id === atual);
    const e = ets[idx];
    const feitas = ets.filter((x) => x.feito).length;
    const minTotal = ets.reduce((s, x) => s + (x.minutos || 0), 0), minFeitos = ets.filter((x) => x.feito).reduce((s, x) => s + (x.minutos || 0), 0);
    if (timer.etapa !== e.id) { pararTimer(); timer.etapa = e.id; timer.restante = (e.minutos || 0) * 60; }
    const sessoes = {};
    ets.forEach((x) => (sessoes[x.sessao || "Etapas"] = sessoes[x.sessao || "Etapas"] || []).push(x));
    const tudoFeito = feitas === ets.length;

    alvo.innerHTML = `${faixa}${BOTAO_AMANHA}<div id="ea-plano"></div>
      <div class="${card} !p-5"><div class="flex justify-between text-sm mb-2"><span class="font-bold text-white">${esc(plano.dia_semana)} · ${M.fmtData(plano.data)}</span>
        <span class="text-slate-400">${feitas}/${ets.length} etapas · ${Math.round(minFeitos / 60 * 10) / 10}h de ${Math.round(minTotal / 60 * 10) / 10}h</span></div>
        <div class="h-3 bg-slate-800 rounded-full"><div class="h-3 bg-yellow-500 rounded-full transition-all" style="width:${(feitas / ets.length) * 100}%"></div></div></div>
      <div class="grid lg:grid-cols-5 gap-6">
        <div class="lg:col-span-3 ${card} ${tudoFeito ? "!border-emerald-500/50" : "!border-yellow-500/40"}">
          ${tudoFeito ? `<div class="text-center py-6"><div class="text-5xl mb-3">🏁</div><h3 class="text-2xl font-black text-white">Dia concluído!</h3><p class="text-slate-400 mt-2">Todas as etapas de hoje foram feitas.</p></div>` : ""}
          <div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">${esc(e.sessao)} · etapa ${idx + 1} de ${ets.length}${e.feito ? " · ✅ feita às " + esc(e.feito_em) : ""}</div>
          <h3 class="text-3xl font-black text-white mt-1">${esc(e.titulo)}</h3>
          ${e.materia_resolvida ? `<div class="mt-2 inline-block px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 font-bold text-sm">${esc(e.materia_resolvida)}</div>` : ""}
          ${e.plano ? `<div class="mt-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-sm text-slate-200"><b>${esc(e.plano.titulo)}</b><br>🎯 ${esc(e.plano.meta)}</div>` : ""}
          ${e.materia && !e.materia_resolvida ? `<div class="mt-2 text-xs text-orange-400">A matéria vem do Cronograma (${esc(e.materia)}), mas ele está vazio para hoje.</div>` : ""}
          ${e.descricao ? `<div class="mt-4 text-slate-300">${M.markdown(e.descricao)}</div>` : ""}
          <div class="mt-6 flex items-center gap-4 flex-wrap">
            <div id="ea-relogio" class="text-5xl font-black font-mono text-white">${fmtTempo(timer.restante)}</div>
            <button id="ea-iniciar" class="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">${timer.rodando ? "⏸ Pausar" : "▶ Iniciar"}</button>
            ${e.acao ? `<button id="ea-acao" class="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold">Abrir ${esc(NOME_ACAO[e.acao] || e.acao)} →</button>` : ""}
          </div>
          <div class="mt-6 flex gap-3 flex-wrap">
            <button id="ea-voltar" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold" ${idx === 0 ? "disabled style='opacity:.4'" : ""}>← Voltar</button>
            <button id="ea-concluir" class="flex-1 px-4 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black">${e.feito ? "Desmarcar esta etapa" : "Concluí, próxima etapa →"}</button>
          </div>
        </div>
        <div class="lg:col-span-2 ${card}">
          ${Object.entries(sessoes).map(([s, xs]) => `<div class="text-[11px] font-black text-slate-500 uppercase tracking-widest mt-2 mb-2">${esc(s)}</div>
            ${xs.map((x) => `<button data-etapa="${x.id}" class="w-full text-left flex items-center gap-3 p-3 rounded-xl mb-1 ${x.id === e.id ? "bg-yellow-500/15 border border-yellow-500/40" : "hover:bg-slate-800/60"}">
              <span class="w-6 h-6 rounded-full flex items-center justify-center text-xs ${x.feito ? "bg-emerald-500 text-white" : "border border-slate-600 text-slate-500"}">${x.feito ? "✓" : ""}</span>
              <span class="flex-1"><span class="block text-sm font-bold ${x.feito ? "text-slate-500 line-through" : "text-white"}">${esc(x.titulo)}</span>
              <span class="block text-[11px] text-slate-500">${x.minutos || 0} min${x.materia_resolvida ? " · " + esc(x.materia_resolvida) : ""}</span></span></button>`).join("")}`).join("")}
          <div class="flex gap-2 mt-4"><button id="ea-reiniciar" class="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Reiniciar o dia</button>
          <button id="ea-gerenciar" class="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Gerenciar etapas</button></div>
        </div>
      </div>`;

    const $ = (s) => alvo.querySelector(s);
    $("[data-amanha]").onclick = verAmanha;
    ligarFaixaDaProva(alvo);
    PlanoInteligente.montar($("#ea-plano"), irPara);
    $("#ea-iniciar").onclick = () => {
      if (timer.rodando) { pararTimer(); $("#ea-iniciar").textContent = "▶ Continuar"; return; }
      if (timer.restante <= 0) timer.restante = (e.minutos || 0) * 60;
      // As horas desta etapa entram no seu total (menos pausa)
      timer.conta = !/pausa|intervalo|descanso|almo[çc]o/i.test(e.titulo || "");
      timer.materia = e.materia_resolvida || "Revisão";
      TempoExtra.definirEtapaRodando(true);
      timer.rodando = true; timer.int = iniciarRelogio(tique); // conta pelo relógio de verdade (base.js) $("#ea-iniciar").textContent = "⏸ Pausar";
    };
    if ($("#ea-acao")) $("#ea-acao").onclick = () => irPara(e.acao, e.materia_resolvida);
    $("#ea-voltar").onclick = () => { if (idx > 0) { atual = ets[idx - 1].id; render(alvo); } };
    $("#ea-concluir").onclick = async () => {
      pararTimer();
      plano = await P.marcarEtapa(e.id, !e.feito);
      if (!e.feito) Recompensa.dar("etapa", 1, `etapa:${M.hojeISO()}:${e.id}`);   // v2.4: uma vez por etapa por dia
      if (!e.feito) { const prox = plano.etapas.slice(idx + 1).find((x) => !x.feito) || plano.etapas.find((x) => !x.feito); atual = prox ? prox.id : e.id; toast("Etapa concluída! 💪"); }
      render(alvo);
    };
    alvo.querySelectorAll("[data-etapa]").forEach((b) => (b.onclick = () => { atual = Number(b.dataset.etapa); render(alvo); }));
    $("#ea-reiniciar").onclick = async () => { if (confirm("Desmarcar todas as etapas de hoje?")) { pararTimer(); timer.etapa = null; await P.reiniciarDia(); atual = null; render(alvo); } };
    $("#ea-gerenciar").onclick = () => gerenciar(alvo);
  }

  async function gerenciar(alvo) {
    pararTimer();
    const etapas = await P.estudoListar("plano_etapas", {});
    const nomesDia = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    alvo.innerHTML = `<div class="${card}"><div class="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h3 class="text-xl font-black text-white">Etapas cadastradas</h3>
        <div class="flex gap-2"><button id="eg-nova" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">+ Etapa</button>
        <button id="eg-voltar" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">← Voltar para hoje</button></div></div>
      <p class="text-xs text-slate-500 mb-4">Dica: na matéria, use <code>{bloco1}</code> ou <code>{bloco2}</code> para puxar a matéria do Cronograma de cada dia.</p>
      <div class="space-y-2">${etapas.map((x) => `<button data-id="${x.id}" class="w-full text-left p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 flex gap-3 items-center">
          <span class="text-xs text-slate-500 w-20">${esc(x.sessao)} #${x.ordem}</span><span class="flex-1 font-bold text-white">${esc(x.titulo)}</span>
          <span class="text-xs text-slate-400">${x.minutos} min · ${esc(x.materia || "")} · ${String(x.dias || "").split(",").filter(Boolean).map((d) => nomesDia[d]).join(" ")}</span></button>`).join("") || '<p class="text-slate-500">Nenhuma etapa.</p>'}</div></div>`;
    alvo.querySelector("#eg-nova").onclick = () => editarEtapa({}, alvo, true);
    alvo.querySelector("#eg-voltar").onclick = () => render(alvo);
    alvo.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => editarEtapa(etapas.find((x) => x.id === Number(b.dataset.id)), alvo, true)));
  }

  function editarEtapa(etapa, alvo, voltarGerenciar) {
    const depois = () => (voltarGerenciar ? gerenciar(alvo) : render(alvo));
    M.editar({
      titulo: etapa.id ? "Editar etapa" : "Nova etapa",
      valores: { dias: "1,2,3,4,5,6", sessao: "Sessão 1", ordem: 1, minutos: 30, ...etapa },
      campos: [
        { nome: "titulo", rotulo: "Título", dica: "Ex.: Flashcards, Bloco 1, Pausa, Questões..." },
        { nome: "sessao", rotulo: "Sessão", dica: "Agrupa as etapas (ex.: Sessão 1 – manhã)" },
        { nome: "ordem", rotulo: "Ordem dentro da sessão", tipo: "numero" },
        { nome: "minutos", rotulo: "Duração (minutos)", tipo: "numero" },
        { nome: "materia", rotulo: "Matéria", tipo: "materia", dica: "Ou {bloco1} / {bloco2} para usar o Cronograma" },
        { nome: "acao", rotulo: "Atalho", tipo: "select", opcoes: ACOES },
        { nome: "dias", rotulo: "Dias da semana", dica: "0=dom 1=seg 2=ter 3=qua 4=qui 5=sex 6=sáb · ex.: 1,2,3,4,5,6" },
        { nome: "descricao", rotulo: "O que fazer (instruções)", tipo: "area", alto: 5 },
      ],
      aoSalvar: async (d) => { if (!d.titulo.trim()) throw new Error("Dê um título."); await P.estudoSalvar("plano_etapas", { ...etapa, ...d }); depois(); },
      aoExcluir: etapa.id ? async () => { await P.estudoExcluir("plano_etapas", etapa.id); depois(); } : null,
    });
  }

  M.registrar({ id: "estudar", ordem: 1, titulo: "Estudar agora", icone: "fa-play", grupo: "Plano de Estudo", render,
    subtitulo: "Seu estudo de hoje, etapa por etapa.",
    ajuda: "Mostra a etapa atual do dia com cronômetro e o botão 'Concluí, próxima etapa'. Cadastre suas etapas uma vez (ou crie o dia-modelo) e use {bloco1}/{bloco2} para puxar as matérias do Cronograma." });
})();
