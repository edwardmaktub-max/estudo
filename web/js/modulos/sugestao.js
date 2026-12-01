/*
 * SUGESTÃO DE CRONOGRAMA (v1.5): aparece no topo da aba Planejamento.
 * Compara sua semana com o ranking de prioridades. Nada muda sem você clicar em "Aplicar".
 */
(function () {
  "use strict";
  const { P, esc, toast } = window.Modulos;
  let aberta = false;

  function usar(cronograma) { db.cronograma = cronograma; renderCrono(); if (typeof gerarMissaoHoje === "function") gerarMissaoHoje(); }

  window.renderSugestaoCronograma = async function () {
    const alvo = document.getElementById("sugestao-cronograma");
    if (!alvo) return;
    let s;
    try { s = await P.sugerirCronograma(); } catch (e) { alvo.innerHTML = ""; return console.warn("sugestão:", e); }
    const desfazer = s.pode_desfazer ? '<button id="sg-desfazer" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold">↩ Voltar ao cronograma anterior</button>' : "";
    const caixa = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 mb-6";
    if (!s.dias.length) { alvo.innerHTML = ""; return; }
    if (s.igual) {
      alvo.innerHTML = `<div class="${caixa} flex flex-wrap items-center gap-3"><span class="flex-1 text-sm text-emerald-400 font-bold">✅ Sua semana está de acordo com o ranking de prioridades.</span>${desfazer}</div>`;
    } else {
      alvo.innerHTML = `<div class="${caixa}">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex-1 min-w-[260px]"><h3 class="text-lg font-black text-slate-900 dark:text-white"><i class="fa-solid fa-wand-magic-sparkles text-yellow-500 mr-2"></i>Sugestão para a sua semana</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400">${s.fora.length ? `<b class="text-orange-400">${esc(s.fora.join(", "))}</b> ${s.fora.length > 1 ? "não aparecem" : "não aparece"} na sua semana.` : "A divisão dos blocos está diferente do ranking."}</p></div>
          <button id="sg-ver" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">${aberta ? "Esconder" : "Ver sugestão"}</button>${desfazer}</div>
        ${aberta ? `
        <div class="grid lg:grid-cols-2 gap-6 mt-5">
          <div><div class="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2">Blocos por semana (hoje → sugerido)</div>
            <div class="space-y-1">${s.materias.map((m) => `<div class="flex items-center gap-3 text-sm p-2 rounded-lg bg-slate-100 dark:bg-slate-800/40">
              <b class="w-24 text-slate-900 dark:text-white">${esc(m.materia)}</b>
              <span class="w-16 font-black ${m.sugerido > m.atual ? "text-emerald-500" : m.sugerido < m.atual ? "text-orange-400" : "text-slate-400"}">${m.atual} → ${m.sugerido}</span>
              <span class="flex-1 text-xs text-slate-500">${m.pct}% da prioridade · ${m.travada ? "falta base: " : "próximo assunto pronto: "}${esc(m.topico)} (${m.posicao}º)${m.revisoes ? ` · <b class="text-sky-500">🔁 ${m.revisoes} revisão(ões) nesta semana</b>` : ""}${m.destrava.length ? ` · <b class="text-emerald-500">🌳 abre o caminho para ${esc(m.destrava.join(", "))}</b>` : ""}</span></div>`).join("")}</div>
            <p class="text-[11px] text-slate-500 mt-2">Segue a mesma lógica de Prioridades: assunto sem base não ganha bloco; o peso dele vai para a matéria-base que falta (🌳). Revisões que vencem nos próximos 7 dias também pesam (🔁).</p></div>
          <div><div class="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2">Como ficaria</div>
            <div class="space-y-1">${s.dias.map((d) => `<div class="flex items-center gap-3 text-sm p-2 rounded-lg bg-slate-100 dark:bg-slate-800/40">
              <b class="w-28 text-slate-900 dark:text-white">${esc(d.dia)}</b>
              ${d.sugerido.map((m, i) => `<span class="flex-1 ${m !== d.atual[i] ? "text-yellow-600 dark:text-yellow-400 font-bold" : "text-slate-500 dark:text-slate-300"}">${esc(m || "—")}</span>`).join("")}</div>`).join("")}</div>
            <button id="sg-aplicar" class="mt-4 w-full py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Aplicar esta semana</button>
            <p class="text-xs text-slate-500 mt-2">Dá para desfazer, e você pode ajustar cada bloco abaixo. Blocos vazios continuam vazios.</p></div>
        </div>` : ""}</div>`;
      alvo.querySelector("#sg-ver").onclick = () => { aberta = !aberta; renderSugestaoCronograma(); };
      if (aberta) alvo.querySelector("#sg-aplicar").onclick = async () => {
        if (!confirm("Trocar o seu cronograma pela sugestão? (Dá para desfazer.)")) return;
        usar(await P.aplicarCronograma(s.dias.map((d) => ({ linha: d.linha, bloco1: d.sugerido[0], bloco2: d.sugerido[1] }))));
        aberta = false; toast("Cronograma atualizado!"); renderSugestaoCronograma();
      };
    }
    if (s.pode_desfazer) alvo.querySelector("#sg-desfazer").onclick = async () => {
      if (!confirm("Voltar ao cronograma de antes da sugestão?")) return;
      usar(await P.desfazerCronograma()); toast("Cronograma anterior de volta."); renderSugestaoCronograma();
    };
  };
})();
