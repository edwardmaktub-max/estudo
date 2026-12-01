/*
 * Layout personalizável (v2.1): ordem e visibilidade dos cartões da Visão Geral,
 * itens do menu (esconder / fixar em "Favoritos"), tela inicial e modos prontos.
 * Fica em estudo_config, chave "layout" (salvarConfig / lerConfig). Só mexe na TELA, nunca nos dados.
 * Cartões = filhos de #aba-dashboard com data-card="..." (index.html).
 */
(function () {
  "use strict";
  const CHAVE = "layout";
  const ROTULOS = {
    "jornal": "Jornal Operante e facções", "missao-ia": "Missão prioritária da IA", "financeiro": "Resumo financeiro",
    "jornada": "Jornada de hoje", "vigia": "Sistema Vigia", "missoes": "Missões diárias",
    "sugestao": "Sugestão tática (priorização)", "meta": "Meta diária e check-in", "estatisticas": "Estatísticas gerais",
    "foco-liquido": "Índice de foco líquido", "heatmap": "Heatmap e matriz de domínio", "disciplinas": "Avanço por disciplina",
  };
  const JOGO_CARDS = ["jornal", "missao-ia", "financeiro", "vigia", "missoes"];
  const JOGO_MENU = ["btn-aba-perfil", "btn-aba-economia", "btn-aba-mercado"];
  const MODOS = {
    completo: { titulo: "Completo", desc: "Tudo visível, na ordem original.", cfg: () => ({}) },
    foco: {
      titulo: "Foco nos estudos", desc: "Esconde a parte de jogo (jornal, missões, banco, loja, RPG).",
      cfg: () => ({ cards: { ordem: [], ocultos: JOGO_CARDS }, menu: { ocultos: JOGO_MENU, fixos: [] }, inicial: "aba-estudar" }),
    },
    minimo: {
      titulo: "Mínimo", desc: "Só o essencial: jornada, meta, sugestão e avanço. Abre em \"Estudar agora\".",
      cfg: () => ({
        cards: { ordem: ["jornada", "meta", "sugestao", "disciplinas"], ocultos: Object.keys(ROTULOS).filter((k) => !["jornada", "meta", "sugestao", "disciplinas"].includes(k)) },
        menu: { ocultos: JOGO_MENU.concat(["btn-aba-mapas", "btn-aba-resumos"]), fixos: ["btn-aba-estudar", "btn-aba-treino"] },
        inicial: "aba-estudar",
      }),
    },
  };

  // Paletas do Tailwind em "R G B", tons 50..950 (a 1ª é o padrão; igual ao estilo.css)
  const TONS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  const PALETAS = {
    amarelo: { nome: "Amarelo (original)", ac: "254 252 232|254 249 195|254 240 138|253 224 71|250 204 21|234 179 8|202 138 4|161 98 7|133 77 14|113 63 18|66 32 6",
               am: "255 251 235|254 243 199|253 230 138|252 211 77|251 191 36|245 158 11|217 119 6|180 83 9|146 64 14|120 53 15|69 26 3" },
    laranja: { nome: "Laranja", ac: "255 247 237|255 237 213|254 215 170|253 186 116|251 146 60|249 115 22|234 88 12|194 65 12|154 52 18|124 45 18|67 20 7" },
    verde:   { nome: "Verde", ac: "236 253 245|209 250 229|167 243 208|110 231 183|52 211 153|16 185 129|5 150 105|4 120 87|6 95 70|6 78 59|2 44 34" },
    azul:    { nome: "Azul", ac: "240 249 255|224 242 254|186 230 253|125 211 252|56 189 248|14 165 233|2 132 199|3 105 161|7 89 133|12 74 110|8 47 73" },
    roxo:    { nome: "Roxo", ac: "245 243 255|237 233 254|221 214 254|196 181 253|167 139 250|139 92 246|124 58 237|109 40 217|91 33 182|76 29 149|46 16 101" },
    rosa:    { nome: "Rosa", ac: "255 241 242|255 228 230|254 205 211|253 164 175|251 113 133|244 63 94|225 29 72|190 18 60|159 18 57|136 19 55|76 5 25" },
  };
  // lista (não objeto): a chave "1" iria para a frente da "0.9"
  const TAMANHOS = [["0.9", "Pequeno"], ["1", "Normal"], ["1.1", "Grande"], ["1.25", "Maior"]];

  // Troca as variáveis --ac-*/--am-* e o --zoom; guarda uma cópia no localStorage para o <head> aplicar antes de desenhar
  function aplicarAparencia(ap) {
    const p = PALETAS[ap.cor] || PALETAS.amarelo, vars = {};
    const ac = p.ac.split("|"), am = (p.am || p.ac).split("|");
    TONS.forEach((t, i) => { vars[`--ac-${t}`] = ac[i]; vars[`--am-${t}`] = am[i]; });
    vars["--zoom"] = TAMANHOS.some(([k]) => k === ap.tamanho) ? ap.tamanho : "1";
    Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    try { localStorage.setItem("layoutAparencia", JSON.stringify(vars)); } catch (e) {}
  }

  let cfg = {};
  let origCards = [], origNav = [], favHeader = null, favSep = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function normalizar(c) {
    c = c && typeof c === "object" ? c : {};
    return {
      cards: { ordem: c.cards?.ordem || [], ocultos: c.cards?.ocultos || [] },
      menu: { ocultos: c.menu?.ocultos || [], fixos: c.menu?.fixos || [] },
      inicial: c.inicial || "aba-dashboard",
      aparencia: { cor: c.aparencia?.cor || "amarelo", tamanho: String(c.aparencia?.tamanho || "1") },
    };
  }

  const botoesMenu = () => origNav.filter((n) => n.tagName === "BUTTON" && n.id);
  const rotuloBotao = (b) => b.textContent.trim();

  // ordem final = a salva (só chaves que existem) + as que faltam, na ordem original
  function ordemCards(c) {
    const todas = origCards.map((e) => e.dataset.card);
    return c.cards.ordem.filter((k) => todas.includes(k)).concat(todas.filter((k) => !c.cards.ordem.includes(k)));
  }

  function aplicar() {
    const c = normalizar(cfg);
    aplicarAparencia(c.aparencia);
    const sec = document.getElementById("aba-dashboard");
    ordemCards(c).forEach((k) => {
      const el = origCards.find((e) => e.dataset.card === k);
      el.classList.toggle("lay-oculto", c.cards.ocultos.includes(k));
      sec.appendChild(el);
    });

    const nav = document.querySelector("aside nav");
    const fixos = c.menu.fixos.map((id) => origNav.find((n) => n.id === id)).filter(Boolean);
    favHeader.classList.toggle("lay-oculto", !fixos.length);
    favSep.classList.toggle("lay-oculto", !fixos.length);
    [favHeader, ...fixos, favSep, ...origNav.filter((n) => !fixos.includes(n))].forEach((n) => nav.appendChild(n));
    botoesMenu().forEach((b) => b.classList.toggle("lay-oculto", c.menu.ocultos.includes(b.id)));
    // títulos de grupo ("Plano de Estudo", "Game & Tools") somem se o grupo ficou vazio
    origNav.forEach((n, i) => {
      if (n.tagName !== "DIV" || !n.textContent.trim()) return;
      let vazio = true;
      for (let j = i + 1; j < origNav.length && !(origNav[j].tagName === "DIV" && !origNav[j].textContent.trim()); j++) {
        const b = origNav[j];
        if (b.tagName === "BUTTON" && b.id && !b.classList.contains("lay-oculto") && !fixos.includes(b)) vazio = false;
      }
      n.classList.toggle("lay-oculto", vazio);
      if (origNav[i - 1] && !origNav[i - 1].textContent.trim()) origNav[i - 1].classList.toggle("lay-oculto", vazio);
    });
  }

  async function salvar(novo) {
    cfg = normalizar(novo);
    aplicar();
    try { await programa.salvarConfig(CHAVE, cfg); }
    catch (e) { window.avisarFalhaGravacao("layout personalizado", e); }
  }

  // ---------- janela "Personalizar layout" ----------
  function abrir() {
    fechar();
    const c = normalizar(cfg);
    const sel = { ...c.aparencia };
    const opcoesInicio = botoesMenu().filter((b) => /mudarAba\('aba-/.test(b.getAttribute("onclick") || ""));
    const fundo = document.createElement("div");
    fundo.id = "lay-janela";
    fundo.className = "fixed inset-0 z-[300] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `
      <div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6 text-slate-200">
        <div class="flex justify-between items-center">
          <h3 class="text-xl font-black text-white"><i class="fa-solid fa-table-cells-large text-yellow-500 mr-2"></i>Personalizar layout</h3>
          <button data-acao="fechar" class="text-slate-400 hover:text-white text-xl" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div>
          <div class="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Modos prontos</div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">${Object.entries(MODOS).map(([k, m]) => `
            <button data-modo="${k}" class="text-left p-4 rounded-2xl bg-slate-800/60 border border-slate-700 hover:border-yellow-500 transition">
              <div class="font-black text-white">${esc(m.titulo)}</div><div class="text-xs text-slate-400 mt-1">${esc(m.desc)}</div></button>`).join("")}
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div class="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Cor de destaque</div>
            <div class="flex flex-wrap gap-2">${Object.entries(PALETAS).map(([k, p]) => `
              <button data-cor="${k}" title="${esc(p.nome)}" aria-label="${esc(p.nome)}" aria-pressed="${sel.cor === k}"
                class="w-10 h-10 rounded-full border-4 ${sel.cor === k ? "border-white" : "border-transparent"}"
                style="background: rgb(${p.ac.split("|")[5]})"></button>`).join("")}
            </div>
          </div>
          <div>
            <div class="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Tamanho da letra e da tela</div>
            <div class="flex flex-wrap gap-2">${TAMANHOS.map(([k, n]) => `
              <button data-tamanho="${k}" aria-pressed="${sel.tamanho === k}"
                class="px-3 py-2 rounded-xl border font-bold text-sm ${sel.tamanho === k ? "border-yellow-500 text-yellow-400" : "border-slate-700 text-slate-300"}">${n}</button>`).join("")}
            </div>
          </div>
        </div>
        <label class="block">
          <span class="text-xs font-bold uppercase tracking-widest text-slate-500">Tela ao abrir o programa</span>
          <select id="lay-inicial" class="mt-2 w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white">
            ${opcoesInicio.map((b) => `<option value="${b.id.slice(4)}" ${c.inicial === b.id.slice(4) ? "selected" : ""}>${esc(rotuloBotao(b))}</option>`).join("")}
          </select>
        </label>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div class="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Cartões da Visão Geral</div>
            <p class="text-[11px] text-slate-500 mb-2">Arraste ou use ↑ ↓ para mudar a ordem. Desmarque para esconder.</p>
            <ul id="lay-cards" class="space-y-1">${ordemCards(c).map((k) => `
              <li draggable="true" data-card="${k}" class="flex items-center gap-2 p-2 rounded-xl bg-slate-800/60 border border-slate-700 cursor-grab">
                <i class="fa-solid fa-grip-vertical text-slate-500"></i>
                <input type="checkbox" ${c.cards.ocultos.includes(k) ? "" : "checked"} aria-label="Mostrar ${esc(ROTULOS[k] || k)}">
                <span class="flex-1 text-sm">${esc(ROTULOS[k] || k)}</span>
                <button data-mover="-1" class="px-2 text-slate-400 hover:text-yellow-400" aria-label="Subir">↑</button>
                <button data-mover="1" class="px-2 text-slate-400 hover:text-yellow-400" aria-label="Descer">↓</button>
              </li>`).join("")}
            </ul>
          </div>
          <div>
            <div class="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Menu lateral</div>
            <p class="text-[11px] text-slate-500 mb-2">Desmarque para esconder. ★ fixa no topo, em "Favoritos".</p>
            <ul id="lay-menu" class="space-y-1">${botoesMenu().map((b) => `
              <li data-id="${b.id}" class="flex items-center gap-2 p-2 rounded-xl bg-slate-800/60 border border-slate-700">
                <input type="checkbox" ${c.menu.ocultos.includes(b.id) ? "" : "checked"} ${b.id === "btn-aba-dashboard" ? "disabled" : ""} aria-label="Mostrar ${esc(rotuloBotao(b))}">
                <span class="flex-1 text-sm">${esc(rotuloBotao(b))}</span>
                <button data-fixar class="px-2 ${c.menu.fixos.includes(b.id) ? "text-yellow-400" : "text-slate-600"} hover:text-yellow-400" aria-label="Fixar nos favoritos">★</button>
              </li>`).join("")}
            </ul>
          </div>
        </div>
        <div class="flex justify-end gap-3">
          <button data-acao="fechar" class="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold">Cancelar</button>
          <button data-acao="salvar" class="px-5 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black">Salvar</button>
        </div>
      </div>`;
    document.body.appendChild(fundo);

    const lista = fundo.querySelector("#lay-cards");
    let arrastando = null;
    lista.addEventListener("dragstart", (e) => { arrastando = e.target.closest("li"); e.dataTransfer.effectAllowed = "move"; });
    lista.addEventListener("dragover", (e) => {
      e.preventDefault();
      const li = e.target.closest("li");
      if (!li || li === arrastando) return;
      const r = li.getBoundingClientRect();
      lista.insertBefore(arrastando, e.clientY < r.top + r.height / 2 ? li : li.nextSibling);
    });
    fundo.addEventListener("click", (e) => {
      if (e.target === fundo) return fechar();
      const alvo = e.target.closest("button");
      if (!alvo) return;
      if (alvo.dataset.acao === "fechar") return fechar();
      if (alvo.dataset.modo) { fechar(); return salvar({ ...MODOS[alvo.dataset.modo].cfg(), aparencia: sel }); }
      // pré-visualiza na hora; "Cancelar" volta ao que estava salvo
      if (alvo.dataset.cor || alvo.dataset.tamanho) {
        const campo = alvo.dataset.cor ? "cor" : "tamanho";
        sel[campo] = alvo.dataset[campo];
        alvo.parentElement.querySelectorAll("button").forEach((b) => {
          const ativo = b === alvo;
          b.setAttribute("aria-pressed", ativo);
          if (campo === "cor") { b.classList.toggle("border-white", ativo); b.classList.toggle("border-transparent", !ativo); }
          else { b.classList.toggle("border-yellow-500", ativo); b.classList.toggle("text-yellow-400", ativo);
                 b.classList.toggle("border-slate-700", !ativo); b.classList.toggle("text-slate-300", !ativo); }
        });
        return aplicarAparencia(sel);
      }
      if (alvo.dataset.mover) {
        const li = alvo.closest("li");
        if (alvo.dataset.mover === "-1" && li.previousElementSibling) lista.insertBefore(li, li.previousElementSibling);
        if (alvo.dataset.mover === "1" && li.nextElementSibling) lista.insertBefore(li.nextElementSibling, li);
        return;
      }
      if ("fixar" in alvo.dataset) { alvo.classList.toggle("text-yellow-400"); alvo.classList.toggle("text-slate-600"); return; }
      if (alvo.dataset.acao === "salvar") {
        const lis = [...lista.children], menu = [...fundo.querySelectorAll("#lay-menu li")];
        const anterior = normalizar(cfg).menu.fixos;
        const fixos = menu.filter((li) => li.querySelector("[data-fixar]").classList.contains("text-yellow-400")).map((li) => li.dataset.id);
        salvar({
          cards: { ordem: lis.map((li) => li.dataset.card), ocultos: lis.filter((li) => !li.querySelector("input").checked).map((li) => li.dataset.card) },
          // mantém a ordem dos favoritos já fixados; os novos vão para o fim
          menu: { ocultos: menu.filter((li) => !li.querySelector("input").checked).map((li) => li.dataset.id),
                  fixos: anterior.filter((id) => fixos.includes(id)).concat(fixos.filter((id) => !anterior.includes(id))) },
          inicial: fundo.querySelector("#lay-inicial").value,
          aparencia: sel,
        });
        fechar();
      }
    });
  }
  function fechar() {
    if (!document.getElementById("lay-janela")) return;
    document.getElementById("lay-janela").remove();
    aplicarAparencia(normalizar(cfg).aparencia); // desfaz a pré-visualização não salva
  }

  // ---------- menu em grupos (v2.3) ----------
  const COMO_USAR = "como-usar";
  const GRUPOS = [
    [null, ["btn-aba-dashboard"]],
    ["Estudar", ["btn-aba-estudar", "btn-aba-treino", "btn-aba-flashcards", "btn-aba-prioridades", "btn-aba-resumos", "btn-aba-mapas", "btn-aba-cronometro", COMO_USAR]],
    ["Planejar e acompanhar", ["btn-aba-cronograma", "btn-aba-roteiro", "btn-aba-prova", "btn-aba-simulados", "btn-aba-erros", "btn-aba-evolucao", "btn-aba-diaprova"]],
    ["Motivação", ["btn-aba-motivacao", "btn-aba-sobre", "btn-aba-perfil", "btn-aba-economia", "btn-aba-mercado"]],
    ["Configurar", ["btn-aba-ajustes"]],   // v2.9: Central de Ajustes
  ];
  function reagruparMenu(nav) {
    const botoes = [...nav.querySelectorAll(":scope > button")];
    const chave = (b) => b.id || (/comoUsar/.test(b.getAttribute("onclick") || "") ? COMO_USAR : "");
    nav.querySelectorAll(":scope > div").forEach((d) => d.remove()); // títulos e divisórias antigos
    const usados = new Set();
    GRUPOS.forEach(([titulo, ids], gi) => {
      if (titulo) {
        const sep = document.createElement("div");
        sep.className = "border-t border-slate-200 dark:border-slate-800 my-2 pt-2";
        const t = document.createElement("div");
        t.className = "text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4 mb-2";
        t.textContent = titulo;
        nav.append(sep, t);
      }
      ids.forEach((id) => { const b = botoes.find((x) => chave(x) === id); if (b) { nav.appendChild(b); usados.add(b); } });
      // botão que ninguém listou (módulo novo) entra em "Planejar e acompanhar"
      if (gi === 2) botoes.filter((b) => !usados.has(b) && !GRUPOS.some(([, l]) => l.includes(chave(b)))).forEach((b) => { nav.appendChild(b); usados.add(b); });
    });
  }

  // ---------- busca rápida (Ctrl+K) ----------
  const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  let topicos = null;
  async function abrirBusca() {
    if (document.getElementById("lay-busca")) return;
    fechar();
    const fundo = document.createElement("div");
    fundo.id = "lay-busca";
    fundo.className = "fixed inset-0 z-[300] bg-slate-950/80 backdrop-blur flex items-start justify-center p-4 pt-[12vh]";
    fundo.innerHTML = `
      <div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-xl overflow-hidden text-slate-200" role="dialog" aria-label="Busca rápida">
        <input id="lay-busca-txt" type="text" autocomplete="off" placeholder="Ir para uma tela ou tópico… (Esc fecha)"
          class="w-full bg-transparent border-b border-slate-700 px-5 py-4 text-lg text-white outline-none" aria-label="Buscar">
        <ul id="lay-busca-res" class="max-h-[55vh] overflow-y-auto p-2" role="listbox"></ul>
      </div>`;
    document.body.appendChild(fundo);
    const txt = fundo.querySelector("#lay-busca-txt"), res = fundo.querySelector("#lay-busca-res");
    txt.focus();

    const telas = [...document.querySelectorAll("aside nav > button")].filter((b) => b.id).map((b) => ({
      tipo: "tela", rotulo: b.textContent.trim(), icone: b.querySelector("i")?.className || "fa-solid fa-window-maximize", ir: () => b.click(),
    }));
    let itens = [], ativo = 0;
    const desenhar = () => {
      const termos = semAcento(txt.value).split(/\s+/).filter(Boolean);
      const todos = telas.concat((topicos || []).map((t) => ({
        tipo: "topico", rotulo: t.assunto, sub: t.materia, icone: "fa-solid fa-book-open", t,
        ir: (acao) => window.Modulos.abrirFerramenta ? window.Modulos.abrirFerramenta(acao || "resumos", t) : mudarAba("aba-prioridades"),
      })));
      itens = todos.filter((i) => { const alvo = semAcento(i.rotulo + " " + (i.sub || "")); return termos.every((p) => alvo.includes(p)); }).slice(0, termos.length ? 40 : 20);
      ativo = Math.min(ativo, Math.max(itens.length - 1, 0));
      res.innerHTML = itens.length ? itens.map((i, n) => `
        <li data-n="${n}" role="option" aria-selected="${n === ativo}" class="flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer ${n === ativo ? "bg-slate-800" : "hover:bg-slate-800/60"}">
          <i class="${esc(i.icone)} w-5 text-yellow-500"></i>
          <div class="flex-1 min-w-0"><div class="truncate font-bold text-sm">${esc(i.rotulo)}</div>${i.sub ? `<div class="text-[11px] text-slate-500 truncate">${esc(i.sub)}</div>` : ""}</div>
          ${i.tipo === "topico" ? ["resumos:Resumo", "treino:Treino", "flashcards:Cartões", "mapas:Mapa"].map((a) => { const [k, n2] = a.split(":"); return `<button data-acao="${k}" class="text-[10px] font-black px-2 py-1 rounded-lg bg-slate-700 hover:bg-yellow-500 hover:text-slate-950">${n2}</button>`; }).join("")
            : `<span class="text-[10px] text-slate-500">tela</span>`}
        </li>`).join("") : `<li class="px-3 py-6 text-center text-slate-500 text-sm">Nada encontrado.</li>`;
      res.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    };
    const escolher = (n, acao) => { const i = itens[n]; if (!i) return; fecharBusca(); i.ir(acao); };
    txt.addEventListener("input", () => { ativo = 0; desenhar(); });
    txt.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { ativo = Math.min(ativo + 1, itens.length - 1); desenhar(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { ativo = Math.max(ativo - 1, 0); desenhar(); e.preventDefault(); }
      else if (e.key === "Enter") { escolher(ativo); e.preventDefault(); }
    });
    fundo.addEventListener("click", (e) => {
      if (e.target === fundo) return fecharBusca();
      const li = e.target.closest("li[data-n]");
      if (li) escolher(Number(li.dataset.n), e.target.closest("button")?.dataset.acao);
    });
    desenhar();
    if (!topicos) {
      try { topicos = await programa.catalogoTopicos(); } catch (e) { console.warn("busca:", e); topicos = []; }
      if (document.getElementById("lay-busca")) desenhar();
    }
  }
  function fecharBusca() { document.getElementById("lay-busca")?.remove(); }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); document.getElementById("lay-busca") ? fecharBusca() : abrirBusca(); }
    else if (e.key === "Escape" && document.getElementById("lay-busca")) fecharBusca();
  });

  async function iniciar() {
    const sec = document.getElementById("aba-dashboard"), nav = document.querySelector("aside nav");
    if (!sec || !nav) return;
    reagruparMenu(nav);
    const lupa = document.createElement("button");
    lupa.className = "mx-4 mt-6 w-[calc(100%-2rem)] flex items-center gap-3 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 hover:text-yellow-400 font-bold";
    lupa.innerHTML = '<i class="fa-solid fa-magnifying-glass w-5"></i> Buscar <span class="ml-auto text-[10px] opacity-70">Ctrl+K</span>';
    lupa.onclick = abrirBusca;
    nav.before(lupa);
    origCards = [...sec.querySelectorAll(":scope > [data-card]")];
    favHeader = document.createElement("div");
    favHeader.className = "text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4 mb-2 lay-oculto";
    favHeader.innerHTML = '<i class="fa-solid fa-star text-yellow-500 mr-1"></i> Favoritos';
    favSep = document.createElement("div");
    favSep.className = "border-t border-slate-200 dark:border-slate-800 my-2 pt-2 lay-oculto";
    origNav = [...nav.children];

    const btn = document.createElement("button");
    btn.className = "mx-4 mb-6 w-[calc(100%-2rem)] flex items-center gap-3 px-4 py-2 text-xs text-slate-500 hover:text-yellow-400 font-bold";
    btn.innerHTML = '<i class="fa-solid fa-sliders w-5"></i> Personalizar layout';
    btn.onclick = abrir;
    nav.after(btn);

    try { cfg = normalizar(await programa.lerConfig(CHAVE, null)); }
    catch (e) { console.warn("layout:", e); cfg = normalizar(null); }
    aplicar();
    // tela inicial: só troca se ninguém já abriu outra aba (ex.: sessão retomada no cronômetro)
    const visivel = document.querySelector(".aba-conteudo:not(.hidden)");
    if (cfg.inicial !== "aba-dashboard" && document.getElementById(cfg.inicial) && visivel?.id === "aba-dashboard") mudarAba(cfg.inicial);
  }

  window.Layout = { abrir, aplicar, MODOS };
  // depois do Modulos.montar() (nucleo.js), que cria os botões do Plano de Estudo
  window.addEventListener("load", () => setTimeout(iniciar, 50));
})();
