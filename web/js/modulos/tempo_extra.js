/*
 * TEMPO EXTRA (v1.5): horas de estudo fora do Boss Fight.
 *   - etapa: cronômetro do "Estudar agora" (menos as pausas)
 *   - treino e flashcards: tempo em cada questão/cartão, com teto (se você sair da mesa, não infla)
 * Para nunca contar duas vezes, vale UM relógio por vez, nesta ordem:
 *   1) sessão do Boss Fight aberta  2) cronômetro da etapa  3) treino/flashcards
 * Conta nas horas, na meta diária, na ofensiva e na missão "Foco do Dia". Desde a v2.4 o tempo das ETAPAS
 * dá XP e moedas na taxa do Boss Fight (Recompensa.tempo); treino e flashcards ganham por item.
 */
window.TempoExtra = (function () {
  "use strict";
  const pendente = {};          // "origem|matéria" -> segundos ainda não gravados
  const MINIMO_GRAVAR = 30;
  let etapaRodando = false;
  let livreRodando = false;    // v2.20: mini cronômetro ⏱ ligado → treino/flashcards não contam de novo
  const ultimo = { em: 0, origem: "", pausado: false };   // v2.39: última vez que o tempo automático contou (bolinha verde)
  let autoPausado = false;      // v2.45: você parou a contagem automática pela bolinha; a parada automática continua valendo

  const bossAberto = () => typeof cronoSeg !== "undefined" && (cronoOn || cronoSeg > 0);

  function somar(materia, segundos, origem) {
    if (!(segundos > 0)) return;
    if (String(origem).startsWith("livre-")) {   // mini cronômetro: tempo que você confirmou na janela, grava sempre
      const k = origem + "|" + (materia || "Revisão");
      pendente[k] = (pendente[k] || 0) + segundos;
      return;
    }
    if (livreRodando) { window.MiniCrono?.anotar(origem); return; }   // o ⏱ já conta: só anota o que você fez
    if (bossAberto()) return;
    if (origem !== "etapa" && etapaRodando) return;
    ultimo.em = Date.now(); ultimo.origem = origem; ultimo.pausado = autoPausado;
    if (autoPausado) return;
    const k = origem + "|" + (materia || "Revisão");
    pendente[k] = (pendente[k] || 0) + segundos;
  }

  // Soma o tempo desde "inicio" (performance.now()), no máximo "teto" segundos.
  function somarDesde(materia, inicio, teto, origem) {
    if (!inicio) return;
    somar(materia, Math.min(teto, (performance.now() - inicio) / 1000), origem);
  }

  function retirar(minimo) {
    const lotes = [];
    for (const k of Object.keys(pendente)) {
      const seg = Math.min(3600, Math.floor(pendente[k]));
      if (seg < minimo) continue;
      pendente[k] -= seg;
      const i = k.indexOf("|");
      lotes.push({ k, seg, origem: k.slice(0, i), materia: k.slice(i + 1) });
    }
    return lotes;
  }

  function atualizarTelas(linha) {
    db.tempo = db.tempo || [];
    const dia = String(linha[0]).split(" ")[0];
    const i = db.tempo.findIndex((t) => t[5] === linha[5] && t[1] === linha[1] && String(t[0]).startsWith(dia));
    if (i >= 0) db.tempo[i] = linha; else db.tempo.push(linha);
  }

  async function gravar() {
    const lotes = retirar(MINIMO_GRAVAR);
    for (const l of lotes) {
      try { atualizarTelas(await programa.registrarTempoExtra(l.materia, l.seg, l.origem)); }
      catch (e) { pendente[l.k] = (pendente[l.k] || 0) + l.seg; avisarFalhaGravacao("o tempo de estudo (vou tentar de novo)", e); return; }
      // v2.4: todo estudo conta na missão "Foco do Dia"; o cronômetro das etapas rende como o Boss Fight
      // (treino e flashcards já ganham por item, então o tempo deles não paga de novo)
      try { progQuest("q_foco", l.seg); if (l.origem === "etapa") Recompensa.tempo(l.seg); } catch (e) { console.warn(e); }
    }
    if (!lotes.length) return;
    try {
      atualizarDashCrono();
      atualizarStatsDash();
      Diagnostico.atualizar();   // v2.9: sequência "nunca zero" (e meta) recalculadas pelo programa
    } catch (e) { console.warn("tempo extra:", e); }
  }

  setInterval(gravar, 60000);
  window.addEventListener("pagehide", () => {
    retirar(MINIMO_GRAVAR).forEach((l) => navigator.sendBeacon("/api/registrarTempoExtra", JSON.stringify({ args: [l.materia, l.seg, l.origem] })));
  });

  return { somar, somarDesde, gravar, definirEtapaRodando: (v) => { etapaRodando = !!v; },
           definirLivreRodando: (v) => { livreRodando = !!v; }, ultimo, pausarAuto: (v) => { autoPausado = !!v; }, pausadoAuto: () => autoPausado,
           ocupado: () => (bossAberto() ? "o Boss Fight" : etapaRodando ? "o cronômetro do Estudar agora" : ""), _pendente: pendente };
})();
