/*
 * v2.36: RAIO-X (aba Evolução > Raio-X). Tudo sobre você, a prova, as questões, os erros e as relações entre eles.
 * A árvore segue a ordem do roteiro: cada bolinha é uma aula, a cor é o seu acerto nela.
 * O botão de regra muda TODAS as porcentagens: bruto, Cebraspe (errado anula certo) ou múltipla escolha (desconta o chute).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";

  const REGRAS = {
    bruto: { nome: "Acerto bruto", curto: "%", verde: 0.7, amarelo: 0.5,
      explica: "Acertos ÷ questões feitas. Não desconta nada." },
    certo_errado: { nome: "Cebraspe (Certo/Errado)", curto: "líq.", verde: 0.75, amarelo: 0.6,
      explica: "Cada item errado anula um certo: nota = certos − errados. Acertar 50% vale ZERO; 75% vale 50." },
    multipla: { nome: "Múltipla escolha (A–E)", curto: "líq.", verde: 0.7, amarelo: 0.5,
      explica: "Desconta o que se acertaria no chute (20%): (acerto − 20%) ÷ 80%. Acertar 20% vale zero." },
  };
  const CAUSA_INFO = {
    "Falta de Base Teórica": ["📚", "Não sabia o conteúdo.", "Volte à aula/resumo e faça questões fáceis do tema."],
    "Conversão de Unidade (SI)": ["📏", "Errou unidade (cm→m, L→m³, kN→N).", "Treine a tabela de conversões; escreva a unidade em cada passo."],
    "Interpretação Gráfico/Tabela": ["📊", "Leu errado gráfico ou tabela.", "Faça questões com gráficos; leia eixos e unidades antes."],
    "Erro de Conta": ["🧮", "Sabia, mas errou a conta.", "Refaça devagar e confira o resultado pela ordem de grandeza."],
    "Distração / Bobeira": ["😵", "Sabia, mas leu rápido.", "Leia o comando 2 vezes; sublinhe 'NÃO', 'EXCETO', 'INCORRETA'."],
    "Branco / Esquecimento": ["🫥", "Já viu, mas esqueceu.", "Flashcards e revisão espaçada do tema."],
    "Acerto por Intuição / Chute": ["🎲", "Acertou sem certeza.", "Revise como se fosse erro: na prova o chute pode não vir."],
    "Sem causa": ["❔", "Ainda não classificado.", "Escolha a causa abaixo: é ela que mostra o seu déficit."],
  };

  window.CAUSAS_ERRO = Object.keys(CAUSA_INFO).filter((c) => c !== "Sem causa");   // usada também no Raio-X da aula (roteiro.js)
  let regra = localStorage.getItem("RaioXRegra") || "";
  let dados = null;
  let fechadas = new Set(JSON.parse(localStorage.getItem("RaioXFechadas") || "[]"));

  // ---------------------------------------------------------------- contas
  const taxa = (a, q) => (q ? a / q : null);
  function valor(a, q) {
    const p = taxa(a, q);
    if (p === null) return null;
    if (regra === "certo_errado") return Math.round(100 * (2 * p - 1));
    if (regra === "multipla") return Math.round((100 * (p - 0.2)) / 0.8);
    return Math.round(100 * p);
  }
  const txt = (a, q) => { const v = valor(a, q); return v === null ? "—" : v + "%"; };
  function cor(a, q) {
    const p = taxa(a, q), R = REGRAS[regra];
    if (p === null) return { bg: "bg-slate-200 dark:bg-slate-800", tx: "text-slate-500", barra: "bg-slate-500", hex: "#64748b" };
    if (p >= R.verde) return { bg: "bg-emerald-500", tx: "text-emerald-500", barra: "bg-emerald-500", hex: "#10b981" };
    if (p >= R.amarelo) return { bg: "bg-orange-400", tx: "text-orange-400", barra: "bg-orange-400", hex: "#fb923c" };
    return { bg: "bg-red-500", tx: "text-red-500", barra: "bg-red-500", hex: "#ef4444" };
  }
  const soErros = (x) => x.q > 0 && x.a === 0 && x.q <= x.erros;   // só anotou erros: os acertos não foram contados
  const h3 = (t, sub) => `<h3 class="font-black text-slate-900 dark:text-white text-lg">${t}</h3>${sub ? `<p class="text-xs text-slate-500 mb-4">${sub}</p>` : '<div class="mb-4"></div>'}`;
  const vazio = (t) => `<p class="text-sm text-slate-500">${esc(t)}</p>`;
  const kpi = (v, rot, c = "text-slate-900 dark:text-white") => `<div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60"><div class="text-2xl font-black ${c}">${v}</div><div class="text-[11px] text-slate-500 mt-1">${rot}</div></div>`;
  const barra = (pct, c) => `<div class="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div class="h-2 rounded-full ${c} transition-all duration-700" style="width:${Math.max(0, Math.min(100, pct || 0))}%"></div></div>`;

  // ---------------------------------------------------------------- árvore
  function no(m, x) {
    const c = cor(x.a, x.q), se = soErros(x);
    const rotulo = (x.aula.match(/^(aula( extra)?\s*\d+|\d+)/i) || [x.aula.slice(0, 6)])[0].replace(/aula\s*/i, "A");
    const dica = `${x.aula}\n${x.q ? `${x.a}/${x.q} acertos · ${REGRAS[regra].nome}: ${txt(x.a, x.q)}` : "Nenhuma questão ainda"}${x.concluida ? "\n✓ aula concluída" : ""}${x.erros ? `\n${x.erros} erro(s) no caderno (${x.pendentes} pendente(s))${x.principal ? ` · causa principal: ${x.principal}` : ""}` : ""}${se ? "\n⚠ Só erros anotados: os acertos desta aula não foram contados." : ""}\nClique para o Raio-X da aula.`;
    const fundo = se ? "bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200" : x.q ? `${c.bg} text-white` : "bg-white dark:bg-slate-900 text-slate-400 border-2 border-dashed border-slate-300 dark:border-slate-600";
    return `<button data-aula="${esc(x.aula)}" data-mat="${esc(m)}" title="${esc(dica)}" class="rx-no group relative flex flex-col items-center w-16 shrink-0 focus:outline-none">
        <span class="relative w-12 h-12 rounded-full ${fundo} ${x.concluida ? "ring-4 ring-blue-500/40" : ""} flex items-center justify-center text-[11px] font-black shadow-md transition-transform duration-200 group-hover:scale-125 rx-pop">${se ? "?" : x.q ? txt(x.a, x.q) : "·"}
          ${x.pendentes ? `<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] leading-[18px] border-2 border-white dark:border-slate-900">${x.pendentes}</span>` : ""}
          ${x.concluida ? '<span class="absolute -bottom-1 -right-1 w-[18px] h-[18px] rounded-full bg-blue-500 text-white text-[9px] leading-[18px] border-2 border-white dark:border-slate-900">✓</span>' : ""}</span>
        <span class="mt-1 text-[10px] font-bold text-slate-500 leading-tight text-center line-clamp-2">${esc(rotulo)}</span></button>`;
  }

  function arvore(d) {
    if (!d.arvore.length) return vazio("Roteiro vazio.");
    return d.arvore.map((m) => {
      const c = cor(m.a, m.q), aberta = !fechadas.has(m.materia);
      const feitas = m.aulas.filter((x) => x.q).length;
      return `<div class="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button data-mat-toggle="${esc(m.materia)}" class="w-full flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left">
          <span title="${soErros(m) ? "Só erros anotados: os acertos desta matéria não foram contados" : ""}" class="w-14 h-14 rounded-2xl ${soErros(m) ? "bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-200" : m.q ? c.bg + " text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"} flex items-center justify-center font-black text-sm shrink-0">${soErros(m) ? "?" : txt(m.a, m.q)}</span>
          <span class="flex-1 min-w-0"><span class="flex justify-between items-baseline gap-2"><b class="text-slate-900 dark:text-white text-base truncate">${esc(m.materia)}</b>
            <span class="text-[11px] text-slate-500 whitespace-nowrap">${m.concluidas}/${m.aulas.length} aulas · ${feitas} com questões · ${m.erros} erros</span></span>
            <span class="block mt-2">${barra(m.aulas.length ? (100 * m.concluidas) / m.aulas.length : 0, "bg-blue-500")}</span>
            <span class="block text-[10px] text-slate-500 mt-1">${m.a}/${m.q} acertos nas questões ligadas às aulas</span></span>
          <i class="fa-solid fa-chevron-${aberta ? "up" : "down"} text-slate-400"></i></button>
        ${aberta ? `<div class="p-4 overflow-x-auto custom-scrollbar"><div class="relative flex gap-1 items-start min-w-max">
            <div class="absolute left-8 right-8 top-6 h-1 rounded-full bg-gradient-to-r from-slate-300 via-slate-300 to-slate-300 dark:from-slate-700 dark:to-slate-700"></div>
            ${m.aulas.map((x) => no(m.materia, x)).join("")}</div></div>` : ""}</div>`;
    }).join("");
  }

  // ---------------------------------------------------------------- você
  function voce(v) {
    const maxDia = Math.max(...v.por_dia_semana.map((d) => d.horas), 0.1);
    const origem = Object.entries(v.por_origem).sort((a, b) => b[1] - a[1]);
    const totO = origem.reduce((s, [, h]) => s + h, 0) || 1;
    return `<div class="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        ${kpi(v.horas_total + "h", "estudadas no total")}
        ${kpi(v.horas_7d + "h", "nos últimos 7 dias", v.horas_7d >= 10 ? "text-emerald-500" : "text-orange-400")}
        ${kpi(v.horas_30d + "h", "nos últimos 30 dias")}
        ${kpi(v.foco_h + "h", "de foco no Boss Fight", "text-emerald-500")}
        ${kpi(`${v.procrastinacao_h}h`, `procrastinando (${v.pct_procrastinacao ?? 0}% das sessões)`, (v.pct_procrastinacao || 0) >= 15 ? "text-red-500" : "text-orange-400")}
        ${kpi(v.fugas, `fugas de foco em ${v.sessoes} sessões`, v.fugas ? "text-orange-400" : "text-emerald-500")}
        ${kpi(v.pausas_por_sessao ?? "—", "pausas por sessão")}
        ${kpi(v.sono_medio ?? "—", "sono médio (1–5, 14 check-ins)")}
        ${kpi(v.energia_media != null ? v.energia_media + "%" : "—", "energia média no check-in")}
      </div>
      <p class="text-[11px] text-slate-500 mb-4">"Procrastinando" = pausa além do combinado nas sessões do Boss Fight (overtime de pausa). Sessões marcadas como fraude não contam.</p>
      <div class="grid md:grid-cols-3 gap-5">
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Horas por dia da semana (média, 8 sem.)</div>
          <div class="flex items-end gap-2 h-32">${v.por_dia_semana.map((d) => `<div class="flex-1 flex flex-col items-center justify-end h-full" title="${d.horas}h">
            <div class="text-[10px] text-slate-500">${d.horas}</div><div class="w-full rounded-t-lg bg-orange-400 transition-all duration-700" style="height:${(100 * d.horas) / maxDia}%"></div>
            <div class="text-[10px] font-bold text-slate-500 mt-1">${d.dia}</div></div>`).join("")}</div></div>
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">De onde vêm suas horas</div>
          <div class="space-y-2">${origem.map(([o, h]) => `<div><div class="flex justify-between text-xs"><b class="text-slate-700 dark:text-slate-200">${esc(o)}</b><span class="text-slate-500">${h}h</span></div>${barra((100 * h) / totO, "bg-blue-500")}</div>`).join("") || vazio("Sem horas.")}</div></div>
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Por que você foge do foco</div>
          <div class="space-y-2">${Object.entries(v.motivos_fuga).map(([m, n]) => `<div class="flex justify-between text-sm"><span class="text-slate-700 dark:text-slate-200">${esc(m)}</span><b class="text-orange-400">${n}×</b></div>`).join("") || vazio("Nenhuma fuga registrada. 👏")}</div>
          <div class="text-xs font-black uppercase text-slate-500 mt-4 mb-2">Por período do dia</div>
          <table class="w-full text-xs"><tr class="text-slate-500"><th class="text-left">período</th><th>sessões</th><th>qualidade</th><th>fugas</th></tr>
          ${["Manhã", "Tarde", "Noite"].filter((p) => v.periodo[p]).map((p) => `<tr class="border-t border-slate-200 dark:border-slate-800"><td class="py-1 font-bold text-slate-700 dark:text-slate-200">${p}</td><td class="text-center">${v.periodo[p].sessoes}</td><td class="text-center">${v.periodo[p].qualidade}</td><td class="text-center">${v.periodo[p].pct_fuga}%</td></tr>`).join("")}</table></div>
      </div>`;
  }

  // ---------------------------------------------------------------- prova
  function prova(d) {
    const n = d.prova.nota;
    const corN = n.nota >= (n.meta || n.minimo) ? "text-emerald-500" : n.nota >= n.minimo ? "text-orange-400" : "text-red-500";
    return `<div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        ${kpi(d.dias_para_prova != null ? d.dias_para_prova : "—", "dias para a prova", "text-blue-500")}
        ${kpi(`${n.nota}<span class="text-sm text-slate-500">/${n.maxima}</span>`, "nota prevista se fosse hoje", corN)}
        ${kpi(n.minimo, "nota mínima")}${kpi(n.meta, "sua meta")}
      </div>
      ${n.eliminado_por.length ? `<p class="text-sm text-red-500 font-bold mb-3">⚠ Hoje você seria eliminado por: ${n.eliminado_por.map(esc).join(", ")}.</p>` : ""}
      <p class="text-[11px] text-slate-500 mb-3">Banca: ${esc(d.banca || "—")} · confiança da previsão: ${n.confianca}% (quanto da prova já tem dado seu).</p>
      <div class="grid md:grid-cols-2 gap-5">
        <div class="space-y-3">${n.materias.map((m) => `<div><div class="flex justify-between text-sm"><b class="text-slate-800 dark:text-white">${esc(m.materia)}</b>
            <span class="text-slate-500">${m.nota}/${m.itens} pts · ${m.pct}%${m.alavanca ? ` · alavanca: <i>${esc(m.alavanca)}</i>` : ""}</span></div>${barra(m.pct, m.pct >= 60 ? "bg-emerald-500" : m.pct >= 30 ? "bg-orange-400" : "bg-red-500")}</div>`).join("") || vazio("Cadastre as matérias e o nº de itens na aba A Prova.")}</div>
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Simulados (acerto bruto)</div>
          <div class="flex items-end gap-2 h-36">${d.prova.simulados.map((s) => `<div class="flex-1 flex flex-col items-center justify-end h-full" title="${esc(s.nome)} · ${esc(s.data)}">
            <div class="text-[10px] font-bold text-slate-500">${s.pct ?? "—"}%</div><div class="w-full rounded-t-lg ${(s.pct || 0) >= 70 ? "bg-emerald-500" : (s.pct || 0) >= 50 ? "bg-orange-400" : "bg-red-500"}" style="height:${s.pct || 0}%"></div>
            <div class="text-[9px] text-slate-500 mt-1 truncate w-full text-center">${esc(s.nome)}</div></div>`).join("") || vazio("Nenhum simulado registrado.")}</div></div>
      </div>`;
  }

  // ---------------------------------------------------------------- questões
  function questoes(d) {
    const linhas = d.questoes.filter((x) => x.q);
    if (!linhas.length) return vazio("Nenhuma questão registrada ainda.");
    const tot = linhas.reduce((s, x) => ({ q: s.q + x.q, a: s.a + x.a }), { q: 0, a: 0 });
    return `<div class="grid grid-cols-3 gap-3 mb-5">${kpi(tot.q, "questões feitas (todas as fontes)")}${kpi(tot.a, "acertos", "text-emerald-500")}${kpi(tot.q - tot.a, "erros", "text-red-500")}</div>
      <div class="space-y-4">${linhas.map((x) => { const c = cor(x.a, x.q); return `<div>
        <div class="flex justify-between items-baseline text-sm"><b class="text-slate-800 dark:text-white">${esc(x.materia)}</b>
          <span class="text-xs text-slate-500">${x.a} certas · ${x.q - x.a} erradas de ${x.q} → <b class="${c.tx} text-sm">${txt(x.a, x.q)}</b></span></div>
        <div class="flex h-4 rounded-full overflow-hidden mt-1 bg-slate-200 dark:bg-slate-800" title="verde = acertos, vermelho = erros">
          <div class="bg-emerald-500 transition-all duration-700" style="width:${(100 * x.a) / x.q}%"></div><div class="bg-red-500/80 transition-all duration-700" style="width:${(100 * (x.q - x.a)) / x.q}%"></div></div>
        <div class="text-[10px] text-slate-500 mt-1">Roteiro/Boss Fight: ${x.roteiro_a}/${x.roteiro_q} · Treino: ${x.treino_a}/${x.treino_q} · QConcursos: ${x.qc_a}/${x.qc_q}</div></div>`; }).join("")}</div>`;
  }

  // ---------------------------------------------------------------- taxonomia
  function taxonomia(t) {
    const causas = [...t.causas, "Sem causa"].filter((c) => t.total[c]);
    const mats = Object.keys(t.matriz).sort((a, b) => Object.values(t.matriz[b]).reduce((s, n) => s + n, 0) - Object.values(t.matriz[a]).reduce((s, n) => s + n, 0));
    const max = Math.max(1, ...mats.flatMap((m) => Object.values(t.matriz[m])));
    const total = Object.values(t.total).reduce((s, n) => s + n, 0);
    const opcoes = `<option value="">— escolha —</option>` + t.causas.map((c) => `<option>${esc(c)}</option>`).join("");
    return `<div class="grid md:grid-cols-2 gap-5 mb-6">
        <div class="space-y-2">${Object.entries(t.total).map(([c, n]) => { const i = CAUSA_INFO[c] || ["•", "", ""]; return `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <div class="flex justify-between text-sm"><b class="text-slate-800 dark:text-white">${i[0]} ${esc(c)}</b><span class="text-slate-500">${n} (${Math.round((100 * n) / total)}%) · ${t.pendentes[c] || 0} pendentes</span></div>
          ${barra((100 * n) / total, c === "Sem causa" ? "bg-slate-400" : "bg-red-500")}
          <div class="text-[11px] text-slate-500 mt-1">${esc(i[1])} <b class="text-slate-600 dark:text-slate-300">→ ${esc(i[2])}</b></div></div>`; }).join("") || vazio("Caderno de erros vazio.")}</div>
        <div class="overflow-x-auto"><div class="text-xs font-black uppercase text-slate-500 mb-2">Matéria × causa (onde está o déficit)</div>
          <table class="text-[11px] w-full"><tr><th></th>${causas.map((c) => `<th class="p-1 text-slate-500 font-bold" title="${esc(c)}">${(CAUSA_INFO[c] || ["•"])[0]}</th>`).join("")}</tr>
          ${mats.map((m) => `<tr><td class="pr-2 py-1 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">${esc(m)}</td>${causas.map((c) => { const n = t.matriz[m][c] || 0; return `<td class="p-0.5"><div title="${esc(m)} · ${esc(c)}: ${n}" class="h-8 min-w-[2rem] rounded-md flex items-center justify-center font-black ${n ? "text-white" : "text-slate-400"}" style="background:${n ? `rgba(239,68,68,${0.2 + (0.8 * n) / max})` : "transparent"}">${n || ""}</div></td>`; }).join("")}</tr>`).join("")}</table>
          <p class="text-[10px] text-slate-500 mt-2">Passe o mouse no ícone para ver a causa. Quanto mais vermelho, mais erros daquele tipo.</p></div>
      </div>
      <div class="flex flex-wrap items-center gap-3 mb-3"><b class="text-slate-800 dark:text-white">❔ Erros sem causa: ${t.sem_causa.length}</b>
        <button id="rx-arrumar" class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black">🧹 Arrumar caderno (liga às aulas e acerta os nomes das causas)</button>
        <span class="text-[11px] text-slate-500">Faz backup antes. Não apaga nem inventa causa.</span></div>
      ${t.sem_causa.length ? `<div class="max-h-80 overflow-y-auto custom-scrollbar space-y-2 pr-1">${t.sem_causa.map((e) => `<div class="flex flex-wrap md:flex-nowrap items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
          <span class="font-mono font-black text-slate-500">#${esc(e.questao)}</span><span class="flex-1 min-w-0"><b class="text-blue-500">${esc(e.materia)}</b> · <span class="text-slate-600 dark:text-slate-300">${esc(e.topico)}</span>
          ${e.obs && e.obs !== "-" ? `<span class="block text-slate-500 italic truncate">${esc(e.obs)}</span>` : ""}</span>
          <select data-classificar="${e.id}" class="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-1.5 text-xs">${opcoes}</select></div>`).join("")}</div>` : '<p class="text-sm text-emerald-500 font-bold">Todos os erros têm causa. 👏</p>'}`;
  }

  // ---------------------------------------------------------------- relações
  function relacoes(r) {
    const hx = r.horas_x_acerto.filter((x) => x.q || x.horas);
    const maxH = Math.max(1, ...hx.map((x) => x.horas));
    return `${r.frases.length ? `<div class="space-y-2 mb-5">${r.frases.map((f) => `<div class="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-sm text-slate-700 dark:text-blue-100">💡 ${esc(f)}</div>`).join("")}</div>` : ""}
      <div class="grid md:grid-cols-2 gap-5">
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Horas de estudo × acerto (por matéria)</div>
          <div class="space-y-3">${hx.map((x) => { const c = x.pct ? (x.pct >= 70 ? "text-emerald-500" : x.pct >= 50 ? "text-orange-400" : "text-red-500") : "text-slate-500"; return `<div>
            <div class="flex justify-between text-xs"><b class="text-slate-800 dark:text-white">${esc(x.materia)}</b><span class="text-slate-500">${x.horas}h · <b class="${c}">${x.pct ? x.pct + "% de acerto" : "sem acertos contados"}</b></span></div>
            ${barra((100 * x.horas) / maxH, "bg-blue-500")}</div>`; }).join("")}</div>
          <p class="text-[10px] text-slate-500 mt-2">Barra azul = horas. Muitas horas com acerto baixo: troque leitura por questões. Poucas horas e acerto baixo: falta estudar.</p></div>
        <div><div class="text-xs font-black uppercase text-slate-500 mb-2">Sono × qualidade da sessão</div>
          <div class="space-y-3">${r.sono_x_qualidade.map((s) => `<div><div class="flex justify-between text-xs"><b class="text-slate-800 dark:text-white">${esc(s.faixa)}</b><span class="text-slate-500">${s.sessoes} sessões · qualidade ${s.qualidade ?? "—"}</span></div>${barra(s.qualidade, "bg-purple-500")}</div>`).join("")}</div>
          <p class="text-[10px] text-slate-500 mt-2">Sono do check-in do dia × nota das sessões do Boss Fight naquele dia.</p></div>
      </div>`;
  }

  // ---------------------------------------------------------------- tela
  const SECOES = [["arvore", "🌳 Árvore do roteiro"], ["voce", "🙋 Você"], ["prova", "🎯 Prova"], ["questoes", "❓ Questões"], ["taxonomia", "🧬 Erros (taxonomia)"], ["relacoes", "🔗 Relações"]];

  function montar(alvo) {
    const d = dados, R = REGRAS[regra];
    alvo.innerHTML = `
      <div class="${card} !p-4 sticky top-0 z-10 backdrop-blur">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-black uppercase text-slate-500 mr-1">Regra das porcentagens:</span>
          ${Object.entries(REGRAS).map(([k, r]) => `<button data-regra="${k}" class="px-3 py-1.5 rounded-xl text-xs font-black transition ${k === regra ? "bg-yellow-500 text-slate-950 shadow" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"}">${r.nome}${k === d.formato ? " ★" : ""}</button>`).join("")}
          <span class="flex-1"></span>${SECOES.map(([id, t]) => `<a href="#rx-${id}" data-ir="${id}" class="text-[11px] font-bold text-blue-500 hover:underline">${t}</a>`).join('<span class="text-slate-400">·</span>')}
        </div>
        <p class="text-[11px] text-slate-500 mt-2"><b class="text-slate-700 dark:text-slate-200">${R.nome}:</b> ${R.explica} Verde a partir de ${Math.round(R.verde * 100)}% de acerto bruto, amarelo a partir de ${Math.round(R.amarelo * 100)}%. ★ = formato da sua prova.</p>
      </div>
      <div id="rx-arvore" class="${card}">${h3("🌳 Árvore do roteiro", "Na ordem do seu roteiro. Cada bolinha é uma aula: a cor é o seu acerto, o número vermelho são erros pendentes, o ✓ azul é aula concluída, tracejada = ainda sem questões, cinza com ? = só erros anotados (acertos não contados). Clique numa aula para o Raio-X dela.")}
        <div class="flex flex-wrap gap-3 text-[11px] text-slate-500 mb-4">
          <span><span class="inline-block w-3 h-3 rounded-full bg-emerald-500 align-middle"></span> domina</span>
          <span><span class="inline-block w-3 h-3 rounded-full bg-orange-400 align-middle"></span> quase lá</span>
          <span><span class="inline-block w-3 h-3 rounded-full bg-red-500 align-middle"></span> precisa reforçar</span>
          <span><span class="inline-block w-3 h-3 rounded-full border-2 border-dashed border-slate-400 align-middle"></span> sem questões</span></div>
        <div class="space-y-3">${arvore(d)}</div></div>
      <div id="rx-voce" class="${card}">${h3("🙋 Você", "Horas de estudo, foco, procrastinação e como você chega para estudar.")}${voce(d.voce)}</div>
      <div id="rx-prova" class="${card}">${h3("🎯 A prova", "Previsão da nota com o que você acerta hoje, e os simulados.")}${prova(d)}</div>
      <div id="rx-questoes" class="${card}">${h3("❓ Questões: acertos × erros", "Roteiro/Boss Fight + Treino do programa + QConcursos. O número em destaque segue a regra escolhida lá em cima.")}${questoes(d)}</div>
      <div id="rx-taxonomia" class="${card}">${h3("🧬 Por que você erra (taxonomia)", "Cada erro do caderno tem uma causa. A causa mostra o tipo de déficit e o que fazer.")}${taxonomia(d.taxonomia)}</div>
      <div id="rx-relacoes" class="${card}">${h3("🔗 Relações", "O que os seus dados mostram quando cruzados.")}${relacoes(d.relacoes)}</div>`;

    alvo.querySelectorAll("[data-regra]").forEach((b) => (b.onclick = () => { regra = b.dataset.regra; localStorage.setItem("RaioXRegra", regra); montar(alvo); }));
    alvo.querySelectorAll("[data-ir]").forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); alvo.querySelector("#rx-" + a.dataset.ir)?.scrollIntoView({ behavior: "smooth" }); }));
    alvo.querySelectorAll("[data-mat-toggle]").forEach((b) => (b.onclick = () => {
      const m = b.dataset.matToggle; fechadas.has(m) ? fechadas.delete(m) : fechadas.add(m);
      localStorage.setItem("RaioXFechadas", JSON.stringify([...fechadas])); montar(alvo);
    }));
    alvo.querySelectorAll(".rx-no").forEach((b) => (b.onclick = () => { if (typeof window.abrirRaioXAula === "function") window.abrirRaioXAula(b.dataset.mat, b.dataset.aula); }));
    alvo.querySelectorAll("[data-classificar]").forEach((s) => (s.onchange = async () => {
      if (!s.value) return;
      try { await P.classificarErro(Number(s.dataset.classificar), s.value);
        const e = (window.db?.erros || []).find((x) => x[8] === Number(s.dataset.classificar)); if (e) e[6] = s.value;
        M.toast("Causa salva!"); await carregar(alvo);
      } catch (e) { M.toast("Não consegui salvar: " + e.message); }
    }));
    const arr = alvo.querySelector("#rx-arrumar");
    if (arr) arr.onclick = async () => {
      if (!confirm("Arrumar o caderno de erros?\n\n• liga cada erro à aula certa do roteiro (o nome antigo fica na observação)\n• 'duvida' e 'Falta de Base / Treino' viram as causas oficiais\n• erros de Português marcados como 'Conversão de Unidade' voltam para 'sem causa' (o Treino marcava essa sozinho)\n\nFaz um backup antes. Nada é apagado.")) return;
      arr.disabled = true;
      try { const r = await P.arrumarErros();
        alert(`Pronto!\n\n${r.aulas} erro(s) ligados à aula do roteiro\n${r.causas} causa(s) corrigidas\n${r.sem_causa} erro(s) ainda sem causa (escolha na lista)\n${r.sem_aula} erro(s) sem aula correspondente no roteiro\n\nFeche e abra o programa para o Caderno de Erros mostrar os nomes novos.`);
        await carregar(alvo);
      } catch (e) { alert("Não consegui arrumar: " + e.message); arr.disabled = false; }
    };
  }

  async function carregar(alvo) {
    const y = window.scrollY;
    dados = await P.raioX();
    if (!REGRAS[regra]) regra = dados.formato === "multipla" ? "multipla" : "certo_errado";
    montar(alvo);
    window.scrollTo(0, y);
  }

  window.RaioX = { render: (alvo) => { alvo.innerHTML = '<p class="text-slate-500 p-6">Montando o Raio-X...</p>'; return carregar(alvo); } };
})();
