/*
 * PONTE COM O QCONCURSOS (v1.7) — só links e números.
 * - "QC" abre o site no SEU navegador: no filtro/caderno que você colou, ou na busca do assunto (taxonomia da aula).
 * - "Registrar" guarda quantas você fez e acertou lá: entra no ranking, nas revisões e (se informar minutos) nas horas.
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
        dica: `No QConcursos: filtre (ex.: Banca Cesgranrio/Cebraspe + Petrobras + assunto "${info.busca}"), clique em Filtrar e copie o endereço da barra do navegador. Vazio = busca automática.` }],
      aoSalvar: async (d) => { await programa.salvarLinkQC(tipo, id, d.url.trim()); mostrarToast("Link salvo!"); if (depois) depois(d.url.trim()); },
    });
  }

  // Registrar resultado feito no QConcursos. t = {id, materia, assunto}
  function registrar(t, depois) {
    M().editar({
      titulo: `Resultado no QConcursos — ${t.assunto}`,
      valores: { feitas: 10, acertos: "", minutos: "" },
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
      <button id="at-editar" class="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs font-bold" title="Adicionar cadernos, videoaulas, raio-X..."><i class="fa-solid fa-pen"></i> Atalhos</button></div>`;
    alvo.querySelector("#at-onde").onchange = async (e) => {
      await programa.salvarOndeAbrirQC(e.target.value);
      mostrarToast(e.target.value === "janela" ? "O QConcursos vai abrir numa janela do programa. Entre com e-mail e senha (o login pelo Google costuma ser bloqueado em janelas de programa)." : "O QConcursos vai abrir no seu navegador.");
    };
    alvo.querySelectorAll("[data-at]").forEach((b) => (b.onclick = () => programa.abrirLink(lista[Number(b.dataset.at)].url).catch((e) => avisarFalhaGravacao("não consegui abrir o link", e))));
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

  return { abrir, editarLink, registrar, renderAtalhos };
})();

// Usados pelos botões do Roteiro e do Boss Fight
window.abrirQCAula = (linha) => PonteQC.abrir("aula", linha);
window.editarLinkQCAula = (linha) => {
  const r = (db.roteiro || []).find((x) => x.linha == linha);
  PonteQC.editarLink("aula", linha, r ? r.aula : "aula", (url) => { if (r) { r.linkQC = url; renderRotViews(); } });
};
