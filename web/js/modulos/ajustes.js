/*
 * CENTRAL DE AJUSTES (v2.9): todos os números ajustáveis do programa numa tela só.
 * O catálogo (rótulo, padrão, limites, onde fica guardado) é do programa: app/servicos/ajustes.py.
 * Aqui é só a tela: mostra, valida o básico e manda salvar só o que mudou.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const inp = "bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-white w-28 text-right";
  let abertos = new Set(["Meta do dia", "Sequência \"nunca zero\""]);

  const fmt = (i, v) => (i.tipo === "bool" ? (v ? "ligado" : "desligado") : i.tipo === "lista" ? v.join(", ") : String(v));
  const igual = (i, a, b) => fmt(i, a) === fmt(i, b);

  function campo(i) {
    const mudado = !igual(i, i.valor, i.padrao);
    const controle = i.tipo === "bool"
      ? `<input type="checkbox" data-k="${esc(i.chave)}" ${i.valor ? "checked" : ""} class="w-5 h-5 accent-yellow-500">`
      : i.tipo === "lista"
        ? `<input type="text" data-k="${esc(i.chave)}" value="${esc(i.valor.join(", "))}" class="${inp} !w-44 !text-left">`
        : `<input type="number" data-k="${esc(i.chave)}" value="${i.valor}" min="${i.min}" max="${i.max}" step="${i.passo}" class="${inp}">`;
    return `<div class="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <div class="flex-1 min-w-0"><div class="text-sm font-bold text-slate-800 dark:text-slate-200">${esc(i.rotulo)}${mudado ? ' <span class="text-[10px] text-yellow-500 font-black">• mudado</span>' : ""}</div>
        <div class="text-[11px] text-slate-500">${i.ajuda ? esc(i.ajuda) + " · " : ""}padrão: ${esc(fmt(i, i.padrao))}${i.tipo === "num" ? ` · de ${i.min} a ${i.max}` : ""}</div></div>
      ${controle}</div>`;
  }

  async function render(alvo) {
    let itens;
    try { itens = await P.ajustesListar(); }
    catch (e) { alvo.innerHTML = `<div class="${card} text-red-300">Não consegui ler os ajustes: ${esc(e.message)}</div>`; return; }
    const grupos = {};
    itens.forEach((i) => (grupos[i.grupo] = grupos[i.grupo] || []).push(i));
    alvo.innerHTML = `
      <div class="${card} !p-4 flex flex-wrap items-center gap-3">
        <div class="flex-1 min-w-[240px] text-sm text-slate-500">Mude o que quiser e clique em <b>Salvar</b>. Vale na hora, no programa inteiro.
          Itens com <span class="text-yellow-500 font-black">• mudado</span> estão diferentes do padrão.</div>
        <button id="aj-salvar" class="px-5 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar</button>
        <button id="aj-padrao" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold">Voltar tudo ao padrão</button></div>
      <div class="${card} !p-4 text-sm text-slate-400 flex flex-wrap items-center gap-3">
        <i class="fa-solid fa-compass text-yellow-500"></i>
        <span class="flex-1 min-w-[240px]"><b class="text-slate-200">Horas por dia, folgas e plantões, pesos por matéria, tamanho do bloco, meta progressiva (ligar/desligar) e lembrete do Windows</b> ficam no Plano inteligente.</span>
        <button id="aj-plano" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Abrir Plano → Ajustes</button>
        <span class="w-full text-xs text-slate-500">Tema claro/escuro: botão da lua no topo. Cores, tamanho da letra e menu: "Personalizar layout" no menu.</span></div>
      <div class="${card} !p-4 text-sm text-slate-400 flex flex-wrap items-center gap-3">
        <span class="text-lg">✨</span>
        <span class="flex-1 min-w-[240px]"><b class="text-slate-200">Links do Gemini / NotebookLM</b>: o endereço do seu Gem (botão direito no Gem → copiar endereço do link). O botão ✨ Gemini abre direto nele.</span>
        <button id="aj-gemini" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Editar links</button></div>
      ${Object.entries(grupos).map(([g, xs]) => {
        const n = xs.filter((i) => !igual(i, i.valor, i.padrao)).length;
        return `<details class="${card} !p-0" data-grupo="${esc(g)}" ${abertos.has(g) ? "open" : ""}>
          <summary class="cursor-pointer px-6 py-4 flex items-center gap-3"><b class="flex-1 text-slate-900 dark:text-white">${esc(g)}</b>
            ${n ? `<span class="text-xs text-yellow-500 font-bold">${n} mudado(s)</span>` : ""}
            <button data-padrao-grupo="${esc(g)}" class="text-xs px-3 py-1 rounded-lg bg-slate-800 text-slate-400 font-bold">Padrão deste grupo</button></summary>
          <div class="px-6 pb-4">${xs.map(campo).join("")}</div></details>`;
      }).join("")}`;

    const q = (s) => alvo.querySelector(s);
    alvo.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => (d.open ? abertos.add(d.dataset.grupo) : abertos.delete(d.dataset.grupo))));
    const depois = async (lista, msg) => {
      toast(msg);
      await carregarAjustes();
      if (window.PlanoInteligente) PlanoInteligente.limpar();
      if (window.Diagnostico) Diagnostico.atualizar();
      render(alvo);
    };
    q("#aj-salvar").onclick = async () => {
      const mud = {};
      alvo.querySelectorAll("[data-k]").forEach((el) => {
        const i = itens.find((x) => x.chave === el.dataset.k);
        const v = i.tipo === "bool" ? el.checked : el.value;
        if (fmt(i, i.tipo === "lista" ? String(v).split(",").map((x) => Number(x.trim())).filter((x) => x > 0) : i.tipo === "num" ? Number(v) : v) !== fmt(i, i.valor)) mud[i.chave] = v;
      });
      if (!Object.keys(mud).length) return toast("Nada mudou.");
      try { await depois(await P.salvarAjustesCentral(mud), `${Object.keys(mud).length} ajuste(s) salvo(s)!`); }
      catch (e) { toast(e.message); }
    };
    q("#aj-padrao").onclick = async () => {
      if (!confirm("Voltar TODOS os ajustes ao padrão? (Horas por dia, folgas e pesos do Plano não mudam.)")) return;
      await depois(await P.restaurarAjustes(""), "Tudo de volta ao padrão.");
    };
    alvo.querySelectorAll("[data-padrao-grupo]").forEach((b) => (b.onclick = async (ev) => {
      ev.preventDefault();
      if (!confirm(`Voltar "${b.dataset.padraoGrupo}" ao padrão?`)) return;
      await depois(await P.restaurarAjustes(b.dataset.padraoGrupo), "Grupo de volta ao padrão.");
    }));
    q("#aj-plano").onclick = () => PlanoInteligente.abrirAjustes();
    q("#aj-gemini").onclick = () => Gemini.editarLinks();
  }

  M.registrar({ id: "ajustes", ordem: 100, titulo: "Ajustes", icone: "fa-sliders", grupo: "Configurar", render,
    subtitulo: "Todos os números do programa num lugar só.",
    ajuda: "Metas, sequência, protocolos do check-in, plano do dia, revisões, alertas da IA, recompensas e economia. Cada item mostra o padrão e os limites." });
})();
