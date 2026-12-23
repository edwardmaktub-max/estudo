/*
 * MÓDULO "AULAS" (v3.1): aulas guiadas do zero. Entenda → Pratique → Feche, um trecho por vez.
 * O conteúdo vem de conteudo/aulas (app/servicos/aulas.py); aqui é só a tela.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const botao = "px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold";
  const principal = "px-5 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black";
  const PARTES = [["entenda", "1. Entenda"], ["pratique", "2. Pratique"], ["feche", "3. Feche"]];
  const S = { aula: null, parte: "entenda", passo: 0, respostas: {}, questoes: null, vistos: {}, desde: 0 };

  // ---------- texto com dicionário: [[termo]] ou [[termo|texto mostrado]] ----------
  const comTermos = (html) => html.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, termo, mostra) =>
    `<button type="button" data-termo="${termo}" class="underline decoration-dotted decoration-yellow-500 underline-offset-4 font-bold text-yellow-400 cursor-help" title="Ver o significado">${mostra || termo}</button>`);
  const md = (txt) => comTermos(M.markdown(txt));
  const linha = (txt) => md(txt).replace(/^<p[^>]*>|<\/p>$/g, "");

  const fecharDica = () => document.getElementById("au-dica")?.remove();
  function abrirDica(b) {
    const mesma = document.getElementById("au-dica")?.dataset.termo === b.dataset.termo;
    fecharDica();
    if (mesma) return;
    const d = document.createElement("div"), r = b.getBoundingClientRect();
    d.id = "au-dica"; d.dataset.termo = b.dataset.termo; d.setAttribute("role", "status");
    d.className = "fixed z-[270] w-72 max-w-[calc(100vw-2rem)] p-4 rounded-2xl bg-slate-950 border border-yellow-500/60 text-sm text-slate-200 shadow-2xl";
    document.body.appendChild(d);
    d.innerHTML = `<div class="font-black text-yellow-400 mb-1">${esc(b.dataset.termo)}</div>${esc(S.aula.dicionario[b.dataset.termo] || "")}`;
    d.style.left = Math.max(16, Math.min(r.left, innerWidth - d.offsetWidth - 16)) + "px";
    d.style.top = (r.bottom + d.offsetHeight + 12 > innerHeight ? Math.max(8, r.top - d.offsetHeight - 8) : r.bottom + 8) + "px";
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-termo]"); if (b && b.id !== "au-dica") abrirDica(b); else fecharDica(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharDica(); });
  document.addEventListener("scroll", fecharDica, true);

  // ---------- passos: a imagem acompanha o trecho anterior ----------
  function passos(parte) {
    const g = [];
    S.aula[parte].forEach((b) => { if (b.tipo === "imagem" && g.length) g[g.length - 1].push(b); else g.push([b]); });
    return g;
  }
  const total = () => (S.parte === "feche" ? (S.questoes ? S.questoes.length + 2 : 1) : passos(S.parte).length);

  async function salvar() {
    try { await P.aulaProgresso(S.aula.id, S.parte, S.passo, S.respostas); }
    catch (e) { avisarFalhaGravacao("o ponto da aula", e); }
  }
  function contarTempo() {   // leitura de cada trecho, com teto; se o cronômetro da etapa estiver ligado, ele conta sozinho
    if (S.aula && S.desde) TempoExtra.somarDesde(S.aula.materia, S.desde, 240, "treino");
    S.desde = performance.now();
  }
  async function ir(alvo, parte, passo) {
    contarTempo();
    S.parte = parte; S.passo = passo;
    await salvar();
    await ler(alvo);
    alvo.querySelector("#au-topo")?.focus({ preventScroll: true });
    alvo.scrollIntoView({ block: "start" });
  }

  // ---------- lista ----------
  async function lista(alvo) {
    const aulas = await P.aulasListar();
    const grupos = {};
    aulas.forEach((a) => (grupos[a.item] = grupos[a.item] || []).push(a));
    const atual = Object.values(grupos).find((as) => as.some((a) => !a.concluida_em));   // só o assunto da vez fica aberto
    const estado = (a) => a.concluida_em ? ["Concluída ✅", "text-emerald-400", "Rever"]
      : a.passo || a.parte !== "entenda" || Object.keys(a.respostas).length ? ["Em andamento", "text-yellow-400", "Continuar"] : ["Não começou", "text-slate-400", "Começar"];
    alvo.innerHTML = `<div class="${card}"><h3 class="text-xl font-black text-white">Aprenda do zero, um trecho por vez</h3>
        <p class="text-slate-400 mt-2">Cada aula tem três partes: entender, praticar e fechar com questões. Palavra sublinhada? Toque para ver o significado.
        Pode parar quando quiser: a aula volta no mesmo ponto.</p></div>
      ${Object.values(grupos).map((as) => `<details class="${card}" ${as === atual ? "open" : ""}><summary class="cursor-pointer text-lg font-black text-white">${esc(as[0].materia)} · ${esc(as[0].grupo)}
        <span class="block text-sm font-normal text-slate-400 mt-1">${as[0].apostila ? `Da apostila ${esc(as[0].apostila)} · ` : ""}${as.filter((a) => a.concluida_em).length} de ${as.length} aulas concluídas</span></summary><div class="space-y-3 mt-4">${as.map((a) => { const [txt, cor, acao] = estado(a); return `
        <div class="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
          <div class="flex-1 min-w-[220px]"><div class="font-black text-white">Aula ${a.n}: ${esc(a.titulo)}</div>
            <p class="text-sm text-slate-400 mt-1">${esc(a.objetivo)}</p><div class="text-xs font-bold mt-1 ${cor}">${txt}</div></div>
          <button data-aula="${esc(a.id)}" class="${principal}">${acao}</button></div>`; }).join("")}</div></details>`).join("")
        || `<div class="${card} text-slate-400">Nenhuma aula encontrada.</div>`}
      <div class="${card}"><h3 class="font-black text-white">Mais questões de Química</h3>
        <p class="text-sm text-slate-400 mt-1 mb-3">Suas apostilas têm questões comentadas pelo professor. Elas podem entrar no Treino, com gabarito e comentário.
        São mais difíceis: deixe para depois das aulas.</p>
        <div id="au-apostilas"><button id="au-ver-apostilas" class="${botao}">Ver quantas existem</button></div></div>`;
    alvo.querySelectorAll("[data-aula]").forEach((b) => (b.onclick = () => abrirAula(alvo, b.dataset.aula)));
    alvo.querySelector("#au-ver-apostilas").onclick = () => apostilas(alvo.querySelector("#au-apostilas"));
  }

  async function apostilas(cx) {
    cx.innerHTML = '<p class="text-sm text-slate-400">Procurando nas apostilas. Na primeira vez pode levar alguns minutos…</p>';
    try {
      const r = await P.questoesApostilas(false, "Química");
      if (!r.novas) { cx.innerHTML = '<p class="text-sm text-emerald-400">Todas as questões encontradas já estão no Treino.</p>'; return; }
      cx.innerHTML = `<p class="text-sm text-slate-300 mb-3"><b>${r.novas}</b> questões novas em ${r.pdfs.filter((p) => p.novas).length} apostilas.</p>
        <button class="${botao}">Trazer para o Treino</button>`;
      cx.querySelector("button").onclick = async (e) => {
        e.target.disabled = true;
        try { const g = await P.questoesApostilas(true, "Química"); cx.innerHTML = `<p class="text-sm text-emerald-400">${g.gravadas} questões entraram no Treino.</p>`; }
        catch (x) { e.target.disabled = false; toast("⚠️ " + x.message); }
      };
    } catch (e) { cx.innerHTML = `<p class="text-sm text-red-400">Não consegui ler as apostilas: ${esc(e.message)}</p>`; }
  }

  async function abrirAula(alvo, id, parte) {
    const a = await P.aulaAbrir(id), p = a.progresso;
    Object.assign(S, { aula: a, questoes: null, vistos: {}, respostas: p.respostas || {}, parte: parte || p.parte, desde: performance.now() });
    S.passo = !parte || parte === p.parte ? p.passo : 0;
    if (parte && parte !== p.parte) await salvar();
    await ler(alvo);
  }

  // ---------- blocos ----------
  function bloco(b, k) {
    const v = (S.vistos[k] = S.vistos[k] || {});
    if (b.tipo === "texto") return `<h3 class="text-2xl font-black text-white">${esc(b.titulo)}</h3>
      <div class="text-lg text-slate-200 leading-relaxed mt-2">${md(b.texto)}</div>
      <div class="flex flex-wrap gap-2 mt-4"><button data-outra="${k}" aria-expanded="${!!v.outra}" class="${botao}">${v.outra ? "Esconder a outra explicação" : "Não entendi"}</button>
        ${S.aula.pdf_rel && b.pagina ? `<button data-pdf="${b.pagina}" class="${botao}">Ver no PDF (pág. ${b.pagina})</button>` : ""}</div>
      ${v.outra ? `<div class="mt-4 p-4 rounded-2xl bg-sky-900/30 border border-sky-500/40 text-slate-200 leading-relaxed"><div class="font-black text-sky-300">De outro jeito</div>${md(b.outra)}</div>` : ""}`;
    if (b.tipo === "imagem") return `<figure class="mt-6"><img src="img/aulas/${encodeURIComponent(b.arquivo)}" alt="${esc(b.alt)}" class="w-full max-w-2xl mx-auto rounded-2xl">
      <figcaption class="text-sm text-slate-400 text-center mt-2">${esc(b.legenda)}</figcaption></figure>`;
    if (b.tipo === "extra") return `<details class="p-4 rounded-2xl bg-slate-800/50 border border-slate-700"><summary class="cursor-pointer font-black text-white">${esc(b.titulo)} <span class="text-xs font-normal text-slate-400">(opcional)</span></summary>
      <div class="text-slate-200 leading-relaxed mt-2">${md(b.texto)}</div></details>`;
    if (b.tipo === "pergunta") {
      const m = v.marcada, resp = m !== undefined;
      return `<div class="text-sm font-black text-sky-400">Pergunta rápida</div><h3 class="text-xl font-black text-white mt-1">${linha(b.pergunta)}</h3>
        <div class="space-y-2 mt-4">${b.opcoes.map((o, i) => `<button data-opcao="${i}" data-k="${k}" ${resp ? "disabled" : ""} class="w-full text-left p-4 rounded-xl border text-slate-100 ${!resp ? "bg-slate-800/60 hover:bg-slate-700 border-slate-700" : i === b.certa ? "bg-emerald-900/40 border-emerald-500" : i === m ? "bg-red-900/40 border-red-500" : "bg-slate-800/30 border-slate-800 opacity-60"}">
          ${resp && i === b.certa ? "✅ " : resp && i === m ? "❌ " : ""}${linha(o.texto)}</button>`).join("")}</div>
        <div role="status">${resp ? `<div class="mt-4 p-4 rounded-2xl ${m === b.certa ? "bg-emerald-900/30 text-emerald-200" : "bg-orange-900/30 text-orange-200"}">${linha(b.opcoes[m].porque)}
          ${m === b.certa ? "" : `<p class="mt-2"><b>A certa:</b> ${linha(b.opcoes[b.certa].texto)}. ${linha(b.opcoes[b.certa].porque.replace(/^Isso\.\s*/, ""))}</p>`}</div>` : ""}</div>`;
    }
    if (b.tipo === "exemplo") {
      const n = v.n || 1;
      return `<div class="text-sm font-black text-emerald-400">Exemplo resolvido</div><h3 class="text-2xl font-black text-white mt-1">${esc(b.titulo)}</h3>
        <div class="text-lg text-slate-200 mt-2">${md(b.enunciado)}</div>
        <ol class="space-y-2 mt-4">${b.passos.slice(0, n).map((p, i) => `<li class="flex gap-3 p-4 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200"><span class="font-black text-yellow-400">${i + 1}</span><span>${linha(p)}</span></li>`).join("")}</ol>
        ${n < b.passos.length ? `<button data-mais="${k}" class="mt-3 ${botao}">Mostrar o próximo passo (${n} de ${b.passos.length})</button>` : ""}`;
    }
    // completar
    v.feitos = v.feitos || 0;
    return `<div class="text-sm font-black text-sky-400">Agora você</div><div class="text-xl font-bold text-white mt-1">${md(b.enunciado)}</div>
      <div class="space-y-3 mt-4">${b.passos.slice(0, v.feitos + 1).map((p, i) => i < v.feitos
        ? `<div class="p-4 rounded-xl bg-emerald-900/30 border border-emerald-500/50 text-slate-200">✅ ${linha(p.texto)} <b class="text-emerald-300">${esc(p.respostas[0])}</b></div>`
        : `<form data-completar="${k}" class="p-4 rounded-xl bg-slate-800/60 border border-slate-700"><label class="flex flex-wrap items-center gap-3 text-slate-200"><span>${linha(p.texto)}</span>
            <input autocomplete="off" class="w-28 bg-slate-950 border border-slate-600 rounded-xl px-3 py-2 text-white font-bold" aria-describedby="au-erro"><button class="${botao}">Conferir</button></label>
            <div id="au-erro" role="status" class="text-sm text-orange-300 mt-2">${v.erros ? (v.erros > 1 ? `A resposta é <b>${esc(p.respostas[0])}</b>. Digite para seguir.` : "Ainda não. Refaça a conta e tente de novo.") : ""}</div></form>`).join("")}</div>
      ${v.feitos === b.passos.length ? '<p class="mt-4 font-black text-emerald-300">Muito bem, você completou todos os passos.</p>' : ""}`;
  }

  const limpo = (s) => String(s).toLowerCase().replace(/\s+/g, "").replace(",", ".");

  function arvore(texto) {   // mapa em tópicos (2 espaços por nível) → listas aninhadas
    const raiz = { f: [] }, pilha = [[-1, raiz]];
    texto.split("\n").filter((l) => l.trim()).forEach((l) => {
      const nivel = l.search(/\S/) / 2, no = { t: l.trim(), f: [] };
      while (pilha[pilha.length - 1][0] >= nivel) pilha.pop();
      pilha[pilha.length - 1][1].f.push(no); pilha.push([nivel, no]);
    });
    const html = (nos, prof) => prof === 0 ? nos.map((x) => `<div class="inline-block px-5 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">${esc(x.t)}</div><div class="grid sm:grid-cols-2 gap-3 mt-3">${html(x.f, 1)}</div>`).join("")
      : prof === 1 ? nos.map((x) => `<div class="p-4 rounded-2xl bg-slate-800/50 border border-slate-700"><div class="font-black text-white">${esc(x.t)}</div><ul class="mt-1 space-y-1">${html(x.f, 2)}</ul></div>`).join("")
      : nos.map((x) => `<li class="text-sm text-slate-300 border-l-2 border-yellow-500/60 pl-3">${esc(x.t)}</li>`).join("");
    return html(raiz.f, 0);
  }

  function feche() {
    const qs = S.questoes, n = S.passo;
    if (n === 0) return `<h3 class="text-2xl font-black text-white">O que cai na prova</h3>
      <ul class="space-y-2 mt-3">${S.aula.prova.map((p) => `<li class="p-4 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200">${linha(p)}</li>`).join("")}</ul>
      <h3 class="text-xl font-black text-white mt-6 mb-3">Mapa mental</h3>${arvore(S.aula.mapa)}
      <p class="text-sm text-slate-400 mt-5">Agora são ${qs.length} questões, da fácil à difícil. Os flashcards desta aula já entraram nas suas revisões.</p>`;
    if (n > qs.length) {
      const feitas = qs.filter((q) => S.respostas[q.id]), certas = feitas.filter((q) => S.respostas[q.id] === q.gabarito).length;
      return `<div class="text-center py-4"><h3 class="text-3xl font-black text-white">Você acertou ${certas} de ${feitas.length}</h3>
        <p class="text-slate-300 mt-3 max-w-lg mx-auto">${feitas.length < qs.length ? `Faltou responder ${qs.length - feitas.length}. Use Voltar para completar.`
          : certas >= 0.8 * qs.length ? "Você dominou esta aula. Pode seguir." : certas >= 0.5 * qs.length ? "Bom começo. Reveja os comentários do que errou antes de seguir."
          : "Vale refazer a parte Pratique antes de seguir. Errar aqui é normal: é a primeira vez que você vê isto."}</p>
        <p class="text-sm text-slate-400 mt-2">Na Trilha, anote ${esc(S.respostas.primeira || `${certas} de ${feitas.length}`)} na etapa de questões${S.respostas.primeira ? " (sua primeira tentativa)" : ""}.</p>
        <div class="flex flex-wrap justify-center gap-3 mt-6"><button data-concluir class="${principal}">Concluir aula</button>
          ${certas < feitas.length ? `<button data-erradas class="${botao}">Refazer as que errei (${feitas.length - certas})</button>` : ""}
          <button data-refazer class="${botao}">Refazer do começo</button></div></div>`;
    }
    const q = qs[n - 1], m = S.respostas[q.id];
    return `<div class="text-sm text-slate-400">Questão ${n} de ${qs.length}</div>
      <div class="text-lg text-white leading-relaxed whitespace-pre-line mt-1">${esc(q.enunciado)}</div>
      <div class="space-y-2 mt-4">${q.alternativas.map((a) => `<button data-letra="${a.letra}" ${m ? "disabled" : ""} class="w-full text-left flex gap-3 p-4 rounded-xl border text-slate-100 ${!m ? "bg-slate-800/60 hover:bg-slate-700 border-slate-700" : a.letra === q.gabarito ? "bg-emerald-900/40 border-emerald-500" : a.letra === m ? "bg-red-900/40 border-red-500" : "bg-slate-800/30 border-slate-800 opacity-60"}">
        <span class="font-black w-5">${a.letra}</span><span>${esc(a.texto)}</span></button>`).join("")}</div>
      <div role="status">${m ? `<div class="mt-4 p-4 rounded-2xl ${m === q.gabarito ? "bg-emerald-900/30 text-emerald-200" : "bg-orange-900/30 text-orange-200"}"><b>${m === q.gabarito ? "✅ Certo." : `❌ A certa é a ${esc(q.gabarito)}.`}</b> ${esc(q.comentario)}</div>` : ""}</div>`;
  }

  // ---------- leitor ----------
  async function ler(alvo) {
    fecharDica();
    if (S.parte === "feche" && !S.questoes) S.questoes = (await P.aulaFechar(S.aula.id)).questoes;
    const n = total();
    S.passo = Math.max(0, Math.min(S.passo, n - 1));
    const redesenhar = () => ler(alvo);
    const ultimo = S.passo === n - 1, seguinte = { entenda: "pratique", pratique: "feche" }[S.parte];
    const grupo = S.parte === "feche" ? null : passos(S.parte)[S.passo];
    const q = S.parte === "feche" ? S.questoes[S.passo - 1] : null;
    alvo.innerHTML = `<div class="${card} max-w-4xl mx-auto">
      <div class="flex flex-wrap items-center gap-3"><button data-sair class="text-sm text-slate-400 hover:text-white font-bold">← Todas as aulas</button>
        <h2 id="au-topo" tabindex="-1" class="flex-1 text-sm font-black text-yellow-400 outline-none">Aula ${S.aula.n}: ${esc(S.aula.titulo)}</h2></div>
      <div class="flex flex-wrap gap-2 mt-4">${PARTES.map(([id, nome]) => `<button data-parte="${id}" ${id === S.parte ? 'aria-current="step"' : ""} class="px-4 py-2 rounded-xl font-bold text-sm ${id === S.parte ? "bg-yellow-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:text-white"}">${nome}</button>`).join("")}</div>
      <div class="h-2 bg-slate-800 rounded-full mt-4" role="progressbar" aria-label="Progresso desta parte" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${S.passo + 1}"><div class="h-2 bg-yellow-500 rounded-full" style="width:${(100 * (S.passo + 1)) / n}%"></div></div>
      <div class="mt-6">${grupo ? grupo.map((b, i) => bloco(b, `${S.parte}.${S.passo}.${i}`)).join("") : feche()}</div>
      <div class="flex gap-3 mt-8"><button data-voltar class="${botao}" ${S.passo === 0 ? "disabled style='opacity:.4'" : ""}>← Voltar</button>
        ${ultimo && !seguinte ? "" : `<button data-seguir class="flex-1 ${principal}">${ultimo ? `Ir para ${PARTES.find((p) => p[0] === seguinte)[1]}` : q && !S.respostas[q.id] ? "Pular" : "Continuar"} →</button>`}</div></div>`;

    const cada = (sel, fn) => alvo.querySelectorAll(sel).forEach((b) => (b.onclick = () => fn(b)));
    const visto = (k) => S.vistos[k];
    const blocoDe = (k) => grupo[Number(k.split(".")[2])];
    cada("[data-sair]", () => { contarTempo(); TempoExtra.gravar(); S.aula = null; lista(alvo); });
    cada("[data-parte]", (b) => { if (b.dataset.parte !== S.parte) ir(alvo, b.dataset.parte, 0); });
    cada("[data-voltar]", () => ir(alvo, S.parte, S.passo - 1));
    // no Feche, "Continuar" pula as já respondidas (é o que faz o "Refazer as que errei" funcionar)
    const proxima = (de) => { const i = S.questoes.findIndex((x, k) => k >= de && !S.respostas[x.id]); return i < 0 ? S.questoes.length + 1 : i + 1; };
    cada("[data-seguir]", () => (ultimo ? ir(alvo, seguinte, 0) : ir(alvo, S.parte, S.parte === "feche" ? proxima(S.passo) : S.passo + 1)));
    cada("[data-erradas]", () => {
      const feitas = S.questoes.filter((x) => S.respostas[x.id]), erradas = feitas.filter((x) => S.respostas[x.id] !== x.gabarito);
      S.respostas.primeira = S.respostas.primeira || `${feitas.length - erradas.length} de ${feitas.length}`;
      erradas.forEach((x) => delete S.respostas[x.id]);
      ir(alvo, "feche", proxima(0));
    });
    cada("[data-outra]", (b) => { visto(b.dataset.outra).outra = !visto(b.dataset.outra).outra; redesenhar(); });
    cada("[data-pdf]", (b) => P.abrirPdfLocal(S.aula.pdf_rel, Number(b.dataset.pdf), location.origin).catch((e) => toast("⚠️ " + e.message)));
    cada("[data-opcao]", (b) => { visto(b.dataset.k).marcada = Number(b.dataset.opcao); redesenhar(); });
    cada("[data-mais]", (b) => { visto(b.dataset.mais).n = (visto(b.dataset.mais).n || 1) + 1; redesenhar(); });
    alvo.querySelectorAll("[data-completar]").forEach((f) => (f.onsubmit = async (e) => {
      e.preventDefault();
      const k = f.dataset.completar, v = visto(k), valor = f.querySelector("input").value;
      if (!valor.trim()) return;
      if (blocoDe(k).passos[v.feitos].respostas.some((r) => limpo(r) === limpo(valor))) { v.feitos++; v.erros = 0; } else v.erros = (v.erros || 0) + 1;
      await redesenhar();
      (alvo.querySelector("[data-completar] input") || alvo.querySelector("[data-seguir]"))?.focus();
    }));
    let enviando = false;
    cada("[data-letra]", async (b) => {
      if (enviando) return;
      enviando = true;
      try { await P.responderQuestao(q.id, b.dataset.letra); }
      catch (e) { enviando = false; return avisarFalhaGravacao("a resposta", e); }
      S.respostas[q.id] = b.dataset.letra;
      await salvar(); redesenhar();
    });
    cada("[data-concluir]", async () => {
      contarTempo(); TempoExtra.gravar();
      try { await P.aulaConcluir(S.aula.id); } catch (e) { return avisarFalhaGravacao("a aula concluída", e); }
      toast("Aula concluída."); S.aula = null; lista(alvo);
    });
    cada("[data-refazer]", () => { S.respostas = {}; S.vistos = {}; ir(alvo, "entenda", 0); });
  }

  async function render(alvo) {
    const pedido = S.pedido; S.pedido = null;
    if (pedido) return abrirAula(alvo, pedido.id, pedido.parte);
    S.desde = performance.now();   // o tempo em outra aba não conta como leitura
    return S.aula ? ler(alvo) : lista(alvo);
  }

  window.Aulas = { abrir(id, parte) { S.pedido = { id, parte }; M.abrir("aulas"); } };
  M.registrar({ id: "aulas", ordem: 3, titulo: "Aulas", icone: "fa-graduation-cap", grupo: "Plano de Estudo", render,
    subtitulo: "Do zero, em português simples.",
    ajuda: "Aulas curtas em três partes: entenda, pratique e feche com questões. A etapa da Trilha abre a aula certa do dia." });
})();
