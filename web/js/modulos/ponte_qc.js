/*
 * PONTE COM O QCONCURSOS (v1.7) — só links e números.
 * - "QC" abre o site no SEU navegador: no filtro/caderno que você colou, ou na busca do assunto (taxonomia da aula).
 * - "Registrar" guarda quantas você fez e acertou lá: entra no ranking, nas revisões e (se informar minutos) nas horas.
 * v3.4: "Trazer questões" lê o PDF do caderno que VOCÊ imprimiu e salvou no computador.
 * Nada é baixado do QConcursos (os Termos de Uso proíbem copiar o conteúdo e usar programas que interajam com o site).
 */
window.PonteQC = (function () {
  "use strict";
  const M = () => window.Modulos;

  async function abrir(tipo, id) {
    try {
      const r = await programa.abrirQC(tipo, id);
      const onde = r.onde === "janela" ? " (janela à direita; entre com seu e-mail e senha na 1ª vez)" : " (no seu navegador)";
      mostrarToast((r.manual ? "Abrindo o seu filtro no QConcursos" : `Abrindo a busca "${r.busca}" no QConcursos`) + onde + (r.manual ? "" : ". Dica: cole o link do filtro exato em ✎."));
    } catch (e) { avisarFalhaGravacao("não consegui abrir o QConcursos", e); }
  }

  async function editarLink(tipo, id, titulo, depois) {
    const info = await programa.linkQC(tipo, id);
    M().editar({
      titulo: "Link do QConcursos — " + titulo,
      valores: { url: info.manual },
      campos: [{ nome: "url", rotulo: "Cole aqui o link do filtro ou do caderno", tipo: "area", alto: 3,
        dica: `No QConcursos: filtre (ex.: Banca Cesgranrio + Petrobras + assunto "${info.busca}"), clique em Filtrar e copie o endereço da barra do navegador. Vazio = busca automática.` }],
      aoSalvar: async (d) => { await programa.salvarLinkQC(tipo, id, d.url.trim()); mostrarToast("Link salvo!"); if (depois) depois(d.url.trim()); },
    });
  }

  // Registrar resultado feito no QConcursos. t = {id, materia, assunto}
  function registrar(t, depois, valores) {
    M().editar({
      titulo: `Resultado no QConcursos — ${t.assunto}`,
      valores: valores || { feitas: 10, acertos: "", minutos: "" },
      campos: [
        { nome: "feitas", rotulo: "Quantas questões você fez", tipo: "numero" },
        { nome: "acertos", rotulo: "Quantas acertou", tipo: "numero" },
        { nome: "minutos", rotulo: "Quanto tempo levou (minutos, opcional)", tipo: "numero", dica: "Entra nas suas horas, meta diária e ofensiva. Deixe vazio se já cronometrou no Boss Fight." },
      ],
      aoSalvar: async (d) => {
        const r = await programa.registrarResultadoQC(t.id, d.feitas, d.acertos, d.minutos || 0);
        if (r.tempo && window.TempoExtra) { db.tempo = db.tempo || []; db.tempo.push(r.tempo); try { atualizarDashCrono(); atualizarStatsDash(); } catch (_) {} }
        mostrarToast(`Registrado: ${r.pct}% de acerto.${r.pct < 60 ? " A revisão deste tópico volta em até 2 dias." : ""} Errou alguma? Anote no Caderno de Erros.`);
        if (typeof gerarPriorizacao === "function") gerarPriorizacao();
        if (depois) depois();
      },
    });
  }

  // Cartão de atalhos (Central Elite, cadernos, videoaulas, raio-X...)
  async function renderAtalhos(alvo) {
    const [lista, onde] = await Promise.all([programa.atalhosQC(), programa.ondeAbrirQC()]);
    alvo.innerHTML = `<div class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-black text-slate-500 uppercase tracking-widest mr-2"><i class="fa-solid fa-link text-sky-400 mr-1"></i>QConcursos</span>
      <select id="at-onde" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white" title="Onde abrir os links do QConcursos">
        <option value="janela" ${onde === "janela" ? "selected" : ""}>abrir numa janela do programa</option>
        <option value="navegador" ${onde === "navegador" ? "selected" : ""}>abrir no meu navegador</option></select>
      ${lista.map((a, i) => `<button data-at="${i}" class="px-3 py-2 rounded-xl bg-sky-900/40 hover:bg-sky-800/60 text-sky-200 text-xs font-bold">${M().esc(a.nome)} ↗</button>`).join("")}
      <button id="at-colar" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-bold" title="Atualiza seus números com a página Meu desempenho do QC">📋 Colar Meu desempenho</button>
      <button id="at-editar" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs font-bold" title="Adicionar cadernos, videoaulas, raio-X..."><i class="fa-solid fa-pen"></i> Atalhos</button></div>`;
    alvo.querySelector("#at-onde").onchange = async (e) => {
      await programa.salvarOndeAbrirQC(e.target.value);
      mostrarToast(e.target.value === "janela" ? "O QConcursos vai abrir numa janela do programa. Entre com e-mail e senha (o login pelo Google costuma ser bloqueado em janelas de programa)." : "O QConcursos vai abrir no seu navegador.");
    };
    alvo.querySelectorAll("[data-at]").forEach((b) => (b.onclick = () => programa.abrirLink(lista[Number(b.dataset.at)].url).catch((e) => avisarFalhaGravacao("não consegui abrir o link", e))));
    alvo.querySelector("#at-colar").onclick = () => colarDesempenho();
    alvo.querySelector("#at-editar").onclick = () => M().editar({
      titulo: "Atalhos do QConcursos",
      valores: { texto: lista.map((a) => `${a.nome} | ${a.url}`).join("\n") },
      campos: [{ nome: "texto", rotulo: "Um por linha:  Nome | link", tipo: "area", alto: 10,
        dica: "Ex.: Caderno Hidrostática | https://www.qconcursos.com/... · Raio-X Petrobras | https://... · Videoaula Termo | https://... (copie o endereço no seu navegador)" }],
      aoSalvar: async (d) => {
        const nova = d.texto.split("\n").map((l) => l.split("|")).filter((p) => p.length >= 2).map(([n, ...u]) => ({ nome: n.trim(), url: u.join("|").trim() }));
        await programa.salvarAtalhosQC(nova); mostrarToast("Atalhos salvos!"); renderAtalhos(alvo);
      },
    });
  }

  // v2.84: colar a página "Meu desempenho" do QC → registra só as questões novas de cada assunto
  function colarDesempenho(depois) {
    M().editar({
      titulo: "Colar o Meu desempenho do QConcursos",
      valores: { texto: "" },
      campos: [{ nome: "texto", rotulo: "Cole aqui a página inteira", tipo: "area", alto: 10,
        dica: "No QC (botão 'Abrir Meu desempenho'): escolha 'Desde o início', clique em cada matéria para abrir os assuntos, aperte Ctrl+A e Ctrl+C e cole aqui. A 1ª vez só guarda a foto; das próximas, o app conta sozinho as questões novas de cada assunto." }],
      aoSalvar: async (d) => {
        const r = await programa.colarDesempenhoQC(d.texto);
        const soma = r.novos.reduce((s, n) => s + n.feitas, 0);
        let msg = r.primeira ? `Foto guardada (${r.lidos} linhas lidas). Da próxima vez, o app conta as questões novas.`
          : soma ? `Registradas ${soma} questões novas em ${r.novos.length} tópico(s): ` + r.novos.map((n) => `${n.topico} ${n.acertos}/${n.feitas}`).join(" · ")
          : "Nenhuma questão nova desde a última colagem.";
        if (r.avisos.length) msg += " Atenção: " + r.avisos.join(" ");
        if (r.sem_topico.length) msg += ` (${r.sem_topico.length} assunto(s) do QC sem tópico no app: ${r.sem_topico.slice(0, 4).join(", ")}${r.sem_topico.length > 4 ? "…" : ""})`;
        mostrarToast(msg);
        if (soma && typeof gerarPriorizacao === "function") gerarPriorizacao();
        if (depois) depois();
      },
    });
  }

  // v2.89: ⏱ cronômetro de questões do QC. Fica salvo no navegador do app (sobrevive a trocar de aba e reabrir).
  const CHAVE_CR = "qcCronometro";
  const lerCr = () => { try { return JSON.parse(localStorage.getItem(CHAVE_CR)) || null; } catch (_) { return null; } };
  const gravarCr = (c) => (c ? localStorage.setItem(CHAVE_CR, JSON.stringify(c)) : localStorage.removeItem(CHAVE_CR));
  const segCr = (c) => Math.floor((c.acumulado || 0) + (c.inicio ? (Date.now() - c.inicio) / 1000 : 0));
  const hms = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  let tiqueCr = null, redesenharCr = null;

  // v2.91: F9 = acertei, F8 = errei com o QConcursos (ou qualquer janela) na frente. O programa só prende
  // as teclas enquanto o ⏱ de questões ou o Boss Fight está rodando; o toque vai para o que estiver rodando.
  // v2.92: conjunto de teclas escolhido no ⏱ (os mesmos nomes de teclas.ESQUEMAS no programa)
  const ESQUEMAS = { setas: ["→", "←"], ctrl_setas: ["Ctrl + →", "Ctrl + ←"], numpad: ["+ (numérico)", "− (numérico)"], f9_f8: ["F9", "F8"] };
  const esquema = () => (ESQUEMAS[localStorage.getItem("TeclasEsquema")] ? localStorage.getItem("TeclasEsquema") : "setas");
  // Marca um acerto/erro no que estiver rodando: o ⏱ de questões (guarda o histórico e o início da próxima questão)
  // ou o Boss Fight. Devolve false se nada roda.
  const jogoHist = [];
  function aplicarToque(tq) {
    const cr = lerCr();
    if (cr && cr.inicio) {
      cr[tq === "acerto" ? "acertos" : "erros"]++;
      (cr.hist = cr.hist || []).push({ t: tq, q: cr.qBase || 0 });
      cr.qBase = segCr(cr); gravarCr(cr);
      return true;
    }
    if (typeof cronoOn !== "undefined" && cronoOn && typeof registrarRespostaInGame === "function") { registrarRespostaInGame(tq); jogoHist.push(tq); return true; }
    return false;
  }
  function desfazer() {
    const cr = lerCr();
    if (cr && cr.inicio && cr.hist && cr.hist.length) {
      const u = cr.hist.pop(); cr[u.t === "acerto" ? "acertos" : "erros"]--; cr.qBase = u.q; gravarCr(cr);
    } else if (jogoHist.length && typeof inGameAcertos !== "undefined") {
      const t = jogoHist.pop();
      if (t === "acerto") { inGameAcertos--; const el = document.getElementById("display-acertos-sessao"); if (el) el.innerText = inGameAcertos; }
      else { inGameErros--; const el = document.getElementById("display-erros-sessao"); if (el) el.innerText = inGameErros; }
    } else return false;
    if (redesenharCr) redesenharCr();
    return true;
  }

  let teclasOn = false, teclasEsq = "", buscando = false;
  setInterval(async () => {
    if (buscando) return;
    buscando = true;
    try {
      const c = lerCr(), boss = typeof cronoOn !== "undefined" && cronoOn, querer = !!(c && c.inicio) || boss;
      if (querer !== teclasOn || (querer && teclasEsq !== esquema())) {
        teclasOn = querer; teclasEsq = esquema();
        const r = await programa.teclasGlobais(querer, teclasEsq), [a, e] = ESQUEMAS[teclasEsq];
        if (querer) mostrarToast(r.ok ? `⌨ Fora do app também: ${a} = acertei · ${e} = errei (bipe agudo / grave).`
          : `Essas teclas não funcionam fora do app: outro programa já usa a de ${r.falhou.join(" e ")}. Troque no ⏱ de questões.`);
      }
      if (!teclasOn) return;
      const toques = await programa.teclasPendentes();
      toques.forEach(aplicarToque);
      if (toques.length && redesenharCr) redesenharCr();
    } catch (_) { /* programa ocupado: tenta no próximo segundo */ }
    finally { buscando = false; }
  }, 1000);

  // v3.0: celular (PhoneBox). Manda o estado ao programa e executa as ordens que chegaram.
  function estadoCelular() {
    const e = window.estadoParaCelular ? window.estadoParaCelular() : { crono: "parado" };
    const cr = lerCr(), qcRodando = !!(cr && cr.inicio), jogo = typeof cronoOn !== "undefined" && cronoOn;
    e.fonte = qcRodando ? "qc" : jogo ? "boss" : "";
    if (qcRodando) {
      e.questoes = { acertos: cr.acertos, erros: cr.erros, seg_questao: segCr(cr) - (cr.qBase || 0) };
      e.ctx = { materia: cr.materia, assunto: cr.assunto };
    } else if (jogo) {
      e.questoes = { acertos: inGameAcertos, erros: inGameErros };
      e.ctx = { materia: e.materia, assunto: "Sessão de foco" };
    }
    return e;
  }
  function executarOrdem(o) {
    if (o.cmd === "acerto" || o.cmd === "erro") { aplicarToque(o.cmd); if (redesenharCr) redesenharCr(); }
    else if (o.cmd === "desfazer") desfazer();
    else if (o.cmd === "iniciar") window.celularIniciar(o.arg);
    else if (o.cmd === "pausar") { if (typeof cronoOn !== "undefined" && cronoOn) window.acionarPausaLegitima(); }
    else if (o.cmd === "encerrar") window.celularEncerrar();
    else if (o.cmd === "materia") window.celularMateria(o.arg);
  }
  // Consulta longa: o programa só responde quando há ordem (ou em 0,4 s), então o toque chega na hora.
  // ack = última ordem executada: o programa reenvia o que não foi confirmado (resposta perdida) e nunca repete.
  let ultimaOrdem = 0;
  (async function laco() {
    try {
      const ordens = await programa.celularSync(estadoCelular(), ultimaOrdem);
      for (const o of ordens) {
        if (o.n <= ultimaOrdem) continue;
        ultimaOrdem = o.n;
        try { executarOrdem(o); } catch (e) { console.error("ordem do celular", o, e); }
      }
    } catch (_) { await new Promise((r) => setTimeout(r, 300)); /* programa ocupado ou fechando */ }
    setTimeout(laco, 0);
  })();

  function cronometro(inicial, topico) {
    const esc = M().esc;
    const desenhar = () => {
      const caixa = document.getElementById("qc-cronometro") || inicial;   // a aba pode ter redesenhado o painel enquanto salvava
      const c = lerCr(), s = c ? segCr(c) : 0, feitas = c ? c.acertos + c.erros : 0;
      const media = feitas ? `${Math.floor(s / feitas / 60)}:${String(Math.round(s / feitas) % 60).padStart(2, "0")} por questão` : "";
      caixa.innerHTML = `<div class="flex flex-wrap items-center gap-3 p-3 rounded-2xl bg-slate-950/60 border ${c && c.inicio ? "border-emerald-500/50" : "border-slate-800"}">
          <span class="text-xs font-black text-slate-400">⏱ Cronômetro de questões</span>
          <span data-cr-tempo class="font-mono font-black text-2xl ${c && c.inicio ? "text-emerald-300" : "text-white"}">${hms(s)}</span>
          ${c ? `<span class="text-xs text-slate-400">${esc(c.assunto)} · <b class="text-emerald-300">✓ ${c.acertos}</b> <b class="text-red-300">✗ ${c.erros}</b> ${media ? "· " + media : ""}</span>` : `<span class="text-xs text-slate-500">Ligue antes de abrir as questões. O tempo entra nas suas horas de estudo. Rodando, marque de qualquer janela com as teclas abaixo.</span>`}
          <div class="flex flex-wrap gap-2 ml-auto">
            <button data-cr="play" class="px-3 py-2 rounded-xl ${c && c.inicio ? "bg-slate-700" : "bg-emerald-600 hover:bg-emerald-500"} text-white text-xs font-black">${!c ? "▶ Começar" : c.inicio ? "⏸ Pausar" : "▶ Continuar"}</button>
            ${c ? `<button data-cr="acerto" class="px-3 py-2 rounded-xl bg-emerald-900/50 text-emerald-200 text-xs font-bold">✓ Acertei</button>
            <button data-cr="erro" class="px-3 py-2 rounded-xl bg-red-900/50 text-red-200 text-xs font-bold">✗ Errei</button>
            <button data-cr="fim" class="px-3 py-2 rounded-xl bg-yellow-500 text-slate-950 text-xs font-black">🏁 Terminar e registrar</button>
            <button data-cr="zerar" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs font-bold" title="Descartar sem registrar">↺</button>` : ""}
          </div></div>`;
      caixa.insertAdjacentHTML("beforeend", `<label class="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-400">⌨ Marcar de qualquer janela (com o QConcursos na frente):
          <select data-esq class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white">${Object.entries(ESQUEMAS).map(([k, [a, e]]) =>
            `<option value="${k}" ${k === esquema() ? "selected" : ""}>${a} acertei · ${e} errei</option>`).join("")}</select></label>`);
      caixa.querySelector("[data-esq]").onchange = (ev) => { localStorage.setItem("TeclasEsquema", ev.target.value); mostrarToast("Teclas trocadas. Valem enquanto um cronômetro roda."); };
      caixa.querySelectorAll("[data-cr]").forEach((b) => (b.onclick = () => acao(b.dataset.cr)));
    };
    redesenharCr = desenhar;
    const acao = (a) => {
      let c = lerCr();
      if (a === "play") {
        if (!c) c = { id: topico.id, materia: topico.materia, assunto: topico.assunto, acumulado: 0, inicio: null, acertos: 0, erros: 0 };
        if (c.inicio) { c.acumulado = segCr(c); c.inicio = null; } else c.inicio = Date.now();
      } else if (!c) return;
      else if (a === "acerto" || a === "erro") {
        c[a === "acerto" ? "acertos" : "erros"]++;
        (c.hist = c.hist || []).push({ t: a, q: c.qBase || 0 }); c.qBase = segCr(c);
      }
      else if (a === "zerar") { if (!confirm("Descartar este tempo sem registrar?")) return; c = null; }
      else if (a === "fim") {
        c.acumulado = segCr(c); c.inicio = null; gravarCr(c);
        const feitas = c.acertos + c.erros;
        return registrar(c, () => { gravarCr(null); desenhar(); },
          { feitas: feitas || 10, acertos: feitas ? c.acertos : "", minutos: Math.max(1, Math.round(c.acumulado / 60)) });
      }
      gravarCr(c); desenhar();
    };
    desenhar();
    clearInterval(tiqueCr);
    tiqueCr = setInterval(() => {
      const c = lerCr(), el = document.querySelector("#qc-cronometro [data-cr-tempo]");
      if (c && c.inicio && el) el.textContent = hms(segCr(c));
    }, 1000);
  }

  // v2.84: painel do QC na aba Questões — vai direto ao filtro do assunto (o de hoje por padrão)
  // v3.4: você cria o caderno e salva em PDF; o app percebe o arquivo novo e abre a conferência já no assunto certo.
  let espera = null;   // {topico, desde, relogio}
  function pararEspera() { if (espera) clearInterval(espera.relogio); espera = null; mostrarEspera(); }
  function mostrarEspera() {
    const el = document.getElementById("qc-espera"); if (!el) return;
    el.innerHTML = !espera ? "" : `<div class="p-4 rounded-xl bg-slate-800/60 border border-yellow-500/50 text-sm text-slate-200" role="status">
      <b class="text-yellow-400">Esperando o PDF de ${M().esc(espera.topico.assunto)}</b>
      <ol class="list-decimal ml-5 my-2 space-y-1"><li>No QConcursos, crie o caderno com o filtro que abriu.</li>
      <li>Abra o caderno, clique em <b>Imprimir</b> e deixe o gabarito incluído.</li>
      <li>Em Destino, escolha <b>Salvar como PDF</b> e salve em Downloads, Documentos ou Área de Trabalho.</li></ol>
      As questões aparecem aqui sozinhas. <button id="qc-espera-sair" class="ml-2 underline text-slate-400">Cancelar</button></div>`;
    if (espera) el.querySelector("#qc-espera-sair").onclick = pararEspera;
  }
  function esperarCaderno(topico) {
    if (espera) clearInterval(espera.relogio);
    const e = espera = { topico, desde: Date.now() / 1000, ocupado: false };
    e.relogio = setInterval(async () => {
      if (e.ocupado) return;
      if (Date.now() / 1000 - e.desde > 7200) { mostrarToast("Parei de esperar o PDF do caderno (2 horas)."); return pararEspera(); }
      e.ocupado = true;
      try {
        const r = await programa.cadernoNovoQC(e.desde);
        if (!r || espera !== e) return;
        if (!r.questoes.length) return mostrarToast(`Não achei questões em ${r.arquivo}. Continuo esperando o PDF do caderno.`);
        pararEspera();
        M().cache.cadernoQC = { ...r, materia: topico.materia, assunto: topico.assunto };
        M().abrir("treino");
        mostrarToast(`${r.questoes.length} questões lidas de ${r.arquivo}. Confira e salve.`);
      } catch (_) { /* programa ocupado: tenta de novo na próxima volta */ } finally { e.ocupado = false; }
    }, 3000);
    mostrarEspera();
  }

  async function painel(alvo, topicoId) {
    const abrirUrl = (url, aviso) => programa.abrirLink(url).then(() => aviso && mostrarToast(aviso)).catch((e) => avisarFalhaGravacao("não consegui abrir o link", e));
    let p;
    try { p = await programa.painelQC(topicoId || null, null); } catch (e) { alvo.innerHTML = `<p class="text-red-300 text-sm">Painel do QConcursos indisponível: ${M().esc(e.message || e)}</p>`; return; }
    const a = p.atual, L = a && a.links, esc = M().esc, x = p.extras;
    const btn = (attr, cor, txt, title = "") => `<button ${attr} title="${esc(title)}" class="px-3 py-2 rounded-xl ${cor} text-xs font-bold">${txt}</button>`;
    const pct = a && a.taxa != null ? `você acerta ${Math.round(a.taxa * 100)}% (${a.n} questões)` : "sem questões feitas ainda";
    alvo.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 class="text-xl font-black text-white"><i class="fa-solid fa-bullseye text-sky-400 mr-2"></i>Questões no QConcursos</h3>
        <div class="flex flex-wrap gap-2">
          <select id="qc-top" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white max-w-[22rem]" aria-label="Tópico">
            ${p.topicos.map((t) => `<option value="${t.id}" ${a && t.id === a.id ? "selected" : ""}>${esc(t.materia)} — ${esc(t.assunto)}</option>`).join("")}</select>
          <select id="qc-esc" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white" aria-label="Banca">
            ${Object.entries(x.escopos).map(([k, v]) => `<option value="${k}" ${k === p.escopo ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        </div></div>
      ${a ? `<p class="text-sm text-slate-400 mb-3">${esc(a.assunto)}: ${pct}. ${L ? `Nível sugerido: <b class="text-white">${L.nivel_nome}</b> (sobe quando você acerta 60% e depois 80%).` : "Este tópico ainda não está ligado a um assunto do QC: os botões abrem a busca."}</p>` : ""}
      <div class="flex flex-wrap gap-2 mb-3">
        ${a ? btn('data-caderno="1"', "bg-emerald-600 hover:bg-emerald-500 text-white !text-sm", "📥 Trazer questões para o app", "Abre o filtro; você salva o caderno em PDF e o app importa") : ""}
        ${L ? btn('data-u="proximas"', "bg-yellow-500 hover:bg-yellow-400 text-slate-950 !text-sm", `▶ Próximas questões (${L.nivel_nome})`, "Não resolvidas, do nível sugerido")
              + ["facil", "medio", "dificil"].map((k) => btn(`data-niv="${k}"`, "bg-slate-800 hover:bg-slate-700 text-slate-200", { facil: "Fácil", medio: "Médio", dificil: "Difícil" }[k])).join("")
              + btn('data-u="erradas"', "bg-red-900/50 hover:bg-red-800/60 text-red-200", "↺ Que errei")
              + btn('data-u="todas"', "bg-slate-800 hover:bg-slate-700 text-slate-200", "Todas do assunto")
              + btn('data-u="aulas"', "bg-purple-900/50 hover:bg-purple-800/60 text-purple-200", "📺 Aulas do assunto")
            : a ? btn('data-busca="1"', "bg-yellow-500 hover:bg-yellow-400 text-slate-950", "Buscar o assunto no QC") : ""}
        ${a ? btn('data-reg="1"', "bg-emerald-900/50 hover:bg-emerald-800/60 text-emerald-200", "✓ Registrar resultado") : ""}
      </div>
      <div id="qc-espera" class="mb-3"></div>
      ${a ? `<div id="qc-cronometro" class="mb-3"></div>` : ""}
      <div class="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800">
        ${btn('data-sim="1"', "bg-sky-900/40 hover:bg-sky-800/60 text-sky-200", `📝 Gerar simulado (${esc(x.escopos[p.escopo] || "")})`)}
        <select id="qc-prova" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white" aria-label="Provas anteriores">
          <option value="">📄 Provas anteriores…</option>${x.provas.map((pr, i) => `<option value="${i}">${esc(pr.nome)}</option>`).join("")}</select>
        ${btn('data-des="1"', "bg-slate-800 hover:bg-slate-700 text-slate-200", "Abrir Meu desempenho")}
        ${btn('data-colar="1"', "bg-slate-800 hover:bg-slate-700 text-slate-200", "📋 Colar Meu desempenho")}
      </div>`;
    const $ = (s) => alvo.querySelector(s);
    $("#qc-top").onchange = (e) => painel(alvo, e.target.value);
    $("#qc-esc").onchange = async (e) => { await programa.painelQC(a ? a.id : null, e.target.value); painel(alvo, a && a.id); };
    alvo.querySelectorAll("[data-u]").forEach((b) => (b.onclick = () => abrirUrl(L[b.dataset.u])));
    alvo.querySelectorAll("[data-niv]").forEach((b) => (b.onclick = () => abrirUrl(L.niveis[b.dataset.niv])));
    alvo.querySelectorAll("[data-busca]").forEach((b) => (b.onclick = () => abrir("topico", a.id)));
    alvo.querySelectorAll("[data-caderno]").forEach((b) => (b.onclick = () => { esperarCaderno(a); L ? abrirUrl(L.proximas) : abrir("topico", a.id); }));
    mostrarEspera();
    alvo.querySelectorAll("[data-reg]").forEach((b) => (b.onclick = () => registrar(a, () => painel(alvo, a.id))));
    $("[data-sim]").onclick = () => abrirUrl(x.simulado, "Na página do QC, clique em \"Gerar simulado\" (canto de cima) e escolha quantas questões.");
    $("#qc-prova").onchange = (e) => { if (e.target.value !== "") abrirUrl(x.provas[Number(e.target.value)].url, "Prova aberta no QC: resolva online e veja o gabarito comentado."); e.target.value = ""; };
    $("[data-des]").onclick = () => abrirUrl(x.desempenho, "Escolha 'Desde o início', abra cada matéria, Ctrl+A, Ctrl+C e use 📋 Colar Meu desempenho.");
    $("[data-colar]").onclick = () => colarDesempenho(() => painel(alvo, a && a.id));
    if (a) cronometro($("#qc-cronometro"), a);
  }

  return { abrir, editarLink, registrar, renderAtalhos, painel, colarDesempenho };
})();

// Usados pelos botões do Roteiro e do Boss Fight
window.abrirQCAula = (linha) => PonteQC.abrir("aula", linha);
window.editarLinkQCAula = (linha) => {
  const r = (db.roteiro || []).find((x) => x.linha == linha);
  PonteQC.editarLink("aula", linha, r ? r.aula : "aula", (url) => { if (r) { r.linkQC = url; renderRotViews(); } });
};
