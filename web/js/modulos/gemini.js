/*
 * ✨ GEMINI EM TODAS AS TELAS (v2.16, painel reorganizado na v2.17)
 * Botão flutuante → painel em 3 passos: (1) o que você quer, separado em 3 categorias, com ⭐ as opções da tela;
 * (2) só os campos e os estilos que combinam com a opção escolhida (estilos que brigam se desmarcam sozinhos);
 * (3) copiar e abrir o aplicativo Gemini. A resposta volta pela caixa "Colar a resposta" (só nas opções ↩ volta).
 * O programa monta o prompt com os seus dados (app/servicos/gemini.py).
 * Para outras telas abrirem já numa opção: Gemini.abrir({ acao: "itens_ce", topico: 12, aula: 3 }).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  let S = null;   // estado do painel aberto

  function contexto() {
    const aba = document.querySelector(".aba-conteudo:not(.hidden)")?.id || "";
    const c = M.cache || {};
    const assunto = { "aba-treino": c.treinoAssunto, "aba-flashcards": c.flashAssunto, "aba-resumos": c.resumoAssunto, "aba-mapas": c.mapaAssunto }[aba] || "";
    // telas do plano de estudo têm o título no 1º h2 da seção; as antigas usam o título do topo
    const tela = document.querySelector(`#${aba} > div:first-child > h2`)?.innerText || document.getElementById("titulo-pagina")?.innerText || "";
    return { aba, materia: c.filtroMateria || "", assunto, tela: tela.trim() };
  }

  async function abrir(op = {}) {
    const ctx = contexto();
    let o;
    try { o = await P.geminiOpcoes(ctx.aba, ctx.materia, ctx.assunto, op.aula || null); }
    catch (e) { return toast("⚠️ Gemini: " + e.message); }
    S = { o, ctx, acao: "", cat: "", estilos: new Set(), topico: op.topico || o.topico_padrao || "",
          aula: op.aula || "", qtd: "", extra: op.extra || "", resposta: "", texto: "", verPrompt: false, previa: null };
    escolher(op.acao || o.recomendadas[0]);
    desenhar();
  }

  const acao = () => S.o.acoes.find((a) => a.id === S.acao);

  // trocar de opção: volta a quantidade padrão e tira os estilos que não combinam com ela
  function escolher(id) {
    S.acao = id;
    const a = acao();
    S.cat = a.grupo;
    S.qtd = "";
    S.verPrompt = false;
    S.estilos = new Set([...S.estilos].filter((e) => a.estilos.includes(e)));
    if (a.topico === "sim" && !S.topico) S.topico = S.o.topico_padrao || "";
  }

  function alternarEstilo(id) {
    if (S.estilos.has(id)) return S.estilos.delete(id);
    S.o.exclusivos.forEach(([x, y]) => { if (id === x) S.estilos.delete(y); if (id === y) S.estilos.delete(x); });
    S.estilos.add(id);
  }

  function opcoesTopico() {
    const grupos = {};
    S.o.topicos.forEach((t) => (grupos[t.materia] = grupos[t.materia] || []).push(t));
    return Object.entries(grupos).map(([m, ts]) => `<optgroup label="${esc(m)}">${ts.map((t) =>
      `<option value="${t.id}" ${String(t.id) === String(S.topico) ? "selected" : ""}>${esc(t.assunto)}</option>`).join("")}</optgroup>`).join("");
  }
  function opcoesAula() {
    const grupos = {};
    S.o.aulas.forEach((a) => (grupos[a.materia] = grupos[a.materia] || []).push(a));
    return `<option value="">— nenhuma —</option>` + Object.entries(grupos).map(([m, as]) => `<optgroup label="${esc(m)}">${as.map((a) =>
      `<option value="${a.id}" ${String(a.id) === String(S.aula) ? "selected" : ""}>${esc(a.aula)}</option>`).join("")}</optgroup>`).join("");
  }

  const selo = (a) => (a.volta ? '<span class="text-[10px] text-emerald-400 font-black whitespace-nowrap">↩ volta</span>' : "");
  const cartao = (a) => `<button data-acao="${a.id}" class="text-left rounded-2xl border p-3 transition
      ${a.id === S.acao ? "border-sky-400 bg-sky-500/15" : "border-slate-700 bg-slate-800/40 hover:border-slate-500"}">
      <div class="flex items-start gap-2"><b class="text-sm text-white flex-1">${S.o.recomendadas.includes(a.id) ? "⭐ " : ""}${esc(a.titulo)}</b>${selo(a)}</div>
      <div class="text-[11px] text-slate-400 mt-1 leading-snug">${esc(a.desc)}</div></button>`;

  function desenhar() {
    document.getElementById("gm-fundo")?.remove();
    const a = acao();
    const rec = S.o.recomendadas.map((id) => S.o.acoes.find((x) => x.id === id)).filter(Boolean);
    const daCat = S.o.acoes.filter((x) => x.grupo === S.cat);
    const estilos = S.o.estilos.filter((e) => a.estilos.includes(e.id));
    const inp = "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm";
    const rot = "text-xs font-bold text-slate-400 uppercase";
    const fundo = document.createElement("div");
    fundo.id = "gm-fundo";
    fundo.className = "fixed inset-0 z-[300] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `
    <div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl">
      <div class="p-5 border-b border-slate-800 flex items-center gap-3">
        <h3 class="text-lg font-black text-white flex-1">✨ Gemini <span class="text-slate-500 font-bold text-sm">· ${esc(S.ctx.tela || "esta tela")}</span></h3>
        <button data-f="fechar" class="text-slate-500 hover:text-white text-xl w-9 h-9"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="p-5 space-y-5 overflow-y-auto">
        <div>
          <div class="${rot} tracking-wider mb-2">1. O que você quer?</div>
          <div class="flex flex-wrap gap-2 mb-3"><span class="text-xs text-slate-500 self-center">⭐ Desta tela:</span>
            ${rec.map((x) => `<button data-acao="${x.id}" class="px-3 py-1.5 rounded-full text-xs font-bold border ${x.id === S.acao ? "border-sky-400 bg-sky-500/20 text-white" : "border-slate-700 text-slate-300 hover:border-slate-500"}">${esc(x.titulo)}</button>`).join("")}</div>
          <div class="flex gap-1 p-1 rounded-2xl bg-slate-950 border border-slate-800">
            ${Object.entries(S.o.grupos).map(([g, nome]) => `<button data-cat="${g}" class="flex-1 px-3 py-2 rounded-xl text-sm font-black transition
              ${g === S.cat ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}">${esc(nome)}</button>`).join("")}</div>
          <div class="text-[11px] text-slate-500 mt-2">${S.cat === "material" ? "↩ Estas voltam para o programa: você cola a resposta e ela é salva no tópico."
            : S.cat === "estudo" ? "Estas são para estudar no próprio Gemini: nada precisa voltar." : "Análises feitas com os seus números (horas, acertos, erros, plano)."}</div>
          <div class="grid sm:grid-cols-2 md:grid-cols-3 gap-2 mt-2">${daCat.map(cartao).join("")}</div>
        </div>

        <div class="rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4 space-y-4">
          <div><div class="${rot} tracking-wider">2. Ajustar: <span class="text-sky-300 normal-case">${esc(a.titulo)}</span> ${selo(a)}</div>
            <div class="text-xs text-slate-400 mt-1">${esc(a.desc)}</div></div>
          ${a.topico !== "nao" || a.qtd ? `<div class="grid md:grid-cols-2 gap-3">
            ${a.topico !== "nao" ? `<label class="block"><span class="${rot}">Tópico ${a.topico === "opcional" ? "(opcional)" : ""}</span>
              <select data-c="topico" class="${inp}">${a.topico === "opcional" ? '<option value="">— nenhum —</option>' : ""}${opcoesTopico()}</select></label>
              <label class="block"><span class="${rot}">Aula do roteiro (opcional)</span>
              <select data-c="aula" class="${inp}">${opcoesAula()}</select></label>` : ""}
            ${a.qtd ? `<label class="block"><span class="${rot}">Quantidade</span>
              <input type="number" min="1" max="60" data-c="qtd" value="${esc(S.qtd || a.qtd)}" class="${inp}"></label>` : ""}
          </div>` : ""}
          ${a.extra ? `<label class="block"><span class="${rot}">${esc(a.extra)}${a.extra_obrig ? ' <span class="text-orange-400">*</span>' : ""}</span>
            <textarea data-c="extra" rows="${a.extra_titulo === "TEXTO-BASE" ? 7 : 4}" class="${inp}">${esc(S.extra)}</textarea></label>` : ""}
          ${estilos.length ? `<div><div class="${rot} mb-2">Como? <span class="normal-case font-normal text-slate-500">(só os que combinam com esta opção; Fácil/Aprofundado, Curto/Explicativo e Sem rodeios/Acolhedor não andam juntos)</span></div>
            <div class="flex flex-wrap gap-2">${estilos.map((e) => `<button data-estilo="${e.id}" class="px-3 py-1.5 rounded-full text-sm font-bold border transition
              ${S.estilos.has(e.id) ? "border-violet-400 bg-violet-500/20 text-white" : "border-slate-700 text-slate-400 hover:border-slate-500"}">${esc(e.rotulo)}</button>`).join("")}</div></div>` : ""}
        </div>

        <div>
          <div class="${rot} tracking-wider mb-2">3. Mandar para o Gemini</div>
          <div class="flex flex-wrap gap-2">
            <button data-f="copiar-abrir" class="px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white font-black">📋 Copiar e abrir o Gemini</button>
            <button data-f="copiar" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold">Só copiar</button>
            <button data-f="ver" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-400 font-bold">${S.verPrompt ? "Esconder" : "👁 Ver"} o prompt</button>
          </div>
          ${S.verPrompt ? `<pre class="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 whitespace-pre-wrap max-h-64 overflow-y-auto">${esc(S.texto)}</pre>` : ""}
          <p class="text-xs text-slate-500 mt-2">No Gemini: clique na caixa de mensagem, <b>Ctrl+V</b> e Enter.
            ${a.volta ? "A resposta vem num bloco de código: clique no ícone <b>copiar código</b> e cole abaixo." : ""}</p>
        </div>

        ${a.volta ? `<div class="rounded-2xl border border-emerald-500/40 p-4">
          <div class="text-sm font-black text-emerald-300">4. 📥 Colar a resposta do Gemini <span class="text-xs font-normal text-slate-400">(salva no tópico escolhido)</span></div>
          <textarea data-c="resposta" rows="6" placeholder="Cole aqui o bloco de código que o Gemini respondeu" class="${inp} mt-3 font-mono">${esc(S.resposta)}</textarea>
          <div class="flex gap-2 mt-2"><button data-f="conferir" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold">Conferir</button>
            <button data-f="salvar" class="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black">Salvar no programa</button></div>
          <div id="gm-previa" class="mt-2">${S.previa || ""}</div>
        </div>` : ""}
      </div>
      <div class="p-4 border-t border-slate-800 flex flex-wrap gap-2 items-center text-xs">
        <button data-f="links" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold">🔗 Meus links</button>
        <button data-f="mestre" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold">📜 Copiar prompt mestre (para a habilidade)</button>
        <span class="text-slate-500 flex-1 min-w-[200px]">Os prompts já começam com @professor-petrobras.</span>
      </div>
    </div>`;
    document.body.appendChild(fundo);
    ligar(fundo);
  }

  async function gerar() {
    const r = await P.geminiPrompt(S.acao, [...S.estilos], S.topico ? Number(S.topico) : null, S.extra, S.qtd ? Number(S.qtd) : null, S.aula ? Number(S.aula) : null);
    S.texto = r.texto;
    return r;
  }

  function mostrarPrevia(p) {
    S.previa = !p.topicos.length
      ? `<div class="p-3 rounded-xl bg-red-900/30 text-red-300 text-sm">Não reconheci nada para salvar. Confira se colou a resposta inteira.</div>`
      : `<div class="p-3 rounded-xl bg-slate-800/60 text-sm text-slate-300">${p.topicos.map((t) => `<div><b class="text-white">${esc(t.materia)} — ${esc(t.assunto)}</b>: ${t.resumo ? "resumo, " : ""}${t.mapa ? "mapa, " : ""}${t.flashcards} flashcards, ${t.questoes} questões A–E, ${t.itens || 0} itens C/E</div>`).join("")}
         ${p.avisos.length ? `<div class="mt-2 text-orange-300">${p.avisos.map(esc).join("<br>")}</div>` : ""}</div>`;
    const el = document.getElementById("gm-previa");
    if (el) el.innerHTML = S.previa;
  }

  function ligar(fundo) {
    fundo.querySelectorAll("[data-c]").forEach((el) => {
      el.oninput = el.onchange = () => {
        S[el.dataset.c] = el.value;
        if (el.dataset.c === "aula" && el.value) {       // aula escolhida → o tópico ligado a ela
          const au = S.o.aulas.find((x) => String(x.id) === el.value);
          if (au && au.topico_id && String(au.topico_id) !== String(S.topico)) { S.topico = au.topico_id; desenhar(); }
        }
      };
    });
    fundo.addEventListener("click", async (ev) => {
      if (ev.target === fundo) return fechar();
      const ac = ev.target.closest("[data-acao]")?.dataset.acao;
      if (ac) { escolher(ac); return desenhar(); }
      const cat = ev.target.closest("[data-cat]")?.dataset.cat;
      if (cat) {   // categoria nova: já marca a 1ª opção dela (a ⭐ da tela, se houver)
        const xs = S.o.acoes.filter((x) => x.grupo === cat);
        escolher((xs.find((x) => S.o.recomendadas.includes(x.id)) || xs[0]).id);
        return desenhar();
      }
      const es = ev.target.closest("[data-estilo]")?.dataset.estilo;
      if (es) { alternarEstilo(es); if (S.verPrompt) await gerar().catch(() => {}); return desenhar(); }
      const f = ev.target.closest("[data-f]")?.dataset.f;
      if (!f) return;
      try {
        if (f === "fechar") return fechar();
        if (f === "copiar" || f === "copiar-abrir") {
          const r = await gerar();
          M.copiar(r.texto, f === "copiar" ? "📋 Prompt copiado!" : "📋 Prompt copiado! No Gemini: clique na caixa de mensagem, Ctrl+V e Enter.");
          if (f === "copiar-abrir") await P.geminiAbrir(r.url);   // app do Gemini (Windows) ou, sem ele, o site
          if (S.verPrompt) desenhar();
        }
        if (f === "ver") { S.verPrompt = !S.verPrompt; if (S.verPrompt) await gerar(); desenhar(); }
        if (f === "conferir" && S.acao === "trilha_diario") {   // v2.98: volta para a agenda da trilha
          const p = await P.trilhaDiarioPrevia(S.resposta);
          S.previa = !p.itens.length ? `<div class="p-3 rounded-xl bg-red-900/30 text-red-300 text-sm">Não reconheci nada. Cole a resposta inteira do Gemini.</div>`
            : `<div class="p-3 rounded-xl bg-slate-800/60 text-sm text-slate-300">${p.itens.map((i) => `<div class="mb-1"><b class="text-white">${esc(i.materia || "")} — ${esc(i.assunto || "")}</b> (${esc(i.situacao || "")}): ${esc(i.o_que || "")}</div>`).join("")}</div>`;
          return desenhar();
        }
        if (f === "salvar" && S.acao === "trilha_diario") {
          const r = await P.trilhaDiarioSalvar(S.resposta);
          toast(`✅ Agenda atualizada: ${r.salvos} item(ns)${r.repetidos ? ", " + r.repetidos + " repetido(s) ignorado(s)" : ""}.`);
          S.resposta = ""; S.previa = null; desenhar();
          M.renderizar(S.ctx.aba);
          return;
        }
        if (f === "conferir") mostrarPrevia(await P.geminiPrevia(S.resposta, S.topico ? Number(S.topico) : null));
        if (f === "salvar") {
          const r = await P.geminiImportar(S.resposta, S.topico ? Number(S.topico) : null);
          toast(`✅ Salvo: ${r.flashcards} flashcards, ${r.questoes} questões, ${r.itens || 0} itens C/E${r.resumos ? ", resumo" : ""}${r.mapas ? ", mapa" : ""}.${r.repetidos ? " " + r.repetidos + " repetidos ignorados." : ""}`);
          S.resposta = ""; S.previa = null; desenhar();
          M.renderizar(S.ctx.aba);   // atualiza a tela de trás (se for do plano de estudo)
        }
        if (f === "links") editarLinks(() => abrir({ acao: S.acao, topico: S.topico, aula: S.aula }));
        if (f === "mestre") M.copiar(await P.geminiPromptMestre(), "📜 Prompt mestre copiado! No Gemini: edite a habilidade professor-petrobras e cole nas Instruções.");
      } catch (e) { toast("⚠️ " + e.message); }
    });
  }

  function fechar() { document.getElementById("gm-fundo")?.remove(); S = null; }

  async function editarLinks(depois) {
    const l = await P.geminiLinks();
    fechar();
    M.editar({
      titulo: "🔗 Links do Gemini (só usados quando o aplicativo Gemini não está instalado)",
      valores: l.valores,
      campos: Object.entries(l.rotulos).map(([k, rot]) => ({ nome: k, rotulo: rot,
        dica: k === "padrao" ? "Com o aplicativo Gemini no PC, o programa abre o aplicativo e estes links não são usados. Vazio = site do Gemini."
          : "Opcional. Vazio = usa o link padrão." })),
      aoSalvar: async (d) => { await P.salvarGeminiLinks(d); toast("🔗 Links salvos."); if (depois) depois(); },
    });
  }

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S) fechar(); });
  window.addEventListener("load", () => {
    const b = document.createElement("button");
    b.id = "gm-botao";
    b.title = "Gemini: prompt pronto com os seus dados desta tela";
    b.className = "flutuante fixed bottom-24 right-6 z-[80] px-4 py-3 rounded-full bg-gradient-to-r from-sky-600 to-violet-600 text-white font-black shadow-2xl hover:scale-105 transition";
    b.innerHTML = "✨ Gemini";
    b.onclick = () => abrir();
    document.body.appendChild(b);
  });

  window.Gemini = { abrir, editarLinks };
})();
