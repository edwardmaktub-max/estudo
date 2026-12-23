/*
 * Diagnóstico do dia (v2.4): lê do programa (plano_inteligente.diagnostico) a meta de hoje, o check-in,
 * o protocolo, o pomodoro e o conselho, e aplica em TODAS as telas (Boss Fight, Visão Geral, IA Central).
 * Fonte única: este arquivo não decide nada sozinho, só mostra o que o programa calculou.
 */
window.Diagnostico = (function () {
  "use strict";
  let atual = null;

  async function atualizar(avisar) {
    try { atual = await programa.diagnostico(); }
    catch (e) { console.warn("diagnóstico:", e); return null; }
    const d = atual;

    // check-in de hoje (vem do banco: não se perde ao recarregar)
    if (d.checkin) {
      const media = d.checkin.pct_energia / 20;   // 0–5, como antes
      estadoTatico = { sono: d.checkin.sono, fadiga: d.checkin.fadiga, motivacao: d.checkin.motivacao, media };
      bossMult = 0.6 + media * 0.12;
      bossInfo = `S:${d.checkin.sono} F:${d.checkin.fadiga} M:${d.checkin.motivacao} (x${bossMult.toFixed(1)})`;
      if ($('dano-multi')) $('dano-multi').innerText = bossMult.toFixed(1);
    } else {
      estadoTatico = null;
    }

    // meta: a do plano para hoje (ajustada pelo protocolo); dia de descanso mantém a meta anterior
    if (d.meta_base_min > 0) { metaH = d.meta_base_min / 60; metaTaticaH = d.meta_min / 60; }
    else metaTaticaH = metaH;
    window.sessaoAtual = { protocolo: d.protocolo, metaSegundos: metaTaticaH * 3600 };
    window.metaProgressiva = !!d.meta_progressiva;   // v2.8: rótulo "(Progressiva)" na Visão Geral
    placarSemana(d.roteiro_semana);
    aplicarSequencia(d.sequencia);
    if ($('dash-revisao-semana')) $('dash-revisao-semana').classList.toggle('hidden', !d.revisao_pendente);   // v2.10

    // pomodoro: só mexe se o cronômetro estiver parado
    if (typeof cronoOn === 'undefined' || (!cronoOn && !cronoSeg)) {
      if ($('pomo-foco')) $('pomo-foco').value = d.foco_min;
      if ($('pomo-pausa')) $('pomo-pausa').value = d.pausa_min;
      if ($('crono-status')) $('crono-status').innerHTML = `TÁTICA: ${d.protocolo.toUpperCase()}`;
    }

    const btn = $('btn-header-checkin');
    if (btn) {
      if (d.checkin) {
        const p = d.checkin.pct_energia, cor = p < 40 ? 'text-red-500' : (p >= 80 ? 'text-green-500' : 'text-yellow-500');
        btn.innerHTML = `<i class="fa-solid fa-battery-three-quarters ${cor}"></i> <span class="ml-1 text-slate-300">Bateria: ${Math.round(p)}%</span>`;
        btn.title = `Check-in das ${d.checkin.hora} · protocolo ${d.protocolo}. Clique para refazer.`;
      } else {
        btn.innerHTML = `<i class="fa-solid fa-battery-half text-yellow-500"></i> <span id="txt-header-checkin">Check-in</span>`;
        btn.title = "Você ainda não fez o check-in hoje";
      }
    }

    if (typeof updGamiUI === 'function') updGamiUI();
    if (typeof updMeta === 'function') updMeta(0);
    if (typeof atualizarMetaRealTime === 'function' && typeof cronoOn !== 'undefined' && cronoOn) atualizarMetaRealTime();
    if (avisar) mostrarToast(`Protocolo ${d.protocolo} · meta de hoje ${d.meta_min} min · pomodoro ${d.foco_min}/${d.pausa_min}`);
    return d;
  }

  // v2.9: sequência "nunca zero" — vira a ofensiva do programa (gData.streak) e aparece embaixo da meta
  let seqAnterior = null;
  const COR_DIA = { feito: 'bg-green-500', escudo: 'bg-sky-500', descanso: 'bg-slate-600', zerou: 'bg-red-500/70', pendente: 'bg-slate-800 border border-yellow-500' };
  const NOME_DIA = { feito: 'estudou', escudo: 'escudo usado', descanso: 'descanso do plano', zerou: 'zerou', pendente: 'hoje (falta)' };
  function aplicarSequencia(s) {
    if (!s) return;
    if (typeof gData !== 'undefined' && s.atual !== gData.streak) {
      gData.streak = s.atual;
      if (db.gamificacao) db.gamificacao.streak = s.atual;
      if (typeof syncGami === 'function') syncGami();
    }
    if (seqAnterior !== null && s.atual > seqAnterior) mostrarToast(`🔥 Sequência: ${s.atual} dia(s) sem zerar!`);
    seqAnterior = s.atual;
    const el = $('dash-sequencia');
    if (!el) return;
    const esc = window.esc;
    const restam = Math.max(0, s.escudos_semana - s.escudos_usados);
    const hoje = s.hoje_ok ? '<span class="text-green-400">hoje ✅</span>'
      : `<span class="text-yellow-400">hoje: ${s.hoje_min} de ${s.minimo} min</span>`;
    el.innerHTML = `<div class="flex flex-wrap justify-between gap-2 font-bold"><span title="Dias seguidos com pelo menos ${s.minimo} min. Descanso do plano não quebra; escudo cobre um dia perdido.">
        🔥 Nunca zero: <span class="text-white">${s.atual} dia(s)</span> · recorde ${s.recorde} · ${hoje}</span>
        <span>🛡️ escudos: ${restam}/${s.escudos_semana}</span></div>
      <div class="flex gap-1 mt-1">${(s.dias || []).map((d) => `<span title="${esc(d.data.split('-').reverse().join('/'))}: ${NOME_DIA[d.estado] || d.estado}" class="h-2 flex-1 rounded-sm ${COR_DIA[d.estado] || 'bg-slate-700'}"></span>`).join('')}</div>`;
  }

  // v2.8: placar do roteiro na semana, embaixo da barra de meta da Visão Geral
  function placarSemana(r) {
    const el = $('dash-placar-semana');
    if (!el || !r) return;
    if (!r.meta) { el.innerHTML = r.restantes ? `Roteiro: ${r.feitas} aula(s) concluída(s) esta semana. Ponha a data da prova em <b>Estudar agora</b> para ter a meta semanal.` : ''; return; }
    const ok = r.feitas >= r.meta, pct = Math.min(100, r.feitas / r.meta * 100);
    el.innerHTML = `<div class="flex justify-between font-bold"><span><i class="fa-solid fa-book-open mr-1"></i>Roteiro esta semana: <span class="${ok ? 'text-green-400' : 'text-white'}">${r.feitas} de ${r.meta} aulas</span>${ok ? ' ✅' : ''}</span>
      <span title="${r.restantes} aulas restantes em ${r.semanas_ate_prova} semanas até a prova">${r.restantes} restantes</span></div>
      <div class="w-full bg-slate-200 dark:bg-slate-950 h-1.5 rounded-full mt-1"><div class="h-full rounded-full ${ok ? 'bg-green-500' : 'bg-sky-500'}" style="width:${pct}%"></div></div>`;
  }

  // v2.8: "Estudar agora" — um clique abre o próximo bloco do plano de hoje na ferramenta certa.
  // Bloco já aberto hoje fica marcado (localStorage) e o próximo clique vai para o seguinte.
  async function estudarAgora() {
    // v2.95: com a trilha ligada, o dia dela é a única resposta
    try { if ((await programa.planoDoDia()).trilha) return mudarAba('aba-estudar'); } catch (e) { console.error(e); }
    let dia;
    try { dia = (await programa.planoInteligente('hoje')).dia; }
    catch (e) { mostrarToast('Não consegui montar o plano de hoje: ' + e.message); return mudarAba('aba-estudar'); }
    const blocos = (dia.blocos || []).filter((b) => b.acao);
    if (!blocos.length) { mostrarToast(`Hoje é ${dia.folga || 'descanso'} no seu plano. Veja o plano em Estudar agora.`); return mudarAba('aba-estudar'); }
    const chave = 'blocosAbertos:' + dia.data, abertos = JSON.parse(localStorage.getItem(chave) || '[]');
    const id = (b) => b.tipo + '|' + b.titulo;
    const i = blocos.findIndex((b) => !abertos.includes(id(b)));
    if (i < 0) { mostrarToast('Você já abriu todos os blocos de hoje. 💪 Confira o plano.'); return mudarAba('aba-estudar'); }
    const b = blocos[i];
    localStorage.setItem(chave, JSON.stringify([...abertos, id(b)]));
    mostrarToast(`Bloco ${i + 1} de ${blocos.length}: ${b.titulo}${b.materia ? ' (' + b.materia + ')' : ''} · 🎯 ${b.meta}`);
    if (b.acao === 'cronometro') {
      mudarAba('aba-cronometro');
      const sel = $('crono-materia');
      if (sel && [...sel.options].some((o) => o.value === b.materia)) sel.value = b.materia;
      if (typeof cronoOn !== 'undefined' && cronoOn) return;   // já está rodando: não mexe
      if (atual && atual.checkin) return window.acionarIgniçãoTatica();
      window.estudarAgoraPendente = Date.now();   // sem check-in hoje: faz o check-in e o cronômetro liga em seguida
      return abrirCheckinEnergia(true);
    }
    if (window.Modulos && Modulos.irPara) Modulos.irPara(b.acao, b.materia);
    else mudarAba('aba-estudar');
  }

  return { atualizar, estudarAgora, get atual() { return atual; } };
})();
