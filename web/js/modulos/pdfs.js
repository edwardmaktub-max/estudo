/*
 * PDFs do computador (v2.79): abrir a aula na página onde parou, sumário clicável, atalhos para
 * exercícios/gabarito, busca nos índices e "está no PDF X, pág. Y" no mapa mental.
 * O link do Drive continua como reserva quando a aula não tem PDF na pasta.
 */
(function () {
  const P = () => window.programa;
  const esc = window.esc;
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const avisar = (m) => (typeof mostrarToast === "function" ? mostrarToast(m) : alert(m));
  const erroTxt = (e) => (e && e.message) || String(e);
  let dados = null, promessa = null;

  function carregar(recarregar) {
    if (dados && !recarregar) return Promise.resolve(dados);
    if (!promessa || recarregar) {
      promessa = P().pdfsLocais(!!recarregar).then((d) => {
        d.porRel = Object.fromEntries(d.pdfs.map((p) => [p.rel, p]));
        if (d.novos && d.novos.length) avisar(`📄 ${d.novos.length} PDF${d.novos.length > 1 ? "s novos" : " novo"} na pasta: ${d.novos.slice(0, 3).join(", ")}${d.novos.length > 3 ? "…" : ""}`);
        dados = d; promessa = null; return d;
      }).catch((e) => { promessa = null; throw e; });
    }
    return promessa;
  }
  const pdfDaAula = (linha) => (dados ? dados.porRel[dados.aulas[linha]] : null);
  const temPdf = (linha) => !!pdfDaAula(linha);
  const exercicios = (pdf) => pdf.sumario.find((s) => /exerc|quest(o|õ)es|lista de/i.test(s.t));
  const gabarito = (pdf) => pdf.sumario.find((s) => /gabarito/i.test(s.t));
  // páginas de um capítulo: até o próximo item do mesmo nível (ou acima)
  function faixa(pdf, i) {
    const s = pdf.sumario[i], prox = pdf.sumario.slice(i + 1).find((x) => x.n <= s.n);
    return [s.p, Math.max(s.p, (prox ? prox.p : pdf.paginas + 1) - 1)];
  }
  function progressoCap(pdf) {
    const lidos = new Set((dados.lidos[pdf.rel] || []).filter((i) => i < pdf.sumario.length)), pags = new Set();
    lidos.forEach((i) => { const [a, b] = faixa(pdf, i); for (let p = a; p <= b; p++) pags.add(p); });
    return { lidos, faltam: Math.max(0, pdf.paginas - pags.size) };
  }

  function abrir(rel, pagina) {
    return P().abrirPdfLocal(rel, pagina || 1, location.origin).catch((e) => avisar("Não consegui abrir o PDF: " + erroTxt(e)));
  }
  function abrirDrive(url) {
    return P().abrirLink(url, "navegador").catch((e) => avisar("Não consegui abrir o link: " + erroTxt(e)));
  }

  // Botão de material da aula: PDF do computador na página onde parou; sem ele, o Drive.
  async function abrirAula(linha, pagina) {
    const r = (typeof db !== "undefined" && db.roteiro || []).find((x) => x.linha === linha);
    if (!r) return;
    try { await carregar(); } catch (e) { /* sem pasta: cai no Drive */ }
    const pdf = pdfDaAula(linha);
    if (pdf) return abrir(pdf.rel, pagina || r.pagAtual || 1);
    if (r.linkMaterial) return abrirDrive(r.linkMaterial);
    avisar("Essa aula não tem PDF nem link do Drive. Escolha o PDF no lápis da coluna Leitura.");
  }

  const PASTA_HTML = `<p class="text-xs text-slate-400 mb-2">Não achei a pasta dos PDFs. Cole o caminho dela (ex.: C:\\Users\\voce\\Desktop\\pdf):</p>
    <div class="flex gap-2"><input data-pasta class="flex-1 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-sm outline-none" placeholder="Caminho da pasta">
    <button data-usar-pasta class="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-black">Usar esta pasta</button></div>`;
  function ligarPasta(alvo, depois) {
    const b = alvo.querySelector("[data-usar-pasta]");
    if (b) b.onclick = () => P().escolherPastaPdfs(alvo.querySelector("[data-pasta]").value)
      .then(() => carregar(true)).then(depois).catch((e) => avisar(erroTxt(e)));
  }

  // Parte nova do "Diário de Leitura" (lápis da coluna Leitura)
  async function preencherModal(linha) {
    const alvo = document.getElementById("modal-pdf-local");
    if (!alvo) return;
    alvo.innerHTML = '<p class="text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Procurando os PDFs do computador… (a 1ª vez leva uns 20 segundos)</p>';
    let d;
    try { d = await carregar(); } catch (e) { alvo.innerHTML = `<p class="text-xs text-red-400">Não consegui ler a pasta dos PDFs: ${esc(erroTxt(e))}</p>`; return; }
    if (Number(document.getElementById("modal-pdf-linha").value) !== linha) return;
    if (!d.pasta) { alvo.innerHTML = PASTA_HTML; ligarPasta(alvo, () => preencherModal(linha)); return; }
    const r = db.roteiro.find((x) => x.linha === linha) || {};
    const pdf = pdfDaAula(linha);
    const grupos = {};
    d.pdfs.forEach((p) => (grupos[p.curso || "Outros"] = grupos[p.curso || "Outros"] || []).push(p));
    const opcoes = Object.entries(grupos).map(([g, ps]) => `<optgroup label="${esc(g)}">${ps.map((p) =>
      `<option value="${esc(p.rel)}" ${pdf && pdf.rel === p.rel ? "selected" : ""}>${esc(p.nome)} (${p.paginas} pág.)</option>`).join("")}</optgroup>`).join("");
    const ex = pdf && exercicios(pdf), gb = pdf && gabarito(pdf), pag = Math.max(1, Number(r.pagAtual) || 1);
    const botao = (cor, icone, txt, attr) => `<button ${attr} class="flex-1 min-w-[8rem] ${cor} text-white text-xs font-black py-2.5 px-3 rounded-xl flex items-center justify-center gap-2"><i class="fa-solid ${icone}"></i> ${txt}</button>`;
    alvo.innerHTML = `<label class="text-[10px] text-slate-500 font-bold uppercase block mb-1">PDF no computador</label>
      <select data-sel class="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-xs font-bold outline-none">
        <option value="">— nenhum (usar o link do Drive) —</option>${opcoes}</select>
      <div class="flex flex-wrap gap-2 mt-3">
        ${pdf ? botao("bg-blue-600 hover:bg-blue-500", "fa-book-open", `Abrir na pág. ${pag}`, `data-pag="${pag}"`) : ""}
        ${ex ? botao("bg-emerald-600 hover:bg-emerald-500", "fa-pen-to-square", `Exercícios (pág. ${ex.p})`, `data-pag="${ex.p}"`) : ""}
        ${gb ? botao("bg-violet-600 hover:bg-violet-500", "fa-check-double", `Gabarito (pág. ${gb.p})`, `data-pag="${gb.p}"`) : ""}
        ${!pdf && r.linkMaterial ? botao("bg-blue-600 hover:bg-blue-500", "fa-download", "Baixar para o computador", "data-baixar") : ""}
        ${r.linkMaterial ? botao("bg-slate-700 hover:bg-slate-600", "fa-cloud", pdf ? "Drive (reserva)" : "Abrir no Drive", "data-drive") : ""}
      </div>
      ${pdf && pdf.sumario.length ? (() => { const pr = progressoCap(pdf); return `<div class="flex justify-between items-end mt-4 mb-1"><label class="text-[10px] text-slate-500 font-bold uppercase">Sumário: clique para abrir no capítulo</label>
          <span class="text-[11px] font-bold text-emerald-400">${pr.lidos.size} de ${pdf.sumario.length} lidos · faltam ${pr.faltam} pág.</span></div>
        <div class="max-h-60 overflow-y-auto rounded-lg border border-slate-300 dark:border-slate-700 p-1">${pdf.sumario.map((s, i) =>
          `<div class="flex items-center gap-1 rounded hover:bg-blue-500/10" style="padding-left:${s.n * 0.9}rem">
            <input type="checkbox" data-lido="${i}" ${pr.lidos.has(i) ? "checked" : ""} title="Marcar como lido" class="ml-1 accent-emerald-500 shrink-0">
            <button data-pag="${s.p}" class="flex-1 flex justify-between gap-3 text-left text-xs py-1.5 pr-1 ${pr.lidos.has(i) ? "text-slate-500 line-through" : ""}"><span>${esc(s.t)}</span><span class="text-slate-500 font-bold shrink-0">${s.p}</span></button>
            <button data-gemini="${i}" title="Resumo + flashcards deste capítulo pelo Gemini" class="px-1.5 text-violet-400 hover:text-violet-300 shrink-0"><i class="fa-solid fa-wand-magic-sparkles text-[11px]"></i></button></div>`).join("")}</div>`; })()
        : pdf ? '<p class="text-xs text-slate-500 mt-3">Este PDF não tem índice na pasta “indices”.</p>' : ""}`;
    alvo.querySelectorAll("[data-pag]").forEach((b) => (b.onclick = () => abrir(pdf.rel, Number(b.dataset.pag))));
    alvo.querySelectorAll("[data-lido]").forEach((c) => (c.onchange = () => P().marcarCapitulo(pdf.rel, Number(c.dataset.lido), c.checked)
      .then((lista) => { dados.lidos[pdf.rel] = lista; preencherModal(linha); }).catch((e) => avisar(erroTxt(e)))));
    alvo.querySelectorAll("[data-gemini]").forEach((b) => (b.onclick = async () => {
      const [ini, fim] = faixa(pdf, Number(b.dataset.gemini));
      try {
        const texto = await P().textoCapitulo(pdf.rel, ini, fim);
        document.getElementById("modal-pdf").classList.add("hidden");
        if (window.Gemini) Gemini.abrir({ acao: "capitulo_pdf", aula: linha, extra: texto });
      } catch (e) { avisar(erroTxt(e)); }
    }));
    const drive = alvo.querySelector("[data-drive]");
    if (drive) drive.onclick = () => abrirDrive(r.linkMaterial);
    const baixar = alvo.querySelector("[data-baixar]");
    if (baixar) baixar.onclick = async () => {   // v2.83: baixa do Drive para a pasta dos PDFs e já liga à aula
      baixar.disabled = true;
      baixar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Baixando do Drive…';
      try {
        const rel = await P().baixarPdfDrive(linha);
        await carregar(true);
        avisar("📄 PDF baixado: agora abre do computador.");
        const tot = document.getElementById("modal-pdf-total");
        if (tot && !Number(tot.value) && dados.porRel[rel]) tot.value = dados.porRel[rel].paginas;
        if (typeof renderRotViews === "function") renderRotViews();
      } catch (e) { avisar(erroTxt(e)); }
      preencherModal(linha);
    };
    alvo.querySelector("[data-sel]").onchange = (ev) => {
      const rel = ev.target.value;
      P().ligarPdfAula(linha, rel).then(() => {
        if (rel) dados.aulas[linha] = rel; else delete dados.aulas[linha];
        const tot = document.getElementById("modal-pdf-total");
        if (rel && tot && !Number(tot.value)) tot.value = dados.porRel[rel].paginas;
        preencherModal(linha);
        if (typeof renderRotViews === "function") renderRotViews();
      }).catch((e) => avisar(erroTxt(e)));
    };
  }

  // Busca nos índices: cada palavra digitada precisa aparecer no capítulo ou no nome do PDF
  function buscar(texto) {
    const palavras = norm(texto).split(" ").filter((w) => w.length >= 2);
    if (!dados || !palavras.length) return [];
    const achados = [];
    for (const p of dados.pdfs) {
      const nomePdf = norm(p.nome + " " + p.curso);
      const itens = p.sumario.length ? p.sumario : [{ t: p.nome, p: 1 }];
      for (const s of itens) {
        const t = norm(s.t);
        if (palavras.every((w) => t.includes(w) || nomePdf.includes(w))) {
          achados.push({ pdf: p, s, peso: palavras.filter((w) => t.includes(w)).length });
        }
      }
    }
    return achados.sort((a, b) => b.peso - a.peso).slice(0, 80);
  }

  // Central de PDFs (v2.80): Buscar (sumários + texto inteiro) | Provas anteriores | Questões das apostilas
  const HUB = { aba: "buscar", q: "", texto: null, timer: null, provas: null, questoes: null };
  const realce = (t) => esc(t).replace(/\[\[/g, '<mark class="bg-yellow-400/30 text-inherit rounded px-0.5">').replace(/\]\]/g, "</mark>");
  async function abrirBusca(aba) {
    let caixa = document.getElementById("pdfs-busca");
    if (!caixa) {
      caixa = document.createElement("div");
      caixa.id = "pdfs-busca";
      caixa.className = "fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 flex items-start justify-center z-50 pt-[6vh]";
      caixa.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-6 rounded-3xl w-full max-w-3xl shadow-2xl relative">
        <button data-fechar class="absolute top-4 right-4 text-slate-500 hover:text-white"><i class="fa-solid fa-xmark text-xl"></i></button>
        <h3 class="text-slate-900 dark:text-white font-black text-xl mb-3"><i class="fa-solid fa-file-pdf text-yellow-500 mr-2"></i> PDFs</h3>
        <div class="flex gap-1 mb-4 text-xs font-black">${[["buscar", "Buscar"], ["provas", "Provas anteriores"], ["questoes", "Questões das apostilas"]].map(([k, t]) =>
          `<button data-aba="${k}" class="px-3 py-2 rounded-lg">${t}</button>`).join("")}</div>
        <div data-corpo></div></div>`;
      document.body.appendChild(caixa);
      caixa.querySelector("[data-fechar]").onclick = () => caixa.classList.add("hidden");
      caixa.onclick = (ev) => { if (ev.target === caixa) caixa.classList.add("hidden"); };
      caixa.querySelectorAll("[data-aba]").forEach((b) => (b.onclick = () => { HUB.aba = b.dataset.aba; desenharHub(); }));
    }
    if (aba) HUB.aba = aba;
    caixa.classList.remove("hidden");
    const corpo = caixa.querySelector("[data-corpo]");
    corpo.innerHTML = '<p class="text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Lendo os PDFs… (a 1ª vez leva uns 20 segundos)</p>';
    try { await carregar(); desenharHub(); } catch (e) { corpo.innerHTML = `<p class="text-xs text-red-400">${esc(erroTxt(e))}</p>`; }
  }

  function desenharHub() {
    const caixa = document.getElementById("pdfs-busca"), corpo = caixa.querySelector("[data-corpo]");
    caixa.querySelectorAll("[data-aba]").forEach((b) => (b.className = `px-3 py-2 rounded-lg ${b.dataset.aba === HUB.aba ? "bg-yellow-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`));
    if (!dados.pasta) { corpo.innerHTML = PASTA_HTML; ligarPasta(corpo, desenharHub); return; }
    if (HUB.aba === "buscar") return hubBuscar(corpo);
    if (HUB.aba === "provas") return hubProvas(corpo);
    return hubQuestoes(corpo);
  }

  function hubBuscar(corpo) {
    corpo.innerHTML = `<input data-q value="${esc(HUB.q)}" class="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-sm outline-none focus:border-yellow-500" placeholder="Ex.: resistores em paralelo, concordância, juros compostos…">
      <div data-res class="mt-3 max-h-[62vh] overflow-y-auto"></div>`;
    const q = corpo.querySelector("[data-q]"), res = corpo.querySelector("[data-res]");
    q.focus(); q.setSelectionRange(q.value.length, q.value.length);
    const linha = (i, titulo, sub, pag, trecho) => `<button data-i="${i}" class="w-full text-left p-2.5 rounded-xl hover:bg-blue-500/15 flex justify-between gap-3">
      <span class="min-w-0"><span class="block text-sm font-bold text-slate-900 dark:text-white">${titulo}</span>
      ${trecho ? `<span class="block text-xs text-slate-400 mt-0.5">${trecho}</span>` : ""}<span class="block text-[11px] text-slate-500">${sub}</span></span>
      <span class="text-xs font-black text-blue-400 shrink-0">pág. ${pag}</span></button>`;
    function mostrar() {
      const sum = buscar(HUB.q).slice(0, 25), tx = HUB.texto;
      const alvos = [...sum.map((a) => ({ rel: a.pdf.rel, p: a.s.p })), ...((tx && tx.achados) || []).map((a) => ({ rel: a.rel, p: a.p }))];
      const prog = tx && tx.progresso && tx.progresso.rodando && tx.progresso.feitos < tx.progresso.total ? `<p class="text-[11px] text-amber-400 mb-2"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Ainda lendo o texto dos PDFs (${tx.progresso.feitos} de ${tx.progresso.total}): a busca no texto vai ficando completa.</p>` : "";
      res.innerHTML = !HUB.q.trim() ? `<p class="text-xs text-slate-500">${dados.pdfs.length} PDFs na pasta. A busca olha os sumários e o texto inteiro das páginas.</p>` : prog
        + (sum.length ? `<div class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-1">Nos sumários</div>${sum.map((a, i) => linha(i, esc(a.s.t), esc(a.pdf.nome), a.s.p)).join("")}` : "")
        + (tx && tx.achados.length ? `<div class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mt-3 mb-1">No texto das páginas</div>${tx.achados.map((a, i) => linha(sum.length + i, esc(a.nome), "", a.p, realce(a.trecho))).join("")}`
          : tx ? "" : '<p class="text-xs text-slate-500 p-2"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Procurando no texto…</p>')
        + (!sum.length && tx && !tx.achados.length ? '<p class="text-xs text-slate-500">Nada encontrado. Tente outra palavra.</p>' : "");
      res.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { const a = alvos[Number(b.dataset.i)]; abrir(a.rel, a.p); }));
    }
    q.oninput = () => {
      HUB.q = q.value; HUB.texto = null; mostrar(); clearTimeout(HUB.timer);
      if (!HUB.q.trim()) return;
      const pedido = HUB.q;
      HUB.timer = setTimeout(() => P().buscarTextoPdfs(pedido).then((r) => { if (pedido === HUB.q) { HUB.texto = r; mostrar(); } })
        .catch((e) => { HUB.texto = { achados: [] }; mostrar(); avisar(erroTxt(e)); }), 350);
    };
    if (HUB.q.trim()) q.oninput(); else mostrar();
  }

  async function hubProvas(corpo) {
    corpo.innerHTML = '<p class="text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Lendo as provas…</p>';
    try { HUB.provas = HUB.provas || await P().provasAnteriores(); } catch (e) { corpo.innerHTML = `<p class="text-xs text-red-400">${esc(erroTxt(e))}</p>`; return; }
    corpo.innerHTML = !HUB.provas.length ? '<p class="text-xs text-slate-500">Não achei uma pasta com “prova” no nome dentro da pasta dos PDFs.</p>'
      : `<p class="text-xs text-slate-500 mb-3">Clique no número da questão para abrir a prova naquela página. Dica: ligue o cronômetro do Foco e resolva como se fosse o dia da prova.</p>
        <div class="space-y-4 max-h-[62vh] overflow-y-auto">${HUB.provas.map((p, i) => `<div class="p-3 rounded-2xl border border-slate-700">
          <div class="flex justify-between items-center mb-2"><b class="text-sm text-white">${esc(p.nome)}</b>
          <button data-prova="${i}" data-p="1" class="text-xs font-black text-blue-400 hover:underline">Abrir do começo (${p.paginas} pág.)</button></div>
          <div class="flex flex-wrap gap-1">${p.questoes.map((q) => `<button data-prova="${i}" data-p="${q.p}" title="pág. ${q.p}" class="w-8 h-7 rounded text-[11px] font-bold bg-slate-800 text-slate-300 hover:bg-blue-600 hover:text-white">${q.n}</button>`).join("")}</div></div>`).join("")}</div>`;
    corpo.querySelectorAll("[data-prova]").forEach((b) => (b.onclick = () => abrir(HUB.provas[Number(b.dataset.prova)].rel, Number(b.dataset.p))));
  }

  async function hubQuestoes(corpo) {
    corpo.innerHTML = '<p class="text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Procurando as questões comentadas nas apostilas… (pode levar uns minutos na 1ª vez)</p>';
    try { HUB.questoes = await P().questoesApostilas(false); } catch (e) { corpo.innerHTML = `<p class="text-xs text-red-400">${esc(erroTxt(e))}</p>`; return; }
    const r = HUB.questoes;
    corpo.innerHTML = `<p class="text-sm text-slate-300 mb-3">As partes <b>“Questões comentadas”</b> das apostilas viram questões do Treino, com o gabarito e o comentário do professor.
        Errou? Vira flashcard e entra nas revisões, como as outras. Cada uma tem o botão <b>Ver no PDF</b> (para figuras e fórmulas).</p>
      <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-800/60 mb-3">
        <span class="text-sm font-bold text-white">${r.novas ? `${r.novas} questões novas encontradas` : "Todas as questões das apostilas já estão no Treino."}</span>
        ${r.novas ? '<button data-trazer class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black">Trazer para o Treino</button>' : ""}</div>
      <div class="max-h-[50vh] overflow-y-auto text-xs">${r.pdfs.map((p) => `<div class="flex justify-between gap-3 py-1.5 border-b border-slate-800">
        <span class="text-slate-300">${esc(p.nome)} <span class="text-slate-500">· ${esc(p.materia || "?")}</span></span>
        <span class="shrink-0 font-bold ${p.novas ? "text-emerald-400" : "text-slate-500"}">${p.novas ? `+${p.novas}` : "já no Treino"} <span class="text-slate-500 font-normal">de ${p.questoes}</span></span></div>`).join("")}</div>`;
    const b = corpo.querySelector("[data-trazer]");
    if (b) b.onclick = async () => {
      b.disabled = true; b.textContent = "Trazendo…";
      try { const g = await P().questoesApostilas(true); avisar(`✅ ${g.gravadas} questões das apostilas entraram no Treino.`); hubQuestoes(corpo); }
      catch (e) { avisar(erroTxt(e)); b.disabled = false; b.textContent = "Trazer para o Treino"; }
    };
  }

  // Treino e simulado: abrir a questão no PDF de onde ela veio
  function verQuestao(q) {
    if (q.pdf_ref) { const i = q.pdf_ref.lastIndexOf("#"); return abrir(q.pdf_ref.slice(0, i), Number(q.pdf_ref.slice(i + 1)) || 1); }
    if (q.prova && q.numero) return P().paginaNaProva(q.prova, q.numero).then((r) => abrir(r.rel, r.p)).catch((e) => avisar(erroTxt(e)));
  }
  const botaoQuestao = (q) => (q.pdf_ref || (q.prova && q.numero))
    ? `<button data-ver-pdf class="text-[11px] font-bold text-blue-400 hover:underline"><i class="fa-solid fa-file-pdf mr-1"></i>${q.pdf_ref ? `Ver no PDF (pág. ${esc(q.pdf_ref.split("#").pop())})` : "Ver na prova original"}</button>` : "";

  // Mapa mental: onde o tópico aparece nos sumários (prefere PDFs da mesma matéria)
  function ondeNoPdf(texto, materia) {
    const q = norm(texto);
    if (!dados || q.length < 3) return [];
    const palavras = q.split(" ").filter((w) => w.length >= 4);
    const mat = norm(materia).split(" ")[0] || "#";
    const achados = [];
    for (const p of dados.pdfs) {
      const daMateria = norm(p.curso + " " + p.nome).includes(mat === "portugues" ? "portuguesa" : mat) ? 1 : 0;
      for (const s of p.sumario) {
        const t = norm(s.t);
        const inteiro = t.includes(q);
        if (inteiro || (palavras.length >= 2 && palavras.every((w) => t.includes(w)))) achados.push({ pdf: p, s, peso: daMateria * 2 + (inteiro ? 1 : 0) });
      }
    }
    return achados.sort((a, b) => b.peso - a.peso).slice(0, 2);
  }
  function dicaMapa(texto, materia) {
    const a = ondeNoPdf(texto, materia);
    return a.length ? `<div class="mt-2 pt-1.5 border-t border-white/10 text-[11px] text-sky-300">${a.map((x) =>
      `<div><i class="fa-solid fa-file-pdf mr-1"></i>Está no PDF “${esc(x.pdf.nome)}”, pág. ${x.s.p}</div>`).join("")}<div class="opacity-60">Botão direito no bloco abre o PDF.</div></div>` : "";
  }
  function abrirDoMapa(texto, materia) {
    const a = ondeNoPdf(texto, materia)[0];
    if (a) abrir(a.pdf.rel, a.s.p); else avisar("Não achei esse tópico nos sumários dos PDFs.");
  }

  window.Pdfs = { carregar, abrir, abrirAula, temPdf, preencherModal, abrirBusca, dicaMapa, abrirDoMapa, verQuestao, botaoQuestao };

  // Lê a pasta logo depois de abrir o app (fica guardado) e redesenha o roteiro com os ícones de PDF
  window.addEventListener("load", () => setTimeout(() => carregar().then(() => {
    try { if (typeof renderRotViews === "function") renderRotViews(); if (typeof renderCrono === "function") renderCrono(); } catch (e) { /* dados ainda chegando */ }
  }).catch(() => {}), 2500));
})();
