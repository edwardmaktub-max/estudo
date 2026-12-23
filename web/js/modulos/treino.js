/*
 * MÓDULO "TREINO": cole questões copiadas (QConcursos, PDF de provas), resolva como na prova
 * e mande os erros direto para o Caderno de Erros.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const inputCls = "bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white";

  const T = { tela: "inicio", fila: [], pos: 0, resposta: null, acertos: 0, materia: "", assunto: "", modo: "prioridade", qtd: 20, previa: [], erradas: [], desde: 0 };

  async function render(alvo) {
    const filtro = M.cache.filtroMateria; if (filtro) { M.cache.filtroMateria = ""; T.materia = filtro; T.tela = "inicio"; }
    if (M.cache.treinoAssunto !== undefined) { T.assunto = M.cache.treinoAssunto; M.cache.treinoAssunto = undefined; T.tela = "inicio"; }
    const caderno = M.cache.cadernoQC;   // v3.4: PDF de caderno que acabou de ser salvo → conferência pronta
    if (caderno) { M.cache.cadernoQC = undefined; Object.assign(T, { tela: "importar", materia: caderno.materia, assunto: caderno.assunto, previa: caderno.questoes }); return importar(alvo, true); }
    const direto = M.cache.treinoDireto;   // v2.11: "Fazer agora" depois de concluir uma aula → já começa o quiz
    if (direto) {
      M.cache.treinoDireto = undefined;
      Object.assign(T, direto, { tela: "inicio" });
      T.fila = await P.sortearQuestoes(T.materia, T.assunto, T.modo, T.qtd, T.formato);
      if (T.fila.length) Object.assign(T, { tela: "quiz", pos: 0, resposta: null, acertos: 0, erradas: [], desde: performance.now() });
      else toast("Nenhuma questão com esses filtros.");
    }
    if (T.tela === "quiz") return quiz(alvo);
    if (T.tela === "importar") return importar(alvo);
    if (T.tela === "banco") return banco(alvo);
    if (T.tela === "simulado") return Simulado.tela(alvo);
    if (T.tela === "simulado-resultado") return Simulado.resultado(alvo);
    const [resumo, catalogo, provas] = await Promise.all([P.resumoTreino(), P.catalogoTopicos(), P.provasOficiais()]);
    const mats = [...new Set([...resumo.map((r) => r.materia).filter(Boolean), ...M.materias()])];
    const totalQ = resumo.reduce((s, r) => s + r.questoes, 0);
    alvo.innerHTML = `
      <div class="grid md:grid-cols-3 gap-6">
        <div class="${card} md:col-span-3 !border-sky-500/40" id="tr-qc"><p class="text-sm text-slate-500">Carregando o QConcursos…</p></div>
        <div class="${card} md:col-span-2">
          <h3 class="text-xl font-black text-white mb-1">Resolva como no dia da prova</h3>
          <p class="text-sm text-slate-400 mb-4">${totalQ} questões no seu banco.</p>
          <div class="grid sm:grid-cols-2 gap-3">
            <label class="text-xs text-slate-400 font-bold">Matéria<select id="tr-mat" class="w-full ${inputCls} mt-1"><option value="">Todas</option>${mats.map((m) => `<option ${m === T.materia ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></label>
            <label class="text-xs text-slate-400 font-bold">Assunto (opcional)<input id="tr-ass" list="tr-lista-ass" value="${esc(T.assunto)}" class="w-full ${inputCls} mt-1"><datalist id="tr-lista-ass">${catalogo.filter((t) => !T.materia || t.materia === T.materia).map((t) => `<option value="${esc(t.assunto)}">`).join("")}</datalist></label>
            <label class="text-xs text-slate-400 font-bold">Quais questões<select id="tr-modo" class="w-full ${inputCls} mt-1">
              ${[["prioridade", "Prioridade (o que mais cai e você mais erra)"], ["todas", "Todas, ao acaso"], ["nao_feitas", "Só as que nunca fiz"], ["erradas", "Só as que errei da última vez"]].map(([v, t]) => `<option value="${v}" ${v === T.modo ? "selected" : ""}>${t}</option>`).join("")}</select></label>
            <label class="text-xs text-slate-400 font-bold">Formato<select id="tr-formato" class="w-full ${inputCls} mt-1">
              ${[["", "Todos"], ["ce", "Só Certo/Errado (Cebraspe)"], ["ae", "Só múltipla escolha A–E (Cesgranrio)"]].map(([v, t]) => `<option value="${v}" ${v === (T.formato || "") ? "selected" : ""}>${t}</option>`).join("")}</select></label>
            <label class="text-xs text-slate-400 font-bold">Quantidade<input id="tr-qtd" type="number" min="1" value="${T.qtd}" class="w-full ${inputCls} mt-1"></label>
          </div>
          <button id="tr-comecar" class="w-full mt-5 py-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black text-lg">Começar</button>
        </div>
        <div class="${card} md:col-span-3 !border-emerald-500/40">
          <h3 class="text-xl font-black text-white mb-1"><i class="fa-solid fa-file-signature text-emerald-400 mr-2"></i>Simulado com prova oficial</h3>
          <p class="text-sm text-slate-400 mb-4">Prova de verdade, na ordem e com as regras do edital: CERTO ou ERRADO, acerto +1, erro −1, em branco 0, 4 horas para 100 itens.
            Eliminação: menos de 8 nos básicos, de 18 nos específicos ou de 30 no total. O resultado entra em Simulados, no ranking e vira flashcard no que você errar.</p>
          ${Simulado.andamento() ? `<button id="sm-continuar" class="w-full mb-3 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">▶ Continuar o simulado que ficou pela metade (${esc(Simulado.andamento().prova)})</button>` : ""}
          ${provas.length ? `<div class="grid sm:grid-cols-3 gap-3 items-end">
            <label class="text-xs text-slate-400 font-bold sm:col-span-1">Prova<select id="sm-prova" class="w-full ${inputCls} mt-1">${provas.map((p, i) => `<option value="${i}">${esc(p.prova)} (${p.itens} itens)</option>`).join("")}</select></label>
            <label class="text-xs text-slate-400 font-bold">Parte<select id="sm-parte" class="w-full ${inputCls} mt-1"><option value="tudo">Prova inteira (P1 + P2)</option><option value="P1">Só básicos (P1: Português e Matemática)</option><option value="P2">Só específicos (P2)</option></select></label>
            <button id="sm-comecar" class="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">Começar simulado</button></div>`
          : `<p class="text-sm text-orange-300">Nenhuma prova oficial importada ainda. Ponha os PDFs (prova + gabarito) e um prova.json na pasta de provas e clique em importar.</p>`}
          <div class="flex gap-3 mt-3 text-xs"><button id="sm-pasta" class="text-slate-400 hover:text-white font-bold"><i class="fa-solid fa-folder-open mr-1"></i>Pasta das provas</button>
            <button id="sm-importar" class="text-slate-400 hover:text-white font-bold"><i class="fa-solid fa-file-import mr-1"></i>Importar provas da pasta</button></div>
        </div>
        <div class="${card} space-y-3">
          <button id="tr-importar" class="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black"><i class="fa-solid fa-paste mr-2"></i>Colar questões</button>
          <button id="tr-banco" class="w-full py-3 rounded-xl bg-slate-800 text-white font-bold">Ver banco de questões</button>
          <div class="pt-2 space-y-2">${resumo.map((r) => { const p = r.respondidas ? Math.round((r.acertos / r.respondidas) * 100) : null; return `
            <div><div class="flex justify-between text-sm"><span class="text-white font-bold">${esc(r.materia || "Sem matéria")}</span><span class="text-slate-400">${r.questoes} q · ${p === null ? "—" : p + "%"}</span></div>
            <div class="h-1.5 bg-slate-800 rounded-full"><div class="h-1.5 rounded-full ${p >= 80 ? "bg-emerald-500" : p >= 60 ? "bg-yellow-500" : "bg-red-500"}" style="width:${p || 0}%"></div></div></div>`; }).join("")}</div>
        </div>
      </div>`;
    const q = (s) => alvo.querySelector(s);
    if (window.PonteQC) PonteQC.painel(q("#tr-qc"));   // v2.84: carrega sem segurar o resto da aba
    q("#tr-comecar").onclick = async () => {
      T.materia = q("#tr-mat").value; T.assunto = q("#tr-ass").value.trim(); T.modo = q("#tr-modo").value; T.qtd = Number(q("#tr-qtd").value) || 20; T.formato = q("#tr-formato").value;
      T.fila = await P.sortearQuestoes(T.materia, T.assunto, T.modo, T.qtd, T.formato);
      if (!T.fila.length) return toast("Nenhuma questão com esses filtros.");
      Object.assign(T, { tela: "quiz", pos: 0, resposta: null, acertos: 0, erradas: [], desde: performance.now() }); render(alvo);
    };
    q("#tr-mat").onchange = (e) => {   // a lista de assuntos acompanha a matéria
      q("#tr-lista-ass").innerHTML = catalogo.filter((t) => !e.target.value || t.materia === e.target.value).map((t) => `<option value="${esc(t.assunto)}">`).join("");
    };
    if (q("#sm-comecar")) q("#sm-comecar").onclick = () => Simulado.comecar(provas[Number(q("#sm-prova").value)], q("#sm-parte").value, alvo);
    if (q("#sm-continuar")) q("#sm-continuar").onclick = () => Simulado.continuar(alvo);
    q("#sm-pasta").onclick = () => P.abrirPastaProvas().catch((e) => mostrarToast("⚠️ " + e.message));
    q("#sm-importar").onclick = async () => {
      const r = await P.importarProvasDaPasta();
      const n = Object.values(r).reduce((s, c) => s + (c.importados || 0), 0);
      toast(n ? `${n} itens importados.` : "Nada novo para importar."); render(alvo);
    };
    q("#tr-importar").onclick = () => { T.tela = "importar"; render(alvo); };
    q("#tr-banco").onclick = () => { T.tela = "banco"; render(alvo); };
  }

  // ------------------------------------------------------------- resolver
  function quiz(alvo) {
    const qst = T.fila[T.pos];
    if (!qst) {
      if (!T.fila.length) { T.tela = "inicio"; return render(alvo); }
      const pct = Math.round((T.acertos / T.fila.length) * 100);
      alvo.innerHTML = `<div class="${card} text-center max-w-xl mx-auto py-10"><div class="text-6xl font-black ${pct >= 80 ? "text-emerald-400" : pct >= 60 ? "text-yellow-400" : "text-red-400"}">${pct}%</div>
        <p class="text-white text-lg mt-2">${T.acertos} de ${T.fila.length} questões</p>
        <div class="flex gap-3 justify-center mt-6"><button id="tr-de-novo" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Novo treino</button>
        ${T.erradas.length ? `<button id="tr-erradas" class="px-5 py-3 rounded-xl bg-slate-800 text-white font-bold">${T.erradas.length === 1 ? "Refazer a que errei" : `Refazer as ${T.erradas.length} que errei`}</button>` : ""}</div></div>`;
      TempoExtra.gravar();
      alvo.querySelector("#tr-de-novo").onclick = () => { T.tela = "inicio"; render(alvo); };
      if (T.erradas.length) alvo.querySelector("#tr-erradas").onclick = () => {   // exatamente as deste treino
        Object.assign(T, { fila: T.erradas.slice(), erradas: [], pos: 0, resposta: null, acertos: 0, desde: performance.now() }); quiz(alvo);
      };
      return;
    }
    const r = T.resposta;
    const corAlt = (l) => !r ? "bg-slate-800/60 hover:bg-slate-700 border-slate-700" :
      l === r.gabarito ? "bg-emerald-900/40 border-emerald-500" : l === r.marcada ? "bg-red-900/40 border-red-500" : "bg-slate-800/30 border-slate-800 opacity-60";
    alvo.innerHTML = `<div class="${card} max-w-4xl mx-auto">
      <div class="flex justify-between text-xs text-slate-500 mb-3"><span>${esc(qst.materia || "")}${qst.assunto ? " · " + esc(qst.assunto) : ""}</span><span>Questão ${T.pos + 1} de ${T.fila.length} · ${T.acertos} acertos</span></div>
      ${qst.fonte || qst.pdf_ref || qst.prova ? `<div class="text-[11px] text-slate-500 mb-2 flex flex-wrap gap-3 items-center"><span>${esc(qst.fonte || "")}</span>${window.Pdfs ? Pdfs.botaoQuestao(qst) : ""}</div>` : ""}
      ${(() => { const [ctx, item] = qst.enunciado.includes("\n\n▶ ") ? qst.enunciado.split("\n\n▶ ") : ["", qst.enunciado];   // item de prova oficial: texto-base à parte
        return (ctx ? `<details ${ctx.length < 900 ? "open" : ""} class="mb-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700"><summary class="text-xs font-bold text-slate-400 cursor-pointer">Texto-base / comando</summary><div class="mt-2 text-slate-300 text-sm leading-relaxed whitespace-pre-line">${esc(ctx)}</div></details>` : "")
          + `<div class="text-white text-lg leading-relaxed whitespace-pre-line">${qst.numero ? `<b class="text-yellow-400 mr-2">${qst.numero}</b>` : ""}${esc(item)}</div>`; })()}
      <div class="space-y-2 mt-5">${qst.alternativas.map((a) => `<button data-letra="${a.letra}" ${r ? "disabled" : ""} class="w-full text-left flex gap-3 p-3 rounded-xl border ${corAlt(a.letra)} text-slate-100">
        <span class="font-black w-6">${a.letra}</span><span class="flex-1">${esc(a.texto)}</span></button>`).join("")}</div>
      ${r ? "" : `<button data-letra="NS" class="mt-2 w-full p-3 rounded-xl border border-dashed border-slate-600 text-slate-400 hover:text-white hover:bg-slate-800">Não sei <span class="text-xs opacity-70">(vale 0 na nota Cebraspe e volta como revisão)</span></button>`}
      <div id="tr-pede-gab"></div>
      ${r ? `<div class="mt-5 p-4 rounded-2xl ${r.correta ? "bg-emerald-900/30 text-emerald-200" : "bg-red-900/30 text-red-200"} font-bold">${r.correta ? "✅ Acertou!" : `❌ Errou. Gabarito: ${esc(r.gabarito)}`}${r.flashcard ? '<span class="block text-xs font-normal text-red-200/80 mt-1">🃏 Virou flashcard: aparece nas revisões de hoje.</span>' : ""}</div>
        ${qst.comentario ? `<div class="mt-3 p-4 rounded-2xl bg-slate-800/70 border border-slate-700 text-slate-200 text-sm leading-relaxed"><b class="text-yellow-400">Comentário:</b> ${esc(qst.comentario)}</div>` : ""}
        <div class="flex gap-3 mt-4 flex-wrap">${!r.correta ? '<button id="tr-anotar" class="px-4 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black">Anotar no caderno de erros</button>' : ""}
        <button id="tr-prox" class="flex-1 px-4 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Próxima →</button></div>` : ""}
      <div class="flex justify-between mt-5 text-sm"><button id="tr-sair" class="text-slate-500 hover:text-white">Encerrar treino</button><button id="tr-edit" class="text-slate-500 hover:text-white">Editar questão</button></div></div>`;
    alvo.querySelectorAll("[data-letra]").forEach((b) => (b.onclick = () => marcar(b.dataset.letra, alvo)));
    const q = (s) => alvo.querySelector(s);
    if (q("#tr-prox")) q("#tr-prox").onclick = () => {
      TempoExtra.somarDesde(qst.materia, T.desde, 120, "treino");   // leitura do comentário
      T.desde = performance.now(); T.pos++; T.resposta = null; quiz(alvo);
    };
    if (q("#tr-anotar")) q("#tr-anotar").onclick = () => anotarErro(qst, r);
    q("#tr-sair").onclick = () => { T.fila = T.fila.slice(0, T.pos + (r ? 1 : 0)); T.pos = T.fila.length; T.resposta = null; quiz(alvo); };
    q("#tr-edit").onclick = () => editarQuestao(qst, () => quiz(alvo));
    const verPdf = alvo.querySelector("[data-ver-pdf]"); if (verPdf) verPdf.onclick = () => Pdfs.verQuestao(qst);   // v2.80
  }

  async function marcar(letra, alvo) {
    const qst = T.fila[T.pos];
    if (!qst.gabarito) {
      const box = alvo.querySelector("#tr-pede-gab");
      box.innerHTML = `<div class="mt-4 p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/40 text-yellow-100 text-sm">Esta questão não tem gabarito cadastrado. Qual é a resposta oficial?
        <div class="flex gap-2 mt-2">${qst.alternativas.map((a) => `<button data-gab="${a.letra}" class="w-10 h-10 rounded-lg bg-slate-800 font-black">${a.letra}</button>`).join("")}</div></div>`;
      box.querySelectorAll("[data-gab]").forEach((b) => (b.onclick = async () => {
        qst.gabarito = b.dataset.gab;
        await P.estudoSalvar("questoes", { id: qst.id, gabarito: qst.gabarito });
        marcar(letra, alvo);
      }));
      return;
    }
    if (T.resposta || T.respondendo) return;   // clique duplo não responde duas vezes
    T.respondendo = true;
    let r;
    try { r = await P.responderQuestao(qst.id, letra); } finally { T.respondendo = false; }
    TempoExtra.somarDesde(qst.materia, T.desde, 300, "treino");
    Recompensa.dar("questao");   // v2.4: o treino passa a dar XP, moedas e missão
    T.desde = performance.now();
    T.resposta = { ...r, marcada: letra };
    if (r.correta) T.acertos++; else T.erradas.push(qst);
    quiz(alvo);
  }

  function anotarErro(qst, r) {
    let causas = [];
    try { causas = JSON.parse(db.gamificacao?.causas_raiz || "[]"); } catch (_) {}
    if (!causas.length) causas = ["Falta de Base Teórica", "Conversão de Unidade (SI)", "Interpretação Gráfico/Tabela", "Erro de Conta", "Distração / Bobeira", "Branco / Esquecimento"];
    // v2.36: sem opção vazia o select já vinha com a 1ª causa marcada (erros de Português viravam "Conversão de Unidade")
    const opcoes = [["", "— escolha a causa —"], ...causas.map((c) => [c, c])];
    M.editar({
      titulo: "Anotar no caderno de erros",
      valores: { simulado: qst.fonte || "Treino", materia: qst.materia, topico: qst.assunto, questao: `#${qst.id}`, observacao: `Marquei ${r.marcada}, gabarito ${r.gabarito}.` },
      campos: [{ nome: "simulado", rotulo: "Origem" }, { nome: "materia", rotulo: "Matéria", tipo: "materia" }, { nome: "topico", rotulo: "Tópico / assunto" },
        { nome: "questao", rotulo: "Questão" }, { nome: "causa", rotulo: "Causa do erro", tipo: "select", opcoes },
        { nome: "observacao", rotulo: "Por que errei / o que lembrar", tipo: "area", alto: 3 }],
      aoSalvar: (d) => new Promise((ok, falha) => {
        if (!d.causa) return falha(new Error("Escolha a causa do erro: é ela que mostra o seu déficit no Raio-X."));
        google.script.run.withSuccessHandler((res) => {
          try { db.erros.push([new Date().toLocaleDateString("pt-BR"), d.simulado, (res && res.materia) || d.materia, (res && res.topico) || d.topico, d.questao, d.observacao, d.causa, "PENDENTE", res && res.id]); renderErros(); } catch (_) {}
          toast("Erro anotado no caderno!"); ok();
        }).withFailureHandler(falha).salvarMapeamentoErro(d.simulado, d.materia, d.topico, d.questao, d.causa, d.observacao);
      }),
    });
  }

  // ------------------------------------------------------------- importar
  function importar(alvo, pronta) {
    alvo.innerHTML = `<div class="${card}">
      <div class="flex justify-between items-center mb-3"><h3 class="text-xl font-black text-white">Cole as questões que você copiou</h3>
      <button id="tr-voltar" class="text-sm text-yellow-400 font-bold">← Voltar</button></div>
      <p class="text-sm text-slate-400 mb-3">Funciona com o texto copiado do QConcursos/TEC ou de PDFs de prova: enunciado e alternativas A) ... E). O gabarito vem junto, na linha "Gabarito: C" ou na lista do final ("1: C 2: E").</p>
      <div class="grid sm:grid-cols-2 gap-3 mb-3"><input id="im-mat" list="mod-lista-mat-tr" placeholder="Matéria" value="${esc(T.materia)}" class="${inputCls}">
        <datalist id="mod-lista-mat-tr">${M.materias().map((m) => `<option value="${esc(m)}">`).join("")}</datalist>
        <input id="im-ass" placeholder="Assunto (opcional)" value="${esc(pronta ? T.assunto : "")}" class="${inputCls}"></div>
      <textarea id="im-texto" rows="14" class="w-full ${inputCls} font-mono text-sm" placeholder="Q1234567 Ano: 2023 Banca: CESGRANRIO&#10;Enunciado da questão...&#10;A) ...&#10;B) ...&#10;...&#10;Gabarito: B"></textarea>
      <button id="im-analisar" class="w-full mt-3 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black">Transformar em questões</button>
      <div id="im-previa" class="mt-5"></div></div>`;
    const q = (s) => alvo.querySelector(s);
    q("#tr-voltar").onclick = () => { T.tela = "inicio"; render(alvo); };
    const conferir = () => {
      const pv = q("#im-previa");
      if (!T.previa.length) { pv.innerHTML = '<p class="text-red-300">Não reconheci nenhuma questão. Confira se as alternativas começam com A), B), C)...</p>'; return; }
      const semGab = T.previa.filter((x) => !x.gabarito).length;
      pv.innerHTML = `<div class="flex justify-between items-center mb-3"><b class="text-white">${T.previa.length} questões reconhecidas${semGab ? ` · <span class="text-orange-400">${semGab} sem gabarito</span>` : ""}</b>
        <button id="im-salvar" class="px-5 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar ${T.previa.length} questões</button></div>
        <div class="space-y-2">${T.previa.map((x, i) => `<div class="p-3 rounded-xl bg-slate-800/50 flex gap-3 items-start">
          <span class="text-slate-500 text-sm w-6">${i + 1}</span><div class="flex-1 text-sm text-slate-200">${esc(x.enunciado.slice(0, 220))}${x.enunciado.length > 220 ? "…" : ""}
          <div class="text-[11px] text-slate-500 mt-1">${x.alternativas.length} alternativas${x.fonte ? " · " + esc(x.fonte) : ""}</div></div>
          <label class="text-xs text-slate-400">Gabarito <select data-i="${i}" class="bg-slate-950 border border-slate-700 rounded px-1 text-white"><option value="">?</option>
            ${x.alternativas.map((a) => `<option ${a.letra === x.gabarito ? "selected" : ""}>${a.letra}</option>`).join("")}</select></label></div>`).join("")}</div>`;
      pv.querySelectorAll("select[data-i]").forEach((s) => (s.onchange = () => (T.previa[Number(s.dataset.i)].gabarito = s.value)));
      pv.querySelector("#im-salvar").onclick = async () => {
        const n = await P.salvarQuestoes(T.previa, q("#im-mat").value.trim(), q("#im-ass").value.trim());
        const rep = T.previa.length - n;
        toast(`${n} questões salvas${rep ? `, ${rep} repetida(s) ignorada(s)` : ""}!`); T.previa = []; T.materia = q("#im-mat").value.trim(); T.tela = "inicio"; render(alvo);
      };
    };
    q("#im-analisar").onclick = async () => { T.previa = await P.analisarQuestoes(q("#im-texto").value); conferir(); };
    if (pronta) { q("#im-texto").hidden = q("#im-analisar").hidden = true; q("h3").textContent = "Confira as questões do caderno"; conferir(); }
  }

  // ------------------------------------------------------------- banco
  async function banco(alvo) {
    const qs = await P.estudoListar("questoes", T.materia ? { materia: T.materia } : {});
    alvo.innerHTML = `<div class="${card}"><div class="flex justify-between items-center mb-3"><h3 class="text-xl font-black text-white">${qs.length} questões${T.materia ? " de " + esc(T.materia) : ""}</h3>
      <button id="tr-voltar" class="text-sm text-yellow-400 font-bold">← Voltar</button></div>
      <div class="divide-y divide-slate-800">${qs.map((x) => `<button data-id="${x.id}" class="w-full text-left py-3 px-2 hover:bg-slate-800/40 rounded flex gap-3">
        <span class="text-xs text-slate-500 w-32">${esc(x.materia)}<br>${esc(x.assunto)}</span><span class="flex-1 text-sm text-slate-200">${esc(x.enunciado.slice(0, 160))}</span>
        <span class="text-xs font-black ${x.gabarito ? "text-emerald-400" : "text-orange-400"} w-10 text-right">${esc(x.gabarito || "?")}</span></button>`).join("") || '<p class="text-slate-500 py-4">Nenhuma questão.</p>'}</div></div>`;
    alvo.querySelector("#tr-voltar").onclick = () => { T.tela = "inicio"; render(alvo); };
    alvo.querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => editarQuestao(qs.find((x) => x.id === Number(b.dataset.id)), () => banco(alvo))));
  }

  function editarQuestao(qst, depois) {
    M.editar({
      titulo: "Editar questão",
      valores: { ...qst, alternativas_txt: qst.alternativas.map((a) => `${a.letra}) ${a.texto}`).join("\n") },
      campos: [{ nome: "materia", rotulo: "Matéria", tipo: "materia" }, { nome: "assunto", rotulo: "Assunto" },
        { nome: "enunciado", rotulo: "Enunciado", tipo: "area", alto: 6 }, { nome: "alternativas_txt", rotulo: "Alternativas (uma por linha: A) texto)", tipo: "area", alto: 6 },
        { nome: "gabarito", rotulo: "Gabarito (letra)" }, { nome: "fonte", rotulo: "Fonte (banca, ano, prova)" }],
      aoSalvar: async (d) => {
        const alternativas = d.alternativas_txt.split("\n").map((l) => l.match(/^\s*\(?([A-Ea-e])[\)\.\-:]\s*(.+)/)).filter(Boolean).map((m) => ({ letra: m[1].toUpperCase(), texto: m[2].trim() }));
        const salvo = await P.estudoSalvar("questoes", { id: qst.id, materia: d.materia, assunto: d.assunto, enunciado: d.enunciado, alternativas, gabarito: d.gabarito.trim().toUpperCase(), fonte: d.fonte });
        Object.assign(qst, salvo); depois();
      },
      aoExcluir: async () => { await P.estudoExcluir("questoes", qst.id); T.fila = T.fila.filter((x) => x.id !== qst.id); depois(); },
    });
  }

  // ------------------------------------------------------------- simulado com prova oficial (v1.8)
  // Sem correção na hora (como na prova). Ao entregar: nota do edital, respostas gravadas (ranking/estatísticas),
  // flashcards dos erros, registro em Simulados e o tempo nas suas horas.
  // O andamento fica guardado no navegador interno: se o programa fechar, dá para continuar.
  const Simulado = (() => {
    const CHAVE = "simulado_em_andamento";
    let S = null, relogio = null;
    const salvarAndamento = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ ...S, itens: undefined, ids: S.itens.map((x) => x.id) })); } catch (_) {} };
    const andamento = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (_) { return null; } };
    const fmt = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
    const partes = (q) => q.enunciado.split("\n\n▶ ");

    async function comecar(prova, parte, alvo) {
      const itens = await P.questoesDaProva(prova.prova, parte);
      if (!itens.length) return toast("Essa prova não tem itens.");
      const total = parte === "tudo" ? 100 : parte === "P1" ? 40 : 60;   // a duração vale para os itens da prova original
      S = { prova: prova.prova, parte, regras: prova.regras, respostas: {}, pos: 0, decorrido: 0,
            duracao: Math.round(prova.regras.duracao_min * 60 * total / 100), itens };
      salvarAndamento(); T.tela = "simulado"; tela(alvo);
    }

    async function continuar(alvo) {
      const a = andamento(); if (!a) return;
      const todos = await P.questoesDaProva(a.prova, a.parte);
      S = { ...a, itens: a.ids.map((id) => todos.find((x) => x.id === id)).filter(Boolean) };
      T.tela = "simulado"; tela(alvo);
    }

    function tela(alvo) {
      if (!S) { T.tela = "inicio"; return render(alvo); }
      clearInterval(relogio);
      relogio = iniciarRelogio((n) => {           // conta pelo relógio de verdade (base.js)
        S.decorrido += n; if (S.decorrido % 15 === 0) salvarAndamento();
        const el = document.getElementById("sm-relogio"); if (el) el.textContent = fmt(S.duracao - S.decorrido);
        if (S.decorrido >= S.duracao) { toast("⏰ Tempo esgotado: simulado entregue."); entregar(alvo, true); }
      });
      const q = S.itens[S.pos], [ctx, item] = partes(q), r = S.respostas[q.id] || "";
      const feitos = Object.values(S.respostas).filter(Boolean).length;
      alvo.innerHTML = `<div class="${card} max-w-5xl mx-auto">
        <div class="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div class="text-xs text-slate-400"><b class="text-white">${esc(S.prova)}</b> · ${feitos}/${S.itens.length} respondidos</div>
          <div class="flex items-center gap-3"><span class="text-xs text-slate-500">tempo restante</span><span id="sm-relogio" class="text-2xl font-black font-mono text-yellow-400">${fmt(S.duracao - S.decorrido)}</span>
          <button id="sm-entregar" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">Entregar</button></div></div>
        <div class="flex flex-wrap gap-1 mb-5">${S.itens.map((x, i) => `<button data-ir="${i}" class="w-8 h-7 rounded text-[11px] font-bold ${i === S.pos ? "ring-2 ring-yellow-400" : ""} ${S.respostas[x.id] ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400"}">${x.numero}</button>`).join("")}</div>
        ${ctx ? `<details ${ctx.length < 900 ? "open" : ""} class="mb-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700"><summary class="text-xs font-bold text-slate-400 cursor-pointer">Texto-base / comando</summary><div class="mt-2 text-slate-300 text-sm leading-relaxed whitespace-pre-line">${esc(ctx)}</div></details>` : ""}
        <div class="text-white text-lg leading-relaxed whitespace-pre-line"><b class="text-yellow-400 mr-2">${q.numero}</b>${esc(item || q.enunciado)}</div>
        ${window.Pdfs ? `<div class="mt-2">${Pdfs.botaoQuestao(q)}</div>` : ""}
        <div class="grid grid-cols-3 gap-3 mt-6">
          <button data-resp="C" class="py-4 rounded-xl font-black text-lg ${r === "C" ? "bg-emerald-600 text-white" : "bg-slate-800 text-emerald-300 hover:bg-slate-700"}">CERTO <span class="opacity-50 text-sm">C</span></button>
          <button data-resp="E" class="py-4 rounded-xl font-black text-lg ${r === "E" ? "bg-red-600 text-white" : "bg-slate-800 text-red-300 hover:bg-slate-700"}">ERRADO <span class="opacity-50 text-sm">E</span></button>
          <button data-resp="" class="py-4 rounded-xl font-bold ${!r ? "bg-slate-600 text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}">Em branco <span class="opacity-50 text-sm">B</span></button></div>
        <div class="flex justify-between mt-5 text-sm"><button id="sm-ant" class="text-slate-400 hover:text-white">← Anterior</button>
          <button id="sm-sair" class="text-slate-500 hover:text-white">Pausar e sair (continua depois)</button><button id="sm-prox" class="text-slate-400 hover:text-white">Próximo →</button></div></div>`;
      const ir = (i) => { S.pos = Math.max(0, Math.min(S.itens.length - 1, i)); salvarAndamento(); tela(alvo); };
      alvo.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => ir(Number(b.dataset.ir))));
      alvo.querySelectorAll("[data-resp]").forEach((b) => (b.onclick = () => { S.respostas[q.id] = b.dataset.resp; ir(S.pos + 1); }));
      alvo.querySelector("#sm-ant").onclick = () => ir(S.pos - 1);
      const verPdf = alvo.querySelector("[data-ver-pdf]"); if (verPdf) verPdf.onclick = () => Pdfs.verQuestao(q);
      alvo.querySelector("#sm-prox").onclick = () => ir(S.pos + 1);
      alvo.querySelector("#sm-sair").onclick = () => { clearInterval(relogio); salvarAndamento(); S = null; T.tela = "inicio"; render(alvo); };
      alvo.querySelector("#sm-entregar").onclick = () => {
        const branco = S.itens.length - Object.values(S.respostas).filter(Boolean).length;
        if (confirm(`Entregar o simulado?${branco ? ` ${branco} item(ns) em branco (valem 0).` : ""}`)) entregar(alvo);
      };
    }

    document.addEventListener("keydown", (e) => {
      if (T.tela !== "simulado" || !S || document.getElementById("mod-editor") || ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      const aba = document.getElementById("aba-treino"); if (!aba || aba.classList.contains("hidden")) return;
      const k = e.key.toUpperCase(), alvo = document.getElementById("mod-treino");
      if (k === "C" || k === "E" || k === "B") { e.preventDefault(); S.respostas[S.itens[S.pos].id] = k === "B" ? "" : k; S.pos = Math.min(S.itens.length - 1, S.pos + 1); salvarAndamento(); tela(alvo); }
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); S.pos = Math.max(0, Math.min(S.itens.length - 1, S.pos + (e.key === "ArrowRight" ? 1 : -1))); tela(alvo); }
    });

    let ultimo = null;
    async function entregar(alvo, porTempo) {
      clearInterval(relogio);
      const res = { acertos: 0, erros: 0, branco: 0, p1: 0, p2: 0, porMateria: {}, erradas: [] };
      for (const q of S.itens) {
        const r = S.respostas[q.id] || "", m = (res.porMateria[q.materia] = res.porMateria[q.materia] || { q: 0, a: 0, e: 0 });
        m.q++;
        if (!r) { res.branco++; continue; }
        const certo = r === q.gabarito, pts = certo ? S.regras.acerto : S.regras.erro;
        if (certo) { res.acertos++; m.a++; } else { res.erros++; m.e++; res.erradas.push(q); }
        if (q.numero <= 40) res.p1 += pts; else res.p2 += pts;
        try { await P.responderQuestao(q.id, r); } catch (e) { console.warn(e); }   // estatísticas + flashcard do erro
      }
      Recompensa.dar("questao", res.acertos + res.erros);   // v2.4: itens respondidos do simulado (em branco não conta)
      res.total = res.p1 + res.p2;
      const R = S.regras, temP1 = S.parte !== "P2", temP2 = S.parte !== "P1";
      res.motivos = [];
      if (temP1 && res.p1 < R.minimo_p1) res.motivos.push(`básicos (P1) abaixo de ${R.minimo_p1}`);
      if (temP2 && res.p2 < R.minimo_p2) res.motivos.push(`específicos (P2) abaixo de ${R.minimo_p2}`);
      if (S.parte === "tudo" && res.total < R.minimo_total) res.motivos.push(`total abaixo de ${R.minimo_total}`);
      res.minutos = Math.round(S.decorrido / 60);
      // Simulados (tabela antiga: Português, Matemática e Específicos; "acertos" = itens certos)
      const pm = (nome) => res.porMateria[nome] || { q: 0, a: 0 }, esp = Object.entries(res.porMateria).filter(([k]) => !["Português", "Matemática"].includes(k)).reduce((s, [, v]) => ({ q: s.q + v.q, a: s.a + v.a }), { q: 0, a: 0 });
      const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      google.script.run.withSuccessHandler(() => { try { db.simulados = db.simulados || []; db.simulados.push([`${S.prova} (nota ${res.total})`, getDtBr(), pm("Português").q, pm("Português").a, pm("Matemática").q, pm("Matemática").a, esp.q, esp.a, fmt(S.decorrido)]); renderSim(); } catch (_) {} })
        .salvarSimulado(`${S.prova}${S.parte !== "tudo" ? " " + S.parte : ""} (nota ${res.total})`, iso, pm("Português").q, pm("Português").a, pm("Matemática").q, pm("Matemática").a, esp.q, esp.a, fmt(S.decorrido));
      for (let s = S.decorrido; s >= 60; s -= 3600) await P.registrarTempoExtra("Simulado", Math.min(3600, s), "treino").catch(() => {});
      try { localStorage.removeItem(CHAVE); } catch (_) {}
      ultimo = { ...res, prova: S.prova, parte: S.parte, porTempo };
      S = null; T.tela = "simulado-resultado"; resultado(alvo);
    }

    function resultado(alvo) {
      const r = ultimo; if (!r) { T.tela = "inicio"; return render(alvo); }
      const ok = !r.motivos.length;
      alvo.innerHTML = `<div class="${card} max-w-3xl mx-auto">
        <div class="text-center"><div class="text-xs font-black uppercase tracking-widest ${ok ? "text-emerald-400" : "text-red-400"}">${ok ? "Passaria do corte" : "Seria eliminado"}${r.porTempo ? " · entregue por tempo" : ""}</div>
          <div class="text-6xl font-black text-white mt-1">${r.total}</div><div class="text-slate-400 text-sm">${esc(r.prova)}${r.parte !== "tudo" ? " · " + r.parte : ""} · ${r.minutos} min</div>
          ${ok ? "" : `<div class="text-red-300 text-sm mt-1">${esc(r.motivos.join("; "))}</div>`}</div>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 text-center">
          ${r.parte !== "P2" ? `<div class="p-3 rounded-xl bg-slate-800/60"><div class="text-2xl font-black text-white">${r.p1}</div><div class="text-[11px] text-slate-400">P1 básicos</div></div>` : ""}
          ${r.parte !== "P1" ? `<div class="p-3 rounded-xl bg-slate-800/60"><div class="text-2xl font-black text-white">${r.p2}</div><div class="text-[11px] text-slate-400">P2 específicos</div></div>` : ""}
          <div class="p-3 rounded-xl bg-emerald-900/30"><div class="text-2xl font-black text-emerald-300">${r.acertos}</div><div class="text-[11px] text-slate-400">certos (+1)</div></div>
          <div class="p-3 rounded-xl bg-red-900/30"><div class="text-2xl font-black text-red-300">${r.erros}</div><div class="text-[11px] text-slate-400">errados (−1)</div></div>
          <div class="p-3 rounded-xl bg-slate-800/60"><div class="text-2xl font-black text-slate-300">${r.branco}</div><div class="text-[11px] text-slate-400">em branco (0)</div></div></div>
        <div class="mt-6 space-y-1">${Object.entries(r.porMateria).sort((a, b) => (b[1].a - b[1].e) - (a[1].a - a[1].e)).map(([m, v]) => `<div class="flex justify-between text-sm p-2 rounded-lg bg-slate-800/40"><b class="text-white">${esc(m)}</b><span class="text-slate-400">${v.a} certos · ${v.e} errados · ${v.q - v.a - v.e} em branco · <b class="${v.a - v.e >= 0 ? "text-emerald-400" : "text-red-400"}">${v.a - v.e >= 0 ? "+" : ""}${v.a - v.e}</b></span></div>`).join("")}</div>
        <p class="text-xs text-slate-500 mt-4">Na Cesgranrio (A–E) errar não desconta: nunca deixe em branco. Só na Cebraspe (C/E) o erro tira 1 ponto. Os itens errados já viraram flashcards (se a opção estiver ligada).</p>
        <div class="flex gap-3 justify-center mt-6 flex-wrap">${r.erradas.length ? `<button id="sm-rever" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Rever os ${r.erradas.length} que errei</button>` : ""}
          <button id="sm-voltar" class="px-5 py-3 rounded-xl bg-slate-800 text-white font-bold">Voltar</button></div></div>`;
      if (alvo.querySelector("#sm-rever")) alvo.querySelector("#sm-rever").onclick = () => {
        Object.assign(T, { tela: "quiz", fila: r.erradas.slice(), pos: 0, resposta: null, acertos: 0, erradas: [], desde: performance.now() }); render(alvo);
      };
      alvo.querySelector("#sm-voltar").onclick = () => { T.tela = "inicio"; render(alvo); };
    }
    return { comecar, continuar, tela, resultado, andamento };
  })();

  M.registrar({ id: "treino", ordem: 6, titulo: "Treino de questões", icone: "fa-bullseye", grupo: "Plano de Estudo", render,
    subtitulo: "Cole questões, resolva e mande os erros para o caderno.",
    ajuda: "Copie questões do QConcursos/TEC ou de provas antigas e cole em 'Colar questões': o programa separa enunciado, alternativas e gabarito. Depois resolva por matéria; errou, um clique anota no Caderno de Erros." });
})();
