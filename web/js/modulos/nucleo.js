/*
 * NÚCLEO DOS MÓDULOS DO PLANO DE ESTUDO (v1.1)
 * - cria as abas novas e os botões no menu lateral
 * - funções de apoio usadas por todos os módulos (chamar o programa, escapar texto, janelas de edição)
 *
 * Cada módulo se registra com:  Modulos.registrar({ id, titulo, icone, grupo, render })
 * e o núcleo cuida do resto (aba, botão no menu e chamar render() quando a aba abre).
 */
(function () {
  "use strict";

  const P = window.programa;               // chamadas ao Python (ver app/api.py)
  const lista = [];

  // ---------- utilidades ----------
  const esc = window.esc;
  const toast = (m) => { try { if (typeof mostrarToast === "function") return mostrarToast(m); } catch (_) {} console.log(m); };
  const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fmtData = (iso) => { if (!iso) return ""; const [a, m, d] = String(iso).split("-"); return d ? `${d}/${m}/${a}` : iso; };
  const materias = () => {
    const s = new Set();
    try { (db.materias || []).forEach((m) => s.add(m)); } catch (_) {}
    (Modulos.cache.disciplinas || []).forEach((d) => d.nome && s.add(d.nome));
    return [...s].sort((a, b) => a.localeCompare(b, "pt-BR"));
  };

  // Markdown simples: # títulos, - listas, **negrito**, *itálico*, linhas em branco = parágrafo
  function markdown(txt) {
    const linhas = esc(txt || "").split("\n");
    let html = "", lista = false;
    const inline = (t) => t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`(.+?)`/g, '<code class="px-1 rounded bg-slate-800 text-yellow-300">$1</code>');
    for (const l of linhas) {
      const m = l.match(/^\s*[-•*]\s+(.*)/);
      if (m) { if (!lista) { html += '<ul class="list-disc pl-6 space-y-1 my-2">'; lista = true; } html += `<li>${inline(m[1])}</li>`; continue; }
      if (lista) { html += "</ul>"; lista = false; }
      const h = l.match(/^(#{1,3})\s+(.*)/);
      if (h) { const tam = ["text-xl", "text-lg", "text-base"][h[1].length - 1]; html += `<h4 class="${tam} font-black text-white mt-4 mb-2">${inline(h[2])}</h4>`; continue; }
      html += l.trim() ? `<p class="my-2 leading-relaxed">${inline(l)}</p>` : "";
    }
    return html + (lista ? "</ul>" : "");
  }

  // Copiar para a área de transferência (com plano B para a janela do programa)
  function copiar(texto, msg) {
    const ok = () => toast(msg || "📋 Copiado!");
    const manual = () => {
      const t = document.createElement("textarea"); t.value = texto; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); ok(); } catch (_) { toast("Selecione o texto e copie com Ctrl+C."); }
      t.remove();
    };
    try { navigator.clipboard.writeText(texto).then(ok, manual); } catch (_) { manual(); }
  }

  // ---------- janela de edição genérica ----------
  // campos: [{nome, rotulo, tipo: 'texto'|'area'|'numero'|'materia'|'select'|'marcar' (várias caixinhas → lista), opcoes, alto, dica}]
  function editar({ titulo, campos, valores = {}, aoSalvar, aoExcluir }) {
    fecharEditor();
    const fundo = document.createElement("div");
    fundo.id = "mod-editor";
    fundo.className = "fixed inset-0 z-[300] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    const mats = materias();
    const campoHtml = (c) => {
      const v = valores[c.nome] ?? c.padrao ?? "";
      const base = 'class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:border-yellow-500 outline-none"';
      let input;
      if (c.tipo === "area") input = `<textarea data-campo="${c.nome}" rows="${c.alto || 6}" ${base}>${esc(v)}</textarea>`;
      else if (c.tipo === "data") input = `<input type="date" data-campo="${c.nome}" value="${esc(v)}" ${base} style="color-scheme:dark">`;
      else if (c.tipo === "numero") input = `<input type="number" step="any" data-campo="${c.nome}" value="${esc(v)}" ${base}>`;
      else if (c.tipo === "materia") input = `<input list="mod-lista-materias" data-campo="${c.nome}" value="${esc(v)}" ${base}><datalist id="mod-lista-materias">${mats.map((m) => `<option value="${esc(m)}">`).join("")}</datalist>`;
      else if (c.tipo === "marcar") input = `<div class="grid sm:grid-cols-2 gap-2 mt-1">${c.opcoes.map((o) => `<label class="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-700 text-white cursor-pointer"><input type="checkbox" data-marca="${c.nome}" value="${esc(o[0])}" ${(v || []).includes(o[0]) ? "checked" : ""}> ${esc(o[1])}</label>`).join("")}</div>`;
      else if (c.tipo === "select") input = `<select data-campo="${c.nome}" ${base}>${c.opcoes.map((o) => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? "selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`;
      else input = `<input data-campo="${c.nome}" value="${esc(v)}" ${base}>`;
      return `<label class="block"><span class="text-xs font-bold text-slate-400 uppercase tracking-wider">${esc(c.rotulo)}</span>${input}${c.dica ? `<span class="text-[11px] text-slate-500">${esc(c.dica)}</span>` : ""}</label>`;
    };
    fundo.innerHTML = `
      <div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div class="p-5 border-b border-slate-800 flex justify-between items-center">
          <h3 class="text-lg font-black text-white">${esc(titulo)}</h3>
          <button data-acao="fechar" class="text-slate-500 hover:text-white text-xl w-9 h-9"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 space-y-4 overflow-y-auto">${campos.map(campoHtml).join("")}</div>
        <div class="p-5 border-t border-slate-800 flex gap-3">
          ${aoExcluir ? '<button data-acao="excluir" class="px-4 py-3 rounded-xl bg-red-900/40 text-red-400 font-bold hover:bg-red-800/60"><i class="fa-solid fa-trash"></i> Excluir</button>' : ""}
          <div class="flex-1"></div>
          <button data-acao="fechar" class="px-5 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Cancelar</button>
          <button data-acao="salvar" class="px-6 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black hover:bg-yellow-400">Salvar</button>
        </div>
      </div>`;
    document.body.appendChild(fundo);
    fundo.addEventListener("click", async (ev) => {
      const acao = ev.target.closest("[data-acao]")?.dataset.acao;
      if (acao === "fechar" || ev.target === fundo) fecharEditor();
      if (acao === "excluir" && confirm("Excluir este item? Não dá para desfazer.")) { await aoExcluir(); fecharEditor(); }
      if (acao === "salvar") {
        const dados = {};
        fundo.querySelectorAll("[data-campo]").forEach((i) => { dados[i.dataset.campo] = i.type === "number" ? Number(i.value || 0) : i.value; });
        campos.filter((c) => c.tipo === "marcar").forEach((c) => { dados[c.nome] = [...fundo.querySelectorAll(`[data-marca="${c.nome}"]:checked`)].map((i) => i.value); });
        try { await aoSalvar(dados); fecharEditor(); } catch (e) { alert("Não consegui salvar: " + e.message); }
      }
    });
    setTimeout(() => fundo.querySelector("[data-campo]")?.focus(), 50);
  }
  function fecharEditor() { document.getElementById("mod-editor")?.remove(); }

  // ---------- registro dos módulos, abas e menu ----------
  const Modulos = {
    P, esc, toast, hojeISO, fmtData, materias, markdown, editar, fecharEditor, copiar,
    cache: {},
    registrar(m) { lista.push(m); },
    abrir(id) { mudarAba("aba-" + id); },
    async renderizar(id) {
      const m = lista.find((x) => "aba-" + x.id === id);
      if (!m) return;
      const alvo = document.getElementById("mod-" + m.id);
      try { await m.render(alvo); }
      catch (e) { console.error(e); alvo.innerHTML = `<div class="p-6 rounded-2xl bg-red-900/30 text-red-300">Erro ao abrir: ${esc(e.message)}</div>`; }
    },
  };
  window.Modulos = Modulos;

  // v2.88: abre uma tela numa janela por cima. Desde o menu do botão direito: serve para qualquer aba, continua aberta
  // quando você troca de aba e dá para arrastar, redimensionar e minimizar.
  // A própria <section> da aba é movida para a janela e volta ao fechar: nada de ids ou cronômetros duplicados.
  // A section fica com "hidden" (quem conta é a aba de baixo); o estilo.css é que a mostra dentro de #mod-janela.
  const telasDoMenu = () => [...document.querySelectorAll("aside nav > button[id^='btn-aba-']")];
  const abaAtual = () => document.querySelector(".aba-conteudo:not(.hidden)")?.id || "";
  Modulos.abaNaJanela = () => document.querySelector("#mod-janela .aba-conteudo")?.id || "";
  Modulos.janela = function (id, materia) {
    if (!id) {   // sem id: lista para escolher
      document.getElementById("mod-janela-menu")?.remove();
      const fundo = document.createElement("div");
      fundo.id = "mod-janela-menu";
      fundo.className = "fixed inset-0 z-[260] bg-slate-950/60 flex items-start justify-end p-4 pt-16";
      fundo.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-2xl p-2 w-64 max-h-full overflow-y-auto shadow-2xl">
          <div class="text-xs text-slate-400 px-3 py-2">Abrir por cima desta tela:</div>
          ${telasDoMenu().map((b) => `<button data-j="${b.id.slice(4)}" class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800"><i class="${esc(b.querySelector("i")?.className || "")} text-yellow-500"></i> ${esc(b.textContent.trim())}</button>`).join("")}</div>`;
      fundo.onclick = (e) => { const b = e.target.closest("[data-j]"); fundo.remove(); if (b) Modulos.janela(b.dataset.j, materia); };
      return document.body.appendChild(fundo);
    }
    const aba = String(id).startsWith("aba-") ? id : "aba-" + id, sec = document.getElementById(aba);
    if (!sec) return;
    Modulos.fecharJanela();
    if (materia) Modulos.cache.filtroMateria = materia;
    const main = document.querySelector("main"), atual = abaAtual(), rolagem = main.scrollTop;
    if (aba !== atual) {   // abre pelo caminho normal (desenha tudo) e devolve a aba de baixo sem redesenhar
      mudarAba(aba);
      mudarAbaBase(atual);
    }
    const menu = document.getElementById("btn-" + aba), jan = document.createElement("div");
    jan.id = "mod-janela";
    jan.tabIndex = -1;
    jan.setAttribute("role", "dialog");
    jan.className = "fixed z-[45] bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl flex flex-col outline-none";
    jan.innerHTML = `<div data-barra class="p-3 pl-5 border-b border-slate-800 flex items-center gap-3 cursor-move select-none" title="Arraste para mover">
        <h3 class="flex-1 min-w-0 truncate font-black text-white"><i class="${esc(menu?.querySelector("i")?.className || "")} text-yellow-500 mr-2"></i>${esc(menu?.textContent.trim() || "Tela")}</h3>
        <button data-minimizar class="text-slate-400 hover:text-white px-2" title="Minimizar / restaurar"><i class="fa-solid fa-window-minimize"></i></button>
        <button data-largura class="text-slate-400 hover:text-white px-2" title="Mais larga / mais estreita"><i class="fa-solid fa-left-right"></i></button>
        <button data-fechar class="text-slate-400 hover:text-white text-xl px-2" title="Fechar (Esc)"><i class="fa-solid fa-xmark"></i></button></div>
      <div data-corpo class="p-4 overflow-auto flex-1 min-h-0"></div>`;
    jan.setAttribute("aria-label", jan.querySelector("h3").textContent);
    jan._casa = document.createComment(aba);   // marca o lugar para onde a section volta
    sec.replaceWith(jan._casa);
    sec.classList.remove("fade-in-up");        // a animação usa transform e prenderia a tela cheia dos flashcards
    jan.querySelector("[data-corpo]").appendChild(sec);
    main.appendChild(jan);                     // dentro do main para herdar o visual dos cartões
    posicionar(jan);
    jan.querySelector("[data-fechar]").onclick = Modulos.fecharJanela;
    if (aba === atual) mudarAba(aba === "aba-estudar" ? "aba-dashboard" : "aba-estudar");   // era a tela aberta: a de baixo vira outra
    else main.scrollTop = rolagem;
    jan.focus({ preventScroll: true });
  };
  Modulos.fecharJanela = function () {
    const jan = document.getElementById("mod-janela");
    if (!jan) return;
    jan._casa.replaceWith(jan.querySelector("[data-corpo] > .aba-conteudo"));
    jan.remove();
  };

  // lugar e tamanho em pixels da página; com letra "Grande" (zoom) o mouse e innerWidth vêm em pixels da tela
  const zoomTela = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  function posicionar(jan) {
    const larg = () => innerWidth / zoomTela(), alt = () => innerHeight / zoomTela();
    const por = (x, y) => {   // a barra de título nunca sai da tela
      jan.style.left = Math.max(80 - jan.offsetWidth, Math.min(x, larg() - 80)) + "px";
      jan.style.top = Math.max(0, Math.min(y, alt() - 48)) + "px";
    };
    const padrao = Math.min(720, larg() - 32);
    Object.assign(jan.style, { width: padrao + "px", height: alt() - 88 + "px", minWidth: "min(320px, 90vw)", resize: "both", overflow: "hidden" });
    por(larg() - padrao - 16, 72);
    const barra = jan.querySelector("[data-barra]");
    let pega = null;
    barra.onpointerdown = (e) => {
      if (e.button || e.target.closest("button")) return;
      const z = zoomTela();
      pega = { x: e.clientX / z - jan.offsetLeft, y: e.clientY / z - jan.offsetTop };
      barra.setPointerCapture(e.pointerId);
    };
    barra.onpointermove = (e) => { if (pega) por(e.clientX / zoomTela() - pega.x, e.clientY / zoomTela() - pega.y); };
    barra.onpointerup = barra.onpointercancel = () => { pega = null; };
    jan.querySelector("[data-largura]").onclick = () => {
      const estreita = jan.offsetWidth > padrao + 8;
      jan.style.width = (estreita ? padrao : larg() - 32) + "px";
      por(estreita ? larg() - padrao - 16 : 16, jan.offsetTop);
    };
    let altura = "";
    jan.querySelector("[data-minimizar]").onclick = () => {
      const mini = jan.classList.toggle("minimizada");
      if (mini) altura = jan.style.height;
      jan.style.height = mini ? "auto" : altura;
      jan.style.resize = mini ? "none" : "both";
    };
    jan._ajustar = () => por(jan.offsetLeft, jan.offsetTop);
  }
  window.addEventListener("resize", () => document.getElementById("mod-janela")?._ajustar());
  // Esc fecha só quando você está mexendo na janela (ela agora fica aberta enquanto usa outras telas)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.getElementById("mod-editor") && document.getElementById("mod-janela")?.contains(document.activeElement)) Modulos.fecharJanela();
  });

  function montar() {
    const container = document.querySelector("#aba-dashboard")?.parentElement;
    const nav = document.querySelector("aside nav");
    if (!container || !nav) return;

    lista.sort((a, b) => (a.ordem ?? 50) - (b.ordem ?? 50));
    // grupo no menu lateral
    const grupos = {};
    lista.forEach((m) => {
      const sec = document.createElement("section");
      sec.id = "aba-" + m.id;
      sec.className = "aba-conteudo hidden space-y-6";
      sec.innerHTML = `<div class="flex items-center justify-between flex-wrap gap-3">
          <h2 class="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight"><i class="fa-solid ${m.icone} text-yellow-500 mr-2"></i>${esc(m.titulo)}</h2>
          ${m.subtitulo ? `<p class="text-sm text-slate-500 w-full -mt-2">${esc(m.subtitulo)}</p>` : ""}
        </div><div id="mod-${m.id}" class="space-y-6"></div>`;
      container.appendChild(sec);
      (grupos[m.grupo] = grupos[m.grupo] || []).push(m);
    });
    const frag = document.createElement("div");
    frag.innerHTML = Object.entries(grupos).map(([g, ms]) => `
      <div class="border-t border-slate-200 dark:border-slate-800 my-2 pt-2"></div>
      <div class="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4 mb-2">${esc(g)}</div>
      ${ms.map((m) => `<button onclick="mudarAba('aba-${m.id}')" id="btn-aba-${m.id}" class="nav-btn w-full flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition text-left"><i class="fa-solid ${m.icone} w-5"></i> ${esc(m.titulo)}</button>`).join("")}`).join("")
      + `<button onclick="Modulos.comoUsar()" class="w-full mt-3 flex items-center gap-3 px-4 py-2 text-xs text-slate-500 hover:text-yellow-400 font-bold"><i class="fa-solid fa-circle-question w-5"></i> Como usar o plano</button>`;
    // Plano de estudo logo depois de "Banco Roteiro"
    let ref = nav.querySelector("#btn-aba-roteiro");
    [...frag.childNodes].forEach((n) => { nav.insertBefore(n, ref ? ref.nextSibling : null); ref = n; });

    // mudarAba (navegacao.js) chama isto sempre que uma aba abre
    Modulos.aoMudarAba = (id) => { if (Modulos.abaNaJanela() === id) Modulos.fecharJanela(); if (lista.some((m) => "aba-" + m.id === id)) Modulos.renderizar(id); };
  }

  // ---------- Como usar ----------
  Modulos.comoUsar = function () {
    const itens = lista.map((m) => `<div class="p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
        <div class="font-black text-white"><i class="fa-solid ${m.icone} text-yellow-500 mr-2"></i>${esc(m.titulo)}</div>
        <p class="text-sm text-slate-400 mt-1">${esc(m.ajuda || "")}</p></div>`).join("");
    const fundo = document.createElement("div");
    fundo.id = "mod-editor";
    fundo.className = "fixed inset-0 z-[300] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div class="p-5 border-b border-slate-800 flex justify-between"><h3 class="text-lg font-black text-white">Como usar o plano de estudo</h3>
        <button onclick="Modulos.fecharEditor()" class="text-slate-400 text-xl"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="p-5 overflow-y-auto grid md:grid-cols-2 gap-3">
          <div class="md:col-span-2 text-sm text-slate-300">Ordem sugerida: preencha <b>A Prova</b> (disciplinas e pesos) → monte seu dia em <b>Estudar agora</b> → cadastre <b>Resumos</b>, <b>Flashcards</b>, <b>Mapas</b> e <b>Questões</b> conforme estuda → acompanhe em <b>Evolução</b>.</div>
          ${itens}</div></div>`;
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fundo.remove(); });
    document.body.appendChild(fundo);
  };

  window.addEventListener("load", () => setTimeout(montar, 0));
})();
