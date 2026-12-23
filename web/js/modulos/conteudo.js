/*
 * MÓDULOS DE CONTEÚDO: Resumos, Flashcards (repetição espaçada) e Mapas mentais.
 * Todo o conteúdo é cadastrado por você; aqui ficam as telas para escrever, revisar e navegar.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const pill = (ativo) => `px-3 py-1.5 rounded-full text-sm font-bold transition ${ativo ? "bg-yellow-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`;

  function pegarFiltro() { const f = M.cache.filtroMateria || ""; M.cache.filtroMateria = ""; return f; }
  const agrupar = (xs, k) => xs.reduce((a, x) => ((a[x[k] || "—"] = a[x[k] || "—"] || []).push(x), a), {});

  // =================================================================== RESUMOS
  const R = { materia: "", id: null, falando: false, vel: 1 };

  async function renderResumos(alvo) {
    const filtro = pegarFiltro(); if (filtro) { R.materia = filtro; R.id = null; }
    const todos = await P.estudoListar("resumos", {});
    const pedido = M.cache.resumoAssunto; M.cache.resumoAssunto = "";
    if (pedido) { const r = todos.find((x) => x.assunto === pedido && (!filtro || x.materia === filtro)); if (r) { R.materia = r.materia; R.id = r.id; } }
    const mats = [...new Set([...todos.map((r) => r.materia), ...M.materias()])].sort((a, b) => a.localeCompare(b, "pt-BR"));
    if (!R.materia || !mats.includes(R.materia)) R.materia = todos[0]?.materia || mats[0] || "";
    const daMat = todos.filter((r) => r.materia === R.materia);
    const sel = daMat.find((r) => r.id === R.id) || daMat[0];
    if (sel) R.id = sel.id;

    alvo.innerHTML = `
      <div class="flex flex-wrap gap-2 items-center">${mats.map((m) => `<button data-mat="${esc(m)}" class="${pill(m === R.materia)}">${esc(m)} <span class="opacity-60">${todos.filter((r) => r.materia === m).length || ""}</span></button>`).join("")}
        <div class="flex-1"></div><button id="rs-novo" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">+ Novo resumo</button></div>
      <div class="grid lg:grid-cols-4 gap-6">
        <div class="${card} !p-3 lg:col-span-1 space-y-1">${daMat.map((r) => `<button data-id="${r.id}" class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold ${r.id === R.id ? "bg-yellow-500/15 text-yellow-300" : "text-slate-300 hover:bg-slate-800"}">${esc(r.assunto)}</button>`).join("") || `<p class="text-sm text-slate-500 p-3">Nenhum resumo de ${esc(R.materia || "—")} ainda.</p>`}</div>
        <div class="${card} lg:col-span-3">${sel ? `
          <div class="flex flex-wrap justify-between gap-3 items-start">
            <div><div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">${esc(sel.materia)}</div><h3 class="text-2xl font-black text-white">${esc(sel.assunto)}</h3>
            <div class="text-[11px] text-slate-500">atualizado em ${esc(sel.atualizado_em || "—")}</div></div>
            <div class="flex gap-2 flex-wrap">
              <button id="rs-ouvir" class="px-3 py-2 rounded-xl bg-slate-800 text-white text-sm font-bold">${R.falando ? "⏹ Parar" : "🔊 Ouvir"}</button>
              <select id="rs-vel" class="px-2 rounded-xl bg-slate-800 text-white text-sm">${[1, 1.25, 1.5, 2].map((v) => `<option value="${v}" ${v === R.vel ? "selected" : ""}>${v}x</option>`).join("")}</select>
              <button id="rs-editar" class="px-3 py-2 rounded-xl bg-slate-800 text-white text-sm font-bold"><i class="fa-solid fa-pen"></i> Editar</button></div></div>
          <div class="mt-4 text-slate-200">${M.markdown(sel.conteudo) || '<p class="text-slate-500">Resumo vazio. Clique em Editar.</p>'}</div>
          ${sel.atencao ? `<div class="mt-6 p-4 rounded-2xl bg-orange-500/10 border border-orange-500/30"><div class="text-xs font-black text-orange-400 uppercase tracking-widest mb-1">⚠ Atenção na prova</div><div class="text-orange-100 text-sm">${M.markdown(sel.atencao)}</div></div>` : ""}
          ${sel.fontes ? `<div class="mt-4 text-xs text-slate-500 whitespace-pre-line"><b>Fontes:</b> ${esc(sel.fontes)}</div>` : ""}
          <div class="mt-6 flex gap-2 flex-wrap">
            <button data-ir="mapas" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold">🧠 Ver mapa mental</button>
            <button data-ir="flashcards" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold">🃏 Flashcards de ${esc(sel.materia)}</button>
            <button data-ir="treino" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold">🎯 Questões de ${esc(sel.materia)}</button></div>`
          : `<div class="text-center py-10 text-slate-400">Escolha um assunto ou crie um resumo. Use <b># Título</b>, <b>- tópicos</b> e <b>**negrito**</b>.</div>`}</div>
      </div>`;

    alvo.querySelectorAll("[data-mat]").forEach((b) => (b.onclick = () => { R.materia = b.dataset.mat; R.id = null; renderResumos(alvo); }));
    alvo.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { R.id = Number(b.dataset.id); pararFala(); renderResumos(alvo); }));
    alvo.querySelector("#rs-novo").onclick = () => editarResumo({ materia: R.materia }, alvo);
    if (!sel) return;
    alvo.querySelector("#rs-editar").onclick = () => editarResumo(sel, alvo);
    alvo.querySelector("#rs-vel").onchange = (e) => { R.vel = Number(e.target.value); };
    alvo.querySelector("#rs-ouvir").onclick = () => {
      if (R.falando) { pararFala(); return renderResumos(alvo); }
      const texto = `${sel.assunto}. ${sel.conteudo.replace(/[#*`-]/g, " ")} ${sel.atencao ? "Atenção na prova. " + sel.atencao.replace(/[#*`-]/g, " ") : ""}`;
      const u = new SpeechSynthesisUtterance(texto); u.lang = "pt-BR"; u.rate = R.vel;
      u.onend = () => { R.falando = false; const b = document.getElementById("rs-ouvir"); if (b) b.textContent = "🔊 Ouvir"; };
      speechSynthesis.cancel(); speechSynthesis.speak(u); R.falando = true; alvo.querySelector("#rs-ouvir").textContent = "⏹ Parar";
    };
    alvo.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => {
      pararFala();
      M.cache.filtroMateria = sel.materia;
      if (b.dataset.ir === "mapas") M.cache.mapaAssunto = sel.assunto;
      M.abrir(b.dataset.ir);
    }));
  }
  function pararFala() { try { speechSynthesis.cancel(); } catch (_) {} R.falando = false; }

  function editarResumo(r, alvo) {
    M.editar({
      titulo: r.id ? "Editar resumo" : "Novo resumo", valores: r,
      campos: [
        { nome: "materia", rotulo: "Matéria", tipo: "materia" },
        { nome: "assunto", rotulo: "Assunto" },
        { nome: "conteudo", rotulo: "Resumo", tipo: "area", alto: 14, dica: "# Título · - tópico · **negrito** · *itálico*" },
        { nome: "atencao", rotulo: "Atenção na prova (pegadinhas)", tipo: "area", alto: 4 },
        { nome: "fontes", rotulo: "Fontes / bibliografia", tipo: "area", alto: 2 },
      ],
      aoSalvar: async (d) => {
        if (!d.materia.trim() || !d.assunto.trim()) throw new Error("Preencha matéria e assunto.");
        const s = await P.estudoSalvar("resumos", { ...r, ...d }); R.materia = s.materia; R.id = s.id; renderResumos(alvo);
      },
      aoExcluir: r.id ? async () => { await P.estudoExcluir("resumos", r.id); R.id = null; renderResumos(alvo); } : null,
    });
  }

  // =================================================================== FLASHCARDS
  const F = { materia: "", assunto: "", fila: [], pos: 0, virado: false, modo: "revisar", feitos: 0, extras: 0, cheia: false, cartao: null, tempo: 0, ativo: 0 };
  // Tempo no cartão: só conta com a janela em primeiro plano (minimizar ou trocar de janela pausa).
  const tocando = () => document.visibilityState === "visible" && document.hasFocus() && !document.getElementById("aba-flashcards")?.classList.contains("hidden");
  function pausarCartao() { if (F.ativo) { F.tempo += (performance.now() - F.ativo) / 1000; F.ativo = 0; } }
  function retomarCartao() { if (!F.ativo && !F.virado && F.fila[F.pos] && tocando()) F.ativo = performance.now(); }
  function segundosNoCartao() { pausarCartao(); const t = F.tempo; F.tempo = 0; return t; }
  window.addEventListener("blur", pausarCartao);
  window.addEventListener("focus", retomarCartao);
  document.addEventListener("visibilitychange", () => (document.visibilityState === "visible" ? retomarCartao() : pausarCartao()));

  async function renderFlash(alvo) {
    const filtro = pegarFiltro(); const assuntoPedido = M.cache.flashAssunto || ""; M.cache.flashAssunto = "";
    if (filtro) { F.materia = filtro; F.assunto = assuntoPedido; F.fila = []; F.extras = 0; }
    const [resumo, hj] = await Promise.all([P.resumoFlashcards(), P.flashcardsHoje()]);
    F.hj = hj;
    const tot = resumo.reduce((a, r) => ({ total: a.total + r.total, dominados: a.dominados + r.dominados }), { total: 0, dominados: 0 });
    alvo.innerHTML = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="${card} !p-4 text-center"><div class="text-3xl font-black text-yellow-400">${hj.revisoes}</div><div class="text-xs text-slate-500">revisões de hoje</div></div>
        <div class="${card} !p-4 text-center"><div class="text-3xl font-black text-blue-400">${hj.novos}</div><div class="text-xs text-slate-500">novos para hoje ·
          <select id="fc-limite" class="bg-slate-950 border border-slate-700 rounded px-1 text-white" title="Quantos cartões novos por dia">${[...new Set([5, 10, 15, 20, 30, 50, hj.limite])].sort((a, b) => a - b).map((v) => `<option ${v === hj.limite ? "selected" : ""}>${v}</option>`).join("")}</select> por dia</div></div>
        <div class="${card} !p-4 text-center"><div class="text-3xl font-black text-emerald-400">${tot.dominados}<span class="text-lg text-slate-500">/${tot.total}</span></div><div class="text-xs text-slate-500">dominados (21+ dias)</div></div>
        <div class="${card} !p-4 text-center"><div class="text-3xl font-black text-slate-400">${hj.bloqueados}</div><div class="text-xs text-slate-500">esperando você estudar o tópico</div></div></div>
      <label class="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" id="fc-auto" ${hj.auto ? "checked" : ""}> Criar flashcards automaticamente das questões que eu errar (treino) e das anotações do caderno de erros</label>
      ${F.assunto ? `<div class="flex items-center gap-3 p-3 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-sm text-yellow-100"><span class="flex-1">Só o tópico: <b>${esc(F.assunto)}</b> (${esc(F.materia)})</span><button id="fc-sem-topico" class="font-black text-yellow-400">✕ ver todos</button></div>` : ""}
      <div class="flex flex-wrap gap-2 items-center">
        <button data-mat="" class="${pill(!F.materia)}">Todas</button>
        ${resumo.map((r) => `<button data-mat="${esc(r.materia)}" class="${pill(F.materia === r.materia)}">${esc(r.materia)} <span class="opacity-70">${r.hoje}/${r.total}</span></button>`).join("")}
        <div class="flex-1"></div>
        <button id="fc-novo" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">+ Cartão</button>
        <button id="fc-varios" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">+ Vários de uma vez</button>
        <button id="fc-apkg" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold" title="Baralho exportado do Anki ou AnkiDroid (.apkg)">⬆ Importar .apkg</button>
        <button id="fc-gerenciar" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Lista</button></div>
      <div id="fc-area"></div>`;
    alvo.querySelectorAll("[data-mat]").forEach((b) => (b.onclick = () => { F.materia = b.dataset.mat; F.assunto = ""; F.extras = 0; F.fila = []; renderFlash(alvo); }));
    alvo.querySelector("#fc-limite").onchange = async (e) => { await P.salvarNovosPorDia(Number(e.target.value)); toast(`Agora são ${e.target.value} cartões novos por dia.`); F.fila = []; renderFlash(alvo); };
    alvo.querySelector("#fc-auto").onchange = async (e) => { await P.ligarFlashAuto(e.target.checked); toast(e.target.checked ? "Flashcards automáticos ligados." : "Flashcards automáticos desligados."); };
    if (alvo.querySelector("#fc-sem-topico")) alvo.querySelector("#fc-sem-topico").onclick = () => { F.assunto = ""; F.fila = []; renderFlash(alvo); };
    alvo.querySelector("#fc-novo").onclick = () => editarCartao({ materia: F.materia }, alvo);
    alvo.querySelector("#fc-varios").onclick = () => adicionarVarios(alvo);
    alvo.querySelector("#fc-apkg").onclick = () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".apkg"; i.onchange = () => importarApkg(i.files[0], alvo); i.click(); };
    alvo.querySelector("#fc-gerenciar").onclick = () => listaCartoes(alvo);
    if (!F.fila.length || F.pos >= F.fila.length) { F.fila = await P.flashcardsParaRevisar(F.materia, F.modo === "revisar", 300, F.assunto, F.extras); F.pos = 0; F.virado = false; F.feitos = 0; }
    cartaoAtual(alvo);
  }

  function cartaoAtual(alvo) {
    const area = alvo.querySelector("#fc-area");
    const c = F.fila[F.pos];
    if (!c) {
      area.innerHTML = `<div class="${card} text-center py-10"><div class="text-5xl mb-3">🎉</div><h3 class="text-xl font-black text-white">${F.feitos ? "Revisão do dia concluída!" : "Nada para revisar agora."}</h3>
        <p class="text-slate-400 mt-2">${F.modo === "revisar" ? "Os cartões voltam na data certa de revisão." : ""}</p>
        ${F.hj && F.hj.bloqueados ? `<p class="text-slate-500 text-sm mt-1">${F.hj.bloqueados} cartões esperam você estudar o tópico: conclua a aula no Roteiro ou clique "Já estudei" em Prioridades.</p>` : ""}
        <div class="flex gap-2 justify-center mt-4 flex-wrap">${F.hj && F.hj.novos_liberados ? '<button id="fc-mais" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Adiantar mais 10 novos</button>' : ""}<button id="fc-todos" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Revisar todos mesmo assim</button>
        <button id="fc-zerar" class="px-4 py-2 rounded-xl bg-slate-800 text-red-300 font-bold">Zerar progresso${F.materia ? " de " + esc(F.materia) : ""}</button></div></div>`;
      if (area.querySelector("#fc-mais")) area.querySelector("#fc-mais").onclick = async () => { F.extras = 10; F.assunto = ""; F.fila = []; await renderFlash(alvo); F.extras = 0; };
      area.querySelector("#fc-todos").onclick = async () => { F.modo = "todos"; F.fila = []; await renderFlash(alvo); F.modo = "revisar"; };
      area.querySelector("#fc-zerar").onclick = async () => { if (confirm("Zerar o progresso (as datas de revisão) destes cartões?")) { await P.zerarFlashcards(F.materia); F.fila = []; renderFlash(alvo); } };
      return;
    }
    if (F.cartao !== c) { F.cartao = c; F.tempo = 0; F.ativo = 0; }   // tempo no cartão conta como estudo (tempo_extra.js)
    if (!F.virado) retomarCartao();
    const cheia = F.cheia;
    // a animação fade-in-up deixa um transform na aba, e ele quebra o "fixed" da tela cheia
    document.getElementById("aba-flashcards")?.classList.toggle("fade-in-up", !cheia);
    area.innerHTML = `<div class="${cheia ? "fixed inset-0 z-[260] bg-slate-950 flex items-center justify-center p-6" : ""}"><div class="${cheia ? "w-full max-w-3xl" : card + " max-w-3xl mx-auto"}">
      <div class="flex justify-between items-center text-xs text-slate-500 mb-4"><span>${esc(c.materia)}${c.assunto ? " · " + esc(c.assunto) : ""}${c.proxima ? "" : ' · <b class="text-blue-400">NOVO</b>'}</span><span class="flex items-center gap-3">${F.pos + 1} de ${F.fila.length}<button id="fc-cheia" class="text-slate-400 hover:text-white" title="Tela cheia (F)">${cheia ? "✕ sair" : "⛶ tela cheia"}</button></span></div>
      <div class="min-h-[160px] flex items-center justify-center text-center text-2xl font-bold text-white whitespace-pre-line">${esc(c.frente)}</div>
      ${F.virado ? `<div class="border-t border-slate-700 mt-4 pt-4 min-h-[100px] text-center text-lg text-emerald-200 whitespace-pre-line">${esc(c.verso)}</div>
        <div class="grid grid-cols-4 gap-3 mt-6">
          <button data-nota="1" class="py-3 rounded-xl bg-red-900/50 hover:bg-red-800 text-red-200 font-black">Errei <span class="opacity-50">1</span></button>
          <button data-nota="2" class="py-3 rounded-xl bg-orange-900/40 hover:bg-orange-800 text-orange-200 font-black">Difícil <span class="opacity-50">2</span></button>
          <button data-nota="3" class="py-3 rounded-xl bg-emerald-900/50 hover:bg-emerald-800 text-emerald-200 font-black">Bom <span class="opacity-50">3</span></button>
          <button data-nota="4" class="py-3 rounded-xl bg-sky-900/50 hover:bg-sky-800 text-sky-200 font-black">Fácil <span class="opacity-50">4</span></button></div>`
        : `<button id="fc-virar" class="w-full mt-6 py-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black">Mostrar resposta <span class="opacity-50">espaço</span></button>`}
      <div class="flex justify-between mt-4 text-sm"><button id="fc-ant" class="text-slate-500 hover:text-white">← Anterior</button>
      <button id="fc-emb" class="text-slate-500 hover:text-white">Embaralhar</button><button id="fc-edit" class="text-slate-500 hover:text-white">Editar cartão</button>
      <button id="fc-prox" class="text-slate-500 hover:text-white">Pular →</button></div></div></div>`;
    const q = (s) => area.querySelector(s);
    if (q("#fc-virar")) q("#fc-virar").onclick = () => { F.virado = true; cartaoAtual(alvo); };
    area.querySelectorAll("[data-nota]").forEach((b) => (b.onclick = () => responder(Number(b.dataset.nota), alvo)));
    q("#fc-ant").onclick = () => { F.pos = Math.max(0, F.pos - 1); F.virado = false; cartaoAtual(alvo); };
    q("#fc-prox").onclick = () => { F.pos++; F.virado = false; cartaoAtual(alvo); };
    q("#fc-emb").onclick = () => { F.fila = F.fila.slice(F.pos).sort(() => Math.random() - 0.5); F.pos = 0; F.virado = false; cartaoAtual(alvo); };
    q("#fc-edit").onclick = () => editarCartao(c, alvo);
    q("#fc-cheia").onclick = () => alternarCheia(alvo);
  }

  function alternarCheia(alvo) { F.cheia = !F.cheia; cartaoAtual(alvo); }

  async function responder(nota, alvo) {
    const c = F.fila[F.pos];
    if (!c || F.respondendo) return;   // clique duplo não responde dois cartões
    F.respondendo = true;
    try { Object.assign(c, await P.responderFlashcard(c.id, nota)); } finally { F.respondendo = false; }
    TempoExtra.somar(c.materia, Math.min(90, segundosNoCartao()), "flashcards");
    Recompensa.dar("flashcard");   // v2.4
    F.feitos++;
    if (c.intervalo === 0 && c.repeticoes === 0) F.fila.push(c);  // ainda aprendendo: volta no fim da fila de hoje
    F.pos++; F.virado = false;
    cartaoAtual(alvo);
  }

  document.addEventListener("keydown", (e) => {
    const aba = document.getElementById("aba-flashcards");
    if (!aba || aba.classList.contains("hidden") || document.getElementById("mod-editor")) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const alvo = document.getElementById("mod-flashcards");
    const seta = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === "Escape" && F.cheia) { e.preventDefault(); return alternarCheia(alvo); }
    if (e.key === "f" || e.key === "F") { e.preventDefault(); return alternarCheia(alvo); }
    if (seta) { e.preventDefault(); if (!F.fila[F.pos + seta]) return; pausarCartao(); F.pos += seta; F.virado = false; cartaoAtual(alvo); return; }
    if ((e.code === "Space" || e.key === "ArrowUp") && !F.virado && F.fila[F.pos]) { e.preventDefault(); e.stopPropagation(); F.virado = true; cartaoAtual(alvo); }
    else if (F.virado && ["1", "2", "3", "4"].includes(e.key)) { e.preventDefault(); responder(Number(e.key), alvo); }
  }, true);

  function editarCartao(c, alvo) {
    M.editar({
      titulo: c.id ? "Editar cartão" : "Novo cartão", valores: c,
      campos: [{ nome: "materia", rotulo: "Matéria", tipo: "materia" }, { nome: "assunto", rotulo: "Assunto (opcional)" },
        { nome: "frente", rotulo: "Frente (pergunta)", tipo: "area", alto: 3 }, { nome: "verso", rotulo: "Verso (resposta)", tipo: "area", alto: 4 }],
      aoSalvar: async (d) => {
        if (!d.materia.trim() || !d.frente.trim() || !d.verso.trim()) throw new Error("Preencha matéria, frente e verso.");
        await P.estudoSalvar("flashcards", { ...c, ...d }); toast("Cartão salvo!"); F.fila = []; renderFlash(alvo);
      },
      aoExcluir: c.id ? async () => { await P.estudoExcluir("flashcards", c.id); F.fila = []; renderFlash(alvo); } : null,
    });
  }

  function importarApkg(f, alvo) {
    if (!f) return;
    const leitor = new FileReader();
    leitor.onload = async () => {
      try { const r = await P.importarApkg(leitor.result.split(",")[1]); toast(`${r.importados} cartões importados (${r.pulados} pulados: vazios ou já existiam).`); F.fila = []; renderFlash(alvo); }
      catch (e) { toast("⚠️ " + e.message); }
    };
    leitor.readAsDataURL(f);
  }

  function adicionarVarios(alvo) {
    M.editar({
      titulo: "Adicionar vários cartões", valores: { materia: F.materia },
      campos: [{ nome: "materia", rotulo: "Matéria", tipo: "materia" }, { nome: "assunto", rotulo: "Assunto (opcional)" },
        { nome: "texto", rotulo: "Um cartão por linha:  pergunta :: resposta", tipo: "area", alto: 12, dica: "Também aceita pergunta [TAB] resposta (copiado de planilha/Anki)." }],
      aoSalvar: async (d) => {
        if (!d.materia.trim()) throw new Error("Escolha a matéria.");
        const linhas = d.texto.split("\n").map((l) => l.split(/\s*::\s*|\t/)).filter((p) => p.length >= 2 && p[0].trim() && p[1].trim());
        if (!linhas.length) throw new Error("Nenhuma linha no formato  pergunta :: resposta");
        for (const [f, ...v] of linhas) await P.estudoSalvar("flashcards", { materia: d.materia, assunto: d.assunto, frente: f.trim(), verso: v.join(" ").trim() });
        toast(`${linhas.length} cartões criados!`); F.fila = []; renderFlash(alvo);
      },
    });
  }

  async function listaCartoes(alvo) {
    const cs = await P.estudoListar("flashcards", F.materia ? { materia: F.materia } : {});
    const area = alvo.querySelector("#fc-area");
    area.innerHTML = `<div class="${card}"><div class="flex justify-between mb-3"><h3 class="font-black text-white">${cs.length} cartões${F.materia ? " de " + esc(F.materia) : ""}</h3>
      <button id="fc-voltar" class="text-sm text-yellow-400 font-bold">← Voltar à revisão</button></div>
      <div class="divide-y divide-slate-800">${cs.map((c) => `<button data-id="${c.id}" class="w-full text-left py-2 flex gap-3 hover:bg-slate-800/40 px-2 rounded">
        <span class="flex-1 text-white text-sm">${esc(c.frente)}</span><span class="flex-1 text-slate-400 text-sm">${esc(c.verso)}</span>
        <span class="text-[11px] text-slate-500 w-28 text-right">${c.proxima ? "revisa " + M.fmtData(c.proxima) : "novo"}</span></button>`).join("")}</div></div>`;
    area.querySelector("#fc-voltar").onclick = () => { F.fila = []; renderFlash(alvo); };
    area.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => editarCartao(cs.find((c) => c.id === Number(b.dataset.id)), alvo)));
  }

  // =================================================================== MAPAS MENTAIS
  const MP = { id: null };
  // cor de cada ramo principal (traço da linha e borda do bloco); o tema central fica amarelo
  const CORES = ["#3b82f6", "#10b981", "#a855f7", "#ec4899", "#f97316", "#06b6d4"];

  function arvore(texto) {
    const raiz = { t: "", f: [], n: -1 };
    const pilha = [raiz];
    for (const bruta of String(texto || "").replace(/\t/g, "  ").split("\n")) {
      if (!bruta.trim()) continue;
      const m = bruta.match(/^(\s*)((?:[-*•]\s*)*)(.*)$/);
      const nivel = Math.floor(m[1].length / 2) + Math.max(0, (m[2].match(/[-*•]/g) || []).length - 1);
      // "Ramo :: explicação do bloco :: como ele se liga ao tópico de cima" (as duas partes são opcionais)
      const [t, r = "", l = ""] = m[3].split(" :: ");
      const no = { t: t.trim(), r: r.trim(), l: l.trim(), f: [], n: nivel };
      while (pilha.length > 1 && pilha[pilha.length - 1].n >= nivel) pilha.pop();
      pilha[pilha.length - 1].f.push(no);
      pilha.push(no);
    }
    return raiz.f;
  }

  // mapa na horizontal: bloco à esquerda, filhos numa coluna à direita; as linhas curvas são desenhadas depois (linhasMapa)
  function desenhar(nos, lista, prof = 0, pai = null, cor = null) {
    return nos.map((no, i) => {
      const c = prof === 0 ? (nos.length > 1 ? CORES[i % CORES.length] : "#eab308") : (pai && pai.cor === "#eab308" && prof === 1 ? CORES[i % CORES.length] : cor);
      no.cor = c; no.pai = pai; lista.push(no);
      const k = lista.length - 1;
      const central = prof === 0 && nos.length === 1;
      return `<div class="mp-ramo flex items-center gap-14">
        <div class="mp-caixa relative shrink-0 rounded-2xl border-2 bg-slate-900/80 text-white ${central ? "px-5 py-3 text-lg font-black max-w-[15rem]" : `px-3 py-1.5 text-sm ${prof === 1 ? "font-bold" : ""} max-w-[14rem]`} ${no.f.length ? "cursor-pointer select-none" : "cursor-help"}" style="border-color:${c}" data-i="${k}">
          ${esc(no.t)}${no.f.length ? `<span class="mp-conta hidden ml-1.5 text-[11px] font-black rounded-full px-1.5" style="background:${c};color:#0f172a">+${no.f.length}</span>` : ""}</div>
        ${no.f.length ? `<div class="mp-filhos flex flex-col gap-2.5">${desenhar(no.f, lista, prof + 1, no, c)}</div>` : ""}</div>`;
    }).join("");
  }

  function linhasMapa(arv, lista) {
    const svg = arv.querySelector("svg"); const base = arv.getBoundingClientRect();
    svg.setAttribute("width", arv.scrollWidth); svg.setAttribute("height", arv.scrollHeight);
    const caixas = arv.querySelectorAll(".mp-caixa");
    let h = "";
    caixas.forEach((cx) => {
      const no = lista[cx.dataset.i]; if (!no.pai || !cx.offsetParent) return;   // sem pai ou dentro de ramo recolhido
      const a = caixas[lista.indexOf(no.pai)].getBoundingClientRect(), b = cx.getBoundingClientRect();
      const x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = b.left - base.left, y2 = b.top + b.height / 2 - base.top, m = (x1 + x2) / 2;
      const d = `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
      h += `<path d="${d}" fill="none" stroke="${no.cor}" stroke-width="2.5" stroke-linecap="round" opacity=".75" class="mp-traco"/>
        <path d="${d}" fill="none" stroke="transparent" stroke-width="16" class="mp-alvo" data-i="${cx.dataset.i}" style="pointer-events:stroke;cursor:help"/>`;
    });
    svg.innerHTML = h;
  }

  function dicaMapa(no, linha) {
    if (linha) return `<div class="font-black mb-1" style="color:${no.cor}">${esc(no.pai.t)} → ${esc(no.t)}</div>${esc(no.l || `“${no.t}” é uma das partes de “${no.pai.t}”.`)}`;
    const resumo = no.r || (no.f.length ? `Reúne ${no.f.length} tópico${no.f.length > 1 ? "s" : ""}: ${no.f.slice(0, 4).map((f) => f.t).join(", ")}${no.f.length > 4 ? "…" : ""}.` : `Detalhe de “${no.pai ? no.pai.t : no.t}”.`);
    return `<div class="font-black mb-1" style="color:${no.cor}">${esc(no.t)}</div>${esc(resumo)}${no.r ? "" : '<div class="mt-1.5 text-[11px] opacity-60">Para escrever sua própria explicação, use o lápis: “Tópico :: explicação :: ligação”.</div>'}${no.f.length ? '<div class="mt-1.5 text-[11px] opacity-60">Clique para recolher ou abrir.</div>' : ""}`;
  }

  async function renderMapas(alvo) {
    const filtro = pegarFiltro(); const assuntoPedido = M.cache.mapaAssunto; M.cache.mapaAssunto = "";
    const mapas = await P.estudoListar("mapas", {});
    if (assuntoPedido) { const m = mapas.find((x) => x.assunto === assuntoPedido && (!filtro || x.materia === filtro)); if (m) MP.id = m.id; }
    else if (filtro) { const m = mapas.find((x) => x.materia === filtro); if (m) MP.id = m.id; }
    const sel = mapas.find((m) => m.id === MP.id) || mapas[0];
    if (sel) MP.id = sel.id;
    const grupos = agrupar(mapas, "materia");
    const lista = []; const corpo = sel ? desenhar(arvore(sel.estrutura), lista) : "";
    alvo.innerHTML = `<div class="grid lg:grid-cols-4 gap-6">
      <div class="${card} !p-3 space-y-3"><button id="mp-novo" class="w-full px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">+ Novo mapa</button>
        ${Object.entries(grupos).map(([g, ms]) => `<div><div class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-1">${esc(g)}</div>
        ${ms.map((m) => `<button data-id="${m.id}" class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold ${m.id === MP.id ? "bg-yellow-500/15 text-yellow-300" : "text-slate-300 hover:bg-slate-800"}">${esc(m.assunto)}</button>`).join("")}</div>`).join("") || '<p class="text-sm text-slate-500 p-2">Nenhum mapa ainda.</p>'}</div>
      <div class="${card} lg:col-span-3 min-w-0">${sel ? `
        <div class="flex flex-wrap justify-between gap-2 items-center mb-2"><div><div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">${esc(sel.materia)}</div>
          <h3 class="text-2xl font-black text-white">${esc(sel.assunto)}</h3></div>
          <div class="flex gap-2"><button id="mp-recolher" class="px-3 py-2 rounded-xl bg-slate-800 text-white text-sm font-bold">Recolher ramos</button>
          <button id="mp-abrir" class="px-3 py-2 rounded-xl bg-slate-800 text-white text-sm font-bold">Abrir ramos</button>
          <button id="mp-editar" class="px-3 py-2 rounded-xl bg-slate-800 text-white text-sm font-bold"><i class="fa-solid fa-pen"></i></button></div></div>
        <p class="text-xs text-slate-500">Passe o mouse num bloco ou numa linha para ver a explicação. Estudo ativo: recolha os ramos e tente lembrar o que tem dentro antes de abrir.</p>
        <div class="overflow-x-auto mt-4 pb-2">${corpo ? `<div id="mp-arvore" class="relative inline-flex flex-col gap-3 p-2 min-w-full"><svg class="absolute left-0 top-0 pointer-events-none" aria-hidden="true"></svg>${corpo}</div>` : '<p class="text-slate-500">Mapa vazio. Clique no lápis para escrever.</p>'}</div>`
        : '<div class="text-center py-10 text-slate-400">Crie um mapa escrevendo os tópicos com recuo (2 espaços ou um "-" a mais por nível).</div>'}</div></div>`;
    alvo.querySelector("#mp-novo").onclick = () => editarMapa({ materia: filtro || "" }, alvo);
    alvo.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { MP.id = Number(b.dataset.id); renderMapas(alvo); }));
    if (!sel) return;
    alvo.querySelector("#mp-editar").onclick = () => editarMapa(sel, alvo);
    const arv = alvo.querySelector("#mp-arvore"); if (!arv) return;
    const redesenhar = () => linhasMapa(arv, lista);
    const abrirRamo = (cx, esconder) => {
      const filhos = cx.nextElementSibling; if (!filhos) return;
      filhos.classList.toggle("hidden", esconder); cx.querySelector(".mp-conta").classList.toggle("hidden", !esconder);
    };
    arv.addEventListener("click", (e) => {
      const cx = e.target.closest(".mp-caixa"); if (!cx || !cx.nextElementSibling) return;
      abrirRamo(cx, !cx.nextElementSibling.classList.contains("hidden")); redesenhar();
    });
    const todos = (esconder) => { arv.querySelectorAll(".mp-caixa").forEach((cx) => abrirRamo(cx, esconder)); redesenhar(); };
    alvo.querySelector("#mp-recolher").onclick = () => todos(true);
    alvo.querySelector("#mp-abrir").onclick = () => todos(false);
    // uma só caixinha de explicação, que segue o mouse
    const dica = document.getElementById("mp-dica") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "mp-dica",
      className: "fixed z-[90] hidden max-w-xs rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs leading-relaxed text-slate-100 shadow-2xl pointer-events-none" }));
    let traco = null;
    arv.addEventListener("mousemove", (e) => {
      const alvoLinha = e.target.closest(".mp-alvo"), cx = !alvoLinha && e.target.closest(".mp-caixa");
      if (traco) { traco.setAttribute("stroke-width", "2.5"); traco.setAttribute("opacity", ".75"); traco = null; }
      if (!alvoLinha && !cx) { dica.classList.add("hidden"); return; }
      if (alvoLinha) { traco = alvoLinha.previousElementSibling; traco.setAttribute("stroke-width", "5"); traco.setAttribute("opacity", "1"); }
      dica.innerHTML = dicaMapa(lista[(alvoLinha || cx).dataset.i], !!alvoLinha) + (cx && window.Pdfs ? Pdfs.dicaMapa(lista[cx.dataset.i].t, sel.materia) : "");
      dica.classList.remove("hidden");
      const x = Math.min(e.clientX + 16, innerWidth - dica.offsetWidth - 8), y = e.clientY + 18 + dica.offsetHeight > innerHeight ? e.clientY - dica.offsetHeight - 12 : e.clientY + 18;
      dica.style.left = x + "px"; dica.style.top = y + "px";
    });
    // v2.79: botão direito no bloco abre o PDF onde o tópico aparece
    arv.addEventListener("contextmenu", (e) => {
      const cx = e.target.closest(".mp-caixa"); if (!cx || !window.Pdfs) return;
      e.preventDefault(); Pdfs.abrirDoMapa(lista[cx.dataset.i].t, sel.materia);
    });
    if (window.Pdfs) Pdfs.carregar().catch(() => {});
    arv.addEventListener("mouseleave", () => { dica.classList.add("hidden"); if (traco) { traco.setAttribute("stroke-width", "2.5"); traco = null; } });
    new ResizeObserver(redesenhar).observe(arv);
    redesenhar();
  }

  function editarMapa(m, alvo) {
    M.editar({
      titulo: m.id ? "Editar mapa mental" : "Novo mapa mental", valores: m,
      campos: [{ nome: "materia", rotulo: "Matéria", tipo: "materia" }, { nome: "assunto", rotulo: "Assunto" },
        { nome: "estrutura", rotulo: "Tópicos (um por linha; recuo = nível)", tipo: "area", alto: 16, dica: "Ex. (depois de \" :: \" vem a explicação do bloco; depois do segundo \" :: \", como ele se liga ao tópico de cima — as duas são opcionais e aparecem ao passar o mouse):\nTermodinâmica :: estuda calor, trabalho e energia\n  1ª lei :: ΔU = Q − W :: é a conservação da energia aplicada à Termodinâmica\n  2ª lei :: o calor vai do quente para o frio" }],
      aoSalvar: async (d) => {
        if (!d.materia.trim() || !d.assunto.trim()) throw new Error("Preencha matéria e assunto.");
        const s = await P.estudoSalvar("mapas", { ...m, ...d }); MP.id = s.id; renderMapas(alvo);
      },
      aoExcluir: m.id ? async () => { await P.estudoExcluir("mapas", m.id); MP.id = null; renderMapas(alvo); } : null,
    });
  }

  M.registrar({ id: "resumos", ordem: 3, titulo: "Resumos", icone: "fa-book-open", grupo: "Plano de Estudo", render: renderResumos,
    subtitulo: "O essencial de cada assunto, escrito por você.",
    ajuda: "Escreva um resumo por assunto, com um quadro de 'Atenção na prova'. Dá para ouvir o resumo em voz alta e pular direto para o mapa, os flashcards e as questões da matéria." });
  M.registrar({ id: "flashcards", ordem: 4, titulo: "Flashcards", icone: "fa-clone", grupo: "Plano de Estudo", render: renderFlash,
    subtitulo: "Repetição espaçada: cada cartão volta na hora certa.",
    ajuda: "Crie cartões (um a um ou vários colando 'pergunta :: resposta'). Revise os do dia: espaço mostra a resposta; 1 = errei, 2 = quase, 3 = acertei. Quanto mais você acerta, mais o cartão demora a voltar." });
  M.registrar({ id: "mapas", ordem: 5, titulo: "Mapas mentais", icone: "fa-diagram-project", grupo: "Plano de Estudo", render: renderMapas,
    subtitulo: "Um mapa para cada assunto. Recolha os ramos e tente lembrar.",
    ajuda: "Escreva os tópicos com recuo (2 espaços por nível) e o programa desenha o mapa. Passe o mouse num bloco para ver a explicação dele, ou numa linha para ver como os dois blocos se ligam. Use 'Recolher ramos' para treinar a memória." });
})();
