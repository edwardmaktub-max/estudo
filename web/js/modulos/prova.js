/*
 * MÓDULO "A PROVA": como a prova pontua, calculadora de acertos, divisão das horas e backup.
 * MÓDULO "DIA DA PROVA": contagem regressiva, folha de véspera e checklist.
 * Os números (questões, pontos, nota mínima) são seus: preencha em "Editar".
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const n = (x) => Number(x) || 0;
  const fmt = (x) => n(x).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

  function diasAte(iso) {
    if (!iso) return null;
    const alvo = new Date(iso + "T00:00:00"), hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    return Math.round((alvo - hoje) / 86400000);
  }

  // ------------------------------------------------------------------ A PROVA
  let cfg = null;
  let acertos = {};   // calculadora (só na tela)

  async function renderProva(alvo) {
    cfg = await P.provaConfig();
    M.cache.disciplinas = cfg.disciplinas;
    const ds = cfg.disciplinas;
    const totalQ = ds.reduce((s, d) => s + n(d.questoes), 0);
    const totalPts = ds.reduce((s, d) => s + n(d.questoes) * n(d.pontos), 0);
    const faltam = diasAte(cfg.data_prova);
    const grupos = {};
    ds.forEach((d) => { const g = d.grupo || "Sem grupo"; grupos[g] = (grupos[g] || 0) + n(d.questoes) * n(d.pontos); });
    const cores = ["bg-yellow-500", "bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-red-500", "bg-cyan-500"];
    const configurada = totalPts > 0;

    alvo.innerHTML = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="${card} ${faltam !== null && faltam >= 0 ? "!bg-yellow-500 !border-yellow-400" : ""}">
          <div class="text-3xl font-black ${faltam !== null && faltam >= 0 ? "text-slate-950" : "text-white"}">${faltam === null ? "—" : faltam < 0 ? "já foi" : faltam === 0 ? "HOJE" : faltam + " dias"}</div>
          <div class="text-xs ${faltam !== null && faltam >= 0 ? "text-slate-900" : "text-slate-500"} mt-1">${cfg.data_prova ? "até a prova, " + M.fmtData(cfg.data_prova) + (cfg.hora_prova ? " às " + esc(cfg.hora_prova) : "") : "defina a data da prova"}</div></div>
        <div class="${card}"><div class="text-3xl font-black text-white">${totalQ || "—"}</div><div class="text-xs text-slate-500 mt-1">questões · ${fmt(totalPts)} pontos</div></div>
        <div class="${card}"><div class="text-3xl font-black text-white">${fmt(cfg.nota_minima) || "—"}</div><div class="text-xs text-slate-500 mt-1">mínimo para não ser eliminado</div></div>
        <div class="${card}"><div class="text-3xl font-black text-emerald-400">${fmt(cfg.nota_meta) || "—"}</div><div class="text-xs text-slate-500 mt-1">sua meta</div></div>
      </div>

      <div class="${card}">
        <div class="flex justify-between items-start gap-3 flex-wrap">
          <div><div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">${esc(cfg.concurso)} · ${esc(cfg.banca)}</div>
          <h3 class="text-xl font-black text-white">${esc(cfg.cargo)}</h3></div>
          <button id="pv-editar" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold hover:bg-slate-700"><i class="fa-solid fa-pen mr-2"></i>Editar dados da prova</button>
        </div>
        ${cfg.observacoes ? `<div class="mt-4 text-sm text-slate-300 whitespace-pre-line">${esc(cfg.observacoes)}</div>` : ""}
      </div>

      <div class="${card}">
        <div class="flex justify-between items-center mb-4 flex-wrap gap-2">
          <div><div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">Como a prova pontua</div>
          <h3 class="text-xl font-black text-white">Disciplinas e pesos</h3></div>
          <div class="flex gap-2"><button id="pv-add" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold"><i class="fa-solid fa-plus mr-1"></i>Disciplina</button>
          <button id="pv-salvar" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar tabela</button></div>
        </div>
        ${configurada ? `<div class="flex h-4 rounded-full overflow-hidden mb-2">${Object.entries(grupos).map(([g, v], i) => `<div class="${cores[i % cores.length]}" style="width:${(v / totalPts) * 100}%" title="${esc(g)}"></div>`).join("")}</div>
        <div class="flex flex-wrap gap-4 text-xs text-slate-400 mb-4">${Object.entries(grupos).map(([g, v], i) => `<span><span class="inline-block w-3 h-3 rounded ${cores[i % cores.length]} mr-1 align-middle"></span>${esc(g)} · ${fmt(v)} pts (${Math.round((v / totalPts) * 100)}%)</span>`).join("")}</div>` :
        `<div class="p-4 mb-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 text-sm">Preencha quantas questões cada disciplina tem e quanto vale cada uma (do edital). A calculadora e a divisão de horas usam esses números.</div>`}
        <div class="overflow-x-auto"><table class="w-full text-sm">
          <thead><tr class="text-[10px] uppercase tracking-wider text-slate-500 text-left">
            <th class="p-2">Disciplina</th><th class="p-2">Grupo</th><th class="p-2 w-24">Questões</th><th class="p-2 w-24">Pts/questão</th><th class="p-2 w-24">Mín. acertos</th><th class="p-2 w-20 text-right">Máximo</th><th></th></tr></thead>
          <tbody id="pv-tabela">${ds.map((d, i) => linhaDisc(d, i)).join("")}</tbody></table></div>
      </div>

      <div class="grid lg:grid-cols-2 gap-6">
        <div class="${card}">
          <div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">Calculadora</div>
          <h3 class="text-xl font-black text-white mb-1">Quantas você precisa acertar</h3>
          <p class="text-xs text-slate-500 mb-4">Digite seus acertos por disciplina (use depois de cada simulado).</p>
          <div class="space-y-2" id="pv-calc">${ds.filter((d) => n(d.questoes) > 0).map((d) => `
            <div class="flex items-center gap-3"><div class="flex-1"><div class="text-sm font-bold text-white">${esc(d.nome)}</div>
            <div class="text-[11px] text-slate-500">${esc(d.grupo || "")} · ${fmt(d.pontos)} pt cada</div></div>
            <input type="number" min="0" max="${n(d.questoes)}" data-disc="${esc(d.nome)}" value="${acertos[d.nome] ?? ""}" class="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-right">
            <span class="text-slate-500 text-sm w-10">/ ${n(d.questoes)}</span></div>`).join("") || '<p class="text-sm text-slate-500">Preencha a tabela de disciplinas primeiro.</p>'}</div>
          <div id="pv-resultado" class="mt-5"></div>
        </div>
        <div class="${card}">
          <div class="text-[11px] font-black text-yellow-500 uppercase tracking-widest">Divisão do tempo</div>
          <h3 class="text-xl font-black text-white mb-1">Onde colocar as horas</h3>
          <p class="text-xs text-slate-500 mb-4">${fmt(cfg.horas_semana)}h por semana, ${fmt(cfg.reserva_revisao_pct)}% reservados para flashcards, erros e revisão; o resto proporcional ao peso de cada disciplina na nota.</p>
          <div id="pv-horas" class="space-y-3">${divisaoHoras()}</div>
        </div>
      </div>

      <div class="${card}" id="pv-backup"></div>`;

    alvo.querySelector("#pv-editar").onclick = editarGeral;
    alvo.querySelector("#pv-add").onclick = () => { coletarTabela(); cfg.disciplinas.push({ nome: "", grupo: "", questoes: 0, pontos: 0, minimo: 0 }); salvarCfg(false); };
    alvo.querySelector("#pv-salvar").onclick = () => { coletarTabela(); salvarCfg(true); };
    alvo.querySelector("#pv-tabela").addEventListener("click", (e) => {
      const b = e.target.closest("[data-remover]"); if (!b) return;
      coletarTabela(); cfg.disciplinas.splice(Number(b.dataset.remover), 1); salvarCfg(false);
    });
    alvo.querySelectorAll("#pv-calc input").forEach((i) => i.addEventListener("input", () => { acertos[i.dataset.disc] = i.value; calcular(); }));
    calcular();
    renderBackup(alvo.querySelector("#pv-backup"));
  }

  function linhaDisc(d, i) {
    const inp = (campo, tipo, extra = "") => `<input data-i="${i}" data-c="${campo}" type="${tipo}" value="${esc(d[campo] ?? "")}" ${extra} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white">`;
    return `<tr class="border-t border-slate-800">
      <td class="p-1">${inp("nome", "text")}</td>
      <td class="p-1">${inp("grupo", "text", 'placeholder="Ex.: Básicos"')}</td>
      <td class="p-1">${inp("questoes", "number", 'min="0"')}</td>
      <td class="p-1">${inp("pontos", "number", 'step="any" min="0"')}</td>
      <td class="p-1">${inp("minimo", "number", 'min="0"')}</td>
      <td class="p-1 text-right font-bold text-white">${fmt(n(d.questoes) * n(d.pontos))}</td>
      <td class="p-1 text-right"><button data-remover="${i}" class="text-slate-600 hover:text-red-400 px-2"><i class="fa-solid fa-trash"></i></button></td></tr>`;
  }

  function coletarTabela() {
    document.querySelectorAll("#pv-tabela [data-c]").forEach((inp) => {
      const d = cfg.disciplinas[Number(inp.dataset.i)];
      d[inp.dataset.c] = inp.type === "number" ? Number(inp.value || 0) : inp.value.trim();
    });
    cfg.disciplinas = cfg.disciplinas.filter((d, i, arr) => d.nome || i === arr.length - 1);
  }

  async function salvarCfg(avisar) {
    await P.salvarConfig("prova", cfg);
    if (avisar) toast("Prova salva!");
    M.renderizar("aba-prova");
  }

  function editarGeral() {
    M.editar({
      titulo: "Dados da prova",
      valores: cfg,
      campos: [
        { nome: "concurso", rotulo: "Concurso" },
        { nome: "cargo", rotulo: "Cargo / ênfase" },
        { nome: "banca", rotulo: "Banca", dica: "Cebraspe = Certo/Errado (errado desconta). Cesgranrio = múltipla escolha (sem desconto). A nota prevista e o simulador seguem isso." },
        { nome: "data_prova", rotulo: "Data da prova", tipo: "data" },
        { nome: "data_estimada", rotulo: "Essa data é palpite?", tipo: "select", opcoes: [["false", "Não, é a oficial"], ["true", "Sim, é palpite"]] },
        { nome: "hora_prova", rotulo: "Horário", dica: "Ex.: 8h" },
        { nome: "nota_maxima", rotulo: "Nota máxima", tipo: "numero" },
        { nome: "nota_minima", rotulo: "Nota mínima (eliminação)", tipo: "numero" },
        { nome: "nota_meta", rotulo: "Sua meta de nota", tipo: "numero" },
        { nome: "zero_elimina", rotulo: "Zerar uma disciplina elimina?", tipo: "select", opcoes: [["false", "Não"], ["true", "Sim"]] },
        { nome: "horas_semana", rotulo: "Horas de estudo por semana", tipo: "numero" },
        { nome: "reserva_revisao_pct", rotulo: "% das horas para flashcards/erros/revisão", tipo: "numero" },
        { nome: "observacoes", rotulo: "Anotações (datas do edital, vagas, regras de desempate...)", tipo: "area" },
      ],
      aoSalvar: async (d) => { Object.assign(cfg, d, { zero_elimina: String(d.zero_elimina) === "true", data_estimada: String(d.data_estimada) === "true" }); await salvarCfg(true); },
    });
  }

  function calcular() {
    const res = document.getElementById("pv-resultado");
    if (!res || !cfg) return;
    let nota = 0, motivos = [];
    const grupos = {};
    cfg.disciplinas.filter((d) => n(d.questoes) > 0).forEach((d) => {
      const a = Math.min(n(acertos[d.nome]), n(d.questoes));
      const pts = a * n(d.pontos);
      nota += pts;
      const g = d.grupo || "Total";
      grupos[g] = grupos[g] || [0, 0]; grupos[g][0] += pts; grupos[g][1] += n(d.questoes) * n(d.pontos);
      if (cfg.zero_elimina && acertos[d.nome] !== undefined && acertos[d.nome] !== "" && a === 0) motivos.push(`zerou ${d.nome}`);
      if (n(d.minimo) > 0 && acertos[d.nome] !== undefined && acertos[d.nome] !== "" && a < n(d.minimo)) motivos.push(`${d.nome} abaixo de ${d.minimo} acertos`);
    });
    if (n(cfg.nota_minima) && nota < n(cfg.nota_minima)) motivos.unshift(`nota abaixo de ${fmt(cfg.nota_minima)}`);
    const max = n(cfg.nota_maxima) || 100;
    const status = motivos.length ? ["ELIMINADO", "text-red-400"] : (n(cfg.nota_meta) && nota >= n(cfg.nota_meta)) ? ["META ATINGIDA", "text-emerald-400"] : ["CLASSIFICADO", "text-yellow-400"];
    const pos = (v) => Math.min(100, (n(v) / max) * 100);
    res.innerHTML = `<div class="flex items-end justify-between"><div class="text-xs font-black ${status[1]} tracking-widest">${status[0]}</div>
      <div class="text-4xl font-black text-white">${fmt(nota)}</div></div>
      <div class="relative h-3 bg-slate-800 rounded-full mt-2"><div class="absolute h-3 rounded-full bg-yellow-500" style="width:${pos(nota)}%"></div>
      ${n(cfg.nota_minima) ? `<div class="absolute -top-1 h-5 w-0.5 bg-red-500" style="left:${pos(cfg.nota_minima)}%" title="mínimo"></div>` : ""}
      ${n(cfg.nota_meta) ? `<div class="absolute -top-1 h-5 w-0.5 bg-emerald-400" style="left:${pos(cfg.nota_meta)}%" title="meta"></div>` : ""}</div>
      <div class="text-xs text-slate-400 mt-2">${Object.entries(grupos).map(([g, v]) => `${esc(g)} ${fmt(v[0])} de ${fmt(v[1])}`).join(" · ")}</div>
      ${motivos.length ? `<div class="text-xs text-red-300 mt-2">Motivo: ${esc(motivos.join("; "))}</div>` : ""}`;
  }

  function divisaoHoras() {
    const ds = cfg.disciplinas.filter((d) => n(d.questoes) * n(d.pontos) > 0);
    const total = ds.reduce((s, d) => s + n(d.questoes) * n(d.pontos), 0);
    if (!total) return '<p class="text-sm text-slate-500">Preencha a tabela de disciplinas para calcular.</p>';
    const horas = n(cfg.horas_semana), reserva = horas * n(cfg.reserva_revisao_pct) / 100, util = horas - reserva;
    const linha = (nome, h, pct, cor) => `<div><div class="flex justify-between text-sm"><span class="font-bold text-white">${esc(nome)}</span>
      <span class="text-slate-400">${Math.round(pct)}% · ${fmt(h)}h/sem</span></div>
      <div class="h-2 bg-slate-800 rounded-full mt-1"><div class="h-2 rounded-full ${cor}" style="width:${pct}%"></div></div></div>`;
    return ds.sort((a, b) => n(b.questoes) * n(b.pontos) - n(a.questoes) * n(a.pontos))
      .map((d) => { const p = n(d.questoes) * n(d.pontos) / total; return linha(d.nome, util * p, (util * p / horas) * 100, "bg-yellow-500"); }).join("")
      + (reserva ? linha("Flashcards, erros e revisão", reserva, (reserva / horas) * 100, "bg-blue-500") : "");
  }

  // ------------------------------------------------------------------ BACKUP
  async function renderBackup(alvo) {
    const info = await P.infoBackup();
    alvo.innerHTML = `<div class="flex flex-wrap justify-between items-center gap-4">
      <div><h3 class="text-lg font-black text-white"><i class="fa-solid fa-floppy-disk text-yellow-500 mr-2"></i>Backup do progresso</h3>
      <p class="text-sm ${info ? "text-slate-400" : "text-orange-400"}">${info ? "Último backup manual: " + esc(info.quando) : "Você ainda não fez nenhum backup manual."} O programa também guarda uma cópia automática por dia.</p></div>
      <div class="flex gap-2 flex-wrap">
        <button id="bk-fazer" class="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black">Fazer backup agora</button>
        <label class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold cursor-pointer">Restaurar de arquivo<input id="bk-arquivo" type="file" accept=".db" class="hidden"></label>
        <button id="bk-pasta" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold">Abrir pasta dos dados</button>
      </div></div>`;
    alvo.querySelector("#bk-fazer").onclick = async () => { try { const r = await P.exportarBackup(); toast("Backup criado: " + r.arquivo.split(/[\\/]/).pop()); } catch (e) { toast("⚠️ " + e.message); } renderBackup(alvo); };
    alvo.querySelector("#bk-pasta").onclick = () => P.abrirPastaDados().catch((e) => toast("⚠️ " + e.message));
    alvo.querySelector("#bk-arquivo").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (!confirm(`Substituir TODOS os dados atuais pelo backup "${f.name}"?\n(Uma cópia dos dados atuais é guardada antes.)`)) return;
      const leitor = new FileReader();
      leitor.onload = async () => {
        try { await P.restaurarBackup(leitor.result); alert("Backup restaurado! O programa vai recarregar."); location.reload(); }
        catch (err) { alert("Não consegui restaurar: " + err.message); }
      };
      leitor.readAsDataURL(f);
    };
  }

  // ------------------------------------------------------------------ DIA DA PROVA
  async function renderDia(alvo) {
    const [pc, folha, check] = await Promise.all([P.provaConfig(), P.lerConfig("folha_vespera", ""), P.lerConfig("checklist_prova", null)]);
    const itens = check || [
      { texto: "Documento oficial com foto", ok: false }, { texto: "Caneta esferográfica de tinta preta, corpo transparente", ok: false },
      { texto: "Cartão de confirmação / local da prova conferido", ok: false }, { texto: "Água e lanche permitidos pelo edital", ok: false },
      { texto: "Trajeto e horário de saída planejados", ok: false },
    ];
    const faltam = diasAte(pc.data_prova);
    alvo.innerHTML = `
      <div class="${card} text-center"><div class="text-5xl font-black text-white">${faltam === null ? "—" : faltam < 0 ? "Prova realizada" : faltam === 0 ? "É HOJE!" : faltam + " dias"}</div>
        <div class="text-slate-400 mt-1">${pc.data_prova ? M.fmtData(pc.data_prova) + (pc.hora_prova ? " · " + esc(pc.hora_prova) : "") : "Defina a data em A Prova → Editar dados da prova"}</div></div>
      <div class="grid lg:grid-cols-2 gap-6">
        <div class="${card}"><div class="flex justify-between items-center mb-3"><h3 class="text-lg font-black text-white">Folha de véspera</h3>
          <div class="flex gap-2"><button id="dp-salvar" class="px-3 py-1.5 rounded-lg bg-yellow-500 text-slate-950 font-black text-sm">Salvar</button>
          <button id="dp-exportar" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-sm">Salvar como arquivo</button>
          <button id="dp-imprimir" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-sm">Imprimir</button></div></div>
          <p class="text-xs text-slate-500 mb-2">Fórmulas, macetes e o que você mais erra, para reler na véspera. Aceita # títulos e - listas.</p>
          <textarea id="dp-folha" rows="16" class="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white font-mono text-sm">${esc(folha || "")}</textarea></div>
        <div class="${card}"><div class="flex justify-between items-center mb-3"><h3 class="text-lg font-black text-white">Checklist do dia</h3>
          <button id="dp-limpar" class="text-xs text-slate-500 hover:text-white">Desmarcar tudo</button></div>
          <div id="dp-itens" class="space-y-2">${itens.map((it, i) => `<label class="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 cursor-pointer">
            <input type="checkbox" data-i="${i}" ${it.ok ? "checked" : ""} class="w-5 h-5 accent-yellow-500"><span class="flex-1 ${it.ok ? "line-through text-slate-500" : "text-white"}">${esc(it.texto)}</span>
            <button data-rem="${i}" class="text-slate-600 hover:text-red-400"><i class="fa-solid fa-xmark"></i></button></label>`).join("")}</div>
          <div class="flex gap-2 mt-3"><input id="dp-novo" placeholder="Novo item" class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
          <button id="dp-add" class="px-4 rounded-xl bg-slate-800 text-white font-bold">Adicionar</button></div></div>
      </div>`;
    const salvarItens = async () => { await P.salvarConfig("checklist_prova", itens); renderDia(alvo); };
    alvo.querySelector("#dp-salvar").onclick = async () => { await P.salvarConfig("folha_vespera", alvo.querySelector("#dp-folha").value); toast("Folha salva!"); };
    alvo.querySelector("#dp-exportar").onclick = async () => { const v = alvo.querySelector("#dp-folha").value; await P.salvarConfig("folha_vespera", v); await P.exportarTexto("folha_de_vespera", v).catch((e) => toast("⚠️ " + e.message)); };
    alvo.querySelector("#dp-imprimir").onclick = () => {
      const w = window.open("", "_blank");
      if (!w) return toast("Use 'Salvar como arquivo' e imprima pelo Bloco de Notas.");
      w.document.write(`<html><head><title>Folha de véspera</title></head><body style="font-family:sans-serif;padding:24px">${M.markdown(alvo.querySelector("#dp-folha").value)}</body></html>`);
      w.document.close(); w.print();
    };
    alvo.querySelector("#dp-itens").addEventListener("change", (e) => { const i = e.target.dataset.i; if (i !== undefined) { itens[i].ok = e.target.checked; salvarItens(); } });
    alvo.querySelector("#dp-itens").addEventListener("click", (e) => { const b = e.target.closest("[data-rem]"); if (b) { e.preventDefault(); itens.splice(Number(b.dataset.rem), 1); salvarItens(); } });
    alvo.querySelector("#dp-add").onclick = () => { const v = alvo.querySelector("#dp-novo").value.trim(); if (v) { itens.push({ texto: v, ok: false }); salvarItens(); } };
    alvo.querySelector("#dp-limpar").onclick = () => { itens.forEach((i) => (i.ok = false)); salvarItens(); };
  }

  M.registrar({ id: "prova", ordem: 2, titulo: "A Prova", icone: "fa-scale-balanced", grupo: "Plano de Estudo", render: renderProva,
    subtitulo: "Como a prova pontua, calculadora de acertos, divisão das horas e backup.",
    ajuda: "Cadastre as disciplinas do edital com número de questões e pontos. A calculadora mostra sua nota e se você passaria; a divisão de horas distribui sua semana pelo peso de cada matéria. Aqui também fica o backup." });
  M.registrar({ id: "diaprova", titulo: "Dia da Prova", icone: "fa-flag-checkered", grupo: "Plano de Estudo", ordem: 99, render: renderDia,
    subtitulo: "Contagem regressiva, folha de véspera e checklist.",
    ajuda: "Escreva sua folha de véspera (fórmulas, macetes, pegadinhas) e confira o checklist do que levar no dia." });
})();
