/*
 * MÓDULO "PRIORIDADES E REVISÕES" (v1.3)
 * - Revisões de hoje: tópicos com revisão vencida (1, 7, 15, 30, 60, 90 dias). Entram sozinhos quando você
 *   conclui a aula no roteiro, quando marca "Já estudei" e voltam mais cedo quando você erra questões do tópico.
 * - Ranking: o que estudar primeiro = quanto cai × quanto você ainda erra + revisão vencida + erros pendentes.
 * - Mais conteúdo: monta um pedido pronto para colar numa IA e importa a resposta (resumo, flashcards, questões).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast, fmtData } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const btn = "px-3 py-2 rounded-xl text-xs font-black transition";
  const S = { materia: "", mostrar: 15, topicoIA: "", previa: null, modo: "prioridade" };
  // v2.21: três jeitos de ordenar "O que estudar primeiro"
  const MODOS = {
    prioridade: ["⭐ Prioridade", "Quanto cai × quanto você ainda erra, + revisão vencida + erros pendentes (o ranking de sempre)."],
    pronta: ["✅ Base pronta", "Só a prioridade que você já tem base para estudar: as aulas que vêm antes no roteiro (da matéria e das matérias-base) estão feitas ou você já acerta ≥ 60%."],
    sequencia: ["📚 Sequência do curso", "Na ordem do seu roteiro, do próximo assunto ainda não estudado em diante (a ordem lógica do curso)."],
  };
  function caminho(t) {
    if (!t.base_faltando || !t.base_faltando.length) return "";
    const mais = t.base_antes > t.base_faltando.length ? ` <span class="text-slate-500">(+${t.base_antes - t.base_faltando.length} mais cedo)</span>` : "";
    return `<div class="mt-1 text-[11px] text-orange-300">🌳 Antes, falta a base:${mais} ${t.base_faltando.map((b) =>
      `<span class="text-slate-300">${esc(b.aula)}</span>${b.materia !== t.materia ? ` <span class="text-slate-500">(${esc(b.materia)})</span>` : ""}`).join(" → ")} → <b>aqui</b></div>`;
  }

  function abrirFerramenta(acao, t) {
    M.cache.filtroMateria = t.materia;
    if (acao === "resumos") M.cache.resumoAssunto = t.assunto;
    if (acao === "mapas") M.cache.mapaAssunto = t.assunto;
    if (acao === "treino") M.cache.treinoAssunto = t.assunto;
    if (acao === "flashcards") M.cache.flashAssunto = t.assunto;   // só os cartões deste tópico
    M.abrir(acao);
  }
  M.abrirFerramenta = abrirFerramenta; // usado pela busca Ctrl+K (layout.js)

  const copiar = (texto) => M.copiar(texto, "📋 Pedido copiado! Cole no Claude (ou outra IA) e traga a resposta de volta.");

  function barra(v, cor) {
    const pct = Math.max(0, Math.min(100, Math.round(v)));
    return `<div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${cor}" style="width:${pct}%"></div></div>`;
  }

  async function render(alvo) {
    const [rank, rev, aj] = await Promise.all([P.prioridades(""), P.revisoesDoDia(), P.ajustesValores()]);
    const comQC = aj.qc_stats_on;   // v2.14: somar (ou não) os resultados do QConcursos
    const mats = [...new Set(rank.map((t) => t.materia))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    let lista = S.materia ? rank.filter((t) => t.materia === S.materia) : rank;
    if (S.modo === "pronta") lista = lista.filter((t) => !t.base_faltando.length);
    if (S.modo === "sequencia") lista = lista.filter((t) => t.ordem_curso !== null && !t.estudado).sort((a, b) => a.ordem_curso - b.ordem_curso || b.score - a.score);
    const tot = rank.reduce((a, t) => ({ r: a.r + t.tem.resumos, f: a.f + t.tem.flashcards, q: a.q + t.tem.questoes }), { r: 0, f: 0, q: 0 });
    const maxScore = Math.max(...rank.map((t) => t.score), 1);
    if (!S.topicoIA && rank[0]) S.topicoIA = String(rank[0].id);

    alvo.innerHTML = `
      <div class="${card} !p-4" id="pr-atalhos-qc"></div>
      <div class="grid md:grid-cols-4 gap-4">
        <div class="${card} !p-5"><div class="text-xs font-bold text-slate-500 uppercase">Revisões para hoje</div><div class="text-4xl font-black ${rev.hoje.length ? "text-orange-400" : "text-emerald-400"}">${rev.hoje.length}</div></div>
        <div class="${card} !p-5 md:col-span-2 min-w-0"><div class="text-xs font-bold text-slate-500 uppercase">Prioridade nº 1 agora</div>
          <div class="text-lg font-black text-white truncate">${rank[0] ? esc(rank[0].assunto) : "—"}</div><div class="text-xs text-slate-400">${rank[0] ? esc(rank[0].materia) + " · " + esc(rank[0].motivos.join("; ")) : ""}</div></div>
        <div class="${card} !p-5"><div class="text-xs font-bold text-slate-500 uppercase">No banco</div><div class="text-sm text-slate-300 mt-1"><b class="text-white">${tot.r}</b> resumos · <b class="text-white">${tot.f}</b> flashcards · <b class="text-white">${tot.q}</b> questões</div></div>
      </div>

      <div class="${card}">
        <div class="flex items-center justify-between flex-wrap gap-2 mb-4"><h3 class="text-xl font-black text-white"><i class="fa-solid fa-rotate text-orange-400 mr-2"></i>Revisões de hoje</h3>
          <span class="text-xs text-slate-500">Intervalos: ${rev.intervalos.join(", ")} dias. Errou questão do tópico? A revisão volta em até 2 dias.</span></div>
        ${rev.hoje.length ? `<div class="space-y-3">${rev.hoje.map((t) => `
          <div class="p-4 rounded-2xl bg-slate-800/50 border border-slate-700 flex flex-wrap items-center gap-3" data-rev="${t.id}">
            <div class="flex-1 min-w-[220px]"><div class="text-[11px] font-black text-yellow-500 uppercase">${esc(t.materia)} · revisão ${Number(t.revisao_nivel) + 1}</div>
              <div class="font-black text-white">${esc(t.assunto)}</div>
              <div class="text-xs text-slate-400">Prevista para ${fmtData(t.proxima_revisao)} · ${t.flashcards_vencidos} flashcards vencidos · ${t.questoes} questões</div></div>
            <div class="flex gap-2 flex-wrap">
              <button data-ir="resumos" class="${btn} bg-slate-700 text-white hover:bg-slate-600"><i class="fa-solid fa-book-open"></i> Resumo</button>
              <button data-ir="flashcards" class="${btn} bg-slate-700 text-white hover:bg-slate-600"><i class="fa-solid fa-clone"></i> Flashcards</button>
              <button data-ir="treino" class="${btn} bg-slate-700 text-white hover:bg-slate-600"><i class="fa-solid fa-bullseye"></i> Questões</button>
            </div>
            <div class="flex gap-1 items-center"><span class="text-[11px] text-slate-500 mr-1">Como foi?</span>
              <button data-nota="dificil" class="${btn} bg-red-900/50 text-red-300 hover:bg-red-800">Difícil</button>
              <button data-nota="ok" class="${btn} bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30">Ok</button>
              <button data-nota="facil" class="${btn} bg-emerald-900/50 text-emerald-300 hover:bg-emerald-800">Fácil</button></div>
          </div>`).join("")}</div>`
        : `<p class="text-slate-400">Nenhuma revisão vencida. ${rev.proximas.length ? "Próximas: " + rev.proximas.slice(0, 4).map((t) => `<b class="text-slate-200">${esc(t.assunto)}</b> (${fmtData(t.proxima_revisao)})`).join(", ") + "." : "Conclua aulas no roteiro ou marque \"Já estudei\" no ranking para começar."}</p>`}
      </div>

      <div class="${card}">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h3 class="text-xl font-black text-white flex-1"><i class="fa-solid fa-ranking-star text-yellow-500 mr-2"></i>O que estudar primeiro</h3>
          <button id="pr-qc-stats" aria-pressed="${comQC}" title="Liga/desliga os resultados do QConcursos no domínio, no ranking, no plano e na Evolução"
            class="${btn} ${comQC ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-400"}"><i class="fa-solid ${comQC ? "fa-toggle-on" : "fa-toggle-off"}"></i> ${comQC ? "Estatísticas: QC + app" : "Estatísticas: só o app"}</button>
          <select id="pr-mat" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm"><option value="">Todas as matérias</option>${mats.map((m) => `<option ${m === S.materia ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>
        </div>
        <div class="flex flex-wrap gap-2 mb-2">${Object.entries(MODOS).map(([k, [rot]]) => `<button data-modo="${k}" class="${btn} ${S.modo === k ? "bg-yellow-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:text-white"}">${rot}</button>`).join("")}</div>
        <p class="text-xs text-slate-300 mb-2">${esc(MODOS[S.modo][1])}${S.modo === "pronta" ? ` <span class="text-slate-500">(${lista.length} de ${(S.materia ? rank.filter((t) => t.materia === S.materia) : rank).length} tópicos)</span>` : ""}</p>
        <p class="text-xs text-slate-500 mb-4">Pontuação = quanto cai × quanto você ainda erra, + revisão vencida + erros pendentes no caderno. "Quanto cai" usa, nesta ordem: o nº de questões que você digitar do QConcursos (⚙), a incidência marcada no roteiro, ou a estimativa do edital.</p>
        <div class="space-y-2">${lista.slice(0, S.mostrar).map((t) => `
          <div class="p-3 rounded-2xl bg-slate-800/40 border border-slate-800 hover:border-slate-600" data-top="${t.id}">
            <div class="flex items-start gap-3 flex-wrap">
              <div class="w-9 text-center text-lg font-black ${t.posicao <= 3 ? "text-yellow-400" : "text-slate-500"}" title="Posição no ranking de prioridade">${t.posicao}</div>
              <div class="flex-1 min-w-[240px]">
                <div class="flex items-center gap-2"><span class="text-[11px] font-black text-yellow-500 uppercase">${esc(t.materia)}</span>${t.bloco ? `<span class="text-[10px] text-slate-500">${esc(t.bloco)}</span>` : ""}</div>
                <div class="font-black text-white">${esc(t.assunto)}</div>
                <div class="text-xs text-slate-400">${esc(t.motivos.join(" · "))}</div>
                ${caminho(t)}
                <div class="grid grid-cols-2 gap-3 mt-2 max-w-md">
                  <div><div class="text-[10px] text-slate-500">Prioridade ${t.score}</div>${barra((100 * t.score) / maxScore, "bg-yellow-500")}</div>
                  <div><div class="text-[10px] text-slate-500">Domínio ${t.taxa === null ? "—" : Math.round(t.taxa * 100) + "%"}</div>${barra(t.taxa === null ? 0 : t.taxa * 100, "bg-emerald-500")}</div>
                </div>
              </div>
              <div class="flex gap-2 flex-wrap items-center">
                <button data-ir="resumos" class="${btn} bg-yellow-500 text-slate-950 hover:bg-yellow-400"><i class="fa-solid fa-book-open"></i> Estudar</button>
                <button data-ir="mapas" class="${btn} bg-slate-700 text-white hover:bg-slate-600" title="Mapa mental"><i class="fa-solid fa-diagram-project"></i></button>
                <button data-ir="treino" class="${btn} bg-slate-700 text-white hover:bg-slate-600"><i class="fa-solid fa-bullseye"></i> Treinar (${t.tem.questoes})</button>
                <button data-qc class="${btn} ${t.link_qc ? "bg-sky-600 text-white" : "bg-sky-900/50 text-sky-300"} hover:bg-sky-500" title="${t.link_qc ? "Abrir o seu filtro/caderno" : "Buscar o assunto no QConcursos"}">QC ↗</button>
                <button data-qc-reg class="${btn} bg-slate-800 text-sky-300 hover:text-white" title="Registrar quantas fez e acertou no QConcursos"><i class="fa-solid fa-square-check"></i> Registrar</button>
                ${t.estudado_em ? `<span class="text-[11px] text-slate-500">revisão ${t.proxima_revisao ? fmtData(t.proxima_revisao) : "—"}</span>` : `<button data-estudei class="${btn} bg-emerald-900/50 text-emerald-300 hover:bg-emerald-800">Já estudei</button>`}
                <button data-ajustar class="${btn} bg-slate-800 text-slate-400 hover:text-white" title="Ajustar peso e frequência"><i class="fa-solid fa-gear"></i></button>
              </div>
            </div>
          </div>`).join("")}</div>
        ${lista.length > S.mostrar ? `<button id="pr-mais" class="mt-4 w-full py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Mostrar mais (${lista.length - S.mostrar})</button>` : ""}
      </div>

      <div class="${card}">
        <h3 class="text-xl font-black text-white mb-1"><i class="fa-solid fa-infinity text-sky-400 mr-2"></i>Mais conteúdo (sem fim)</h3>
        <p class="text-xs text-slate-500 mb-4">1) Escolha o tópico e copie o pedido. 2) Cole no Claude (ou outra IA). 3) Cole a resposta aqui embaixo, confira e importe. O programa não repete flashcards nem questões que você já tem e marca as novas como "confira o gabarito".</p>
        <div class="grid md:grid-cols-4 gap-3 items-end">
          <label class="md:col-span-2 text-xs text-slate-400 font-bold">Tópico<select id="ia-top" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm">${rank.slice().sort((a, b) => (a.materia + a.assunto).localeCompare(b.materia + b.assunto, "pt-BR")).map((t) => `<option value="${t.id}" ${String(t.id) === S.topicoIA ? "selected" : ""}>${esc(t.materia)} — ${esc(t.assunto)}</option>`).join("")}</select></label>
          <label class="text-xs text-slate-400 font-bold">Questões<input id="ia-q" type="number" value="10" min="1" max="30" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm"></label>
          <label class="text-xs text-slate-400 font-bold">Flashcards<input id="ia-f" type="number" value="10" min="0" max="40" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm"></label>
        </div>
        <div class="flex flex-wrap gap-4 mt-3 text-sm text-slate-300">
          ${[["resumo", "Resumo complementar", false], ["mapa", "Mapa mental", false], ["flashcards", "Flashcards", true], ["questoes", "Questões A–E (Cesgranrio)", true], ["itens", "Itens Certo/Errado (Cebraspe)", false]].map(([v, r, c]) => `<label class="flex items-center gap-2"><input type="checkbox" data-tipo="${v}" ${c ? "checked" : ""}> ${r}</label>`).join("")}
          <select id="ia-nivel" class="bg-slate-950 border border-slate-700 rounded-xl px-2 py-1 text-white text-sm"><option>médio</option><option>difícil</option><option>fácil</option></select>
        </div>
        <div class="mt-4 p-3 rounded-xl bg-indigo-900/30 border border-indigo-500/30 text-xs text-slate-300 leading-relaxed">
          <b class="text-indigo-200">Com o NotebookLM (usa só os PDFs do seu curso):</b>
          1) Abra o notebook da matéria (com os PDFs dela já adicionados).
          2) Clique em <b>Copiar pedido para o NotebookLM</b> e cole no chat do notebook.
          3) Quando terminar, clique no ícone de copiar embaixo da resposta.
          4) Volte aqui e clique em <b>Colar e importar</b>. O app tira as marcas [12] sozinho e monta resumo, flashcards e itens.</div>
        <div class="flex flex-wrap gap-3 mt-3">
          <button id="ia-copiar-nb" class="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black"><i class="fa-solid fa-copy"></i> Copiar pedido para o NotebookLM</button>
          <button id="ia-abrir-nb" class="px-5 py-3 rounded-xl bg-slate-800 text-white font-bold"><i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir NotebookLM</button>
          <button id="ia-colar" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black"><i class="fa-solid fa-paste"></i> Colar e importar</button>
          <button id="ia-copiar" class="px-5 py-3 rounded-xl bg-slate-700 text-white font-bold" title="Pedido para Claude, ChatGPT, Gemini..."><i class="fa-solid fa-copy"></i> Copiar pedido para outra IA</button>
        </div>
        <textarea id="ia-resposta" rows="8" placeholder="Cole aqui a resposta da IA (começa com === TÓPICO: ...)" class="mt-4 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm font-mono"></textarea>
        <div id="ia-previa" class="mt-3"></div>
        <div class="flex gap-3 mt-3"><button id="ia-conferir" class="px-5 py-3 rounded-xl bg-slate-700 text-white font-bold">Conferir</button>
          <button id="ia-importar" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Importar para o banco</button></div>
      </div>`;

    const q = (s) => alvo.querySelector(s);
    PonteQC.renderAtalhos(q("#pr-atalhos-qc"));
    const porId = (id) => rank.find((t) => String(t.id) === String(id));
    q("#pr-mat").onchange = (e) => { S.materia = e.target.value; S.mostrar = 15; render(alvo); };
    alvo.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => { S.modo = b.dataset.modo; S.mostrar = 15; render(alvo); }));
    if (q("#pr-mais")) q("#pr-mais").onclick = () => { S.mostrar += 20; render(alvo); };
    q("#pr-qc-stats").onclick = async () => {
      try { await P.salvarAjustesCentral({ qc_stats_on: !comQC }); } catch (e) { return toast(e.message); }
      if (window.PlanoInteligente) PlanoInteligente.limpar();   // o plano guarda 1 min de cache
      if (typeof gerarPriorizacao === "function") gerarPriorizacao();   // missão da Visão Geral (igual ao salvar incidência)
      toast(comQC ? "Agora: só o que você fez no app." : "Agora: QConcursos + app.");
      render(alvo);
    };

    alvo.querySelectorAll("[data-rev]").forEach((el) => {
      const t = rev.hoje.find((x) => String(x.id) === el.dataset.rev);
      el.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => abrirFerramenta(b.dataset.ir, t)));
      el.querySelectorAll("[data-nota]").forEach((b) => (b.onclick = async () => {
        const r = await P.revisarTopico(t.id, b.dataset.nota);
        Recompensa.dar("revisao");   // v2.4
        toast(`✅ Revisão registrada. Próxima em ${r.dias} dia(s).`);
        render(alvo);
      }));
    });
    alvo.querySelectorAll("[data-top]").forEach((el) => {
      const t = porId(el.dataset.top);
      el.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => abrirFerramenta(b.dataset.ir, t)));
      el.querySelector("[data-qc]").onclick = () => PonteQC.abrir("topico", t.id);
      el.querySelector("[data-qc-reg]").onclick = () => PonteQC.registrar(t, () => render(alvo));
      const est = el.querySelector("[data-estudei]");
      if (est) est.onclick = async () => { await P.marcarTopicoEstudado(t.id); toast("📅 Primeira revisão marcada para amanhã."); render(alvo); };
      el.querySelector("[data-ajustar]").onclick = () => M.editar({
        titulo: `${t.materia} — ${t.assunto}`,
        valores: t,
        campos: [
          { nome: "freq_qc", rotulo: "Questões no QConcursos", tipo: "numero", dica: "No QConcursos, filtre Banca Cesgranrio + Petrobras + Técnico de Operação + este assunto e digite o total que aparece. 0 = não usar." },
          { nome: "peso", rotulo: "Peso (1 a 5)", tipo: "numero", dica: "Usado quando não há número do QConcursos nem incidência no roteiro." },
          { nome: "aulas", rotulo: "Palavras que ligam às aulas do roteiro", dica: "Separe por ponto e vírgula. Ex.: hidrostatica; empuxo" },
          { nome: "link_qc", rotulo: "Link do QConcursos (filtro ou caderno)", tipo: "area", alto: 2, dica: "Filtre no QConcursos (banca + Petrobras + este assunto), clique em Filtrar e copie o endereço. Vazio = busca automática pelo assunto." },
        ],
        aoSalvar: async (d) => {
          await P.salvarTopico({ id: t.id, freq_qc: d.freq_qc, peso: d.peso, aulas: d.aulas });
          if ((d.link_qc || "").trim() !== (t.link_qc || "")) await P.salvarLinkQC("topico", t.id, d.link_qc.trim());
          toast("Ajuste salvo."); render(alvo);
        },
      });
    });

    q("#ia-top").onchange = (e) => { S.topicoIA = e.target.value; };
    const copiarPedido = async (nb) => {
      const tipos = [...alvo.querySelectorAll("[data-tipo]:checked")].map((c) => c.dataset.tipo);
      if (!tipos.length) return toast("Marque pelo menos um tipo de conteúdo.");
      const pedido = await P.gerarPedidoIA(Number(q("#ia-top").value), tipos, Number(q("#ia-f").value) || 10, Number(q("#ia-q").value) || 10, q("#ia-nivel").value, nb);
      copiar(pedido);
    };
    q("#ia-copiar").onclick = () => copiarPedido(false);
    q("#ia-copiar-nb").onclick = () => copiarPedido(true);
    q("#ia-abrir-nb").onclick = () => P.abrirLink("https://notebook.google.com/", "navegador").catch((e) => toast("Não consegui abrir o link: " + e.message));
    q("#ia-colar").onclick = async () => {
      let texto = "";
      try { texto = await navigator.clipboard.readText(); } catch (e) { /* sem permissão: cai no aviso abaixo */ }
      if (!/=== *TÓPICO/i.test(texto)) return toast("Não achei a resposta copiada. Clique no ícone de copiar embaixo da resposta do NotebookLM, ou cole com Ctrl+V na caixa abaixo e use Importar.");
      q("#ia-resposta").value = texto;
      q("#ia-importar").click();
    };
    const mostrarPrevia = (p) => {
      q("#ia-previa").innerHTML = !p.topicos.length ? `<div class="p-3 rounded-xl bg-red-900/30 text-red-300 text-sm">Não achei nenhum "=== TÓPICO: Matéria | Assunto" no texto colado.</div>`
        : `<div class="p-3 rounded-xl bg-slate-800/60 text-sm text-slate-300">${p.topicos.map((t) => `<div><b class="text-white">${esc(t.materia)} — ${esc(t.assunto)}</b>: ${t.resumo ? "resumo, " : ""}${t.mapa ? "mapa, " : ""}${t.flashcards} flashcards, ${t.questoes} questões A–E, ${t.itens || 0} itens certo/errado</div>`).join("")}
          ${p.avisos.length ? `<div class="mt-2 text-orange-300">${p.avisos.map(esc).join("<br>")}</div>` : ""}</div>`;
    };
    q("#ia-conferir").onclick = async () => mostrarPrevia(await P.previaPacote(q("#ia-resposta").value));
    q("#ia-importar").onclick = async () => {
      const texto = q("#ia-resposta").value;
      const p = await P.previaPacote(texto);
      if (!p.topicos.length) return mostrarPrevia(p);
      const r = await P.importarPacote(texto, "Gerado por IA", "complementar");
      toast(`✅ Importado: ${r.flashcards} flashcards, ${r.questoes} questões, ${r.itens || 0} itens C/E${r.resumos ? ", resumo" : ""}${r.mapas ? ", mapa" : ""}. ${r.repetidos ? r.repetidos + " repetidos ignorados." : ""}`);
      q("#ia-resposta").value = "";
      render(alvo);
    };
  }

  M.registrar({ id: "prioridades", ordem: 1.5, titulo: "Prioridades e revisões", icone: "fa-ranking-star", grupo: "Plano de Estudo", render,
    subtitulo: "O que estudar primeiro e o que revisar hoje — calculado com seus acertos, erros e o edital.",
    ajuda: "Mostra as revisões vencidas (1, 7, 15, 30, 60 e 90 dias) e um ranking dos tópicos do edital. Use ⚙ para digitar quantas questões o QConcursos tem de cada assunto. Em 'Mais conteúdo', copie um pedido pronto para a IA e importe a resposta." });
})();
