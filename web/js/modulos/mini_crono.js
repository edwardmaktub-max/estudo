/*
 * MINI CRONÔMETRO ⏱ (v2.20): botão flutuante para contar estudo que não passa pelo Boss Fight
 * (ler o PDF, videoaula, flashcards no celular...). Ao parar, você diz a matéria e o que estava fazendo.
 *   - v2.39: ao parar, já vêm marcadas as coisas que você fez no programa enquanto ele rodava (Treino, Flashcards,
 *     Resumos, Caderno de erros...). Dá para marcar/desmarcar várias; o tempo é dividido igualmente entre elas.
 *   - v2.39: bolinha verde no canto de cima à esquerda = algum relógio está contando o seu tempo.
 *   - Fica em todas as telas, menos no Boss Fight (que já tem o cronômetro grande).
 *   - Um relógio por vez: não liga com o Boss Fight ou o "Estudar agora" rodando, e enquanto ele roda
 *     o tempo automático do Treino/Flashcards fica parado (TempoExtra.definirLivreRodando) — nada conta duas vezes.
 *   - Grava pelo TempoExtra (origem "livre-<atividade>"): conta nas horas, na meta do dia e na ofensiva; não dá moedas.
 *   - Estado no localStorage: fechar o programa ou recarregar não perde o tempo.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const CHAVE = "MiniCrono";
  const ATIVIDADES = [["leitura", "📖 Leitura / PDF"], ["videoaula", "🎬 Videoaula"], ["questoes", "✍️ Questões"],
                      ["flashcards", "🃏 Flashcards"], ["revisao", "🔁 Revisão / caderno de erros"],
                      ["resumo", "📝 Resumo (ler ou fazer)"], ["outro", "📚 Outro estudo"]];
  // o que o programa vê você fazendo enquanto o ⏱ roda (tempo automático que ficou parado + abas abertas)
  const CAPTURA = { treino: "questoes", flashcards: "flashcards", "aba-treino": "questoes", "aba-flashcards": "flashcards",
                    "aba-resumos": "resumo", "aba-mapas": "resumo", "aba-erros": "revisao", "aba-prioridades": "revisao" };   // mesma lista de registros.ATIVIDADES_LIVRE

  const ultimo = () => { try { return JSON.parse(localStorage.getItem(CHAVE + "_ultimo")) || {}; } catch (_) { return {}; } };
  let forma = "";   // só redesenha os botões quando muda (redesenhar a cada segundo engoliria cliques)
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (_) { return {}; } };
  const gravarEstado = (e) => localStorage.setItem(CHAVE, JSON.stringify(e));
  // segundos contados: o acumulado das partes pausadas + a parte que está rodando
  const segundos = (e = ler()) => Math.floor((e.acumulado || 0) + (e.inicio ? (Date.now() - e.inicio) / 1000 : 0));
  const relogio = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0"); };

  function anotar(origem) {
    const e = ler(), at = CAPTURA[origem];
    if (!e.inicio || !at || (e.vistos || []).includes(at)) return;
    gravarEstado({ ...e, vistos: [...(e.vistos || []), at] });
  }

  function ligar() {
    const quem = window.TempoExtra && TempoExtra.ocupado();
    if (quem) return M.toast(`⏱ Já tem ${quem} contando o tempo. Use um relógio por vez.`);
    const e = ler();
    gravarEstado({ ...e, inicio: Date.now() });
    desenhar();
  }
  function pausar() {
    const e = ler();
    gravarEstado({ acumulado: segundos(e), inicio: null, vistos: e.vistos || [] });
    desenhar();
  }
  function descartar() {
    if (segundos() > 60 && !confirm("Descartar este tempo sem gravar?")) return;
    localStorage.removeItem(CHAVE);
    desenhar();
  }

  function parar() {
    pausar();
    const s = segundos();
    if (s < 60) { M.toast("⏱ Menos de 1 minuto: nada para gravar."); localStorage.removeItem(CHAVE); return desenhar(); }
    const ult = ultimo(), vistos = ler().vistos || [];
    M.editar({
      titulo: `⏱ Gravar ${relogio(s)} de estudo`,
      valores: { materia: ult.materia || (M.cache && M.cache.filtroMateria) || "", minutos: Math.round(s / 60),
                 atividades: vistos.length ? vistos : ult.atividades || [ult.atividade || "leitura"] },
      campos: [
        { nome: "materia", rotulo: "Matéria", tipo: "materia" },
        { nome: "atividades", rotulo: "O que você fez (marque uma ou mais)", tipo: "marcar", opcoes: ATIVIDADES,
          dica: vistos.length ? "Já marquei o que vi você fazendo no programa. Acrescente o que fez fora dele (PDF, vídeo...)." : "O tempo é dividido igualmente entre as marcadas." },
        { nome: "minutos", rotulo: "Minutos", tipo: "numero", dica: "Pode corrigir se esqueceu o cronômetro ligado (máximo 8 h)." },
      ],
      aoSalvar: async (d) => {
        const min = Number(d.minutos);
        if (!(min >= 1 && min <= 480)) throw new Error("Minutos entre 1 e 480.");
        if (!String(d.materia || "").trim()) throw new Error("Escolha a matéria.");
        if (!d.atividades.length) throw new Error("Marque pelo menos uma atividade.");
        const total = Math.round(min * 60), parte = Math.floor(total / d.atividades.length);
        d.atividades.forEach((a, i) => TempoExtra.somar(d.materia.trim(), i ? parte : total - parte * (d.atividades.length - 1), "livre-" + a));
        await TempoExtra.gravar();   // blocos de até 1 h; o resto sai na próxima gravação automática (1 min)
        localStorage.removeItem(CHAVE);
        localStorage.setItem(CHAVE + "_ultimo", JSON.stringify({ materia: d.materia.trim(), atividades: d.atividades }));
        M.toast(`⏱ ${min} min de ${d.materia.trim()} gravados.`);
        desenhar();
      },
    });
    // fechar a janela sem salvar deixa o tempo pausado no botão (não perde)
  }

  // bolinha verde: algum relógio está contando agora (⏱, etapa, Boss Fight, ou treino/flashcards nos últimos 5 min)
  // v2.45: clicar na bolinha para/retoma: ⏱ → pausa; automático → para ou retoma (a parada automática continua valendo)
  const COR_PONTO = { mini: "bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse", fixo: "bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse",
                      auto: "bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse cursor-pointer", pausado: "bg-slate-400 cursor-pointer" };
  function ponto(rodando) {
    const p = document.getElementById("mc-ponto");
    const T = window.TempoExtra, u = T?.ultimo, recente = u && Date.now() - u.em < 60000;   // só enquanto o tempo automático está contando de fato
    const ocupado = T && T.ocupado();
    let estado = "", quem = "";
    if (rodando) { estado = "mini"; quem = "o ⏱ mini cronômetro (clique para pausar)"; }
    else if (ocupado) { estado = "fixo"; quem = ocupado + " (pare por lá)"; }
    else if (recente && T.pausadoAuto()) { estado = "pausado"; quem = "contagem automática parada (clique para retomar)"; }
    else if (recente) { estado = "auto"; quem = `o tempo automático (${u.origem}) (clique para parar)`; }
    if (p.dataset.estado !== estado) {
      p.dataset.estado = estado;
      p.className = `fixed top-2 left-2 z-[90] w-4 h-4 rounded-full ${COR_PONTO[estado] || ""}`;
    }
    p.classList.toggle("hidden", !estado);
    p.title = quem ? "Contando o seu tempo: " + quem : "";
  }

  function desenhar() {
    const b = document.getElementById("mc-botao");
    if (!b) return;
    const e = ler(), s = segundos(e), rodando = !!e.inicio;
    if (window.TempoExtra) TempoExtra.definirLivreRodando(rodando);
    ponto(rodando);
    b.classList.toggle("flutuante", rodando || !s);   // pausado com tempo por gravar fica sempre à vista
    const noBoss = !document.getElementById("aba-cronometro")?.classList.contains("hidden");
    b.classList.toggle("hidden", noBoss && !rodando && !s);
    const agora = !rodando && !s ? "parado" : rodando ? "rodando" : "pausado";
    if (agora === forma) { const r = b.querySelector("[data-relogio]"); if (r) r.textContent = "⏱ " + relogio(s); return; }
    forma = agora;
    if (agora === "parado") {
      b.innerHTML = `<button data-m="ligar" title="Mini cronômetro: conte estudo fora do Boss Fight (leitura, videoaula...)"
        class="px-4 py-3 rounded-full bg-slate-800 border border-slate-600 text-white font-black shadow-2xl hover:scale-105 transition">⏱</button>`;
      return;
    }
    const btn = "w-9 h-9 rounded-full hover:bg-slate-700 text-white";
    b.innerHTML = `<div class="flex items-center gap-1 pl-4 pr-1 py-1 rounded-full ${rodando ? "bg-emerald-700 border-emerald-400" : "bg-slate-800 border-slate-500"} border shadow-2xl">
      <span data-relogio class="font-mono font-black text-white mr-1">⏱ ${relogio(s)}</span>
      ${rodando ? `<button data-m="pausar" title="Pausar" class="${btn}"><i class="fa-solid fa-pause"></i></button>`
                : `<button data-m="ligar" title="Continuar" class="${btn}"><i class="fa-solid fa-play"></i></button>`}
      <button data-m="parar" title="Parar e gravar" class="${btn}"><i class="fa-solid fa-stop"></i></button>
      ${rodando ? "" : `<button data-m="descartar" title="Descartar" class="${btn} text-slate-400"><i class="fa-solid fa-xmark"></i></button>`}</div>`;
  }

  window.addEventListener("load", () => {
    const b = document.createElement("div");
    b.id = "mc-botao";
    b.className = "fixed bottom-40 right-6 z-[80]";
    b.addEventListener("click", (ev) => {
      const f = ev.target.closest("[data-m]")?.dataset.m;
      ({ ligar, pausar, parar, descartar })[f]?.();
    });
    document.body.appendChild(b);
    const p = document.createElement("div");
    p.id = "mc-ponto";
    p.className = "hidden fixed top-2 left-2 z-[90] w-4 h-4 rounded-full";
    p.addEventListener("click", () => {
      const e = p.dataset.estado;
      if (e === "mini") pausar();
      else if (e === "auto") TempoExtra.pausarAuto(true);
      else if (e === "pausado") TempoExtra.pausarAuto(false);
      desenhar();
    });
    document.body.appendChild(p);
    const base = window.mudarAba;   // anota as abas abertas enquanto o ⏱ roda
    if (base) window.mudarAba = (id) => { anotar(id); return base(id); };
    desenhar();
    setInterval(desenhar, 1000);
  });

  // Tecla M: inicia ou pausa o mini cronômetro (fora de campos de texto)
  document.addEventListener("keydown", (e) => {
    // e.key pode vir vazio (autopreenchimento do navegador dispara keydown sem tecla)
    if (String(e.key || "").toLowerCase() !== "m" || e.ctrlKey || e.altKey || e.metaKey) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || e.target.isContentEditable) return;
    if (ler().inicio) pausar(); else ligar();
  });

  window.MiniCrono = { ligar, pausar, parar, anotar, rodando: () => !!ler().inicio };
})();
