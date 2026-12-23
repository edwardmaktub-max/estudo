/*
 * BOLETIM DO DIA (v2.18): abre uma vez por dia ao abrir o programa (depois do fechamento da semana, se houver).
 * Ontem (plano × feito, matérias, questões, flashcards, erros), hoje (meta, check-in, blocos do plano),
 * a semana até agora, a sequência "nunca zero" e até 3 alertas da IA. Dados: plano_inteligente.boletim_dia().
 * Reabrir: botão "Boletim do dia" no menu.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc } = M;
  const chave = () => "Boletim_Visto_" + M.hojeISO();
  const hm = (x) => `${Math.floor((x || 0) / 60)}h${String(Math.round((x || 0) % 60)).padStart(2, "0")}`;
  const fmt = (iso) => M.fmtData(iso).slice(0, 5);

  function fechar() { document.getElementById("bol-fundo")?.remove(); }

  const tile = (rot, valor, sub, cor = "text-white") => `<div class="rounded-2xl bg-slate-950 border border-slate-800 p-3">
      <div class="text-[10px] font-bold text-slate-500 uppercase">${rot}</div>
      <div class="text-xl font-black ${cor}">${valor}</div><div class="text-[11px] text-slate-400">${sub}</div></div>`;

  async function abrir() {
    let b;
    fechar();   // v2.82: o fundo aparece no clique; os dados entram quando chegarem
    document.body.insertAdjacentHTML("beforeend", `<div id="bol-fundo" class="fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4 text-slate-300" role="status"><i class="fa-solid fa-spinner fa-spin mr-2"></i> Montando o boletim…</div>`);
    try { b = await P.boletimDia(); } catch (e) { fechar(); return M.toast("⚠️ Boletim: " + e.message); }
    localStorage.setItem(chave(), "SIM");
    fechar();
    const o = b.ontem, h = b.hoje, s = b.semana;
    const corNota = o.nota == null ? "text-slate-300" : o.nota >= 80 ? "text-emerald-400" : o.nota >= 50 ? "text-[#fbbf24]" : "text-orange-400";
    const ontemTxt = o.plano === 0 && !o.feito ? "Ontem era dia de descanso no plano."
      : !o.feito ? `Ontem ficou zerado (o plano pedia ${o.plano} min). Hoje é dia de retomar, mesmo que pouco.`
      : `${o.materias.map((x) => `<b class="text-white">${esc(x.materia)}</b> ${x.min} min`).join(" · ")}`;
    const fez = [o.questoes ? `${o.questoes} questões (${o.acertos} acertos)` : "", o.flashcards ? `${o.flashcards} flashcards` : "",
                 o.erros_anotados ? `${o.erros_anotados} erros anotados` : ""].filter(Boolean).join(" · ");
    const dias = s.dias.map((x) => {
      const p = x.plano ? Math.min(100, Math.round(100 * x.feito / x.plano)) : (x.feito ? 100 : 0);
      const cor = !x.plano ? "bg-slate-600" : p >= 50 ? "bg-emerald-500" : p > 0 ? "bg-[#f59e0b]" : "bg-red-500/60";
      return `<div class="flex-1 text-center" title="${esc(x.dia)}: ${x.feito} de ${x.plano} min">
        <div class="h-12 bg-slate-800 rounded flex items-end overflow-hidden"><div class="w-full ${cor}" style="height:${Math.max(4, p)}%"></div></div>
        <div class="text-[10px] text-slate-500 mt-1">${esc(x.dia.slice(0, 3))}</div></div>`;
    }).join("");
    const fundo = document.createElement("div");
    fundo.id = "bol-fundo";
    fundo.className = "fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur flex items-center justify-center p-4";
    fundo.innerHTML = `
    <div class="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl">
      <div class="p-5 border-b border-slate-800 flex items-center gap-3">
        <div class="text-2xl">📋</div>
        <div class="flex-1"><h3 class="text-lg font-black text-white">Boletim do dia</h3>
          <div class="text-xs text-slate-400">${esc(b.dia)}, ${fmt(b.data)} · ${h.conselho ? esc(h.conselho) : ""}</div></div>
        <button data-b="fechar" class="text-slate-500 hover:text-white text-xl w-9 h-9"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="p-5 space-y-4 overflow-y-auto">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
          ${tile("Nota de ontem", o.nota == null ? "—" : o.nota, o.plano ? `${o.feito} de ${o.plano} min` : "dia de descanso", corNota)}
          ${tile("Semana", s.pct == null ? "—" : s.pct + "%", `${hm(s.feito)} de ${hm(s.plano)}`)}
          ${tile("Sequência", `${b.sequencia.atual} 🔥`, `recorde ${b.sequencia.recorde} dias`)}
          ${tile("Meta de hoje", `${h.meta_min} min`, `${esc(h.protocolo)}${h.estudado_min ? ` · feito ${h.estudado_min}` : ""}`, "text-sky-300")}
        </div>

        <div class="rounded-2xl border border-slate-800 p-4">
          <div class="text-xs font-black text-slate-400 uppercase mb-2">Ontem · ${esc(o.dia)} ${fmt(o.data)}</div>
          <div class="text-sm text-slate-300">${ontemTxt}</div>
          ${fez ? `<div class="text-xs text-slate-400 mt-1">${fez}</div>` : ""}
        </div>

        <div class="rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4">
          <div class="text-xs font-black text-sky-300 uppercase mb-2">Hoje · ${h.folga === "descanso" ? "descanso no plano" : `${h.minutos} min no plano`}</div>
          ${!h.checkin ? `<div class="text-xs text-[#fcd34d] mb-2">⚡ Faça o check-in de energia: ele ajusta a meta e os blocos de hoje.</div>` : ""}
          ${h.blocos.length ? `<div class="space-y-1">${h.blocos.map((x) => `<div class="flex gap-3 text-sm"><span class="font-mono text-sky-300 w-14 shrink-0">${x.minutos} min</span>
              <span class="text-slate-200"><b>${esc(x.titulo)}</b>${x.materia ? ` · ${esc(x.materia)}` : ""}<span class="block text-[11px] text-slate-500">${esc(x.meta)}</span></span></div>`).join("")}</div>`
            : `<div class="text-sm text-slate-400">Nada planejado para hoje.</div>`}
          <div class="text-[11px] text-slate-500 mt-2">Roteiro da semana: ${b.roteiro.feitas} de ${b.roteiro.meta ?? "—"} aulas.</div>
        </div>

        <div><div class="text-[10px] font-bold text-slate-500 uppercase mb-1">Esta semana · minutos feitos / planejados</div><div class="flex gap-1">${dias}</div></div>

        ${b.alertas.length ? `<div class="rounded-2xl border border-orange-500/30 p-4">
          <div class="text-xs font-black text-orange-300 uppercase mb-2">Atenção</div>
          ${b.alertas.map((a, i) => `<div class="flex gap-3 items-start py-1.5 ${i ? "border-t border-slate-800" : ""}">
            <div class="flex-1"><div class="text-sm font-bold text-white">${esc(a.titulo)}</div><div class="text-[11px] text-slate-400">${esc(a.porque)}</div></div>
            ${a.acao ? `<button data-aba="${esc(a.acao.aba)}" class="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold whitespace-nowrap">${esc(a.acao.rotulo)}</button>` : ""}</div>`).join("")}
        </div>` : ""}
      </div>
      <div class="p-4 border-t border-slate-800 flex flex-wrap gap-2">
        <button data-b="estudar" class="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">▶ Estudar agora</button>
        <button data-b="gemini" class="px-4 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white font-bold">✨ Gemini: o que fazer hoje</button>
        <div class="flex-1"></div>
        <button data-b="fechar" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Fechar</button>
      </div>
    </div>`;
    document.body.appendChild(fundo);
    fundo.addEventListener("click", (ev) => {
      if (ev.target === fundo) return fechar();
      const aba = ev.target.closest("[data-aba]")?.dataset.aba;
      if (aba) { fechar(); return mudarAba(aba); }
      const f = ev.target.closest("[data-b]")?.dataset.b;
      if (f === "fechar") fechar();
      if (f === "estudar") { fechar(); Diagnostico.estudarAgora(); }
      if (f === "gemini") { fechar(); Gemini.abrir({ acao: "coach_dia" }); }
    });
  }

  // Abre sozinho uma vez por dia; se o fechamento da semana estiver na tela, espera ele fechar (economia.js chama de novo).
  function talvezAbrir() {
    if (localStorage.getItem(chave())) return;
    if (window.recoveryAberto) return;
    // v2.71 layout novo: no máximo uma janela ao abrir; se o fechamento da semana já apareceu, o boletim fica no menu
    if (window.recoveryMostrado && document.documentElement.classList.contains("novo")) return;
    abrir();
  }

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  window.addEventListener("load", () => {
    setTimeout(() => {   // botão no menu, logo acima de "Como usar o plano"
      const ref = document.querySelector('aside nav button[onclick="Modulos.comoUsar()"]');
      if (ref && !document.getElementById("btn-boletim")) {
        const b = document.createElement("button");
        b.id = "btn-boletim";
        b.className = "w-full mt-3 flex items-center gap-3 px-4 py-2 text-xs text-slate-500 hover:text-[#fbbf24] font-bold";
        b.innerHTML = '<i class="fa-solid fa-clipboard-list w-5"></i> Boletim do dia';
        b.onclick = abrir;
        ref.parentNode.insertBefore(b, ref);
      }
    }, 300);
    // espera os dados da tela (e a decisão de abrir o fechamento da semana) antes de tentar abrir
    let tentativas = 0;
    const esperar = setInterval(() => {
      const pronto = typeof db !== "undefined" && db && db.recovery;
      if (pronto || ++tentativas > 30) { clearInterval(esperar); setTimeout(talvezAbrir, 800); }
    }, 500);
  });

  window.Boletim = { abrir, talvezAbrir };
})();
