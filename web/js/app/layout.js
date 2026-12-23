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

  // v2.74: vidro e fundo ajustáveis. Cada estilo traz seus números iniciais (opacidade %, desfoque px, brilho da borda %).
  const ESTILOS_VIDRO = [
    ["nenhum", "Sem vidro", null],
    ["barras", "Só nas barras", { opacidade: 25, desfoque: 22, borda: 12 }],
    ["fosco", "Fosco", { opacidade: 6, desfoque: 26, borda: 14 }],
    ["liquido", "Líquido", { opacidade: 6, desfoque: 28, borda: 24, sombra: 60, saturacao: 180 }],
    ["colorido", "Colorido", { opacidade: 32, desfoque: 22, borda: 28 }],
  ];
  // v2.77: mais fundos; "personalizado" usa as 4 cores escolhidas (CORES_FUNDO)
  const FUNDOS = [["petrobras", "Petrobras"], ["oceano", "Oceano"], ["por-do-sol", "Pôr do sol"], ["aurora", "Aurora"],
    ["neon", "Neon"], ["floresta", "Floresta"], ["lavanda", "Lavanda"], ["fogo", "Fogo"], ["noite", "Noite"], ["menta", "Menta"],
    ["prisma", "Prisma"], ["grafite", "Grafite"], ["personalizado", "Minhas cores"], ["liso", "Liso (sem manchas)"]];
  const MOVIMENTOS = [["flutuar", "Flutuar"], ["girar", "Girar"], ["pulsar", "Pulsar"], ["ondas", "Ondas"]];
  const CORES_FUNDO = ["cor1", "cor2", "cor3", "cor4"];
  const ANIMACOES = [["parada", "Parada"], ["lenta", "Lenta"], ["normal", "Normal"], ["rapida", "Rápida"]];
  const VELOCIDADES = { lenta: 2, normal: 1, rapida: 0.45 };   // multiplica a duração da animação
  const SLIDERS = [["opacidade", "Opacidade do vidro", 0, 60, "%"], ["desfoque", "Desfoque", 0, 40, " px"],
    ["borda", "Brilho da borda", 0, 60, "%"], ["saturacao", "Cores através do vidro", 100, 250, "%"], ["sombra", "Sombra (cartões flutuando)", 0, 100, "%"],
    ["forca", "Força das cores do fundo", 0, 100, "%"], ["escala", "Tamanho das manchas", 50, 160, "%"]];
  const VIDRO_PADRAO = { vidro: "liquido", opacidade: 6, desfoque: 28, borda: 24, saturacao: 180, sombra: 60, fundo: "petrobras", forca: 100, escala: 100,
    animacao: "normal", movimento: "flutuar", cor1: "#008542", cor2: "#1a92a9", cor3: "#fdc82f", cor4: "#7c3aed" };
  // valores vêm do banco: só aceita o que existe e números dentro da faixa
  function normalizarVidro(a) {
    a = a || {};
    const dentro = (lista, x, pad) => (lista.some(([k]) => k === x) ? x : pad);
    const num = (k) => { const [, , min, max] = SLIDERS.find(([n]) => n === k); const x = Number(a[k]); return Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : VIDRO_PADRAO[k]; };
    const cor = (k) => (/^#[0-9a-f]{6}$/i.test(a[k]) ? a[k].toLowerCase() : VIDRO_PADRAO[k]);
    return { vidro: dentro(ESTILOS_VIDRO, a.vidro, VIDRO_PADRAO.vidro), fundo: dentro(FUNDOS, a.fundo, VIDRO_PADRAO.fundo),
      animacao: dentro(ANIMACOES, a.animacao, VIDRO_PADRAO.animacao), movimento: dentro(MOVIMENTOS, a.movimento, VIDRO_PADRAO.movimento),
      ...Object.fromEntries(SLIDERS.map(([k]) => [k, num(k)])), ...Object.fromEntries(CORES_FUNDO.map((k) => [k, cor(k)])) };
  }

  // Troca as variáveis --ac-*/--am-* e o --zoom; guarda uma cópia no localStorage para o <head> aplicar antes de desenhar
  function aplicarAparencia(ap) {
    const p = PALETAS[ap.cor] || PALETAS.amarelo, vars = {};
    const ac = p.ac.split("|"), am = (p.am || p.ac).split("|");
    TONS.forEach((t, i) => { vars[`--ac-${t}`] = ac[i]; vars[`--am-${t}`] = am[i]; });
    vars["--zoom"] = TAMANHOS.some(([k]) => k === ap.tamanho) ? ap.tamanho : "1";
    // v2.74: vidro e fundo (estilo.css, layout novo / tema escuro)
    const v = normalizarVidro(ap);
    Object.assign(vars, { "--vidro-opac": v.opacidade / 100, "--vidro-blur": v.desfoque + "px", "--vidro-borda": v.borda / 100,
      "--vidro-sat": v.saturacao + "%", "--vidro-sombra": v.sombra / 100, "--fundo-escala": v.escala / 100,
      "--fundo-forca": v.forca / 100, "--fundo-vel": VELOCIDADES[v.animacao] || 1,
      "data-vidro": v.vidro, "data-fundo": v.fundo, "data-anim": v.animacao, "data-mov": v.movimento });
    // minhas cores: vão como --f1..--f4 (r g b); nos outros fundos sai o estilo inline para valer o do CSS
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ");
    CORES_FUNDO.forEach((k, i) => { if (v.fundo === "personalizado") vars[`--f${i + 1}`] = rgb(v[k]); else document.documentElement.style.removeProperty(`--f${i + 1}`); });
    Object.entries(vars).forEach(([k, v]) => k.startsWith("data-") ? document.documentElement.setAttribute(k, v) : document.documentElement.style.setProperty(k, v));
    try { localStorage.setItem("layoutAparencia", JSON.stringify(vars)); } catch (e) {}
  }

  let cfg = {};
  let origCards = [], origNav = [], favHeader = null, favSep = null, botaoPainel = null;
  const esc = window.esc;

  function normalizar(c) {
    c = c && typeof c === "object" ? c : {};
    return {
      cards: { ordem: c.cards?.ordem || [], ocultos: c.cards?.ocultos || [] },
      menu: { ocultos: c.menu?.ocultos || [], fixos: c.menu?.fixos || [] },
      inicial: c.inicial || "aba-dashboard",
      aparencia: { cor: c.aparencia?.cor || "amarelo", tamanho: String(c.aparencia?.tamanho || "1"), ...normalizarVidro(c.aparencia) },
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
    if (botaoPainel) sec.appendChild(botaoPainel);   // sempre depois dos cartões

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

  // Menu do botão direito (menu_direito.js): sem acao só informa; com acao ("fixos", "ocultos" ou "inicial") muda e grava.
  function telaDoMenu(aba, acao) {
    const id = "btn-" + aba, c = normalizar(cfg);
    if (acao === "inicial") c.inicial = aba;
    else if (acao) c.menu[acao] = c.menu[acao].includes(id) ? c.menu[acao].filter((x) => x !== id) : [...c.menu[acao], id];
    if (acao) salvar(c);
    return { fixa: c.menu.fixos.includes(id), oculta: c.menu.ocultos.includes(id), inicial: c.inicial === aba };
  }

  // ---------- janela "Personalizar layout" ----------
  function abrir() {
    fechar();
    const c = normalizar(cfg);
    const sel = { ...c.aparencia };
    const opcoesInicio = botoesMenu().filter((b) => /mudarAba\('aba-/.test(b.getAttribute("onclick") || ""));
    const fundo = document.createElement("div");
    fundo.id = "lay-janela";
    // layout novo: fundo da janela claro e sem desfoque, para ver o vidro mudando atrás enquanto ajusta
    fundo.className = `fixed inset-0 z-[300] ${NOVO ? "bg-slate-950/30" : "bg-slate-950/80 backdrop-blur"} flex items-center justify-center p-4`;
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
        ${NOVO ? `
        <div id="lay-vidro" class="space-y-4 p-4 rounded-2xl bg-slate-800/40 border border-slate-700">
          <div class="flex justify-between items-center">
            <div><div class="font-black text-white">Vidro e fundo</div>
              <div class="text-[11px] text-slate-500">Muda na hora, no tema escuro e no claro.</div></div>
            <button data-acao="vidro-padrao" class="text-xs font-bold text-slate-400 hover:text-yellow-400">Voltar ao padrão</button>
          </div>
          ${[["vidro", "Estilo do vidro", ESTILOS_VIDRO], ["fundo", "Plano de fundo", FUNDOS], ["movimento", "Movimento do fundo", MOVIMENTOS], ["animacao", "Velocidade do fundo", ANIMACOES]].map(([campo, titulo, lista]) => `
          <div>
            <div class="text-xs font-bold text-slate-500 mb-2">${titulo}</div>
            <div class="flex flex-wrap gap-2">${lista.map(([k, n]) => `
              <button data-campo="${campo}" data-valor="${k}" aria-pressed="${sel[campo] === k}"
                class="px-3 py-2 rounded-xl border font-bold text-sm ${sel[campo] === k ? "border-yellow-500 text-yellow-400" : "border-slate-700 text-slate-300"}">${n}</button>`).join("")}
            </div>
          </div>`).join("")}
          <div id="lay-cores" class="${sel.fundo === "personalizado" ? "" : "hidden"} flex flex-wrap items-center gap-3">
            <span class="text-xs font-bold text-slate-500">Minhas cores:</span>${CORES_FUNDO.map((k, i) => `
            <label class="flex items-center gap-1 text-xs text-slate-400">${i + 1}<input type="color" data-cor-fundo="${k}" value="${sel[k]}" class="w-9 h-9 rounded-lg bg-transparent cursor-pointer"></label>`).join("")}
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">${SLIDERS.map(([k, n, min, max, un]) => `
            <label class="block">
              <span class="flex justify-between text-xs font-bold text-slate-500"><span>${n}</span><span data-mostra="${k}">${sel[k]}${un}</span></span>
              <input type="range" data-slider="${k}" min="${min}" max="${max}" value="${sel[k]}" class="w-full mt-1 accent-yellow-500">
            </label>`).join("")}
          </div>
        </div>` : ""}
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

    // marca o botão escolhido de cada grupo e põe os números nos controles deslizantes
    const mostrarVidro = () => {
      fundo.querySelectorAll("[data-campo]").forEach((b) => {
        const ativo = sel[b.dataset.campo] === b.dataset.valor;
        b.setAttribute("aria-pressed", ativo);
        b.classList.toggle("border-yellow-500", ativo); b.classList.toggle("text-yellow-400", ativo);
        b.classList.toggle("border-slate-700", !ativo); b.classList.toggle("text-slate-300", !ativo);
      });
      SLIDERS.forEach(([k, , , , un]) => {
        const r = fundo.querySelector(`[data-slider="${k}"]`);
        if (r) { r.value = sel[k]; fundo.querySelector(`[data-mostra="${k}"]`).textContent = sel[k] + un; }
      });
      fundo.querySelector("#lay-cores")?.classList.toggle("hidden", sel.fundo !== "personalizado");
      CORES_FUNDO.forEach((k) => { const c = fundo.querySelector(`[data-cor-fundo="${k}"]`); if (c) c.value = sel[k]; });
    };
    fundo.addEventListener("input", (e) => {
      const k = e.target.dataset.slider, kc = e.target.dataset.corFundo;
      if (!k && !kc) return;
      if (kc) sel[kc] = e.target.value; else sel[k] = Number(e.target.value);
      mostrarVidro();
      aplicarAparencia(sel);
    });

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
      // v2.74 vidro e fundo: pré-visualiza na hora; trocar o estilo traz os números daquele estilo
      if (alvo.dataset.campo || alvo.dataset.acao === "vidro-padrao") {
        if (alvo.dataset.acao === "vidro-padrao") Object.assign(sel, VIDRO_PADRAO);
        else {
          sel[alvo.dataset.campo] = alvo.dataset.valor;
          const inicial = alvo.dataset.campo === "vidro" && ESTILOS_VIDRO.find(([k]) => k === alvo.dataset.valor)[2];
          if (inicial) Object.assign(sel, inicial);
        }
        mostrarVidro();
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
  const GRUPOS_CLASSICO = [
    [null, ["btn-aba-dashboard"]],
    ["Estudar", ["btn-aba-estudar", "btn-aba-trilha", "btn-aba-aulas", "btn-aba-treino", "btn-aba-flashcards", "btn-aba-prioridades", "btn-aba-resumos", "btn-aba-mapas", "btn-aba-cronometro", COMO_USAR]],
    ["Planejar e acompanhar", ["btn-aba-cronograma", "btn-aba-roteiro", "btn-aba-prova", "btn-aba-simulados", "btn-aba-erros", "btn-aba-evolucao", "btn-aba-diaprova"]],
    ["Motivação", ["btn-aba-motivacao", "btn-aba-sobre", "btn-aba-perfil", "btn-aba-economia", "btn-aba-mercado"]],
    ["Configurar", ["btn-aba-ajustes"]],   // v2.9: Central de Ajustes
  ];
  // v2.71 layout novo (html.novo): 4 grupos, o de jogo recolhido, e nomes mais simples
  const NOVO = document.documentElement.classList.contains("novo");
  const GRUPOS_NOVO = [
    [null, ["btn-aba-dashboard", "btn-aba-estudar", "btn-aba-trilha", "btn-aba-aulas"]],
    ["Estudar", ["btn-aba-treino", "btn-aba-flashcards", "btn-aba-prioridades", "btn-aba-resumos", "btn-aba-mapas", "btn-aba-cronometro"]],
    ["Prova", ["btn-aba-cronograma", "btn-aba-roteiro", "btn-aba-prova", "btn-aba-simulados", "btn-aba-erros", "btn-aba-evolucao", "btn-aba-diaprova", "btn-aba-sobre"]],
    ["Jogo", ["btn-aba-motivacao", "btn-aba-perfil", "btn-aba-economia", "btn-aba-mercado"]],
    ["Configurar", ["btn-aba-ajustes", COMO_USAR]],
  ];
  const NOMES_NOVO = { "btn-aba-treino": "Questões", "btn-aba-cronometro": "Foco (cronômetro)", "btn-aba-roteiro": "Roteiro de aulas",
    "btn-aba-erros": "Caderno de erros", "btn-aba-perfil": "Perfil", "btn-aba-economia": "Banco de moedas", "btn-aba-mercado": "Loja" };
  function renomear(b, nome) {
    const t = [...b.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
    if (t) t.textContent = " " + nome;
  }
  function reagruparMenu(nav) {
    const GRUPOS = NOVO ? GRUPOS_NOVO : GRUPOS_CLASSICO;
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
        if (NOVO && titulo === "Jogo") {   // título vira botão de abrir/fechar o grupo; lembra a escolha
          t.className += " cursor-pointer hover:text-yellow-400";
          t.setAttribute("role", "button"); t.tabIndex = 0;
          const abrir = (sim) => {
            nav.classList.toggle("jogo-aberto", sim);
            t.innerHTML = `${titulo} <i class="fa-solid fa-chevron-${sim ? "up" : "down"} ml-1"></i>`;
            t.setAttribute("aria-expanded", sim);
            try { localStorage.setItem("menuJogoAberto", sim ? "1" : ""); } catch (e) {}
          };
          t.onclick = () => abrir(!nav.classList.contains("jogo-aberto"));
          t.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t.onclick(); } };
          abrir(localStorage.getItem("menuJogoAberto") === "1");
        }
      }
      ids.forEach((id) => {
        const b = botoes.find((x) => chave(x) === id);
        if (!b) return;
        nav.appendChild(b); usados.add(b);
        if (NOVO && titulo === "Jogo") b.classList.add("grupo-jogo");
        if (NOVO && NOMES_NOVO[id]) renomear(b, NOMES_NOVO[id]);
      });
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

    // v2.71: chave entre o layout novo e o clássico (recarrega a tela: as cores são montadas no <head>)
    const troca = document.createElement("button");
    troca.className = btn.className.replace("mb-6", "-mt-4 mb-6");
    troca.innerHTML = NOVO ? '<i class="fa-solid fa-clock-rotate-left w-5"></i> Voltar ao layout antigo' : '<i class="fa-solid fa-wand-magic-sparkles w-5"></i> Usar o layout novo';
    troca.onclick = () => { try { localStorage.setItem("layoutNovo", NOVO ? "0" : "1"); } catch (e) {} location.reload(); };
    btn.after(troca);
    if (NOVO) {
      botaoPainel = document.createElement("button");
      botaoPainel.className = "w-full py-3 rounded-2xl border border-slate-700 text-sm font-bold text-slate-400 hover:text-white hover:border-slate-500";
      const rotular = () => { botaoPainel.textContent = document.documentElement.classList.contains("painel-completo") ? "Mostrar menos" : "Mostrar o painel completo"; };
      botaoPainel.onclick = () => {
        const sim = document.documentElement.classList.toggle("painel-completo");
        try { localStorage.setItem("painelCompleto", sim ? "1" : ""); } catch (e) {}
        rotular();
      };
      rotular();
    }

    // v2.59: menu lateral encolhível (só ícones); lembra a escolha
    const recolher = document.createElement("button");
    recolher.id = "btn-recolher";
    recolher.className = "absolute top-[3.1rem] right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-yellow-400";
    const marcarRecolhido = (sim) => {
      document.body.classList.toggle("menu-recolhido", sim);
      recolher.innerHTML = `<i class="fa-solid fa-angles-${sim ? "right" : "left"}"></i>`;
      recolher.title = recolher.ariaLabel = sim ? "Abrir menu" : "Recolher menu";
      // recolhido, o nome some: vira dica ao passar o mouse
      document.querySelectorAll("aside button:not(#btn-recolher)").forEach((b) => { if (sim) { b.title = b.textContent.trim(); b.ariaLabel = b.title; } else { b.removeAttribute("title"); b.removeAttribute("aria-label"); } });
      try { localStorage.setItem("menuRecolhido", sim ? "1" : ""); } catch (e) {}
    };
    recolher.onclick = () => marcarRecolhido(!document.body.classList.contains("menu-recolhido"));
    const topo = document.querySelector("aside > div > div");
    topo.classList.add("relative");
    topo.appendChild(recolher);

    try {
      cfg = normalizar(await programa.lerConfig(CHAVE, null));
      window.Layout.tela = telaDoMenu;   // só depois de ler: gravar antes apagaria o layout salvo
    }
    catch (e) { console.warn("layout:", e); cfg = normalizar(null); }
    aplicar();
    marcarRecolhido(localStorage.getItem("menuRecolhido") === "1"); // depois do aplicar: os botões do menu já estão no lugar
    // tela inicial: só troca se ninguém já abriu outra aba (ex.: sessão retomada no cronômetro)
    const visivel = document.querySelector(".aba-conteudo:not(.hidden)");
    if (cfg.inicial !== "aba-dashboard" && document.getElementById(cfg.inicial) && visivel?.id === "aba-dashboard") mudarAba(cfg.inicial);
  }

  window.Layout = { abrir, aplicar, MODOS };
  // depois do Modulos.montar() (nucleo.js), que cria os botões do Plano de Estudo
  window.addEventListener("load", () => setTimeout(iniciar, 50));
})();
