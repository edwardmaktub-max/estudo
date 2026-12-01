/*
 * PLANO DE ESTUDO INTELIGENTE (v2.0): painel no topo do "Estudar agora".
 * Hoje (bloco a bloco), Semana, Mês e Ajustes (horas por dia, folgas/plantões, pesos).
 * O cálculo fica em app/servicos/plano_inteligente.py; aqui é só a tela.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const ICONE = { flashcards: "fa-clone", revisao: "fa-rotate", erros: "fa-book-skull", aula: "fa-book-open", questoes: "fa-list-check", simulado: "fa-file-signature" };
  const COR = { flashcards: "text-purple-400", revisao: "text-sky-400", erros: "text-red-400", aula: "text-yellow-400", questoes: "text-emerald-400", simulado: "text-orange-400" };
  let visao = "hoje", irPara = () => {};
  const cache = {};   // {visao: {t, dados}}: o "Estudar agora" redesenha a cada clique; o plano só recalcula a cada minuto

  async function dados(v, forcar) {
    if (!forcar && cache[v] && Date.now() - cache[v].t < 60000) return cache[v].dados;
    const d = await P.planoInteligente(v);
    cache[v] = { t: Date.now(), dados: d };
    return d;
  }
  const limpar = () => Object.keys(cache).forEach((k) => delete cache[k]);
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);

  function faltam(lista) {
    if (!lista.length) return '<div class="text-xs text-emerald-400 mt-3">✅ Todos os dados que o plano usa estão preenchidos.</div>';
    return `<details class="mt-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 p-3 text-sm text-yellow-100">
      <summary class="cursor-pointer font-bold">⚠ Faltam dados (${lista.length}): o plano funciona, mas fica mais certeiro com eles</summary>
      <ul class="list-disc pl-6 mt-2 space-y-1 text-yellow-100/90">${lista.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></details>`;
  }

  function bloco(b, i) {
    return `<div class="flex gap-3 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/40">
      <div class="w-14 text-center shrink-0"><i class="fa-solid ${ICONE[b.tipo] || "fa-circle"} ${COR[b.tipo] || ""} text-xl"></i>
        <div class="text-xs font-black text-slate-500 dark:text-slate-300 mt-1">${hm(b.minutos)}</div></div>
      <div class="flex-1 min-w-0">
        <div class="flex flex-wrap items-center gap-2">${b.materia ? `<span class="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold">${esc(b.materia)}</span>` : ""}
          <b class="text-slate-900 dark:text-white">${esc(b.titulo)}</b>${b.recuperacao ? '<span class="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 text-[11px] font-bold" title="Tempo que ficou faltando nesta matéria nos últimos dias">↺ recuperação</span>' : ""}</div>
        <div class="text-sm text-slate-600 dark:text-slate-300 mt-1">🎯 ${esc(b.meta)}</div>
        <div class="text-[11px] text-slate-500 mt-1">Por quê: ${esc((b.motivos || []).slice(0, 4).join(" · "))}</div></div>
      ${b.acao ? `<button data-ir="${i}" class="self-center shrink-0 px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-yellow-500 hover:text-slate-950 text-sm font-bold">Começar →</button>` : ""}</div>`;
  }

  // v2.13 "Pouco tempo hoje?": os minutos viram a exceção de hoje e o plano refaz o dia
  function tempoHoje(dia) {
    const ajustado = dia.folga === "pouco tempo" || (dia.folga === "folga" && !dia.minutos);
    return `<div class="flex flex-wrap items-center gap-2 mb-3 p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-sm">
      <span class="font-bold text-indigo-200"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Pouco tempo hoje? Hoje tenho</span>
      <input id="pi-tempo-hoje" type="number" min="0" max="960" step="5" value="${dia.minutos}" aria-label="Minutos disponíveis hoje"
        class="w-20 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-1.5 text-center font-black">
      <span class="text-indigo-200">min</span>
      <button id="pi-tempo-refazer" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold">Refazer o dia</button>
      ${ajustado ? '<button id="pi-tempo-normal" class="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold">Voltar ao normal</button><span class="text-[11px] text-indigo-200/70">tempo de hoje ajustado por você</span>' : ""}</div>`;
  }

  function telaHoje(d) {
    const dia = d.dia;
    if (!dia.minutos) return `${tempoHoje(dia)}<div class="text-center py-6 text-slate-400"><div class="text-4xl mb-2">🛌</div>Hoje é <b>${esc(dia.folga || "descanso")}</b> no seu plano. Ponha os minutos acima se for estudar.</div>`;
    const total = dia.blocos.reduce((s, b) => s + b.minutos, 0);
    const red = dia.reducao ? `<div class="mb-3 p-3 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-sm text-yellow-100">
      🔋 <b>Check-in: protocolo ${esc(dia.reducao.protocolo)}.</b> O plano de hoje encolheu de ${hm(dia.reducao.de)} para ${hm(dia.reducao.min)}
      (${dia.reducao.pct}%). Sobrou energia? Use "Hoje tenho __ min" acima.</div>` : "";
    return `${tempoHoje(dia)}${red}<div class="text-sm text-slate-500 mb-3">${esc(dia.dia)} · ${hm(total)} de estudo em ${dia.blocos.length} blocos, nesta ordem. Pausas não contam.</div>${replan(d.divida)}
      <div class="space-y-2">${dia.blocos.map(bloco).join("")}</div>`;
  }

  // v2.10: replanejamento — o que ficou faltando por matéria volta como bloco de recuperação
  function replan(div) {
    if (!div || !div.length) return "";
    const total = div.reduce((s, x) => s + x.minutos, 0);
    return `<div class="mb-3 p-3 rounded-2xl bg-orange-500/10 border border-orange-500/30 text-sm text-orange-100">
      <b>↺ Replanejamento:</b> ficaram faltando ${hm(total)} nos últimos ${ajuste("replan_dias", 7)} dias
      (${div.map((x) => `${esc(x.materia)} ${hm(x.minutos)}`).join(", ")}). Isso volta aos poucos como <b>recuperação</b>,
      dentro do tempo do dia. Estudar a matéria já desconta. <span class="text-orange-200/70">Ajuste em ⚙ Ajustes.</span></div>`;
  }

  // v2.10: revisão da semana
  function telaRevisao(r) {
    const pct = r.pct == null ? "—" : r.pct + "%";
    const cor = r.pct == null ? "text-slate-400" : r.pct >= 100 ? "text-emerald-400" : r.pct >= 70 ? "text-yellow-400" : "text-red-400";
    const max = Math.max(1, ...r.dias.map((x) => Math.max(x.plano, x.feito)));
    const mat = (x, rot) => x ? `<div><span class="text-slate-500">${rot}:</span> <b class="text-slate-900 dark:text-white">${esc(x.materia)}</b> — ${hm(x.feito)} de ${hm(x.devido)} (${x.pct}%)</div>` : "";
    const resposta = r.vista
      ? `<div class="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 font-bold">✅ Sugestão ${esc(r.vista)} nesta semana.</div>`
      : `<div class="flex flex-wrap gap-2"><button id="pi-rev-aplicar" class="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Aplicar sugestão</button>
         <button id="pi-rev-dispensar" class="px-4 py-3 rounded-xl bg-slate-700 text-white font-bold">Manter como está</button></div>`;
    return `<div class="text-sm text-slate-500 mb-3">Semana de ${M.fmtData(r.inicio).slice(0, 5)} a ${M.fmtData(r.fim).slice(0, 5)}</div>
      <div class="grid lg:grid-cols-2 gap-6 text-sm">
        <div class="space-y-3">
          <div class="flex items-end gap-3"><span class="text-4xl font-black ${cor}">${pct}</span>
            <span class="text-slate-500 pb-1">do plano cumprido · ${hm(r.feito_min)} de ${hm(r.plano_min)} · ${r.aulas} aula(s) concluída(s)</span></div>
          <div class="flex items-end gap-1 h-24">${r.dias.map((x) => `<div class="flex-1 flex flex-col items-center gap-1" title="${esc(x.dia)}: ${hm(x.feito)} de ${hm(x.plano)}">
            <div class="w-full flex items-end gap-0.5 h-20"><div class="flex-1 bg-slate-300 dark:bg-slate-700 rounded-t" style="height:${(x.plano / max) * 100}%"></div>
            <div class="flex-1 ${x.feito >= x.plano ? "bg-emerald-500" : "bg-yellow-500"} rounded-t" style="height:${(x.feito / max) * 100}%"></div></div>
            <span class="text-[10px] text-slate-500">${esc(x.dia.slice(0, 3))}</span></div>`).join("")}</div>
          <div class="text-[11px] text-slate-500">Cinza = planejado · amarelo/verde = estudado (registro de tempo).</div>
          ${mat(r.melhor, "👍 Melhor matéria")}${mat(r.pior, "👎 Ficou para trás")}</div>
        <div class="space-y-3">
          <div class="font-bold text-slate-900 dark:text-white">Sugestão para a próxima semana</div>
          <ul class="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">${r.sugestao.textos.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          ${resposta}
          <p class="text-[11px] text-slate-500">Aplicar muda as horas por dia e/ou o peso da matéria em Ajustes (dá para mudar de volta lá).</p></div></div>`;
  }

  function linhaDia(dia) {
    if (!dia.minutos) return `<div class="text-xs text-slate-500">${esc(dia.folga || "descanso")}</div>`;
    return dia.blocos.map((b) => `<div class="text-xs flex gap-1"><i class="fa-solid ${ICONE[b.tipo]} ${COR[b.tipo]} w-4 mt-0.5"></i>
      <span class="text-slate-500 w-10 shrink-0">${b.minutos}'</span><span class="text-slate-700 dark:text-slate-200 truncate" title="${esc(b.titulo + " — " + b.meta)}">${b.recuperacao ? "↺ " : ""}${esc(b.materia ? b.materia + ": " + b.titulo : b.titulo)}</span></div>`).join("");
  }

  function barras(lista) {
    const max = Math.max(1, ...lista.map((m) => m.minutos));
    return lista.map((m) => `<div class="flex items-center gap-2 text-xs"><span class="w-20 font-bold text-slate-700 dark:text-slate-200 truncate">${esc(m.materia)}</span>
      <div class="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-full"><div class="h-2 bg-yellow-500 rounded-full" style="width:${(m.minutos / max) * 100}%"></div></div>
      <span class="w-12 text-right text-slate-500">${hm(m.minutos)}</span></div>`).join("");
  }

  function telaSemana(d) {
    const plan = d.dias.reduce((s, x) => s + x.minutos, 0);
    return `<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">${d.dias.map((x) => `<div class="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/40 space-y-1">
        <div class="text-xs font-black text-slate-900 dark:text-white">${esc(x.dia.split("-")[0])} ${M.fmtData(x.data).slice(0, 5)} <span class="text-slate-500 font-normal">${hm(x.minutos)}</span></div>${linhaDia(x)}</div>`).join("")}</div>
      <div class="grid lg:grid-cols-2 gap-4 mt-4">
        <div><div class="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2">Tempo de estudo por matéria na semana</div><div class="space-y-1">${barras(d.por_materia)}</div></div>
        <div class="text-sm text-slate-600 dark:text-slate-300 space-y-2">
          <div>Planejado: <b>${hm(plan)}</b> · estudado nos últimos 7 dias (registro de tempo): <b>${d.horas_reais_7d} h</b></div>
          <button id="pi-aplicar" class="w-full py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Pôr esta semana no Cronograma</button>
          <p class="text-xs text-slate-500">Troca só a matéria dos Blocos 1 e 2 de cada dia com estudo. Dá para desfazer em Planejamento → "Voltar ao cronograma anterior".</p></div></div>`;
  }

  function telaMes(d) {
    const r = d.ritmo;
    const ritmo = r.semanas_ate_prova
      ? `Faltam <b>${r.aulas_pendentes}</b> aulas em <b>${r.semanas_ate_prova}</b> semanas: precisa de <b>${r.aulas_por_semana_necessarias}</b> por semana.
         ${r.concluidas_no_plano == null ? "Informe as páginas por hora em Ajustes para o plano prever quantas aulas fecha." : `Neste ritmo, o plano fecha <b>${r.concluidas_no_plano}</b> aulas em 4 semanas (<b>${Math.round((r.concluidas_no_plano / 4) * 10) / 10}</b> por semana) ${r.concluidas_no_plano / 4 >= r.aulas_por_semana_necessarias ? "✅" : "⚠ abaixo do necessário: aumente as horas ou o ritmo"}.`}`
      : `Faltam <b>${r.aulas_pendentes}</b> aulas. Sem data da prova não há ritmo necessário.`;
    return `<div class="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/40 text-sm text-slate-600 dark:text-slate-300">${ritmo}
        <div class="mt-1">Estudado nos últimos 28 dias (registro de tempo): <b>${d.horas_reais_28d} h</b> · planejado para as próximas 4 semanas: <b>${hm(d.semanas.reduce((s, w) => s + w.minutos, 0))}</b></div></div>
      <div class="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mt-3">${d.semanas.map((w, i) => `<div class="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/40">
        <div class="text-xs font-black text-slate-900 dark:text-white mb-1">Semana ${i + 1} · ${M.fmtData(w.inicio).slice(0, 5)}–${M.fmtData(w.fim).slice(0, 5)}</div>
        <div class="text-xs text-slate-500 mb-2">${hm(w.minutos)} · ${w.revisoes} dia(s) com revisão espaçada</div><div class="space-y-1">${barras(w.por_materia)}</div></div>`).join("")}</div>`;
  }

  function telaAjustes(d) {
    const a = d.ajustes;
    const mats = [...new Set([...d.materias.map((m) => m.materia), ...Object.keys(a.pesos || {})])];
    const inp = 'class="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white"';
    const exc = Object.entries(a.excecoes || {}).sort();
    return `<div class="grid lg:grid-cols-2 gap-6 text-sm">
      <div class="space-y-4">
        <div><div class="font-bold text-slate-900 dark:text-white mb-2">Minutos de estudo por dia da semana</div>
          <div class="grid grid-cols-7 gap-1">${DIAS.map((n, i) => `<label class="text-center text-xs text-slate-500">${n}<input type="number" min="0" max="960" step="10" data-min="${i}" value="${a.minutos[i] ?? ""}" placeholder="auto" ${inp}></label>`).join("")}</div>
          <p class="text-[11px] text-slate-500 mt-1">Vazio = usa as horas por semana de "A Prova" ÷ 6 dias (domingo descanso). 0 = descanso.</p></div>
        <div class="grid grid-cols-2 gap-3">
          <label>Tamanho do bloco (min)<input type="number" id="pi-bloco" min="20" max="180" value="${a.bloco_min}" ${inp}></label>
          <label>Páginas que você lê por hora<input type="number" id="pi-pag" min="0" max="300" value="${a.paginas_hora || ""}" placeholder="${a.leitura ? "auto: " + a.leitura.paginas_hora : "automático"}" ${inp}>
            <span class="block text-[11px] text-slate-500 mt-1">${a.leitura ? `Medido: ${a.leitura.paginas} pág. em ${hm(a.leitura.minutos)} (${a.leitura.sessoes} sessões) = <b>${a.leitura.paginas_hora} pág/h</b>.` : "Ainda sem medida: informe a página em que parou ao fechar o cronômetro."} Vazio = usa o medido.</span></label></div>
        <label class="flex items-start gap-2"><input type="checkbox" id="pi-usar" ${a.usar_no_estudar ? "checked" : ""} class="mt-1">
          <span>Usar o plano nas etapas do <b>Estudar agora</b>: "Bloco 1" e "Bloco 2" passam a vir do plano, e não do Cronograma.</span></label>
        <label class="flex items-start gap-2"><input type="checkbox" id="pi-progressiva" ${a.meta_progressiva !== false ? "checked" : ""} class="mt-1">
          <span><b>Meta progressiva:</b> a meta de hoje parte da sua média real dos últimos 7 dias +10% (mínimo 15 min) e sobe sozinha até os minutos acima.</span></label>
        <div class="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/40"><div class="font-bold text-slate-900 dark:text-white mb-2"><i class="fa-solid fa-bell text-yellow-500 mr-1"></i>Lembrete no Windows</div>
          <div class="flex flex-wrap items-center gap-2"><input type="time" id="pi-lem-hora" value="19:00" class="bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white" style="color-scheme:dark">
            <button id="pi-lem-ligar" class="px-3 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Ligar</button>
            <button id="pi-lem-desligar" class="px-3 py-2 rounded-xl bg-slate-700 text-white font-bold">Desligar</button>
            <button id="pi-lem-testar" class="px-3 py-2 rounded-xl bg-slate-700 text-white font-bold">Testar aviso</button></div>
          <p id="pi-lem-estado" class="text-[11px] text-slate-500 mt-1">Avisa todo dia no horário, mesmo com o programa fechado (cria uma tarefa no Agendador do Windows). Não avisa em dia de descanso nem com a meta batida.</p></div></div>
      <div class="space-y-4">
        <div><div class="font-bold text-slate-900 dark:text-white mb-2">Folgas e plantões</div>
          <div id="pi-exc" class="space-y-1">${exc.map(([dt, v]) => `<div class="flex items-center gap-2" data-exc="${esc(dt)}"><span class="w-24">${M.fmtData(dt)}</span>
            <span class="flex-1 text-slate-500">${esc(v.tipo)} · ${v.min} min</span><button data-tirar="${esc(dt)}" class="text-red-400 px-2">✕</button></div>`).join("") || '<div class="text-slate-500 text-xs">Nenhuma.</div>'}</div>
          <div class="flex gap-2 mt-2"><input type="date" id="pi-exc-data" min="${M.hojeISO()}" ${inp} style="color-scheme:dark">
            <select id="pi-exc-tipo" ${inp}><option>plantão</option><option>folga</option><option>outro</option></select>
            <input type="number" id="pi-exc-min" min="0" max="960" value="0" title="minutos de estudo nesse dia" ${inp}>
            <button id="pi-exc-add" class="px-3 rounded-xl bg-slate-700 text-white font-bold">+</button></div>
          <p class="text-[11px] text-slate-500 mt-1">Minutos = quanto dá para estudar nesse dia (0 = nada).</p></div>
        <div><div class="font-bold text-slate-900 dark:text-white mb-2">Seu peso por matéria</div>
          <div class="grid grid-cols-2 gap-2">${mats.map((m) => `<label class="flex items-center gap-2"><span class="flex-1 truncate">${esc(m)}</span>
            <input type="number" min="0" max="3" step="0.1" data-peso="${esc(m)}" value="${a.pesos[m] ?? 1}" class="w-20 bg-slate-950 border border-slate-700 rounded-xl px-2 py-1 text-white"></label>`).join("")}</div>
          <p class="text-[11px] text-slate-500 mt-1">1 = normal, 2 = o dobro, 0 = fora do plano. O nº de questões por matéria vem de "A Prova" (banca e provas oficiais).</p></div></div>
      <button id="pi-salvar" class="lg:col-span-2 py-3 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar ajustes</button></div>`;
  }

  function ligarAjustes(caixa, d, redesenhar) {
    const a = JSON.parse(JSON.stringify(d.ajustes));
    const $ = (s) => caixa.querySelector(s);
    const ler = () => {
      a.minutos = {};
      caixa.querySelectorAll("[data-min]").forEach((i) => { if (i.value !== "") a.minutos[i.dataset.min] = Number(i.value); });
      a.bloco_min = Number($("#pi-bloco").value || 50);
      a.paginas_hora = Number($("#pi-pag").value || 0);
      a.usar_no_estudar = $("#pi-usar").checked;
      a.meta_progressiva = $("#pi-progressiva").checked;
      caixa.querySelectorAll("[data-peso]").forEach((i) => (a.pesos[i.dataset.peso] = Number(i.value === "" ? 1 : i.value)));
    };
    // redesenha o "Estudar agora" inteiro: a opção "usar o plano" muda as etapas também
    const salvar = async (msg) => { ler(); await P.salvarAjustesPlano(a); limpar(); toast(msg); redesenhar(); Diagnostico.atualizar(); };
    $("#pi-salvar").onclick = () => salvar("Ajustes do plano salvos!");
    $("#pi-exc-add").onclick = () => {
      const dt = $("#pi-exc-data").value;
      if (!dt) return toast("Escolha a data.");
      a.excecoes[dt] = { min: Number($("#pi-exc-min").value || 0), tipo: $("#pi-exc-tipo").value };
      salvar("Dia adicionado.");
    };
    caixa.querySelectorAll("[data-tirar]").forEach((b) => (b.onclick = () => { delete a.excecoes[b.dataset.tirar]; salvar("Dia removido."); }));
    ligarLembrete(caixa);
  }

  async function ligarLembrete(caixa) {
    const $ = (s) => caixa.querySelector(s);
    const mostrar = (e) => {
      $("#pi-lem-hora").value = e.hora;
      $("#pi-lem-estado").innerHTML = e.ativo ? `<span class="text-emerald-400 font-bold">✅ Ligado: aviso todo dia às ${esc(e.hora)}.</span> Não avisa em dia de descanso nem com a meta batida.`
        : "Desligado. Avisa todo dia no horário, mesmo com o programa fechado (cria uma tarefa no Agendador do Windows).";
    };
    const tentar = (fn) => async () => { try { mostrar(await fn()); } catch (e) { toast("Lembrete: " + e.message); } };
    try { mostrar(await P.lembreteEstado()); } catch (_) {}
    $("#pi-lem-ligar").onclick = tentar(async () => { const e = await P.ativarLembrete($("#pi-lem-hora").value); toast("Lembrete ligado às " + e.hora); return e; });
    $("#pi-lem-desligar").onclick = tentar(async () => { const e = await P.desativarLembrete(); toast("Lembrete desligado."); return e; });
    $("#pi-lem-testar").onclick = async () => { try { const t = await P.testarLembrete(); toast("Aviso enviado: " + t.frase); } catch (e) { toast("Lembrete: " + e.message); } };
  }

  async function desenhar(caixa, forcar) {
    const abas = [["hoje", "Hoje"], ["semana", "Semana"], ["mes", "Mês"], ["revisao", "Revisão"], ["ajustes", "Ajustes"]];
    let d, rev;
    try {
      d = await dados(["ajustes", "revisao"].includes(visao) ? "hoje" : visao, forcar);
      if (visao === "revisao") rev = await P.revisaoSemana();
    }
    catch (e) { caixa.innerHTML = `<div class="${card} text-red-300">Não consegui montar o plano: ${esc(e.message)}</div>`; return; }
    const energia = d.energia == null ? '<span class="text-slate-500">energia: sem check-in hoje</span>'
      : `<span class="${d.energia < ajuste("energia_baixa", 40) ? "text-red-400" : "text-emerald-400"}">energia ${d.energia}%${d.energia < ajuste("energia_baixa", 40) ? " · só revisão e questões" : ""}</span>`;
    const corpo = visao === "revisao" ? telaRevisao(rev) : { hoje: telaHoje, semana: telaSemana, mes: telaMes, ajustes: telaAjustes }[visao](d);
    caixa.innerHTML = `<div class="${card}">
      <div class="flex flex-wrap items-center gap-3 mb-4">
        <h3 class="text-lg font-black text-slate-900 dark:text-white flex-1 min-w-[200px]"><i class="fa-solid fa-compass text-yellow-500 mr-2"></i>Plano inteligente</h3>
        <span class="text-xs font-bold">${energia}</span>
        <div class="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">${abas.map(([k, n]) => `<button data-visao="${k}" class="px-3 py-1 rounded-lg text-sm font-bold ${k === visao ? "bg-yellow-500 text-slate-950" : "text-slate-500 dark:text-slate-300"}">${n}</button>`).join("")}</div>
        <button id="pi-atualizar" title="Recalcular" class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500"><i class="fa-solid fa-arrows-rotate"></i></button></div>
      ${corpo}${["ajustes", "revisao"].includes(visao) ? "" : faltam(d.faltam)}</div>`;
    caixa.querySelectorAll("[data-visao]").forEach((b) => (b.onclick = () => { visao = b.dataset.visao; desenhar(caixa); }));
    caixa.querySelector("#pi-atualizar").onclick = () => { limpar(); desenhar(caixa, true); };
    if (visao === "hoje") {
      caixa.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => { const x = d.dia.blocos[b.dataset.ir]; irPara(x.acao, x.materia); }));
      const tempo = async (min) => {
        try { await P.tempoHoje(min); } catch (e) { return toast(e.message); }
        limpar(); toast(min == null ? "Hoje voltou às horas normais." : `Dia refeito para ${min} min.`);
        desenhar(caixa, true); Diagnostico.atualizar();
      };
      caixa.querySelector("#pi-tempo-refazer").onclick = () => tempo(Number(caixa.querySelector("#pi-tempo-hoje").value || 0));
      const normal = caixa.querySelector("#pi-tempo-normal");
      if (normal) normal.onclick = () => tempo(null);
    }
    if (visao === "semana") caixa.querySelector("#pi-aplicar").onclick = async () => {
      if (!confirm("Pôr as matérias desta semana nos Blocos 1 e 2 do Cronograma? (Dá para desfazer.)")) return;
      try { const novo = await P.aplicarPlanoNoCronograma(); try { db.cronograma = novo; renderCrono(); } catch (_) {} toast("Cronograma atualizado com o plano!"); }
      catch (e) { toast(e.message); }
    };
    if (visao === "ajustes") ligarAjustes(caixa, d, () => M.renderizar("aba-estudar"));
    if (visao === "revisao" && !rev.vista) {
      const responder = async (aplicar) => {
        try { await P.responderRevisaoSemana(aplicar); limpar(); toast(aplicar ? "Sugestão aplicada no plano!" : "Ok, plano mantido."); }
        catch (e) { return toast(e.message); }
        desenhar(caixa, true); Diagnostico.atualizar();
      };
      caixa.querySelector("#pi-rev-aplicar").onclick = () => responder(true);
      caixa.querySelector("#pi-rev-dispensar").onclick = () => responder(false);
    }
  }

  window.PlanoInteligente = {
    montar(caixa, abrir) { if (!caixa) return; irPara = abrir || irPara; desenhar(caixa); },
    limpar,
    abrirAjustes() { visao = "ajustes"; M.abrir("estudar"); },   // v2.9: atalho da Central de Ajustes
    abrirRevisao() { visao = "revisao"; M.abrir("estudar"); },   // v2.10: aviso da Visão Geral
    abrirHoje() { visao = "hoje"; limpar(); M.abrir("estudar"); },   // v2.13: "Pouco tempo hoje?" da IA Central
  };
})();
