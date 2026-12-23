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

  let plano = null, atual = localStorage.getItem("estudar:etapa");   // v2.96: volta na etapa onde parou
  const timer = { etapa: null, restante: 0, rodando: false, int: null };

  // v2.63: etapa "Caderno de erros" mostra 3 erros pendentes (os mais antigos, da matéria da etapa se houver) para
  // marcar como revisados ali mesmo. "Revisei" usa o mesmo caminho da aba Erros (togStErroBase: grava, recompensa, desfaz se falhar).
  function errosParaRevisar(caixa, materia, titulo, soMateria) {
    // db é "let" em base.js: existe pelo nome, mas não em window.db
    const pend = ((typeof db !== "undefined" && db.erros) || []).filter((x) => x && x[8] && x[7] !== "REVISADO");
    const mat = (materia || "").toLowerCase();
    const daMateria = mat ? pend.filter((x) => String(x[2] || "").toLowerCase() === mat) : [];
    // "Caderno de erros: Hidrostática" → os erros desse assunto vêm primeiro
    const sem = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const foco = sem((String(titulo || "").split(":")[1] || "").trim());
    // v2.96: na trilha, só os erros da matéria do dia (os outros não têm a ver com o que você está estudando)
    const base = daMateria.length || soMateria ? daMateria : pend;
    const ordem = foco ? [...base.filter((x) => sem(x[3]).includes(foco)), ...base.filter((x) => !sem(x[3]).includes(foco))] : base;
    // v2.95: erro em que eu tinha certeza volta primeiro
    const lista = [...ordem.filter((x) => x[9]), ...ordem.filter((x) => !x[9])].slice(0, 3);
    if (!lista.length) { caixa.innerHTML = `<p class="text-emerald-400 text-sm font-bold">✅ Nenhum erro pendente${soMateria && materia ? " de " + esc(materia) : ""} no caderno.</p>`; return; }
    caixa.innerHTML = `<div class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Revise estes ${lista.length} (${pend.length} pendentes no caderno)</div>` +
      lista.map((x) => `<div data-abrir-erro="${x[8]}" title="Abrir o conteúdo deste erro numa janela" class="p-3 rounded-xl bg-slate-800/60 hover:bg-slate-700/60 cursor-pointer mb-2 flex gap-3 items-start">
        <div class="flex-1 text-sm"><b class="text-white">${esc(x[2] || "")} · ${esc(x[3] || "")}</b>
          <span class="block text-xs text-slate-500">${esc(x[0] || "")}${x[1] ? " · " + esc(x[1]) : ""}${x[4] ? " · questão " + esc(x[4]) : ""}</span>
          ${x[5] && x[5].trim() !== "-" ? `<span class="block text-slate-300 mt-1">${esc(x[5])}</span>` : ""}
          ${x[6] ? `<span class="block text-xs text-orange-300 mt-1">Causa: ${esc(x[6])}</span>` : ""}</div>
        <button data-rev="${x[8]}" class="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shrink-0">✔ Revisei</button></div>`).join("");
    caixa.querySelectorAll("[data-rev]").forEach((b) => (b.onclick = () => {
      const i = db.erros.findIndex((x) => String(x[8]) === b.dataset.rev);
      if (i >= 0 && typeof togStErroBase === "function") togStErroBase(i);
      errosParaRevisar(caixa, materia, titulo, soMateria);
    }));
    // v2.96: clicar no erro abre o PDF da aula já na página do assunto, numa janela por cima
    caixa.querySelectorAll("[data-abrir-erro]").forEach((d) => (d.onclick = async (ev) => {
      if (ev.target.closest("[data-rev]")) return;
      try {
        const onde = await P.trilhaOndeRevisar(Number(d.dataset.abrirErro));
        if (onde) await P.abrirPdfLocal(onde.rel, onde.pagina, location.origin);
        else Modulos.janela("resumos", materia);
      } catch (x) { toast("⚠️ " + x.message); }
    }));
  }

  // v2.95: etapas da trilha abrem o PDF na página ou o pedido certo do Gem
  function abrirEtapa(e) {
    if (e.acao === "pdf") return P.abrirPdfLocal(e.pdf, e.pagina || 1, location.origin).catch((x) => toast("⚠️ " + x.message));
    if (e.acao === "gem") return window.Gemini.abrir({ acao: e.tipo === "semana" ? "trilha_semana" : "trilha_comecar", extra: e.assunto || e.titulo });
    irPara(e.acao, e.materia_resolvida);
  }

  // v2.95: a trilha grava no roteiro; a tela Roteiro precisa reler (senão salvaria a página antiga por cima)
  async function relerRoteiro() {
    try { const r = await P.getAppData(); if (r.success && typeof db !== "undefined") db.roteiro = r.data.roteiro; }
    catch (e) { console.error(e); }
  }

  function irPara(acao, materia) {
    M.cache.filtroMateria = materia || "";
    if (acao === "cronometro") { if (typeof abrirCheckinEnergia === "function") abrirCheckinEnergia(); else mudarAba("aba-cronometro"); return; }
    if (["erros", "simulados", "roteiro"].includes(acao)) return mudarAba("aba-" + acao);
    if (acao) M.abrir(acao);
  }

  M.irPara = irPara;   // v2.8: usado pelo botão "Estudar agora" do topo (diagnostico.js)

  // v2.96: depois do zero o relógio continua (+mm:ss); para quando você pausa ou conclui a etapa
  function fmtTempo(s) { s = Math.round(s); const a = Math.abs(s); return `${s < 0 ? "+" : ""}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`; }

  function tique(n = 1) {
    if (!timer.rodando) return;
    if (timer.conta) TempoExtra.somar(timer.materia, n, "etapa");
    const antes = timer.restante;
    timer.restante -= n;
    const el = document.getElementById("ea-relogio");
    if (el) { el.textContent = fmtTempo(timer.restante); el.classList.toggle("text-orange-400", timer.restante < 0); }
    if (antes > 0 && timer.restante <= 0) {
      try { document.getElementById("audio-alerta")?.play(); } catch (_) {}
      toast("⏰ Tempo da etapa terminou. O relógio continua: conclua ou pause quando quiser.");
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
    const d = r.dia, ets = r.etapas.etapas, t = r.etapas.trilha;
    const fundo = document.createElement("div");
    fundo.className = "fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
      <div class="flex items-start gap-3"><div class="text-2xl">📅</div><div class="flex-1"><h3 class="text-lg font-black text-white">Amanhã · ${esc(d.dia)}, ${M.fmtData(d.data)}</h3>
        <div class="text-xs text-slate-400">${t ? `Trilha: Dia ${t.n} de ${t.total} · ${esc(t.titulo)}` : `${d.folga ? "Descanso no plano" : `${d.minutos} min no plano`} · previsão: muda conforme o que você fizer hoje`}</div></div>
        <button data-fechar class="text-slate-500 hover:text-white text-xl"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="${t ? "hidden" : ""} rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4"><div class="text-xs font-black text-sky-300 uppercase mb-2">Plano inteligente</div>
        ${d.blocos.length ? d.blocos.map((b) => `<div class="flex gap-3 py-1.5 text-sm"><span class="font-mono text-sky-300 w-14 shrink-0">${b.minutos} min</span>
          <span class="text-slate-200"><b>${esc(b.titulo)}</b>${b.materia ? ` · ${esc(b.materia)}` : ""}<span class="block text-[11px] text-slate-500">${esc(b.meta || "")}</span></span></div>`).join("")
          : `<div class="text-sm text-slate-400">Nada planejado.</div>`}</div>
      <div class="rounded-2xl border border-slate-700 p-4"><div class="text-xs font-black text-slate-400 uppercase mb-2">${t ? "Etapas do próximo dia da trilha" : `Suas etapas de ${esc(r.etapas.dia_semana)}`}</div>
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
    const salva = ets.find((e) => String(e.id) === String(atual));
    atual = salva ? salva.id : (ets.find((e) => !e.feito) || ets[ets.length - 1]).id;
    localStorage.setItem("estudar:etapa", atual);
    const idx = ets.findIndex((e) => e.id === atual);
    const e = ets[idx];
    const feitas = ets.filter((x) => x.feito).length;
    const minTotal = ets.reduce((s, x) => s + (x.minutos || 0), 0), minFeitos = ets.filter((x) => x.feito).reduce((s, x) => s + (x.minutos || 0), 0);
    const tr = plano.trilha;   // v2.95: o dia veio de "Minha Trilha"
    // v2.98: "Registrar" não é revisão: anota os erros NOVOS de hoje (sem lista de antigos nem nota)
    const soRegistro = tr && e.tipo === "registro" && e.acao === "erros";
    const pedeNota = tr && (e.tipo === "questoes" || e.acao === "erros") && !e.feito && !soRegistro;
    if (timer.etapa !== e.id) { pararTimer(); timer.etapa = e.id; timer.restante = (e.minutos || 0) * 60; }
    const sessoes = {};
    ets.forEach((x) => (sessoes[x.sessao || "Etapas"] = sessoes[x.sessao || "Etapas"] || []).push(x));
    const tudoFeito = feitas === ets.length;

    alvo.innerHTML = `${faixa}${BOTAO_AMANHA}<div id="ea-plano"></div>
      ${tr ? `<div class="${card} !p-5 !border-yellow-500/40"><div class="flex flex-wrap items-baseline gap-x-3"><span class="text-2xl font-black text-white">Dia ${tr.n} de ${tr.total}</span>
        <span class="text-sm font-bold text-yellow-400">${esc(tr.fase_nome)} · semana ${tr.semana}</span></div>
        <div class="text-slate-300 text-sm mt-1">${esc(tr.titulo)}</div><div class="text-slate-400 text-sm mt-2">${esc(tr.recado)}</div>
        ${tr.concluido ? `<div class="mt-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center gap-3">
          <span class="flex-1 min-w-[180px] font-black text-emerald-300">🏁 Dia ${tr.n} concluído. Pode parar por hoje.</span>
          <button id="ea-adiantar" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Adiantar o próximo dia</button></div>` : ""}</div>` : ""}
      <div class="${card} !p-5"><div class="flex justify-between text-sm mb-2"><span class="font-bold text-white">${esc(plano.dia_semana)} · ${M.fmtData(plano.data)}</span>
        <span class="text-slate-400">${feitas}/${ets.length} etapas · ${Math.round(minFeitos / 60 * 10) / 10}h de ${Math.round(minTotal / 60 * 10) / 10}h</span></div>
        <div class="h-3 bg-slate-800 rounded-full"><div class="h-3 bg-yellow-500 rounded-full transition-all" style="width:${(feitas / ets.length) * 100}%"></div></div></div>
      <div class="grid lg:grid-cols-5 gap-6">
        <div class="lg:col-span-3 ${card} ${tudoFeito ? "!border-emerald-500/50" : "!border-yellow-500/40"}">
          ${tudoFeito ? `<div class="text-center py-6"><div class="text-5xl mb-3">🏁</div><h3 class="text-2xl font-black text-white">Dia concluído!</h3><p class="text-slate-400 mt-2">Todas as etapas de hoje foram feitas.</p></div>` : ""}
          <div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">${esc(e.sessao)} · etapa ${idx + 1} de ${ets.length}${e.feito ? (e.feito_em ? " · ✅ feita às " + esc(e.feito_em) : e.ja_lido ? " · ✅ já lido" : " · ✅ feita") : ""}</div>
          <h3 class="text-3xl font-black text-white mt-1">${esc(e.titulo)}</h3>
          ${e.materia_resolvida ? `<div class="mt-2 inline-block px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 font-bold text-sm">${esc(e.materia_resolvida)}</div>` : ""}
          ${e.plano ? `<div class="mt-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-sm text-slate-200"><b>${esc(e.plano.titulo)}</b><br>🎯 ${esc(e.plano.meta)}</div>` : ""}
          ${e.materia && !e.materia_resolvida ? `<div class="mt-2 text-xs text-orange-400">A matéria vem do Cronograma (${esc(e.materia)}), mas ele está vazio para hoje.</div>` : ""}
          ${soRegistro ? `<div class="mt-4 text-slate-300 space-y-2"><p>Esta etapa é diferente da anterior: antes você corrigiu erros <b>antigos</b>; agora você anota os erros <b>de hoje</b>.</p>
            <p>1. Abra o Caderno de erros e cadastre as questões que você errou hoje (assunto + por que errou).<br>2. Se não errou nenhuma, é só concluir.<br>3. O que fazer amanhã: use o botão "O que estudo amanhã" aqui na tela. Não precisa escrever nada.</p>
            <p class="pt-2">Não deu tempo, não entendeu algo ou estudou só uma parte? Conte com as suas palavras ao Gemini: ele organiza e a lista volta para a sua agenda.</p>
            <div class="flex flex-wrap gap-2"><button id="ea-diario" class="px-4 py-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-black">🎙 Contar o meu dia ao Gemini</button>
              <button id="ea-agenda" class="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold">📒 Ver minha agenda</button></div></div>`
            : e.descricao ? `<div class="mt-4 text-slate-300">${M.markdown(e.descricao)}</div>` : ""}
          ${e.acao === "erros" && !soRegistro ? '<div id="ea-erros" class="mt-4"></div>' : ""}
          ${pedeNota ? `<div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-300">Acertei
            <input id="ea-acertos" type="number" min="0" class="w-20 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">de
            <input id="ea-total" type="number" min="0" class="w-20 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">questões
            <span id="ea-pct" class="ml-2 px-3 py-1 rounded-full bg-slate-800 font-black text-slate-400">—</span>
            <span id="ea-veredito" class="w-full text-xs text-slate-400"></span></div>` : ""}
          ${tr && e.feito && e.total ? `<div class="mt-4 text-sm text-slate-400">Você acertou ${e.acertos} de ${e.total} (${Math.round(100 * e.acertos / e.total)}%).</div>` : ""}
          <div class="mt-6 flex items-center gap-4 flex-wrap">
            <div id="ea-relogio" class="text-5xl font-black font-mono ${timer.restante < 0 ? "text-orange-400" : "text-white"}">${fmtTempo(timer.restante)}</div>
            <button id="ea-iniciar" class="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">${timer.rodando ? "⏸ Pausar" : timer.restante !== (e.minutos || 0) * 60 ? "▶ Continuar" : "▶ Iniciar"}</button>
            ${e.aula ? `<button id="ea-aula" class="px-5 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black">Abrir a Aula ${e.aula.n}: ${esc(e.aula.titulo)}</button>` : ""}
            ${e.acao ? `<button id="ea-acao" class="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold">Abrir ${esc(NOME_ACAO[e.acao] || { pdf: "o PDF na página", gem: "o Gemini" }[e.acao] || e.acao)} →</button>` : ""}
            ${tr && e.tipo === "questoes" ? '<button id="ea-qc" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Pedir questões ao Gem</button>' : ""}
            ${tr && e.acao === "erros" ? '<button id="ea-gem-erros" class="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold">Questões dos meus erros (Gem)</button>' : ""}
            ${e.linha ? '<button id="ea-qconcursos" class="px-4 py-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold">Questões no QConcursos</button>' : ""}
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
          <div class="flex gap-2 mt-4 flex-wrap"><button id="ea-reiniciar" class="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Reiniciar o dia</button>
          ${tr ? `<button id="ea-adiar" class="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold" title="Troca este dia com o próximo">Adiar este dia</button>
          <button id="ea-minimo" class="w-full px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">${tr.minimo_hoje ? "✅ Dia mínimo contado hoje" : "Sem energia: fazer o dia mínimo (25 min)"}</button>
          <button id="ea-trilha" class="w-full px-3 py-2 rounded-xl bg-slate-800 text-yellow-400 text-sm font-bold">Ver a trilha inteira</button>`
          : `<button id="ea-gerenciar" class="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Gerenciar etapas</button>`}</div>
        </div>
      </div>`;

    const $ = (s) => alvo.querySelector(s);
    $("[data-amanha]").onclick = verAmanha;
    ligarFaixaDaProva(alvo);
    if (!tr) PlanoInteligente.montar($("#ea-plano"), irPara);   // com a trilha, uma resposta só
    const acaoTrilha = async (fn, aviso) => { pararTimer(); try { await fn(); if (aviso) toast(aviso); } catch (x) { return toast("⚠️ " + x.message); } atual = null; render(alvo); };
    if ($("#ea-adiantar")) $("#ea-adiantar").onclick = () => acaoTrilha(() => P.trilhaAdiantar());
    if ($("#ea-adiar")) $("#ea-adiar").onclick = () => acaoTrilha(() => P.trilhaAdiar(), "Dia adiado: ele volta no próximo.");
    if ($("#ea-minimo")) $("#ea-minimo").onclick = () => acaoTrilha(async () => { await P.trilhaDiaMinimo(); irPara("flashcards", ""); }, "Dia mínimo: faça os flashcards e 5 questões. Isso conta.");
    if ($("#ea-trilha")) $("#ea-trilha").onclick = () => mudarAba("aba-trilha");
    if ($("#ea-qc")) $("#ea-qc").onclick = () => window.Gemini.abrir({ acao: "trilha_comecar", extra: e.assunto || e.titulo });
    if ($("#ea-qconcursos")) $("#ea-qconcursos").onclick = () => window.abrirQCAula(e.linha);
    if ($("#ea-gem-erros")) $("#ea-gem-erros").onclick = () => window.Gemini.abrir({ acao: "trilha_erros" });
    if ($("#ea-diario")) $("#ea-diario").onclick = () => window.Gemini.abrir({ acao: "trilha_diario" });
    if ($("#ea-agenda")) $("#ea-agenda").onclick = () => { localStorage.setItem("trilha:aba", "agenda"); mudarAba("aba-trilha"); };
    // v2.96: % automática enquanto você digita, com o que fazer a seguir
    const medir = () => {
      const a = Number($("#ea-acertos").value), t = Number($("#ea-total").value), pct = $("#ea-pct");
      if (!t || a > t) { pct.textContent = "—"; pct.className = "ml-2 px-3 py-1 rounded-full bg-slate-800 font-black text-slate-400"; $("#ea-veredito").textContent = ""; return; }
      const p = Math.round(100 * a / t);
      const [cor, txt] = p >= 80 ? ["bg-emerald-600 text-white", "80% ou mais: pode seguir, só revise."]
        : p >= 50 ? ["bg-orange-500 text-slate-950", "De 50 a 79%: estude só a teoria do que errou."]
        : ["bg-red-600 text-white", "Menos de 50%: precisa estudar mais este assunto."];
      pct.textContent = p + "%"; pct.className = "ml-2 px-3 py-1 rounded-full font-black " + cor;
      $("#ea-veredito").textContent = txt;
    };
    if ($("#ea-acertos")) { $("#ea-acertos").oninput = medir; $("#ea-total").oninput = medir; }
    $("#ea-iniciar").onclick = () => {
      if (timer.rodando) { pararTimer(); $("#ea-iniciar").textContent = "▶ Continuar"; return; }
      // As horas desta etapa entram no seu total (menos pausa)
      timer.conta = !/pausa|intervalo|descanso|almo[çc]o/i.test(e.titulo || "");
      timer.materia = e.materia_resolvida || "Revisão";
      TempoExtra.definirEtapaRodando(true);
      timer.rodando = true; timer.int = iniciarRelogio(tique);   // conta pelo relógio de verdade (base.js)
      $("#ea-iniciar").textContent = "⏸ Pausar";   // v2.96: antes este texto estava dentro do comentário e o botão não mudava
    };
    if ($("#ea-aula")) $("#ea-aula").onclick = () => window.Aulas.abrir(e.aula.id, e.aula.parte);   // v3.1
    if ($("#ea-acao")) $("#ea-acao").onclick = () => abrirEtapa(e);
    if ($("#ea-erros")) errosParaRevisar($("#ea-erros"), e.materia_resolvida, e.titulo, !!tr);
    $("#ea-voltar").onclick = () => { if (idx > 0) { atual = ets[idx - 1].id; render(alvo); } };
    $("#ea-concluir").onclick = async () => {
      pararTimer();
      // tempo real do relógio (se você o usou); sem isso a etapa conta os minutos planejados
      const usado = timer.etapa === e.id ? (e.minutos || 0) * 60 - timer.restante : 0;
      try {
        plano = await P.marcarEtapa(e.id, !e.feito, null, $("#ea-acertos")?.value || null, $("#ea-total")?.value || null, usado > 0 ? usado / 60 : null);
        if (tr && e.tipo === "teoria") await relerRoteiro();
      } catch (x) { return toast("⚠️ " + x.message); }
      if (!e.feito) Recompensa.dar("etapa", 1, `etapa:${M.hojeISO()}:${e.id}`);   // v2.4: uma vez por etapa por dia
      if (!e.feito) { const prox = plano.etapas.slice(idx + 1).find((x) => !x.feito) || plano.etapas.find((x) => !x.feito); atual = prox ? prox.id : e.id; toast("Etapa concluída! 💪"); }
      render(alvo);
    };
    alvo.querySelectorAll("[data-etapa]").forEach((b) => (b.onclick = () => { atual = ets.find((x) => String(x.id) === b.dataset.etapa).id; render(alvo); }));
    $("#ea-reiniciar").onclick = async () => { if (confirm("Desmarcar todas as etapas de hoje?")) { pararTimer(); timer.etapa = null; await P.reiniciarDia(); if (tr) await relerRoteiro(); atual = null; render(alvo); } };
    if ($("#ea-gerenciar")) $("#ea-gerenciar").onclick = () => gerenciar(alvo);
  }

  async function gerenciar(alvo) {
    pararTimer();
    const etapas = (await P.estudoListar("plano_etapas", {}))
      .sort((a, b) => String(a.sessao).localeCompare(String(b.sessao)) || a.ordem - b.ordem || a.id - b.id);
    const nomesDia = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const recarregar = () => gerenciar(alvo);
    const trocar = async (a, b) => {   // troca a ordem de duas etapas da mesma sessão
      const oa = a.ordem;
      await P.estudoSalvar("plano_etapas", { ...a, ordem: b.ordem });
      await P.estudoSalvar("plano_etapas", { ...b, ordem: oa });
      recarregar();
    };
    const irma = (x, dir) => { const xs = etapas.filter((y) => y.sessao === x.sessao); return xs[xs.indexOf(x) + dir]; };
    alvo.innerHTML = `<div class="${card}"><div class="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h3 class="text-xl font-black text-white">Etapas cadastradas</h3>
        <div class="flex gap-2 flex-wrap"><button id="eg-nova" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">+ Etapa</button>
        <button id="eg-modelo" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold" title="Adiciona o dia-modelo (as etapas padrão) nos dias que você escolher">＋ Dia-modelo</button>
        <button id="eg-gemini" class="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white font-bold" title="Copia um pedido com as suas etapas e matérias; o Gemini responde com a lista">✨ Gerar com Gemini</button>
        <button id="eg-colar" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold" title="Cole a resposta do Gemini para criar as etapas">📥 Colar resposta</button>
        <button id="eg-dossie" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold" title="Copia o dossiê do seu estudo para colar junto com o PLANEJADOR.md">📋 Copiar dossiê</button>
        <button id="eg-voltar" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">← Voltar para hoje</button></div></div>
      <p class="text-xs text-slate-500 mb-4">Use ▲ ▼ para reordenar dentro da sessão e ⧉ para duplicar. Na matéria, <code>{bloco1}</code> ou <code>{bloco2}</code> puxa a matéria do Cronograma de cada dia.</p>
      <div class="space-y-2">${etapas.map((x) => `<div class="flex gap-2 items-center p-2 rounded-xl bg-slate-800/50">
          <div class="flex flex-col"><button data-up="${x.id}" class="text-slate-400 hover:text-white text-xs leading-none px-1">▲</button><button data-down="${x.id}" class="text-slate-400 hover:text-white text-xs leading-none px-1">▼</button></div>
          <button data-id="${x.id}" class="flex-1 text-left p-1 flex gap-3 items-center">
            <span class="text-xs text-slate-500 w-24">${esc(x.sessao)} #${x.ordem}</span><span class="flex-1 font-bold text-white">${esc(x.titulo)}</span>
            <span class="text-xs text-slate-400">${x.minutos} min · ${esc(x.materia || "")} · ${String(x.dias || "").split(",").filter(Boolean).map((d) => nomesDia[d]).join(" ")}</span></button>
          <button data-dup="${x.id}" title="Duplicar" class="px-2 py-1 rounded-lg bg-slate-700 text-slate-200 text-xs font-bold">⧉</button></div>`).join("") || '<p class="text-slate-500">Nenhuma etapa.</p>'}</div></div>`;
    alvo.querySelector("#eg-nova").onclick = () => editarEtapa({}, alvo, true);
    alvo.querySelector("#eg-voltar").onclick = () => render(alvo);
    alvo.querySelector("#eg-modelo").onclick = () => M.editar({
      titulo: "Adicionar o dia-modelo", valores: { dias: "1,2,3,4,5,6" },
      campos: [{ nome: "dias", rotulo: "Dias da semana", dica: "0=dom 1=seg 2=ter 3=qua 4=qui 5=sex 6=sáb · separados por vírgula. Etapas que já existem são puladas." }],
      aoSalvar: async (d) => {
        const r = await P.gerarModeloEtapas(d.dias);
        toast(r.adicionadas ? `✅ ${r.adicionadas} etapa(s) do dia-modelo adicionada(s).` : "Todas as etapas do dia-modelo já existem.");
        recarregar();
      },
    });
    alvo.querySelector("#eg-dossie").onclick = async () => M.copiar(await P.dossieEstudo(), "📋 Dossiê copiado! Cole no chat junto com o PLANEJADOR.md.");
    alvo.querySelector("#eg-gemini").onclick = () => M.editar({
      titulo: "Gerar etapas com o Gemini (um dia por vez)", valores: { dia: localStorage.getItem("EtapasDia") || "1" },
      campos: [{ nome: "dia", rotulo: "Dia da semana", dica: "0=dom 1=seg 2=ter 3=qua 4=qui 5=sex 6=sáb. Depois de responder no Gemini, clique em Colar resposta." }],
      aoSalvar: async (d) => {
        const r = await P.geminiPedidoEtapas(d.dia);
        localStorage.setItem("EtapasDia", d.dia);
        M.copiar(r.texto, "📋 Pedido copiado! No Gemini: Ctrl+V e Enter. Depois volte e clique em 'Colar resposta'.");
        P.geminiAbrir(r.url).catch(() => {});
      },
    });
    alvo.querySelector("#eg-colar").onclick = () => M.editar({
      titulo: "Colar resposta do Gemini", valores: { dia: localStorage.getItem("EtapasDia") || "1", resposta: "" },
      campos: [{ nome: "dia", rotulo: "Dia da semana (0=dom ... 6=sáb)" }, { nome: "resposta", rotulo: "Resposta do Gemini (o bloco de código inteiro)", tipo: "area", alto: 12 }],
      aoSalvar: async (d) => {
        if (!confirm("A resposta nova TROCA as etapas deste dia (as antigas dele saem). Continuar?")) throw new Error("Cancelado: nada foi mudado.");
        const r = await P.geminiImportarEtapas(d.resposta, d.dia);
        toast(`${r.adicionadas} etapa(s) nova(s)${r.trocadas ? `, no lugar de ${r.trocadas} antiga(s)` : ""}${r.ignoradas ? `; ${r.ignoradas} ignorada(s) (com erro ou repetida)` : ""}.`);
        r.avisos.forEach((a) => toast("⚠️ " + a));
        recarregar();
      },
    });
    alvo.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => editarEtapa(etapas.find((x) => x.id === Number(b.dataset.id)), alvo, true)));
    alvo.querySelectorAll("[data-up]").forEach((b) => (b.onclick = () => { const x = etapas.find((y) => y.id === Number(b.dataset.up)); const v = irma(x, -1); if (v) trocar(x, v); }));
    alvo.querySelectorAll("[data-down]").forEach((b) => (b.onclick = () => { const x = etapas.find((y) => y.id === Number(b.dataset.down)); const v = irma(x, 1); if (v) trocar(x, v); }));
    alvo.querySelectorAll("[data-dup]").forEach((b) => (b.onclick = async () => {
      const { id, ...copia } = etapas.find((y) => y.id === Number(b.dataset.dup));
      await P.estudoSalvar("plano_etapas", { ...copia, titulo: copia.titulo + " (cópia)" });
      recarregar();
    }));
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
