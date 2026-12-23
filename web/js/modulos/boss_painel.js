/*
 * BOSS FIGHT — PAINEL NOVO (v2.40). O cronômetro em si continua em app/cronometro.js; aqui fica só o que é novo:
 *   - "Fechar o dia" (coluna da direita): anel da meta de minutos de hoje + blocos do Plano inteligente de hoje.
 *     Um bloco fica feito sozinho quando o tempo estudado hoje naquela matéria cobre os minutos dele
 *     (flashcards: o tempo dos flashcards). Dá para marcar/desmarcar à mão. A sessão rodando já conta.
 *     O % do dia = metade tempo (meta de minutos) + metade blocos.
 *   - Próximo bloco do plano: botão ▶ que escolhe a matéria/aula aqui mesmo (ou abre a ferramenta certa).
 *   - Meta da sessão (minutos ou questões) com barra embaixo do relógio.
 *   - Notas da sessão: vão para a observação da aula na janela de finalizar.
 *   - Tela cheia minimalista: relógio + anel do dia; os botões aparecem quando você mexe o mouse.
 */
window.BossPainel = (function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = window.esc;
  const som = (id) => { try { if (typeof tocar === "function") tocar(id); } catch (_) {} };
  const toast = (t) => (typeof mostrarToast === "function" ? mostrarToast(t) : console.log(t));
  const hojeIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const hojeBr = () => hojeIso().split("-").reverse().join("/");
  const hm = (min) => { min = Math.round(min); return min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`; };

  let plano = null, forma = "", zenTimer = null, zenMouse = null;

  // ---------------- dados do dia ----------------
  async function carregar() {
    const mat = $("crono-materia")?.value, aulas = $("crono-aula-select");   // a lista de aulas só enchia ao trocar a matéria
    if (mat && aulas && aulas.options.length <= 1 && typeof popularAulasCrono === "function") popularAulasCrono(mat);
    try { plano = await programa.planoInteligente("hoje"); } catch (e) { plano = { erro: e.message }; }
    // sessão parada: a aula escolhida é a do próximo bloco do plano nesta matéria
    const pedida = window.bossAulaPedida; window.bossAulaPedida = 0;   // v2.88: aula escolhida no Roteiro/Cronograma manda
    const b = !pedida && !cronoOn && !cronoSeg && estado().blocos.find((x) => !x.ok && x.aula_id && x.materia === mat);
    if (b && aulas && [...aulas.options].some((o) => o.value == b.aula_id)) { aulas.value = String(b.aula_id); if (typeof renderBriefingBossFight === "function") renderBriefingBossFight(); }
    forma = "";
    desenhar();
  }

  const chaveMarcados = () => "BossDiaMarcados:" + hojeIso();
  const marcados = () => { try { return JSON.parse(localStorage.getItem(chaveMarcados())) || []; } catch (_) { return []; } };
  const idBloco = (b) => b.tipo + "|" + b.materia + "|" + b.titulo;

  // minutos de hoje por matéria (todas as origens) e dos flashcards, mais a sessão do Boss Fight que está rodando
  function minutosHoje() {
    const porMat = {}, hoje = hojeBr();
    let flash = 0, total = 0;
    (db.tempo || []).forEach((t) => {
      if (!String(t[0]).startsWith(hoje)) return;
      const min = Number(t[2]) / 60 || 0;
      total += min;
      if (t[5] === "flashcards") flash += min;
      porMat[t[1]] = (porMat[t[1]] || 0) + min;
    });
    const seg = cronoSeg, mat = $("crono-materia")?.value;
    if (seg > 0) { total += seg / 60; if (mat) porMat[mat] = (porMat[mat] || 0) + seg / 60; }
    return { porMat, flash, total };
  }

  function estado() {
    const m = minutosHoje(), meta = Math.max(1, Math.round(metaTaticaH * 60));
    const blocos = (plano?.dia?.blocos || []).map((b) => ({ ...b }));
    const manuais = marcados(), pool = { ...m.porMat };
    let flash = m.flash;
    for (const b of blocos) {
      if (b.tipo === "flashcards") { b.feito = Math.min(b.minutos, flash); flash -= b.feito; }
      else if (b.materia) { b.feito = Math.min(b.minutos, pool[b.materia] || 0); pool[b.materia] = (pool[b.materia] || 0) - b.feito; }
      else b.feito = 0;
      b.manual = manuais.includes(idBloco(b));
      b.ok = b.manual || b.feito >= b.minutos - 0.5;
    }
    const nOk = blocos.filter((b) => b.ok).length;
    const pMeta = Math.min(1, m.total / meta), pBlocos = blocos.length ? nOk / blocos.length : pMeta;
    return { m, meta, blocos, nOk, pMeta, pct: Math.round(100 * (pMeta + pBlocos) / 2), revFeitas: plano?.revisoes_feitas_hoje || 0 };
  }

  function anel(p, tam, traco, cor) {
    const r = (tam - traco) / 2, L = 2 * Math.PI * r;
    return `<svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}" class="-rotate-90" aria-hidden="true">
      <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="#1e293b" stroke-width="${traco}"/>
      <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round"
        stroke-dasharray="${(L * Math.min(1, p)).toFixed(1)} ${L.toFixed(1)}" style="transition:stroke-dasharray .8s ease"/></svg>`;
  }

  // ---------------- painel "Fechar o dia" ----------------
  function desenhar() {
    const alvo = $("bf-dia");
    if (!alvo || !plano) return;
    const e = estado();
    const assinatura = JSON.stringify([Math.floor(e.m.total), e.meta, e.blocos.map((b) => [Math.floor(b.feito), b.ok]), cronoOn, plano.erro]);
    if (assinatura === forma) return;   // só redesenha quando muda (redesenhar a cada segundo engoliria cliques)
    forma = assinatura;
    if (plano.erro) { alvo.innerHTML = `<div class="text-sm text-red-300">Não consegui montar o plano de hoje: ${esc(plano.erro)}</div>`; return; }
    const fechado = e.pct >= 100, cor = fechado ? "#34d399" : "#38bdf8";
    const prox = e.blocos.find((b) => !b.ok && b.acao);
    const rodando = cronoOn;
    alvo.innerHTML = `
      <div class="flex items-center justify-between"><h3 class="font-black text-white">${fechado ? "🏁 Dia fechado!" : "Fechar o dia"}</h3>
        <span class="text-2xl font-black ${fechado ? "text-emerald-400" : "text-white"}">${e.pct}%</span></div>
      <div class="h-2 rounded-full bg-slate-800 overflow-hidden mt-2"><div class="h-full rounded-full transition-all duration-700" style="width:${e.pct}%;background:${cor}"></div></div>
      <div class="text-[11px] text-slate-500 mt-1">metade é o tempo de estudo, metade são os blocos do plano</div>

      <div class="flex items-center gap-4 mt-5">
        <div class="relative shrink-0">${anel(e.pMeta, 96, 10, e.pMeta >= 1 ? "#34d399" : "#38bdf8")}
          <div class="absolute inset-0 flex items-center justify-center text-lg font-black text-white">${Math.round(100 * e.pMeta)}%</div></div>
        <div><div class="text-xs font-bold text-slate-400 uppercase">Tempo de hoje</div>
          <div class="text-xl font-black text-white">${hm(e.m.total)} <span class="text-sm text-slate-500">de ${hm(e.meta)}</span></div>
          <div class="text-xs ${e.pMeta >= 1 ? "text-emerald-400" : "text-slate-400"}">${e.pMeta >= 1 ? "✅ meta de tempo batida" : "faltam " + hm(e.meta - e.m.total)}</div></div>
      </div>

      <div class="mt-5 flex items-center justify-between"><span class="text-xs font-bold text-slate-400 uppercase">Plano de hoje</span>
        <span class="text-xs text-slate-500">${e.nOk}/${e.blocos.length} blocos</span></div>
      <div class="mt-2 space-y-2">
        ${e.blocos.map((b, i) => `
          <div class="rounded-xl border ${b.ok ? "border-emerald-800/60 bg-emerald-950/20" : "border-slate-800 bg-slate-950/40"} p-3">
            <div class="flex items-start gap-2">
              <button data-marcar="${i}" title="${b.manual ? "Desmarcar" : "Marcar como feito"}" class="mt-0.5 w-5 h-5 shrink-0 rounded-md border ${b.ok ? "bg-emerald-500 border-emerald-400 text-slate-950" : "border-slate-600"} text-[11px] font-black">${b.ok ? "✓" : ""}</button>
              <div class="min-w-0 flex-1">
                <div class="text-sm font-bold ${b.ok ? "text-slate-400 line-through" : "text-white"} truncate" title="${esc(b.titulo)}">${esc(b.titulo)}</div>
                <div class="text-[11px] text-slate-500 truncate" title="${esc(b.meta || "")}">${esc(b.materia || "")}${b.materia ? " · " : ""}${hm(b.feito)} de ${hm(b.minutos)}</div>
                ${b.ok ? "" : `<div class="h-1 rounded-full bg-slate-800 mt-1.5 overflow-hidden"><div class="h-full bg-sky-400" style="width:${Math.round(100 * b.feito / b.minutos)}%"></div></div>`}
              </div>
              ${!b.ok && b.acao && !rodando ? `<button data-ir="${i}" title="Começar este bloco" class="shrink-0 w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs"><i class="fa-solid fa-play"></i></button>` : ""}
            </div></div>`).join("") || `<div class="text-sm text-slate-500">${esc(plano.dia?.folga ? "Hoje é " + plano.dia.folga + " no seu plano." : "Sem blocos no plano de hoje.")}</div>`}
        ${e.revFeitas ? `<div class="rounded-xl border border-emerald-800/60 bg-emerald-950/20 p-3 text-sm text-slate-400 flex gap-2"><span class="w-5 h-5 rounded-md bg-emerald-500 text-slate-950 text-[11px] font-black flex items-center justify-center">✓</span>
          <span class="line-through">Revisão espaçada</span><span class="text-[11px] text-slate-500 ml-auto">${e.revFeitas} feita(s) hoje</span></div>` : ""}
      </div>
      ${prox && !rodando ? `<button data-ir="${e.blocos.indexOf(prox)}" class="mt-4 w-full rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-sm py-3">
          ▶ Próximo: ${esc(prox.titulo)}${prox.materia ? " · " + esc(prox.materia) : ""}</button>` : ""}`;
    if (fechado && localStorage.getItem("BossDiaFechado") !== hojeIso()) {
      localStorage.setItem("BossDiaFechado", hojeIso());
      som("audio-levelup");
      try { window.confetti?.({ particleCount: 160, spread: 90, origin: { y: 0.6 } }); } catch (_) {}
      toast("🏁 Dia fechado! Meta de tempo e plano de hoje completos.");
    }
  }

  function clicar(ev) {
    const m = ev.target.closest("[data-marcar]"), ir = ev.target.closest("[data-ir]");
    const blocos = plano?.dia?.blocos || [];
    if (m) {
      const id = idBloco(blocos[+m.dataset.marcar]), lista = marcados();
      localStorage.setItem(chaveMarcados(), JSON.stringify(lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]));
      forma = ""; desenhar();
    }
    if (ir) comecar(blocos[+ir.dataset.ir]);
  }

  // escolhe a matéria e a aula do bloco aqui no Boss Fight (não liga o relógio sozinho); outros blocos abrem a ferramenta
  function comecar(b) {
    if (!b) return;
    if (b.acao !== "cronometro") return window.Modulos?.irPara ? Modulos.irPara(b.acao, b.materia) : mudarAba("aba-estudar");
    const sel = $("crono-materia");
    if (sel && [...sel.options].some((o) => o.value === b.materia)) { sel.value = b.materia; sel.dispatchEvent(new Event("change")); }
    const aula = $("crono-aula-select");
    if (aula && b.aula_id && [...aula.options].some((o) => o.value == b.aula_id)) { aula.value = String(b.aula_id); if (typeof renderBriefingBossFight === "function") renderBriefingBossFight(); }
    toast(`🎯 ${b.titulo}: ${b.meta || ""}. Quando estiver pronto, clique em INICIAR ATAQUE.`);
    $("btn-toggle-crono")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ---------------- meta da sessão ----------------
  const METAS = [["", "Sem meta da sessão"], ["t25", "Meta: 25 min"], ["t50", "Meta: 50 min"], ["t90", "Meta: 90 min"],
                 ["q10", "Meta: 10 questões"], ["q20", "Meta: 20 questões"], ["q40", "Meta: 40 questões"]];
  let metaBatida = false;
  function metaSessao() {
    const v = localStorage.getItem("BossMetaSessao") || "", box = $("bf-meta-sessao");
    if (!box) return;
    const seg = cronoSeg;
    if (seg === 0) metaBatida = false;
    if (!v) { box.classList.add("hidden"); return; }
    const n = Number(v.slice(1)), questoes = v[0] === "q";
    const feito = questoes ? inGameAcertos + inGameErros : seg / 60;
    const p = Math.min(1, feito / n);
    box.classList.remove("hidden");
    box.innerHTML = `<div class="flex justify-between text-[11px] font-bold ${p >= 1 ? "text-emerald-400" : "text-slate-400"}"><span>🎯 Meta da sessão</span>
        <span>${questoes ? `${feito} de ${n} questões` : `${Math.floor(feito)} de ${n} min`}${p >= 1 ? " ✓" : ""}</span></div>
      <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1"><div class="h-full ${p >= 1 ? "bg-emerald-400" : "bg-sky-400"}" style="width:${Math.round(p * 100)}%"></div></div>`;
    if (p >= 1 && !metaBatida && seg > 0) { metaBatida = true; som("audio-levelup"); toast("🎯 Meta da sessão batida! Pode finalizar ou seguir no embalo."); }
  }
  function montarEscolhaMeta() {
    const alvo = $("bf-meta-sessao-escolha");
    if (!alvo) return;
    const v = localStorage.getItem("BossMetaSessao") || "";
    alvo.innerHTML = `<select id="bf-meta-select" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white outline-none" title="Meta desta sessão">
      ${METAS.map(([k, r]) => `<option value="${k}" ${k === v ? "selected" : ""}>${r}</option>`).join("")}</select>`;
    $("bf-meta-select").onchange = (ev) => { localStorage.setItem("BossMetaSessao", ev.target.value); metaBatida = false; metaSessao(); };
  }

  // ---------------- notas da sessão ----------------
  function ligarNotas() {
    const t = $("bf-notas");
    if (!t) return;
    t.value = localStorage.getItem("BossNotas") || "";
    const qtd = () => { $("bf-notas-qtd").textContent = t.value.trim() ? "· tem anotação" : ""; };
    t.oninput = () => { localStorage.setItem("BossNotas", t.value); qtd(); };
    qtd();
    if (t.value.trim()) $("bf-notas-box").open = true;
  }
  function notasNoModal() {
    const notas = (localStorage.getItem("BossNotas") || "").trim(), obs = $("input-modal-obs-diario");
    if (notas && obs && !obs.value.includes(notas)) obs.value = (obs.value.trim() ? obs.value.trim() + "\n" : "") + notas;
  }

  // ---------------- tela cheia minimalista ----------------
  function zen() {
    const z = $("bf-zen");
    if (!z) return;
    z.innerHTML = `
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-6">
        <div id="bf-zen-status" class="text-xs font-bold uppercase tracking-[0.3em] text-slate-600 h-4"></div>
        <div id="bf-zen-tempo" class="font-mono font-black tabular-nums tracking-tighter text-[18vw] leading-none text-white/90">00:00:00</div>
        <div class="flex items-center gap-3 text-slate-500 text-sm"><span id="bf-zen-anel"></span><span id="bf-zen-info"></span></div>
      </div>
      <div id="bf-zen-ctrl" class="absolute bottom-8 inset-x-0 flex justify-center gap-3 transition-opacity duration-300 opacity-0">
        <button data-z="erro" class="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-red-400 font-bold">← Erro <span id="bf-zen-e">0</span></button>
        <button data-z="pausa" id="bf-zen-pausa" class="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold">⏸</button>
        <button data-z="acerto" class="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-400 font-bold">Acerto <span id="bf-zen-a">0</span> →</button>
        <button data-z="fim" class="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold">🏁 Finalizar</button>
        <button data-z="sair" class="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 font-bold">✕ Sair</button>
      </div>`;
    z.classList.remove("hidden");
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (_) {}
    z.onclick = (ev) => {
      const a = ev.target.closest("[data-z]")?.dataset.z;
      if (a === "erro" || a === "acerto") registrarRespostaInGame(a);
      if (a === "pausa") { if (cronoOn) acionarPausaLegitima(); else $("btn-toggle-crono")?.click(); }
      if (a === "fim") { sairZen(); abrirModalAvaliacao(); }
      if (a === "sair") sairZen();
    };
    z.onmousemove = () => {
      $("bf-zen-ctrl")?.classList.replace("opacity-0", "opacity-100");
      clearTimeout(zenMouse);
      zenMouse = setTimeout(() => $("bf-zen-ctrl")?.classList.replace("opacity-100", "opacity-0"), 2500);
    };
    clearInterval(zenTimer);
    zenTimer = setInterval(atualizarZen, 250);
    atualizarZen();
  }
  function atualizarZen() {
    if ($("bf-zen")?.classList.contains("hidden")) return;
    const e = estado(), rodando = cronoOn;
    $("bf-zen-tempo").textContent = $("crono-display")?.textContent || "";
    $("bf-zen-tempo").classList.toggle("text-white/40", !rodando);
    $("bf-zen-status").textContent = rodando ? "" : cronoSeg ? "pausado" : "mexa o mouse e clique em ▶ Começar";
    $("bf-zen-anel").innerHTML = anel(e.pct / 100, 22, 3, e.pct >= 100 ? "#34d399" : "#64748b");
    $("bf-zen-info").textContent = `dia ${e.pct}% · ${$("crono-materia")?.value || ""}`;
    $("bf-zen-pausa").textContent = rodando ? "⏸ Pausa" : cronoSeg ? "▶ Continuar" : "▶ Começar";
    $("bf-zen-e").textContent = inGameErros;
    $("bf-zen-a").textContent = inGameAcertos;
  }
  function sairZen() {
    $("bf-zen")?.classList.add("hidden");
    clearInterval(zenTimer);
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
  }

  // ---------------- ligações ----------------
  window.addEventListener("load", () => {
    $("bf-dia")?.addEventListener("click", clicar);
    if ($("bf-zen")) document.body.appendChild($("bf-zen"));   // a animação da aba usa transform, que prenderia o "fixed" dentro dela
    montarEscolhaMeta();
    ligarNotas();
    // janela de finalizar: as notas entram na observação da aula
    const abrirBase = window.abrirModalAvaliacao;
    if (abrirBase) window.abrirModalAvaliacao = function () { const r = abrirBase.apply(this, arguments); notasNoModal(); return r; };
    // sessão gravada: limpa as notas e atualiza o plano (o próximo bloco aparece no painel)
    const finalizarBase = window.finalizarProcessoSessao;
    if (finalizarBase) window.finalizarProcessoSessao = function () {
      const r = finalizarBase.apply(this, arguments);
      localStorage.removeItem("BossNotas"); ligarNotas();
      setTimeout(carregar, 1500);
      return r;
    };
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) sairZen(); });
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("bf-zen")?.classList.contains("hidden")) sairZen(); });
    // abriu o Boss Fight: plano novo
    const mudarBase = window.mudarAba;
    if (mudarBase) window.mudarAba = function (id) { const r = mudarBase.apply(this, arguments); if (id === "aba-cronometro") carregar(); return r; };
    setInterval(() => {
      if ($("aba-cronometro")?.classList.contains("hidden") && !$("aba-cronometro").closest("#mod-janela")) return;
      desenhar();
      metaSessao();
    }, 1000);
  });

  return { zen, sairZen, carregar, estado };
})();
