/*
 * MÓDULO "EVOLUÇÃO": como está o seu estudo, com dados de todas as partes do programa
 * (horas, plano, check-in, simulados, treino, QConcursos, flashcards, caderno de erros, roteiro e etapas).
 * v2.5: tendências por semana, nota da prova (formato da banca de A Prova) com projeção até a prova, roteiro no tempo,
 * horas planejadas × feitas, energia × rendimento, erros anotados × revisados e situação dos tópicos.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const graficos = [];
  const COR = { amarelo: "#eab308", verde: "#10b981", azul: "#3b82f6", roxo: "#a855f7", vermelho: "#ef4444", cinza: "#64748b", laranja: "#f97316" };

  function grafico(id, cfg) {
    const el = document.getElementById(id);
    if (!el || typeof Chart === "undefined") return;
    graficos.push(new Chart(el, cfg));
  }
  const eixo = { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,.1)" } };
  const legenda = { labels: { color: "#cbd5e1", boxWidth: 12 } };
  const semana = (s) => M.fmtData(s).slice(0, 5);
  const vazio = (txt) => `<p class="text-slate-500 text-sm">${esc(txt)}</p>`;
  const sinal = (n) => (n > 0 ? "+" : "") + n;

  function rumoAProva(c) {
    if (c.atual === null) return vazio("Sem itens Certo/Errado suficientes no Treino (10+ por semana) para calcular a nota líquida.");
    const alvo = c.meta || c.minimo, p = c.projecao;
    const cor = (n) => (n >= alvo ? "text-emerald-400" : n >= c.minimo ? "text-yellow-400" : "text-red-400");
    // frase: quando a tendência alcança o mínimo/meta (projeção longa demais não é confiável — ver estudo.py)
    let frase = "Precisa de 3 semanas com dados para mostrar a tendência.";
    if (p) {
      const partes = [];
      if (c.atual >= alvo) partes.push(`Você já está acima ${c.meta ? "da sua meta" : "do mínimo"}. Mantenha.`);
      else if (p.por_semana <= 0) partes.push(`A tendência está ${p.por_semana < 0 ? "caindo" : "parada"}: no ritmo atual você não chega ${c.meta ? "à meta" : "ao mínimo"}.`);
      if (p.alcanca_minimo_em) partes.push(`No ritmo atual você alcança o mínimo (${c.minimo}) por volta de <b class="text-white">${M.fmtData(p.alcanca_minimo_em)}</b>.`);
      if (p.alcanca_meta_em) partes.push(`E a sua meta (${c.meta}) por volta de <b class="text-white">${M.fmtData(p.alcanca_meta_em)}</b>.`);
      if (p.nota === null && p.semanas_ate_prova > c.horizonte) partes.push(`A prova está a ${Math.round(p.semanas_ate_prova)} semanas: longe demais para prever a nota com poucas semanas de dados.`);
      frase = partes.join(" ");
    }
    return `<div class="grid grid-cols-3 gap-3 text-center mb-4">
        <div><div class="text-2xl font-black ${cor(c.atual)}">${c.atual}</div><div class="text-[11px] text-slate-500">${c.formato === "certo_errado" ? "nota líquida desta semana (em 100 itens)" : "% de acerto A–E desta semana"}</div></div>
        <div><div class="text-2xl font-black ${p ? (p.por_semana >= 0 ? "text-emerald-400" : "text-red-400") : "text-slate-500"}">${p ? sinal(p.por_semana) : "—"}</div><div class="text-[11px] text-slate-500">pontos por semana (tendência)</div></div>
        <div><div class="text-2xl font-black ${p && p.nota !== null ? cor(p.nota) : "text-slate-500"}">${p && p.nota !== null ? p.nota : "—"}</div><div class="text-[11px] text-slate-500">nota prevista no dia da prova${p && p.semanas_ate_prova ? ` (faltam ${Math.round(p.semanas_ate_prova)} sem.)` : ""}</div></div>
      </div>
      <p class="text-xs text-slate-400">${c.formato === "certo_errado" ? "Cebraspe: cada item errado anula um certo." : "Cesgranrio: errar não desconta; a nota é o % de acerto."} Mínimo: <b class="text-white">${c.minimo}</b>${c.meta ? ` · sua meta: <b class="text-white">${c.meta}</b>` : ""}. ${frase}</p>`;
  }

  function ritmoRoteiro(r) {
    if (!r.total) return vazio("Roteiro vazio.");
    const atrasado = r.necessario_por_semana && r.por_semana_28d < r.necessario_por_semana;
    return `<div class="grid grid-cols-2 gap-3 text-sm mt-3">
        <div class="p-3 rounded-xl bg-slate-800/60"><b class="text-white text-lg">${r.concluidas}/${r.total}</b><div class="text-[11px] text-slate-500">aulas concluídas</div></div>
        <div class="p-3 rounded-xl bg-slate-800/60"><b class="text-lg ${atrasado ? "text-red-400" : "text-emerald-400"}">${r.por_semana_28d}/sem</b><div class="text-[11px] text-slate-500">ritmo (últimos 28 dias)${r.necessario_por_semana ? ` · precisa ${r.necessario_por_semana}/sem` : ""}</div></div>
        <div class="p-3 rounded-xl bg-slate-800/60 col-span-2 text-slate-300">${r.fim_previsto
          ? `No ritmo atual o roteiro termina em <b class="${r.data_prova && r.fim_previsto > r.data_prova ? "text-red-400" : "text-emerald-400"}">${M.fmtData(r.fim_previsto)}</b>${r.data_prova ? ` (prova: ${M.fmtData(r.data_prova)})` : ""}. Conta com dias corridos, não só os dias em que você estudou.`
          : r.restantes ? "Nenhuma aula concluída nos últimos 28 dias: sem ritmo para projetar." : "Roteiro concluído! 🎉"}</div>
      </div>`;
  }

  function energiaRendimento(lista) {
    if (!lista.some((f) => f.dias)) return vazio("Sem check-ins suficientes ainda.");
    return `<table class="w-full text-sm"><thead><tr class="text-[11px] text-slate-500 uppercase"><th class="text-left py-1">Energia no check-in</th><th>dias</th><th>horas/dia</th><th>qualidade</th></tr></thead><tbody>
      ${lista.map((f) => `<tr class="border-t border-slate-800"><td class="py-2 font-bold text-white">${esc(f.faixa)}</td><td class="text-center text-slate-400">${f.dias}</td>
        <td class="text-center text-white">${f.horas_media ?? "—"}</td><td class="text-center text-white">${f.qualidade_media ?? "—"}</td></tr>`).join("")}
      </tbody></table><p class="text-[11px] text-slate-500 mt-2">Qualidade = nota da sessão no Boss Fight (0–100). Mostra em que estado você rende mais.</p>`;
  }

  // v2.36: vistas — Visão geral (gráficos), Raio-X (raiox.js) e Calendário (calendario.js)
  async function render(alvo) {
    graficos.splice(0).forEach((g) => { try { g.destroy(); } catch (_) {} });
    const vista = localStorage.getItem("EvolucaoVista") || "geral";
    const btn = (k, t) => `<button data-vista="${k}" class="px-4 py-2 rounded-xl text-sm font-black transition ${vista === k ? "bg-yellow-500 text-slate-950 shadow" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"}">${t}</button>`;
    alvo.innerHTML = `<div class="flex gap-2">${btn("geral", "📈 Visão geral")}${btn("raiox", "🔬 Raio-X")}${btn("calendario", "📅 Calendário")}${btn("tempo", "⏱ Tempo")}</div><div id="ev-corpo" class="space-y-6"></div>`;
    alvo.querySelectorAll("[data-vista]").forEach((b) => (b.onclick = () => { localStorage.setItem("EvolucaoVista", b.dataset.vista); render(alvo); }));
    const corpo = alvo.querySelector("#ev-corpo");
    if (vista === "raiox" && window.RaioX) return window.RaioX.render(corpo);
    if (vista === "calendario" && window.Calendario) return window.Calendario.render(corpo);
    if (vista === "tempo" && window.TempoDia) return window.TempoDia.render(corpo);
    return renderGeral(corpo);
  }

  async function renderGeral(alvo) {
    const ev = await P.evolucao();
    const t = ev.totais;
    const fc = ev.flashcards.reduce((a, r) => ({ total: a.total + r.total, dom: a.dom + r.dominados, hoje: a.hoje + r.hoje }), { total: 0, dom: 0, hoje: 0 });
    const tr = ev.treino.reduce((a, r) => ({ resp: a.resp + r.respondidas, ac: a.ac + r.acertos }), { resp: 0, ac: 0 });
    const pf = ev.plano_x_feito[ev.plano_x_feito.length - 1] || { feitas: 0, planejadas: 0 };
    const c = ev.nota_prova;
    const kpi = (v, rot, cor = "text-white") => `<div class="${card} !p-4"><div class="text-3xl font-black ${cor}">${v}</div><div class="text-xs text-slate-500 mt-1">${rot}</div></div>`;
    const h3 = (txt, sub) => `<h3 class="font-black text-white">${txt}</h3>${sub ? `<p class="text-[11px] text-slate-500 mb-3">${sub}</p>` : '<div class="mb-3"></div>'}`;

    alvo.innerHTML = `
      <div class="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4">
        ${kpi(t.horas_total + "h", "estudadas no total")}
        ${kpi(`${pf.feitas}<span class="text-base text-slate-500">/${pf.planejadas}h</span>`, "nesta semana (feitas/plano)", pf.feitas >= pf.planejadas ? "text-emerald-400" : "text-yellow-400")}
        ${kpi(c.atual ?? "—", c.formato === "certo_errado" ? "nota líquida C/E (100 itens)" : "% de acerto A–E (semana)", c.atual === null ? "text-slate-500" : c.atual >= c.minimo ? "text-emerald-400" : "text-red-400")}
        ${kpi(tr.resp ? Math.round((tr.ac / tr.resp) * 100) + "%" : "—", `acerto no treino (${tr.resp} resp.)`, "text-emerald-400")}
        ${kpi(ev.ritmo_roteiro.concluidas + "/" + ev.ritmo_roteiro.total, "aulas do roteiro", "text-blue-400")}
        ${kpi(fc.dom + "/" + fc.total, "flashcards dominados", "text-blue-400")}
        ${kpi(t.erros_pendentes, "erros para revisar", "text-orange-400")}
        ${kpi(ev.situacao_topicos["Revisão vencida"], "tópicos com revisão vencida", ev.situacao_topicos["Revisão vencida"] ? "text-red-400" : "text-emerald-400")}
      </div>
      ${ev.faltam.length ? `<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-200"><b>⚠ Faltam dados para algumas partes:</b>
        <ul class="list-disc ml-5 mt-1 text-amber-100/80">${ev.faltam.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>` : ""}
      <div class="grid lg:grid-cols-2 gap-6">
        <div class="${card}">${h3(c.formato === "certo_errado" ? "Rumo à prova (Cebraspe)" : "Rumo à prova (Cesgranrio)", c.formato === "certo_errado" ? "Nota líquida = certos − errados, nos itens Certo/Errado do Treino, por semana." : "% de acerto nas questões A–E do Treino, por semana (a banca vem de A Prova).")}
          ${rumoAProva(c)}<div class="h-48 mt-3"><canvas id="ev-cebraspe"></canvas></div></div>
        <div class="${card}">${h3("Horas: planejadas × feitas", "Planejadas pelo seu plano atual (Plano Inteligente), últimas 12 semanas.")}<div class="h-72"><canvas id="ev-plano"></canvas></div></div>
        <div class="${card}">${h3("Acerto por semana", "Treino do programa + resultados do QConcursos que você registrou.")}
          <div class="h-64">${ev.acerto_semanal.some((s) => s.feitas) ? '<canvas id="ev-acerto"></canvas>' : vazio("Nenhuma questão nas últimas 12 semanas.")}</div></div>
        <div class="${card}">${h3("Roteiro no tempo", "Aulas concluídas (acumulado).")}<div class="h-44"><canvas id="ev-roteiro"></canvas></div>${ritmoRoteiro(ev.ritmo_roteiro)}</div>
        <div class="${card}">${h3("Caderno de erros: anotados × revisados", "Revisados = marcados como REVISADO naquela semana.")}<div class="h-64"><canvas id="ev-erros-sem"></canvas></div></div>
        <div class="${card}">${h3("Energia × rendimento", "Último check-in de cada dia × horas e qualidade das sessões do dia.")}${energiaRendimento(ev.energia_rendimento)}</div>
        <div class="${card}">${h3("Tópicos do edital", "Situação das revisões espaçadas.")}<div class="h-56"><canvas id="ev-topicos"></canvas></div></div>
        <div class="${card}">${h3("Tópicos mais fracos", "Menor acerto, com pelo menos 5 questões feitas.")}
          <div class="space-y-3">${ev.topicos_fracos.map((x) => `<div><div class="flex justify-between text-sm"><span class="text-white font-bold truncate mr-2">${esc(x.materia)} · ${esc(x.assunto)}</span><span class="text-slate-400 whitespace-nowrap">${x.pct}% de ${x.feitas}</span></div>
            <div class="h-2 bg-slate-800 rounded-full"><div class="h-2 rounded-full ${x.pct >= 80 ? "bg-emerald-500" : x.pct >= 60 ? "bg-yellow-500" : "bg-red-500"}" style="width:${x.pct}%"></div></div></div>`).join("") || vazio("Ainda não há tópico com 5+ questões feitas.")}</div></div>
        <div class="${card}">${h3("Nota nos simulados (% de acerto bruto)", "Simulados de Cesgranrio (A–E) e Cebraspe (C/E) juntos — compare só a tendência.")}
          <div class="h-64">${ev.simulados.length ? '<canvas id="ev-sim"></canvas>' : vazio("Nenhum simulado registrado.")}</div></div>
        <div class="${card}">${h3("Acerto no treino por matéria")}
          <div class="space-y-3">${ev.treino.map((r) => { const p = r.respondidas ? Math.round((r.acertos / r.respondidas) * 100) : 0; return `
            <div><div class="flex justify-between text-sm"><span class="text-white font-bold">${esc(r.materia || "Sem matéria")}</span><span class="text-slate-400">${r.respondidas ? p + "% de " + r.respondidas : "não resolvidas"}</span></div>
            <div class="h-2 bg-slate-800 rounded-full"><div class="h-2 rounded-full ${p >= 80 ? "bg-emerald-500" : p >= 60 ? "bg-yellow-500" : "bg-red-500"}" style="width:${p}%"></div></div></div>`; }).join("") || vazio("Nenhuma questão no treino ainda.")}</div></div>
        <div class="${card}">${h3("Horas por matéria (12 semanas)")}<div class="h-64">${Object.keys(ev.horas_por_materia).length ? '<canvas id="ev-mat"></canvas>' : vazio("Sem horas registradas.")}</div></div>
        <div class="${card}">${h3("Flashcards por matéria")}
          <div class="space-y-3">${ev.flashcards.map((r) => `<div><div class="flex justify-between text-sm"><span class="text-white font-bold">${esc(r.materia)}</span>
            <span class="text-slate-400">${r.dominados} dominados · ${r.hoje} hoje · ${r.total} total</span></div>
            <div class="h-2 bg-slate-800 rounded-full"><div class="h-2 rounded-full bg-blue-500" style="width:${r.total ? (r.dominados / r.total) * 100 : 0}%"></div></div></div>`).join("") || vazio("Nenhum flashcard ainda.")}</div></div>
        <div class="${card}">${h3("Por que você erra (caderno de erros)")}<div class="h-64">${Object.keys(ev.erros_por_causa).length ? '<canvas id="ev-erros"></canvas>' : vazio("Caderno de erros vazio.")}</div></div>
        <div class="${card} lg:col-span-2">${h3('Etapas do "Estudar agora" concluídas (14 dias)')}<div class="h-48"><canvas id="ev-etapas"></canvas></div></div>
      </div>`;

    const opts = (extra = {}) => ({ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: eixo, y: { ...eixo, beginAtZero: true } }, ...extra });

    // Rumo à prova: nota por semana + linha do mínimo + ponto projetado
    const temNota = c.projecao && c.projecao.nota !== null;   // só desenha a projeção quando ela é confiável
    const labC = c.semanas.map((s) => semana(s.inicio)).concat(temNota ? ["prova"] : []);
    const linha = (v, cor, rot) => ({ label: rot, data: labC.map(() => v), borderColor: cor, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 });
    grafico("ev-cebraspe", { type: "line", data: { labels: labC, datasets: [
        { label: c.formato === "certo_errado" ? "nota líquida" : "% de acerto", data: c.semanas.map((s) => s.nota).concat(temNota ? [null] : []), borderColor: COR.verde, backgroundColor: COR.verde, spanGaps: true, tension: 0.3 },
        ...(temNota ? [{ label: "projeção", data: labC.map((_, i) => (i === labC.length - 1 ? c.projecao.nota : i === labC.length - 2 ? c.atual : null)), borderColor: COR.amarelo, borderDash: [3, 3], spanGaps: true }] : []),
        linha(c.minimo, COR.vermelho, "mínimo"), ...(c.meta ? [linha(c.meta, COR.azul, "meta")] : []) ] },
      options: { maintainAspectRatio: false, plugins: { legend: { ...legenda, position: "bottom" } }, scales: { x: eixo, y: { ...eixo, suggestedMin: 0, suggestedMax: 100 } } } });

    grafico("ev-plano", { type: "bar", data: { labels: ev.plano_x_feito.map((s) => semana(s.inicio)), datasets: [
        { label: "planejadas", data: ev.plano_x_feito.map((s) => s.planejadas), backgroundColor: "rgba(100,116,139,.5)", borderRadius: 6 },
        { label: "feitas", data: ev.plano_x_feito.map((s) => s.feitas), backgroundColor: COR.amarelo, borderRadius: 6 }] },
      options: opts({ plugins: { legend: { ...legenda, position: "bottom" } } }) });

    grafico("ev-acerto", { data: { labels: ev.acerto_semanal.map((s) => semana(s.inicio)), datasets: [
        { type: "line", label: "% de acerto", data: ev.acerto_semanal.map((s) => s.pct), borderColor: COR.verde, backgroundColor: COR.verde, yAxisID: "y", spanGaps: true, tension: 0.3 },
        { type: "bar", label: "questões feitas", data: ev.acerto_semanal.map((s) => s.feitas), backgroundColor: "rgba(59,130,246,.35)", borderRadius: 6, yAxisID: "y2" }] },
      options: { maintainAspectRatio: false, plugins: { legend: { ...legenda, position: "bottom" } },
        scales: { x: eixo, y: { ...eixo, min: 0, max: 100, position: "left" }, y2: { ...eixo, beginAtZero: true, position: "right", grid: { display: false } } } } });

    grafico("ev-roteiro", { type: "line", data: { labels: ev.roteiro_semanal.map((s) => semana(s.inicio)), datasets: [
        { data: ev.roteiro_semanal.map((s) => s.concluidas), borderColor: COR.azul, backgroundColor: "rgba(59,130,246,.2)", fill: true, tension: 0.3, stepped: false }] },
      options: opts() });

    grafico("ev-erros-sem", { type: "bar", data: { labels: ev.erros_semanal.map((s) => semana(s.inicio)), datasets: [
        { label: "anotados", data: ev.erros_semanal.map((s) => s.anotados), backgroundColor: COR.laranja, borderRadius: 6 },
        { label: "revisados", data: ev.erros_semanal.map((s) => s.revisados), backgroundColor: COR.verde, borderRadius: 6 }] },
      options: opts({ plugins: { legend: { ...legenda, position: "bottom" } } }) });

    grafico("ev-topicos", { type: "doughnut", data: { labels: Object.keys(ev.situacao_topicos), datasets: [
        { data: Object.values(ev.situacao_topicos), backgroundColor: [COR.cinza, COR.vermelho, COR.amarelo, COR.verde] }] },
      options: { maintainAspectRatio: false, plugins: { legend: { ...legenda, position: "right" } } } });

    grafico("ev-sim", { type: "line", data: { labels: ev.simulados.map((s) => s.nome), datasets: [{ data: ev.simulados.map((s) => s.pct), borderColor: COR.verde, backgroundColor: "rgba(16,185,129,.2)", fill: true, tension: 0.3 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: eixo, y: { ...eixo, min: 0, max: 100 } } } });
    grafico("ev-mat", { type: "bar", data: { labels: Object.keys(ev.horas_por_materia), datasets: [{ data: Object.values(ev.horas_por_materia), backgroundColor: COR.azul, borderRadius: 6 }] },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ...eixo, beginAtZero: true }, y: eixo } } });
    grafico("ev-erros", { type: "doughnut", data: { labels: Object.keys(ev.erros_por_causa), datasets: [{ data: Object.values(ev.erros_por_causa), backgroundColor: [COR.vermelho, COR.laranja, COR.amarelo, COR.azul, COR.roxo, COR.verde, COR.cinza] }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { color: "#cbd5e1" } } } } });
    grafico("ev-etapas", { type: "bar", data: { labels: ev.etapas_14_dias.map((d) => semana(d.data)), datasets: [{ data: ev.etapas_14_dias.map((d) => d.feitas), backgroundColor: COR.roxo, borderRadius: 6 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: eixo, y: { ...eixo, beginAtZero: true, ticks: { ...eixo.ticks, precision: 0 } } } } });
  }

  M.registrar({ id: "evolucao", ordem: 7, titulo: "Evolução", icone: "fa-chart-line", grupo: "Plano de Estudo", render,
    subtitulo: "Como está o seu estudo — e se o ritmo chega na prova.",
    ajuda: "Três vistas. Calendário: dias estudados com os horários, se trabalhou, sono, motivação, cansaço e insights. Raio-X: árvore do roteiro com seu acerto em cada aula (regra Cebraspe, múltipla escolha ou bruto), você (horas, procrastinação), prova, questões, causas dos erros e relações. Visão geral: junta tudo: nota líquida Cebraspe com projeção até a prova, horas planejadas × feitas, acerto por semana, roteiro no tempo, erros anotados × revisados, energia × rendimento, tópicos fracos, simulados, flashcards e etapas." });
})();
