/*
 * JOGO REPAGINADO (v2.24): Banco Central, Loja e Perfil RPG.
 * Desenha por cima das seções antigas (#aba-economia, #aba-mercado, #aba-perfil) quando a aba abre.
 * As funções antigas (economia.js, gamificacao.js) continuam vivas para o resto do programa, mas não acham mais os
 * elementos dessas telas e ficam quietas. Dados: carteira.py (bancoPainel), loja.py (loja*), perfil.py (perfil*).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "rounded-3xl border border-slate-800 bg-slate-900/60 p-6";
  const n = (x) => Number(x || 0).toLocaleString("pt-BR");
  const hm = (h) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`; };
  // cores por tema: classes fixas (o Tailwind precisa ver o texto inteiro); "amber" usa hex, pois amber/yellow viram a cor de destaque
  const TEMA = {
    amber:   { txt: "text-[#fbbf24]", bg: "bg-[#f59e0b]", soft: "bg-[#f59e0b]/10", borda: "border-[#f59e0b]/40", grad: "from-[#78350f]/60", hex: "#f59e0b" },
    sky:     { txt: "text-sky-300", bg: "bg-sky-500", soft: "bg-sky-500/10", borda: "border-sky-500/40", grad: "from-sky-900/60", hex: "#0ea5e9" },
    emerald: { txt: "text-emerald-300", bg: "bg-emerald-500", soft: "bg-emerald-500/10", borda: "border-emerald-500/40", grad: "from-emerald-900/60", hex: "#10b981" },
    violet:  { txt: "text-violet-300", bg: "bg-violet-500", soft: "bg-violet-500/10", borda: "border-violet-500/40", grad: "from-violet-900/60", hex: "#8b5cf6" },
    rose:    { txt: "text-rose-300", bg: "bg-rose-500", soft: "bg-rose-500/10", borda: "border-rose-500/40", grad: "from-rose-900/60", hex: "#f43f5e" },
    orange:  { txt: "text-orange-300", bg: "bg-orange-500", soft: "bg-orange-500/10", borda: "border-orange-500/40", grad: "from-orange-900/60", hex: "#f97316" },
    slate:   { txt: "text-slate-300", bg: "bg-slate-500", soft: "bg-slate-500/10", borda: "border-slate-500/40", grad: "from-slate-800/60", hex: "#64748b" },
  };
  const T = (c) => TEMA[c] || TEMA.violet;
  function atualizarSaldo(saldo) {
    if (window.db && db.eco) db.eco.saldo = saldo;
    if (typeof renderEconomiaBase === "function") try { renderEconomiaBase(); } catch (_) {}
  }
  function modal(html, largura = "max-w-lg") {
    const f = document.createElement("div");
    f.className = "fixed inset-0 z-[300] bg-slate-950/85 backdrop-blur flex items-center justify-center p-4";
    f.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-3xl w-full ${largura} max-h-[92vh] overflow-y-auto shadow-2xl">${html}</div>`;
    document.body.appendChild(f);
    f.addEventListener("click", (e) => { if (e.target === f || e.target.closest("[data-fechar]")) f.remove(); });
    return f;
  }
  const xis = `<button data-fechar class="text-slate-500 hover:text-white text-xl w-9 h-9"><i class="fa-solid fa-xmark"></i></button>`;

  // =====================================================================
  // BANCO CENTRAL
  // =====================================================================
  const BANCO = { filtro: "tudo", mostrar: 40 };
  async function banco() {
    const alvo = document.getElementById("aba-economia");
    if (!alvo) return;
    let b;
    try { b = await P.bancoPainel(); } catch (e) { alvo.innerHTML = `<div class="${card} text-red-300">${esc(e.message)}</div>`; return; }
    const corSaude = { "ótima": "text-emerald-300 bg-emerald-500", "equilibrada": "text-sky-300 bg-sky-500", "no limite": "text-orange-300 bg-orange-500", "no vermelho": "text-red-300 bg-red-500" }[b.saude.nivel];
    const maxDia = Math.max(1, ...b.serie.map((d) => Math.max(d.ganhos, d.gastos)));
    const barras = b.serie.map((d) => `<div class="flex-1 flex flex-col items-center gap-1" title="${M.fmtData(d.data)}: +${d.ganhos} / −${d.gastos}">
        <div class="w-full h-28 flex items-end gap-0.5">
          <div class="flex-1 rounded-t bg-emerald-500/80" style="height:${(100 * d.ganhos) / maxDia}%"></div>
          <div class="flex-1 rounded-t bg-rose-500/70" style="height:${(100 * d.gastos) / maxDia}%"></div></div>
        <div class="text-[9px] text-slate-500">${d.data.slice(8)}</div></div>`).join("");
    const lista = (itens, cor) => {
      const max = Math.max(1, ...itens.map((x) => x.moedas));
      return itens.length ? itens.map((x) => `<div class="mb-2"><div class="flex justify-between text-xs"><span class="text-slate-300 truncate">${esc(x.nome)}</span><span class="font-mono text-slate-400">${n(x.moedas)}</span></div>
        <div class="h-2 rounded-full bg-slate-800 overflow-hidden mt-1"><div class="h-full ${cor}" style="width:${(100 * x.moedas) / max}%"></div></div></div>`).join("")
        : `<div class="text-sm text-slate-500">Nada por aqui ainda.</div>`;
    };
    const ext = b.extrato.filter((l) => BANCO.filtro === "tudo" || (BANCO.filtro === "ganhos" ? l.moedas > 0 : l.moedas < 0));
    let diaAtual = "";
    const extrato = ext.slice(0, BANCO.mostrar).map((l) => {
      const cab = l.data !== diaAtual ? `<div class="text-[11px] font-black uppercase text-slate-500 mt-4 mb-1">${M.fmtData(l.data)}</div>` : "";
      diaAtual = l.data;
      return cab + `<div class="flex items-center gap-3 py-2 border-b border-slate-800/70 ${l.fraude ? "opacity-40" : ""}">
        <div class="w-9 h-9 rounded-xl flex items-center justify-center ${l.moedas >= 0 ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/10 text-rose-300"}"><i class="fa-solid ${l.icone}"></i></div>
        <div class="flex-1 min-w-0"><div class="text-sm text-white truncate">${esc(l.desc)}</div><div class="text-[11px] text-slate-500">${esc(l.rotulo)} · ${l.hora}</div></div>
        <div class="font-mono font-black ${l.moedas >= 0 ? "text-emerald-300" : "text-rose-300"}">${l.moedas >= 0 ? "+" : ""}${n(l.moedas)}</div></div>`;
    }).join("");
    const r = b.regras;
    alvo.innerHTML = `
      <div class="relative overflow-hidden rounded-3xl border border-emerald-500/30 p-7 bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900">
        <div class="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl"></div>
        <div class="relative flex flex-wrap items-end gap-8">
          <div class="flex-1 min-w-[240px]">
            <div class="text-xs font-black uppercase tracking-widest text-emerald-300"><i class="fa-solid fa-building-columns mr-1"></i> Banco Central · sua carteira</div>
            <div class="flex items-baseline gap-3 mt-2"><div class="text-6xl font-black text-white">${n(b.saldo)}</div><div class="text-slate-400 font-bold">moedas</div></div>
            <div class="text-sm text-slate-300 mt-1">≈ <b>${hm(b.saldo / b.por_hora)}</b> de estudo guardadas · você ganha <b>${b.por_hora} moedas por hora</b> estudada</div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-2xl bg-slate-950/50 border border-slate-800 px-4 py-3"><div class="text-[11px] text-slate-400">Hoje</div><div class="text-2xl font-black text-emerald-300">+${n(b.ganho_hoje)}</div></div>
            <div class="rounded-2xl bg-slate-950/50 border border-slate-800 px-4 py-3"><div class="text-[11px] text-slate-400">Total já ganho</div><div class="text-2xl font-black text-white">${n(b.total_ganho)}</div></div>
          </div>
        </div>
      </div>

      <div class="grid md:grid-cols-3 gap-6">
        <div class="${card}">
          <div class="text-xs font-black uppercase text-slate-400 mb-3">Esta semana</div>
          <div class="flex items-center gap-3"><div class="text-3xl">⏱</div><div><div class="text-2xl font-black text-white">${hm(b.semana.horas)}</div><div class="text-xs text-slate-400">de estudo registrado</div></div></div>
          <div class="grid grid-cols-2 gap-2 mt-4 text-center">
            <div class="rounded-xl bg-emerald-500/10 p-2"><div class="text-[11px] text-emerald-300">ganhou</div><div class="text-lg font-black text-white">+${n(b.semana.ganhos)}</div></div>
            <div class="rounded-xl bg-rose-500/10 p-2"><div class="text-[11px] text-rose-300">gastou</div><div class="text-lg font-black text-white">${b.semana.gastos ? "−" + n(b.semana.gastos) : "0"}</div></div></div>
        </div>
        <div class="${card}">
          <div class="text-xs font-black uppercase text-slate-400 mb-3">Saúde da carteira</div>
          <div class="text-2xl font-black ${corSaude.split(" ")[0]} capitalize">${esc(b.saude.nivel)}</div>
          <div class="text-xs text-slate-400 mt-1">${esc(b.saude.texto)}</div>
          <div class="h-3 rounded-full bg-slate-800 overflow-hidden mt-3"><div class="h-full ${corSaude.split(" ")[1]}" style="width:${Math.min(100, b.saude.pct)}%"></div></div>
          <div class="text-[11px] text-slate-500 mt-1">${b.saude.pct}% do que você ganhou em 7 dias virou lazer (${n(b.saude.gastos_7)} de ${n(b.saude.ganhos_7)})</div>
        </div>
        <div class="${card}">
          <div class="flex items-center justify-between mb-3"><div class="text-xs font-black uppercase text-slate-400">Regras da economia</div>
            <button data-b="modo" class="text-xs px-3 py-1.5 rounded-xl font-bold ${b.rigida ? "bg-slate-700 text-slate-200" : "bg-emerald-700 text-white"}">${b.rigida ? "⚖️ Rígida" : "🪶 Leve"}</button></div>
          <ul class="text-xs text-slate-300 space-y-1.5">
            <li>${b.rigida ? `📈 Gastou mais de ${r.infl1}% do que ganhou na semana → preços +${r.infl1_aum}% (acima de ${r.infl2}%: +${r.infl2_aum}%)` : "📈 Sem inflação: preços fixos"}</li>
            <li>💳 Empréstimo: ${r.juros ? `juros de ${r.juros}%` : "sem juros"}; ${r.retencao}% de cada ganho paga a dívida</li>
            <li>${b.rigida ? "📵 Distração no celular dá multa" : "📵 Sem multa por distração"}</li>
            <li>${b.inflacao > 1 ? `<b class="text-orange-300">Agora: preços +${Math.round((b.inflacao - 1) * 100)}%</b>` : `<span class="text-emerald-300">Agora: preços normais</span>`}</li></ul>
          <button data-b="emprestimo" class="mt-3 text-xs text-sky-300 hover:text-white font-bold"><i class="fa-solid fa-hand-holding-dollar"></i> Pedir empréstimo</button>
        </div>
      </div>

      ${b.divida > 0 ? `<div class="rounded-3xl border border-rose-500/40 bg-rose-500/5 p-5 flex flex-wrap items-center gap-4">
        <div class="text-3xl">💳</div><div class="flex-1"><div class="font-black text-white">Dívida: ${n(b.divida)} moedas</div>
        <div class="text-xs text-slate-400">${r.retencao}% de cada ganho de estudo vai para ela até zerar (≈ ${hm(b.divida / (b.por_hora * r.retencao / 100))} de estudo).</div></div></div>` : ""}

      <div class="grid lg:grid-cols-3 gap-6">
        <div class="${card} lg:col-span-2">
          <div class="flex justify-between items-center mb-3"><div class="text-xs font-black uppercase text-slate-400">Últimos 14 dias</div>
            <div class="text-[11px] text-slate-500"><span class="inline-block w-2.5 h-2.5 rounded bg-emerald-500 align-middle"></span> ganhos <span class="inline-block w-2.5 h-2.5 rounded bg-rose-500 align-middle ml-2"></span> gastos</div></div>
          <div class="flex gap-1">${barras}</div>
        </div>
        <div class="${card}">
          <div class="text-xs font-black uppercase text-slate-400 mb-3">De onde veio (semana)</div>${lista(b.fontes, "bg-emerald-500")}
          <div class="text-xs font-black uppercase text-slate-400 mb-3 mt-5">Para onde foi (sempre)</div>${lista(b.gastos_item, "bg-rose-500")}
        </div>
      </div>

      <div class="${card}">
        <div class="flex flex-wrap items-center gap-2 justify-between"><div class="text-xs font-black uppercase text-slate-400">Extrato</div>
          <div class="flex gap-1">${[["tudo", "Tudo"], ["ganhos", "Ganhos"], ["gastos", "Gastos"]].map(([k, t]) => `<button data-filtro="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold ${BANCO.filtro === k ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}">${t}</button>`).join("")}</div></div>
        <div>${extrato || `<div class="text-sm text-slate-500 mt-3">Sem lançamentos.</div>`}</div>
        ${ext.length > BANCO.mostrar ? `<button data-b="mais" class="mt-4 w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Ver mais (${ext.length - BANCO.mostrar})</button>` : ""}
      </div>

      <details class="${card}"><summary class="cursor-pointer text-sm font-black text-white">❔ Como funciona o Banco Central</summary>
        <div class="text-sm text-slate-300 mt-3 space-y-2">
          <p><b>Você ganha estudando:</b> ${b.por_hora} moedas por hora de Boss Fight ou etapas; treino, flashcards, revisões e erros revisados rendem por item; missões, conquistas, aulas concluídas, simulados e o baú do dia dão bônus.</p>
          <p><b>Você gasta na Loja</b> com as recompensas que você mesmo criou. O preço também aparece em horas de estudo, para você saber o quanto aquilo "custa" de verdade.</p>
          <p><b>Saúde da carteira:</b> quanto do que entrou na semana virou lazer. Até 40% é ótimo; acima de 100% você gastou o que tinha guardado.</p>
          <p><b>Economia rígida</b> liga inflação, juros e multa. <b>Leve</b> desliga tudo isso — bom para quando a motivação está baixa.</p></div></details>`;
    alvo.querySelectorAll("[data-filtro]").forEach((x) => (x.onclick = () => { BANCO.filtro = x.dataset.filtro; BANCO.mostrar = 40; banco(); }));
    alvo.querySelector("[data-b=mais]")?.addEventListener("click", () => { BANCO.mostrar += 60; banco(); });
    alvo.querySelector("[data-b=modo]").onclick = async () => {
      try { await P.salvarAjustesCentral({ eco_rigida_on: !b.rigida }); } catch (e) { return toast(e.message); }
      if (window.AJUSTES) window.AJUSTES.eco_rigida_on = !b.rigida;
      toast(b.rigida ? "🪶 Economia leve: sem inflação, juros ou multa." : "⚖️ Economia rígida ligada."); banco();
    };
    alvo.querySelector("[data-b=emprestimo]").onclick = () => { if (typeof abrirModalEmprestimo === "function") abrirModalEmprestimo(); };
  }

  // =====================================================================
  // LOJA
  // =====================================================================
  const ICONES = ["fa-gift", "fa-tv", "fa-film", "fa-gamepad", "fa-pizza-slice", "fa-burger", "fa-ice-cream", "fa-mug-hot", "fa-beer-mug-empty",
    "fa-music", "fa-headphones", "fa-mobile-screen", "fa-person-walking", "fa-bicycle", "fa-futbol", "fa-umbrella-beach", "fa-plane",
    "fa-cart-shopping", "fa-shirt", "fa-book", "fa-bed", "fa-champagne-glasses", "fa-dumbbell", "fa-car", "fa-utensils", "fa-cake-candles", "fa-heart", "fa-star"];
  const LOJA = { cat: "Todas" };
  async function loja() {
    const alvo = document.getElementById("aba-mercado");
    if (!alvo) return;
    // os modais antigos (empréstimo, simulador) moravam dentro desta seção: tira antes de redesenhar
    ["modal-emprestimo-tatico", "modal-simulador-horas"].forEach((id) => { const m = document.getElementById(id); if (m && alvo.contains(m)) document.body.appendChild(m); });
    let L, ex;
    try { [L, ex] = await Promise.all([P.lojaItens(), P.lojaExtras()]); } catch (e) { alvo.innerHTML = `<div class="${card} text-red-300">${esc(e.message)}</div>`; return; }
    const cats = ["Todas", ...L.categorias.filter((c) => L.itens.some((i) => i.categoria === c))];
    if (!cats.includes(LOJA.cat)) LOJA.cat = "Todas";
    const lista = L.itens.filter((i) => LOJA.cat === "Todas" || i.categoria === LOJA.cat);
    const des = L.itens.find((i) => String(i.id) === String(L.desejo));
    const s = ex.semana;
    const cardItem = (i) => {
      const t = T(i.cor);
      return `<div class="group relative rounded-3xl border ${t.borda} bg-gradient-to-b ${t.grad} to-slate-900 p-5 flex flex-col">
        <div class="flex items-start justify-between">
          <div class="w-14 h-14 rounded-2xl ${t.soft} ${t.txt} flex items-center justify-center text-2xl"><i class="fa-solid ${esc(i.icone)}"></i></div>
          <div class="flex gap-1 opacity-60 group-hover:opacity-100">
            <button data-desejo="${esc(i.id)}" title="${String(i.id) === String(L.desejo) ? "Tirar dos desejos" : "Marcar como desejo"}" class="w-8 h-8 rounded-lg hover:bg-slate-800 ${String(i.id) === String(L.desejo) ? "text-[#fbbf24]" : "text-slate-400"}"><i class="fa-solid fa-star"></i></button>
            <button data-editar="${esc(i.id)}" title="Editar" class="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400"><i class="fa-solid fa-pen"></i></button>
            <button data-apagar="${esc(i.id)}" title="Apagar" class="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"><i class="fa-solid fa-trash"></i></button></div></div>
        <div class="font-black text-white text-lg mt-3 leading-tight">${esc(i.nome)}</div>
        <div class="text-[11px] text-slate-400">${esc(i.categoria)}${i.limite_semana ? ` · ${i.compras_semana}/${i.limite_semana} nesta semana` : ""}</div>
        ${i.descricao ? `<div class="text-xs text-slate-300 mt-2">${esc(i.descricao)}</div>` : ""}
        <div class="flex-1"></div>
        <div class="flex items-end justify-between mt-4">
          <div><div class="text-2xl font-black text-white">${n(i.preco)}<span class="text-xs text-slate-400 font-bold"> moedas</span></div>
            <div class="text-[11px] ${t.txt}">⏱ ≈ ${hm(i.horas)} de estudo${i.preco !== i.custo ? ` <span class="text-slate-500 line-through">${n(i.custo)}</span>` : ""}</div></div>
          <button data-comprar="${esc(i.id)}" class="px-4 py-2.5 rounded-xl font-black text-sm ${i.pode ? `${t.bg} text-white hover:brightness-110` : "bg-slate-800 text-slate-500"}"
            ${i.pode ? "" : "disabled"}>${i.esgotado ? "Limite da semana" : i.pode ? "Resgatar" : `Faltam ${n(i.falta)}`}</button>
        </div></div>`;
    };
    alvo.innerHTML = `
      <div class="relative overflow-hidden rounded-3xl border border-violet-500/30 p-7 bg-gradient-to-br from-violet-950/70 via-slate-900 to-slate-900">
        <div class="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl"></div>
        <div class="relative flex flex-wrap items-center gap-6">
          <div class="flex-1 min-w-[240px]"><div class="text-xs font-black uppercase tracking-widest text-violet-300"><i class="fa-solid fa-store mr-1"></i> Loja de recompensas</div>
            <div class="text-3xl font-black text-white mt-1">Estude. Ganhe. Aproveite sem culpa.</div>
            <div class="text-sm text-slate-400 mt-1">Recompensas criadas por você. Cada uma mostra quanto estudo ela vale.</div>
            <div class="flex flex-wrap gap-2 mt-3 text-[11px]">
              ${L.desconto ? `<span class="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-300 font-bold">−${L.desconto}% desconto do fechamento da semana</span>` : ""}
              ${L.inflacao > 1 ? `<span class="px-2 py-1 rounded-lg bg-orange-500/15 text-orange-300 font-bold">inflação +${Math.round((L.inflacao - 1) * 100)}%</span>` : `<span class="px-2 py-1 rounded-lg bg-slate-800 text-slate-300">preços normais</span>`}
              <span class="px-2 py-1 rounded-lg bg-slate-800 text-slate-300">${L.por_hora} moedas = 1h de estudo</span></div></div>
          <div class="text-right"><div class="text-[11px] text-slate-400">Seu saldo</div><div class="text-5xl font-black text-white">${n(L.saldo)}</div>
            <div class="flex gap-2 mt-3 justify-end"><button data-l="novo" class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-sm"><i class="fa-solid fa-plus"></i> Nova recompensa</button>
              <button data-l="historico" class="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm"><i class="fa-solid fa-clock-rotate-left"></i></button></div></div>
        </div>
      </div>

      <div class="grid md:grid-cols-3 gap-6">
        <div class="${card} md:col-span-2">
          ${des ? `<div class="flex items-center gap-4"><div class="w-14 h-14 rounded-2xl bg-[#f59e0b]/15 text-[#fbbf24] flex items-center justify-center text-2xl"><i class="fa-solid ${esc(des.icone)}"></i></div>
            <div class="flex-1"><div class="text-[11px] font-black uppercase text-[#fcd34d]">⭐ Meu desejo</div><div class="text-xl font-black text-white">${esc(des.nome)}</div></div>
            <div class="text-right text-sm">${des.falta ? `faltam <b class="text-white">${n(des.falta)}</b> moedas<div class="text-xs text-slate-400">≈ ${hm(des.falta / L.por_hora)} de estudo</div>` : `<b class="text-emerald-300">Já dá para resgatar! 🎉</b>`}</div></div>
            <div class="h-3 rounded-full bg-slate-800 overflow-hidden mt-4"><div class="h-full bg-gradient-to-r from-[#f59e0b] to-emerald-400" style="width:${Math.min(100, (100 * L.saldo) / Math.max(1, des.preco))}%"></div></div>`
          : `<div class="text-sm text-slate-400">⭐ Marque uma recompensa como <b class="text-white">desejo</b> e acompanhe aqui quanto estudo falta para ela.</div>`}
        </div>
        <div class="${card} cursor-pointer hover:border-emerald-500/50" data-l="semana">
          <div class="text-[11px] font-black uppercase text-slate-400">🏁 Recompensa da semana</div>
          <div class="font-black text-white mt-1 truncate">${esc(s.texto || "Escolher na aba Motivação")}</div>
          <div class="h-2 rounded-full bg-slate-800 overflow-hidden mt-3"><div class="h-full ${s.pct >= 80 ? "bg-emerald-500" : "bg-[#f59e0b]"}" style="width:${Math.min(100, s.pct)}%"></div></div>
          <div class="text-[11px] text-slate-400 mt-1">${s.resgatada ? "✅ resgatada" : s.liberada ? "🎉 liberada!" : `${s.pct}% de 80% do plano`}</div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">${cats.map((c) => `<button data-cat="${esc(c)}" class="px-4 py-2 rounded-xl text-sm font-bold ${LOJA.cat === c ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-300 hover:text-white"}">${esc(c)}${c !== "Todas" ? ` <span class="text-[10px] opacity-70">${L.itens.filter((i) => i.categoria === c).length}</span>` : ""}</button>`).join("")}</div>

      ${lista.length ? `<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">${lista.map(cardItem).join("")}</div>`
        : `<div class="${card} text-center"><div class="text-5xl">🛍️</div><div class="font-black text-white mt-2">Nenhuma recompensa aqui</div>
           <div class="text-sm text-slate-400">Crie recompensas que você quer de verdade: um episódio, uma pizza, um passeio.</div></div>`}`;

    const porId = (id) => L.itens.find((i) => String(i.id) === String(id));
    alvo.querySelectorAll("[data-cat]").forEach((x) => (x.onclick = () => { LOJA.cat = x.dataset.cat; loja(); }));
    alvo.querySelector("[data-l=novo]").onclick = () => editarItem({}, L);
    alvo.querySelector("[data-l=historico]").onclick = historicoLoja;
    alvo.querySelector("[data-l=semana]").onclick = () => M.abrir("motivacao");
    alvo.querySelectorAll("[data-editar]").forEach((x) => (x.onclick = () => editarItem(porId(x.dataset.editar), L)));
    alvo.querySelectorAll("[data-desejo]").forEach((x) => (x.onclick = async () => {
      await P.salvarDesejo(String(L.desejo) === x.dataset.desejo ? "" : x.dataset.desejo); loja();
    }));
    alvo.querySelectorAll("[data-apagar]").forEach((x) => (x.onclick = async () => {
      const i = porId(x.dataset.apagar);
      if (!confirm(`Apagar "${i.nome}" da loja? O histórico de compras continua.`)) return;
      try { await P.removerItemLojaBack(i.id); toast("🗑 Recompensa apagada."); loja(); } catch (e) { toast(e.message); }
    }));
    alvo.querySelectorAll("[data-comprar]").forEach((x) => (x.onclick = () => confirmarCompra(porId(x.dataset.comprar), L)));
  }

  function confirmarCompra(i, L) {
    const t = T(i.cor);
    const f = modal(`<div class="p-7 text-center">
      <div class="w-20 h-20 mx-auto rounded-3xl ${t.soft} ${t.txt} flex items-center justify-center text-4xl"><i class="fa-solid ${esc(i.icone)}"></i></div>
      <div class="text-2xl font-black text-white mt-4">${esc(i.nome)}</div>
      <div class="text-slate-300 mt-1">${n(i.preco)} moedas · ≈ ${hm(i.horas)} de estudo</div>
      <div class="text-sm text-slate-400 mt-1">Saldo depois: ${n(L.saldo - i.preco)}</div>
      <div class="flex gap-3 mt-6"><button data-fechar class="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Agora não</button>
        <button data-ok class="flex-1 py-3 rounded-xl ${t.bg} text-white font-black">Resgatar</button></div></div>`, "max-w-sm");
    f.querySelector("[data-ok]").onclick = async () => {
      try {
        const r = await P.lojaComprar(i.id);
        f.remove(); atualizarSaldo(r.saldo);
        if (typeof tocar === "function") try { tocar("audio-coin"); } catch (_) {}
        if (typeof confetti === "function") confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        toast(`🎉 ${r.nome} resgatado. Aproveite sem culpa — você estudou para isso.`);
        loja();
      } catch (e) { toast(e.message); }
    };
  }

  function editarItem(i, L) {
    const v = { nome: "", categoria: LOJA.cat !== "Todas" ? LOJA.cat : "Lazer rápido", custo: "", icone: "fa-gift", cor: "violet", descricao: "", limite_semana: 0, ...(i || {}) };
    let modo = "horas";
    const f = modal(`<div class="p-5 border-b border-slate-800 flex items-center"><h3 class="flex-1 text-lg font-black text-white">${i && i.id ? "Editar recompensa" : "Nova recompensa"}</h3>${xis}</div>
      <div class="p-5 space-y-4">
        <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Nome</span>
          <input data-c="nome" value="${esc(v.nome)}" placeholder="Ex.: 1 episódio de série" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"></label>
        <div class="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-3">
          <div class="flex flex-wrap items-end gap-2">
            <label class="block"><span class="text-[11px] font-bold text-slate-400 uppercase">O lazer dura (min)</span>
              <input data-c="minutos" type="number" min="5" max="1440" placeholder="auto" class="w-24 mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"></label>
            <button data-sugerir class="flex-1 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-black">✨ Sugerir categoria, preço e limite (80/20)</button></div>
          <div data-ia class="text-[11px] text-violet-200/80 mt-2">A IA usa a regra 80/20: cada 1h de lazer custa 4h de estudo, e o limite por semana segue o seu ritmo real.</div></div>
        <div class="grid grid-cols-2 gap-3">
          <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Categoria</span>
            <input data-c="categoria" list="lj-cats" value="${esc(v.categoria)}" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <datalist id="lj-cats">${L.categorias.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
            <div class="flex flex-wrap gap-1 mt-1">${L.categorias.map((c) => `<button data-chip="${esc(c)}" class="px-2 py-0.5 rounded-full bg-slate-800 hover:bg-violet-600 text-[10px] text-slate-300">${esc(c)}</button>`).join("")}</div></label>
          <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Limite por semana</span>
            <input data-c="limite_semana" type="number" min="0" max="99" value="${v.limite_semana || 0}" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <span class="text-[10px] text-slate-500">0 = sem limite</span></label></div>
        <div><span class="text-xs font-bold text-slate-400 uppercase">Preço</span>
          <div class="flex gap-2 mt-1"><input data-c="preco" type="number" min="0" step="0.5" value="${v.custo ? Math.round((10 * v.custo) / L.por_hora) / 10 : ""}" class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <button data-modo class="px-3 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold w-32">horas de estudo</button></div>
          <div data-prev class="text-[11px] text-slate-400 mt-1"></div></div>
        <div><span class="text-xs font-bold text-slate-400 uppercase">Ícone</span>
          <div class="grid grid-cols-7 gap-2 mt-1">${ICONES.map((ic) => `<button data-ic="${ic}" class="h-10 rounded-xl border ${ic === v.icone ? "border-violet-400 bg-violet-500/20 text-white" : "border-slate-700 text-slate-400"}"><i class="fa-solid ${ic}"></i></button>`).join("")}</div></div>
        <div><span class="text-xs font-bold text-slate-400 uppercase">Cor</span>
          <div class="flex gap-2 mt-1">${L.cores.map((c) => `<button data-cor="${c}" class="w-9 h-9 rounded-full ${T(c).bg} ${c === v.cor ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900" : ""}"></button>`).join("")}</div></div>
        <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Descrição (opcional)</span>
          <input data-c="descricao" value="${esc(v.descricao)}" placeholder="Ex.: só depois de bater a meta do dia" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"></label>
      </div>
      <div class="p-5 border-t border-slate-800 flex gap-3"><div class="flex-1"></div><button data-fechar class="px-5 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Cancelar</button>
        <button data-salvar class="px-6 py-3 rounded-xl bg-violet-600 text-white font-black">Salvar</button></div>`);
    const c = (k) => f.querySelector(`[data-c=${k}]`);
    const prev = () => {
      const x = Number(c("preco").value || 0);
      f.querySelector("[data-prev]").textContent = modo === "horas" ? `= ${Math.round(x * L.por_hora)} moedas` : `= ${hm(x / L.por_hora)} de estudo`;
    };
    c("preco").oninput = prev; prev();
    f.querySelectorAll("[data-chip]").forEach((b) => (b.onclick = () => { c("categoria").value = b.dataset.chip; }));
    // v2.25: sugestão da IA (regra 80/20, calculada no programa: loja.sugerir)
    const sugerir = async (avisar) => {
      if (!c("nome").value.trim()) { if (avisar) toast("Escreva o nome da recompensa primeiro."); return; }
      let r;
      try { r = await P.lojaSugerir(c("nome").value, Number(c("minutos").value || 0)); } catch (e) { return toast(e.message); }
      c("categoria").value = r.categoria; c("limite_semana").value = r.limite_semana; c("minutos").value = r.minutos;
      if (modo !== "horas") f.querySelector("[data-modo]").click();
      c("preco").value = r.horas; prev();
      f.querySelector(`[data-ic="${r.icone}"]`)?.click(); f.querySelector(`[data-cor="${r.cor}"]`)?.click();
      f.querySelector("[data-ia]").innerHTML = `<b class="text-violet-200">✨ ${esc(r.categoria)} · ${esc(String(r.horas).replace(".", ","))}h (${r.custo} moedas) · até ${r.limite_semana}×/semana · dopamina ${esc(r.dopamina)}</b><br>${esc(r.motivo)} Pode ajustar tudo antes de salvar.`;
    };
    f.querySelector("[data-sugerir]").onclick = () => sugerir(true);
    if (!(i && i.id)) c("nome").onchange = () => sugerir(false);   // recompensa nova: sugere ao terminar de digitar o nome
    f.querySelector("[data-modo]").onclick = (e) => {
      const x = Number(c("preco").value || 0);
      modo = modo === "horas" ? "moedas" : "horas";
      c("preco").value = modo === "moedas" ? Math.round(x * L.por_hora) : Math.round((10 * x) / L.por_hora) / 10;
      e.currentTarget.textContent = modo === "horas" ? "horas de estudo" : "moedas"; prev();
    };
    f.querySelectorAll("[data-ic]").forEach((b) => (b.onclick = () => {
      v.icone = b.dataset.ic;
      f.querySelectorAll("[data-ic]").forEach((x) => (x.className = `h-10 rounded-xl border ${x === b ? "border-violet-400 bg-violet-500/20 text-white" : "border-slate-700 text-slate-400"}`));
    }));
    f.querySelectorAll("[data-cor]").forEach((b) => (b.onclick = () => {
      v.cor = b.dataset.cor;
      f.querySelectorAll("[data-cor]").forEach((x) => x.classList.toggle("ring-2", x === b));
    }));
    f.querySelector("[data-salvar]").onclick = async () => {
      const preco = Number(c("preco").value || 0);
      const d = { id: v.id, nome: c("nome").value, categoria: c("categoria").value, icone: v.icone, cor: v.cor,
                  descricao: c("descricao").value, limite_semana: Number(c("limite_semana").value || 0) };
      if (modo === "horas") d.horas = preco; else d.custo = preco;
      try { await P.lojaSalvarItem(d); f.remove(); toast("✅ Recompensa salva."); loja(); } catch (e) { toast(e.message); }
    };
  }

  async function historicoLoja() {
    const h = await P.lojaHistorico();
    modal(`<div class="p-5 border-b border-slate-800 flex items-center"><h3 class="flex-1 text-lg font-black text-white">🧾 Recompensas resgatadas</h3>${xis}</div>
      <div class="p-5">${h.length ? h.map((x) => `<div class="flex justify-between py-2 border-b border-slate-800 text-sm">
        <span class="text-slate-200">${esc(x.nome)}<span class="block text-[11px] text-slate-500">${esc(x.data)}</span></span><span class="font-mono text-rose-300">−${n(x.moedas)}</span></div>`).join("")
        : `<div class="text-slate-400 text-sm">Nada resgatado ainda.</div>`}</div>`);
  }

  // =====================================================================
  // PERFIL RPG
  // =====================================================================
  function moldura(m) {
    return { simples: "ring-2 ring-slate-600", bronze: "ring-4 ring-[#b45309]", prata: "ring-4 ring-slate-300",
             ouro: "ring-4 ring-[#fbbf24] shadow-[0_0_30px_rgba(251,191,36,.45)]", platina: "ring-4 ring-cyan-200 shadow-[0_0_40px_rgba(165,243,252,.55)]" }[m] || "ring-2 ring-slate-600";
  }
  const TIER_COR = { bronze: "text-[#d97706] bg-[#92400e]/25 border-[#b45309]/50", prata: "text-slate-200 bg-slate-400/15 border-slate-300/40",
                     ouro: "text-[#fcd34d] bg-[#f59e0b]/15 border-[#fbbf24]/50", platina: "text-cyan-200 bg-cyan-400/10 border-cyan-200/50" };

  function radarSvg(st, t) {
    const mats = st.por_materia.filter((m) => !/^(outros|simulado|revis)/i.test(m.materia)).slice(0, 6);   // só matérias de verdade
    if (mats.length < 3) return `<div class="text-sm text-slate-400">Estude 3 matérias para o radar aparecer.</div>`;
    const max = Math.max(...mats.map((m) => m.horas), 1), N = mats.length, R = 90, c = 120;
    const pt = (i, f) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / N; return [c + R * f * Math.cos(a), c + R * f * Math.sin(a)]; };
    const aneis = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${mats.map((_, i) => pt(i, f).join(",")).join(" ")}" fill="none" stroke="#334155" stroke-width="1"/>`).join("");
    const area = mats.map((m, i) => pt(i, Math.max(0.05, m.horas / max)).join(",")).join(" ");
    const rot = mats.map((m, i) => { const [x, y] = pt(i, 1.18); return `<text x="${x}" y="${y}" fill="#cbd5e1" font-size="10" text-anchor="middle">${esc(m.materia.slice(0, 10))}</text>`; }).join("");
    return `<svg viewBox="0 0 240 240" class="w-full max-w-[280px] mx-auto">${aneis}<polygon points="${area}" fill="${t.hex}55" stroke="${t.hex}" stroke-width="2"/>${rot}</svg>`;
  }

  function heroi(p) {
    const st = p.stats, cl = p.classe, t = T(cl.cor), c = p.config;
    const pct = Math.min(100, Math.round((100 * p.xp) / p.xp_prox));
    const vitrine = (c.vitrine || []).map((id) => p.conquistas.find((x) => x.id === id && x.nivel)).filter(Boolean);
    const avatar = `<div class="w-28 h-28 rounded-3xl bg-slate-950 flex items-center justify-center text-6xl ${moldura(c.moldura)}">${esc(c.avatar)}</div>`;
    const ident = `<div class="flex items-center gap-2 text-xs font-black uppercase tracking-widest ${t.txt}"><i class="fa-solid ${cl.emblema}"></i> ${esc(cl.nome)}</div>
      <div class="text-3xl font-black text-white mt-1">${esc(c.nome || "Candidato(a) Petrobras")}</div>
      <div class="text-sm text-slate-300">${esc(c.titulo || p.titulo_nivel)} · Nível <b class="text-white">${p.nivel}</b></div>
      ${c.lema || cl.lema ? `<div class="text-xs italic text-slate-400 mt-1">“${esc(c.lema || cl.lema)}”</div>` : ""}`;
    const xp = `<div class="mt-4"><div class="flex justify-between text-[11px] text-slate-400"><span>${n(p.xp)} / ${n(p.xp_prox)} XP</span>
        <span>${p.proximo_titulo ? `próximo título no nível ${p.proximo_titulo.nivel}: <b class="text-slate-200">${esc(p.proximo_titulo.titulo)}</b>` : "título máximo"}</span></div>
      <div class="h-3 rounded-full bg-slate-800 overflow-hidden mt-1"><div class="h-full ${t.bg}" style="width:${pct}%;transition:width 1s"></div></div></div>`;
    const vit = vitrine.length ? `<div class="flex gap-2 mt-4">${vitrine.map((v) => `<div class="px-3 py-2 rounded-xl border ${TIER_COR[v.tier]} text-xs font-bold" title="${esc(v.texto)}"><i class="fa-solid ${v.icone}"></i> ${esc(v.nome)}</div>`).join("")}</div>` : "";
    const tile = (rot, val, sub) => `<div class="rounded-2xl bg-slate-950/60 border border-slate-800 p-4"><div class="text-[10px] font-black uppercase text-slate-500">${rot}</div>
      <div class="text-2xl font-black text-white">${val}</div>${sub ? `<div class="text-[11px] text-slate-400">${sub}</div>` : ""}</div>`;
    const btn = `<button data-p="personalizar" class="absolute top-4 right-4 px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-slate-200 text-xs font-bold hover:text-white"><i class="fa-solid fa-palette"></i> Personalizar</button>`;
    const base = `relative overflow-hidden rounded-3xl border ${t.borda} p-7 bg-gradient-to-br ${t.grad} via-slate-900 to-slate-900`;

    if (cl.layout === "campo") {   // sala de controle: a sequência é a estrela
      return `<div class="${base}">${btn}
        <div class="grid md:grid-cols-[auto_1fr_auto] gap-6 items-center">${avatar}<div>${ident}${xp}${vit}</div>
          <div class="text-center px-6 py-4 rounded-3xl bg-slate-950/60 border ${t.borda}"><div class="text-6xl">🔥</div>
            <div class="text-4xl font-black text-white">${st.seq_atual}</div><div class="text-xs text-slate-400">turnos seguidos · recorde ${st.seq_recorde}</div></div></div>
        <div class="grid grid-cols-7 gap-2 mt-6">${st.por_dia_semana.map((d) => { const mx = Math.max(...st.por_dia_semana.map((x) => x.horas), 1);
          return `<div class="text-center"><div class="h-16 rounded-lg bg-slate-800 flex items-end overflow-hidden"><div class="w-full ${t.bg}" style="height:${(100 * d.horas) / mx}%"></div></div><div class="text-[10px] text-slate-400 mt-1">${d.dia.slice(0, 3)}</div></div>`; }).join("")}</div></div>`;
    }
    if (cl.layout === "laboratorio") {   // laboratório: a precisão é a estrela
      const tx = st.taxa_acerto || 0, L = 2 * Math.PI * 52;
      return `<div class="${base}">${btn}
        <div class="grid md:grid-cols-[auto_1fr_auto] gap-6 items-center">${avatar}<div>${ident}${xp}${vit}</div>
          <div class="text-center"><svg viewBox="0 0 120 120" class="w-36 h-36 mx-auto"><circle cx="60" cy="60" r="52" fill="none" stroke="#1e293b" stroke-width="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="${t.hex}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(L * tx) / 100} ${L}" transform="rotate(-90 60 60)"/>
            <text x="60" y="66" text-anchor="middle" fill="white" font-size="26" font-weight="900">${st.taxa_acerto ?? "—"}%</text></svg>
            <div class="text-xs text-slate-400">precisão em ${n(st.itens)} itens</div></div></div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">${tile("Acertos", n(st.acertos))}${tile("Assuntos dominados", `${st.dominados}/${st.assuntos}`)}${tile("Erros revisados", n(st.erros_revisados), `${n(st.erros_pendentes)} pendentes`)}${tile("Flashcards", n(st.flashcards))}</div></div>`;
    }
    if (cl.layout === "radar") {   // instrumentação: os dados e o radar das matérias
      return `<div class="${base}">${btn}
        <div class="grid md:grid-cols-2 gap-6 items-center"><div><div class="flex gap-5 items-center">${avatar}<div>${ident}</div></div>${xp}${vit}
          <div class="grid grid-cols-3 gap-3 mt-5">${tile("Horas", hm(st.horas))}${tile("Média/sem", hm(st.media_semana_h))}${tile("Sessões", n(st.sessoes), st.qualidade_media != null ? `qualidade ${st.qualidade_media}%` : "")}</div></div>
          <div>${radarSvg(st, t)}<div class="text-center text-[11px] text-slate-400">horas por matéria</div></div></div></div>`;
    }
    // painel (padrão): painel industrial, números em destaque
    return `<div class="${base}">${btn}
      <div class="absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(45deg,#f59e0b_0,#f59e0b_12px,#0f172a_12px,#0f172a_24px)] opacity-60"></div>
      <div class="flex flex-wrap gap-6 items-center mt-2">${avatar}<div class="flex-1 min-w-[240px]">${ident}${xp}${vit}</div></div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">${tile("Horas de voo", hm(st.horas), `${st.dias_estudados} dias estudados`)}${tile("Itens resolvidos", n(st.itens), st.taxa_acerto != null ? `${st.taxa_acerto}% de acerto` : "")}
        ${tile("Sequência", `${st.seq_atual} 🔥`, `recorde ${st.seq_recorde}`)}${tile("Aulas concluídas", n(st.aulas), `${st.simulados} simulados`)}</div></div>`;
  }

  const PERFIL = { filtro: "todas" };
  async function perfil() {
    const alvo = document.getElementById("aba-perfil");
    if (!alvo) return;
    let p;
    try { p = await P.perfilPainel(); } catch (e) { alvo.innerHTML = `<div class="${card} text-red-300">${esc(e.message)}</div>`; return; }
    if (p.novas.length) {
      p.novas.forEach((x, i) => setTimeout(() => toast(`🏅 Conquista: ${x.nome} (${x.tier}) · +${x.moedas} moedas`), i * 1500));
      if (typeof addXP === "function") addXP(p.novas.reduce((s, x) => s + 50 * (["bronze", "prata", "ouro", "platina"].indexOf(x.tier) + 1), 0));
      if (typeof confetti === "function") confetti({ particleCount: 120, spread: 90, origin: { y: 0.5 } });
    }
    const st = p.stats, t = T(p.classe.cor);
    const conq = p.conquistas.filter((c) => PERFIL.filtro === "todas" || (PERFIL.filtro === "feitas" ? c.nivel : c.nivel < 4));
    const conqHtml = conq.map((c) => `<div class="rounded-2xl border p-4 ${c.nivel ? TIER_COR[c.tier] : "border-slate-800 bg-slate-900/40 text-slate-500"}">
        <div class="flex items-center gap-3"><div class="w-11 h-11 rounded-xl flex items-center justify-center text-xl ${c.nivel ? "bg-slate-950/40" : "bg-slate-800 grayscale opacity-60"}"><i class="fa-solid ${c.icone}"></i></div>
          <div class="flex-1 min-w-0"><div class="font-black ${c.nivel ? "text-white" : "text-slate-400"} truncate">${esc(c.nome)}</div>
            <div class="text-[10px] uppercase font-black">${c.tier || "bloqueada"} ${"★".repeat(c.nivel)}${"☆".repeat(4 - c.nivel)}</div></div></div>
        <div class="text-[11px] text-slate-400 mt-2">${n(c.valor)} ${esc(c.texto)}</div>
        ${c.proxima != null ? `<div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2"><div class="h-full ${t.bg}" style="width:${c.progresso}%"></div></div>
          <div class="text-[10px] text-slate-500 mt-1">próximo: ${n(c.proxima)}</div>` : `<div class="text-[10px] text-cyan-200 mt-2">nível máximo!</div>`}</div>`).join("");
    const maxMat = Math.max(1, ...st.por_materia.map((m) => m.horas));
    const maxHora = Math.max(0.1, ...st.por_hora);
    alvo.innerHTML = `${heroi(p)}

      <div class="${card}">
        <div class="flex items-center justify-between mb-4"><h3 class="text-lg font-black text-white">🪜 Escada de títulos</h3>
          <span class="text-xs text-slate-400">cada degrau libera avatares e molduras</span></div>
        <div class="flex items-center gap-1 overflow-x-auto pb-2">${p.escada.map((e, i) => `
          <div class="flex items-center gap-1 shrink-0"><div class="text-center w-24">
            <div class="mx-auto w-10 h-10 rounded-full flex items-center justify-center font-black text-sm ${e.ok ? `${t.bg} text-white` : "bg-slate-800 text-slate-500"} ${e.nivel <= p.nivel && (p.escada[i + 1] ? p.escada[i + 1].nivel > p.nivel : true) ? "ring-4 ring-white/30" : ""}">${e.nivel}</div>
            <div class="text-[10px] mt-1 ${e.ok ? "text-slate-200" : "text-slate-500"}">${esc(e.titulo)}</div></div>
            ${i < p.escada.length - 1 ? `<div class="w-6 h-1 rounded ${p.escada[i + 1].ok ? t.bg : "bg-slate-800"}"></div>` : ""}</div>`).join("")}</div>
      </div>

      <div class="${card}">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4"><h3 class="text-lg font-black text-white">🏅 Conquistas <span class="text-sm text-slate-400 font-bold">${p.resumo_conquistas.feitas} de ${p.resumo_conquistas.total} estrelas</span></h3>
          <div class="flex gap-1">${[["todas", "Todas"], ["feitas", "Ganhas"], ["faltam", "Em progresso"]].map(([k, r]) => `<button data-fc="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold ${PERFIL.filtro === k ? `${t.bg} text-white` : "bg-slate-800 text-slate-300"}">${r}</button>`).join("")}</div></div>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">${conqHtml}</div>
        <div class="text-[11px] text-slate-500 mt-3">Cada conquista tem 4 níveis (bronze, prata, ouro, platina) e é calculada do que você fez de verdade. Nível novo = moedas + XP.</div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <div class="${card}"><h3 class="text-lg font-black text-white mb-4">📊 Números</h3>
          <div class="grid grid-cols-2 gap-3 text-sm">${[
            ["Horas totais", hm(st.horas)], ["Dias estudados", st.dias_estudados], ["Média (4 semanas)", hm(st.media_semana_h) + "/sem"],
            ["Melhor dia", st.melhor_dia ? `${hm(st.melhor_dia_h)} (${M.fmtData(st.melhor_dia)})` : "—"], ["Melhor semana", hm(st.melhor_semana_h)],
            ["Itens resolvidos", n(st.itens)], ["Taxa de acerto", st.taxa_acerto != null ? st.taxa_acerto + "%" : "—"], ["Flashcards", n(st.flashcards)],
            ["Sessões de foco", n(st.sessoes)], ["Qualidade média", st.qualidade_media != null ? st.qualidade_media + "%" : "—"],
            ["Simulados", st.simulados], ["Bosses", st.bosses], ["Erros revisados", `${n(st.erros_revisados)} (${n(st.erros_pendentes)} pend.)`],
            ["Moedas ganhas", n(st.total_ganho)]].map(([k, v]) => `<div class="rounded-xl bg-slate-950/50 p-3"><div class="text-[10px] uppercase font-black text-slate-500">${k}</div><div class="font-black text-white">${v}</div></div>`).join("")}</div></div>
        <div class="${card}"><h3 class="text-lg font-black text-white mb-4">📚 Horas por matéria</h3>
          ${st.por_materia.map((m) => `<div class="mb-2"><div class="flex justify-between text-xs"><span class="text-slate-300">${esc(m.materia)}</span><span class="font-mono text-slate-400">${hm(m.horas)}</span></div>
            <div class="h-2 rounded-full bg-slate-800 overflow-hidden mt-1"><div class="h-full ${t.bg}" style="width:${(100 * m.horas) / maxMat}%"></div></div></div>`).join("")}</div>
        <div class="${card}"><h3 class="text-lg font-black text-white mb-4">🕐 Quando você estuda</h3>
          <div class="text-xs text-slate-400 mb-2">${st.hora_favorita != null ? `Seu horário de pico: <b class="text-white">${st.hora_favorita}h</b>` : ""}${st.dia_favorito ? ` · dia favorito: <b class="text-white">${st.dia_favorito}</b>` : ""}</div>
          <div class="flex gap-0.5 items-end h-24">${st.por_hora.map((h, i) => `<div class="flex-1 rounded-t ${h ? t.bg : "bg-slate-800"}" style="height:${Math.max(3, (100 * h) / maxHora)}%" title="${i}h: ${hm(h)}"></div>`).join("")}</div>
          <div class="flex justify-between text-[9px] text-slate-500 mt-1"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
          <div class="grid grid-cols-7 gap-1 mt-4">${st.por_dia_semana.map((d) => `<div class="text-center"><div class="text-[10px] text-slate-500">${d.dia.slice(0, 3)}</div><div class="text-xs font-bold text-slate-200">${hm(d.horas)}</div></div>`).join("")}</div>
          <div class="text-[10px] text-slate-500 mt-2">O horário vem das sessões de Boss Fight.</div></div>
      </div>`;
    alvo.querySelectorAll("[data-fc]").forEach((b) => (b.onclick = () => { PERFIL.filtro = b.dataset.fc; perfil(); }));
    alvo.querySelector("[data-p=personalizar]").onclick = () => personalizar(p);
  }

  function personalizar(p) {
    const c = { ...p.config };
    const f = modal(`<div class="p-5 border-b border-slate-800 flex items-center"><h3 class="flex-1 text-lg font-black text-white">🎨 Personalizar perfil</h3>${xis}</div>
      <div class="p-5 space-y-5">
        <div><div class="text-xs font-bold text-slate-400 uppercase mb-2">Classe (muda o visual e o foco do perfil)</div>
          <div class="grid sm:grid-cols-2 gap-2">${Object.entries(p.classes).map(([id, k]) => `<button data-cl="${id}" class="text-left p-3 rounded-2xl border ${id === c.classe ? `${T(k.cor).borda} ${T(k.cor).soft}` : "border-slate-700"}">
            <div class="font-black text-white"><i class="fa-solid ${k.emblema} ${T(k.cor).txt}"></i> ${esc(k.nome)}</div><div class="text-[11px] text-slate-400">${esc(k.desc)}</div></button>`).join("")}</div></div>
        <div><div class="text-xs font-bold text-slate-400 uppercase mb-2">Avatar</div>
          <div class="flex flex-wrap gap-2">${p.avatares.map((a) => `<button data-av="${esc(a.avatar)}" ${a.ok ? "" : "disabled"} title="${a.ok ? "" : "nível " + a.nivel}" class="w-12 h-12 rounded-xl text-2xl border ${a.avatar === c.avatar ? "border-white bg-slate-700" : "border-slate-700"} ${a.ok ? "" : "opacity-30"}">${a.ok ? esc(a.avatar) : "🔒"}</button>`).join("")}</div></div>
        <div><div class="text-xs font-bold text-slate-400 uppercase mb-2">Moldura</div>
          <div class="flex flex-wrap gap-3">${p.molduras.map((m) => `<button data-mo="${m.moldura}" ${m.ok ? "" : "disabled"} class="w-14 h-14 rounded-2xl bg-slate-950 text-[10px] text-slate-300 ${moldura(m.moldura)} ${m.moldura === c.moldura ? "outline outline-2 outline-offset-4 outline-white" : ""} ${m.ok ? "" : "opacity-30"}">${m.ok ? m.moldura : "nv " + m.nivel}</button>`).join("")}</div></div>
        <div class="grid sm:grid-cols-2 gap-3">
          <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Nome no perfil</span><input data-c="nome" value="${esc(c.nome)}" placeholder="Como quer ser chamado(a)" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"></label>
          <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Título</span><select data-c="titulo" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <option value="">Automático (${esc(p.titulo_nivel)})</option>${p.titulos.map((x) => `<option ${x === c.titulo ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label></div>
        <label class="block"><span class="text-xs font-bold text-slate-400 uppercase">Lema</span><input data-c="lema" value="${esc(c.lema)}" placeholder="${esc(p.classes[c.classe]?.lema || "")}" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"></label>
        <div><div class="text-xs font-bold text-slate-400 uppercase mb-2">Vitrine (até 3 conquistas no topo)</div>
          <div class="flex flex-wrap gap-2">${p.conquistas.filter((x) => x.nivel).map((x) => `<button data-vi="${x.id}" class="px-3 py-1.5 rounded-xl border text-xs font-bold ${c.vitrine.includes(x.id) ? TIER_COR[x.tier] : "border-slate-700 text-slate-400"}"><i class="fa-solid ${x.icone}"></i> ${esc(x.nome)}</button>`).join("") || `<span class="text-xs text-slate-500">Ganhe conquistas para exibir aqui.</span>`}</div></div>
      </div>
      <div class="p-5 border-t border-slate-800 flex gap-3"><div class="flex-1"></div><button data-fechar class="px-5 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Cancelar</button>
        <button data-salvar class="px-6 py-3 rounded-xl bg-white text-slate-950 font-black">Salvar</button></div>`, "max-w-2xl");
    const marca = (sel, attr, val, on, off) => f.querySelectorAll(sel).forEach((b) => { const s = b.dataset[attr] === val; on.split(" ").forEach((k) => b.classList.toggle(k, s)); off.split(" ").forEach((k) => b.classList.toggle(k, !s)); });
    f.querySelectorAll("[data-cl]").forEach((b) => (b.onclick = () => { c.classe = b.dataset.cl; f.querySelectorAll("[data-cl]").forEach((x) => (x.style.outline = x === b ? "2px solid white" : "")); }));
    f.querySelectorAll("[data-av]").forEach((b) => (b.onclick = () => { c.avatar = b.dataset.av; marca("[data-av]", "av", c.avatar, "border-white bg-slate-700", "border-slate-700"); }));
    f.querySelectorAll("[data-mo]").forEach((b) => (b.onclick = () => { c.moldura = b.dataset.mo; f.querySelectorAll("[data-mo]").forEach((x) => x.classList.toggle("outline", x === b)); }));
    f.querySelectorAll("[data-vi]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.vi;
      c.vitrine = c.vitrine.includes(id) ? c.vitrine.filter((x) => x !== id) : [...c.vitrine, id].slice(-3);
      f.querySelectorAll("[data-vi]").forEach((x) => (x.style.outline = c.vitrine.includes(x.dataset.vi) ? "2px solid white" : ""));
    }));
    f.querySelector("[data-salvar]").onclick = async () => {
      ["nome", "titulo", "lema"].forEach((k) => (c[k] = f.querySelector(`[data-c=${k}]`).value));
      try { await P.perfilSalvar(c); f.remove(); toast("🎨 Perfil atualizado."); perfil(); } catch (e) { toast(e.message); }
    };
  }

  // ---------- quando a aba abre ----------
  const DESENHAR = { "aba-economia": banco, "aba-mercado": loja, "aba-perfil": perfil };
  window.addEventListener("load", () => {
    const original = window.mudarAba;
    if (typeof original !== "function") return;
    window.mudarAba = function (id) {
      const r = original.apply(this, arguments);
      if (DESENHAR[id]) DESENHAR[id]();
      return r;
    };
  });
  window.Jogo = { banco, loja, perfil };
})();
