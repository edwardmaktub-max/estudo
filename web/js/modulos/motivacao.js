/*
 * ABA MOTIVAÇÃO (v2.22): viciar em ESTUDAR, não no programa.
 *   - Nota prevista na prova (o objetivo real) e o assunto que mais faz ela subir.
 *   - Ofensiva protegida: escudos ganhos estudando; sequência perdida reacende no dia seguinte.
 *   - Baú do dia: prêmio surpresa só depois de estudo de verdade (abrir o programa não dá nada).
 *   - O meu porquê, carta para o eu do futuro, mural de vitórias e a recompensa da semana.
 * Dados: app/servicos/motivacao.py (motivacaoPainel).
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc, toast } = M;
  const card = "rounded-3xl border border-slate-800 bg-slate-900/60 p-6";

  // velocímetro: arco de 180° com a nota, e um traço na meta
  function gauge(nota, maxima, meta) {
    const r = 80, L = Math.PI * r, f = Math.max(0, Math.min(1, nota / maxima)), fm = Math.max(0, Math.min(1, meta / maxima));
    const ang = Math.PI * (1 - fm), mx = 100 + r * Math.cos(ang), my = 100 - r * Math.sin(ang);
    const cor = nota >= meta ? "#34d399" : nota >= meta * 0.6 ? "#fbbf24" : "#fb923c";
    return `<svg viewBox="0 0 200 115" class="w-full max-w-[260px] mx-auto" role="img" aria-label="Nota prevista ${nota} de ${maxima}, meta ${meta}">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#1e293b" stroke-width="16" stroke-linecap="round"/>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="${cor}" stroke-width="16" stroke-linecap="round"
        stroke-dasharray="${(L * f).toFixed(1)} ${L.toFixed(1)}" style="transition:stroke-dasharray 1.2s ease"/>
      <line x1="${mx.toFixed(1)}" y1="${(my - 12).toFixed(1)}" x2="${mx.toFixed(1)}" y2="${(my + 12).toFixed(1)}" stroke="#e2e8f0" stroke-width="3"
        transform="rotate(${(90 - fm * 180).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})"/>
      <text x="100" y="88" text-anchor="middle" fill="white" font-size="34" font-weight="900">${nota}</text>
      <text x="100" y="108" text-anchor="middle" fill="#94a3b8" font-size="11">de ${maxima} · meta ${meta}</text></svg>`;
  }

  function chamas(seq) {
    const esc_ = "🛡️".repeat(seq.escudos_guardados || 0) || '<span class="text-slate-600">nenhum guardado</span>';
    const dias = (seq.dias || []).slice(-14).map((d) => {
      const c = { feito: "bg-[#f97316]", reacendeu: "bg-[#f97316] ring-2 ring-white", escudo: "bg-sky-500", descanso: "bg-slate-600",
                  pendente: "bg-slate-700 animate-pulse", zerou: "bg-red-900" }[d.estado] || "bg-slate-800";
      return `<div class="flex-1 h-6 rounded ${c}" title="${esc(M.fmtData(d.data))}: ${esc(d.estado)}"></div>`;
    }).join("");
    return `<div class="flex items-center gap-4">
        <div class="text-6xl leading-none ${seq.atual ? "" : "grayscale opacity-50"}">🔥</div>
        <div><div class="text-4xl font-black text-white">${seq.atual} <span class="text-base text-slate-400 font-bold">dias</span></div>
          <div class="text-xs text-slate-400">recorde ${seq.recorde} · mínimo ${seq.minimo} min/dia</div></div></div>
      <div class="flex gap-1 mt-4">${dias}</div>
      <div class="mt-3 text-xs text-slate-300">Escudos guardados: ${esc_}
        ${seq.proximo_escudo ? `<span class="text-slate-500"> · próximo escudo em ${seq.proximo_escudo} dia(s) feito(s)</span>` : ""}</div>
      ${seq.reacender ? `<div class="mt-3 p-3 rounded-xl bg-[#f97316]/15 border border-[#f97316]/40 text-sm text-orange-200">
          ⚡ <b>Reacenda hoje:</b> estude ${seq.reacender.minimo} min e a sua sequência volta para <b>${seq.reacender.sequencia + 1} dias</b>.</div>` : ""}
      ${!seq.hoje_ok && !seq.reacender ? `<div class="mt-3 text-sm text-orange-300">Hoje ainda não contou: faltam ${Math.max(0, seq.minimo - seq.hoje_min)} min.</div>` : ""}`;
  }

  function bauHtml(b) {
    const barra = (v, max, cor) => `<div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${cor}" style="width:${Math.min(100, Math.round(100 * v / max))}%"></div></div>`;
    const linhas = b.niveis.map(n => `<div class="flex items-center gap-3 py-1.5 ${n.aberto ? "opacity-50" : ""}">
        <div class="w-24 text-left text-sm font-black text-white">${n.nome}</div>
        <div class="flex-1 space-y-1">${barra(b.minutos, n.minutos, "bg-sky-500")}${barra(b.prova, n.prova, "bg-[#f59e0b]")}</div>
        <div class="w-28 text-right text-[11px] ${n.aberto ? "text-emerald-400" : n.pronto ? "text-[#fcd34d] font-black" : "text-slate-400"}">${n.aberto ? "✓ aberto" : n.pronto ? "pronto!" : `${n.minutos} min · ${n.prova} prova`}</div></div>`).join("");
    const topo = b.aberto
      ? `<div class="text-6xl">🏆</div><div class="font-black text-white mt-2">Os 3 baús de hoje abertos</div><div class="text-xs text-slate-400">Dia de ouro. Amanhã tem mais.</div>`
      : `<div id="mv-bau" class="text-7xl inline-block ${b.pronto ? "cursor-pointer animate-bounce" : "grayscale opacity-60"}" title="${b.pronto ? "Clique para abrir" : "Trancado"}">🎁</div>
        <div class="font-black text-white mt-2">${b.pronto ? `${b.nivel.nome} destrancado! Clique no baú` : `Próximo: ${b.nivel.nome}`}</div>
        ${b.pronto ? "" : `<div class="text-xs text-slate-400 mt-1">${esc(b.como)}</div>`}`;
    return `<div class="text-center">${topo}
      <div class="mt-4">${linhas}</div>
      <div class="text-[11px] text-slate-500 mt-2">Hoje: <span class="text-sky-400">${b.minutos} min</span> estudados · <span class="text-[#fcd34d]">${b.prova}</span> de prova (itens + flashcards; erro revisado vale 3).
        O 🥇 ouro guarda o prêmio grande: 25–45 moedas, chance de 🛡️ escudo e de 💎 100 moedas.</div></div>`;
  }

  async function abrirBau(alvo) {
    const el = alvo.querySelector("#mv-bau");
    el.classList.remove("animate-bounce");
    el.style.transition = "transform .6s"; el.style.transform = "scale(1.4) rotate(-12deg)";
    let p;
    try { p = await P.abrirBau(); } catch (e) { return toast(e.message); }
    if (p.xp && typeof addXP === "function") addXP(p.xp);
    if (p.saldo !== undefined && window.db && db.eco) db.eco.saldo = p.saldo;
    if (typeof tocar === "function") try { tocar("audio-coin"); } catch (_) {}
    const f = document.createElement("div");
    f.className = "fixed inset-0 z-[300] bg-slate-950/85 backdrop-blur flex items-center justify-center p-4";
    f.innerHTML = `<div class="text-center rounded-3xl border border-[#f59e0b]/50 bg-slate-900 p-10 shadow-[0_0_80px_rgba(245,158,11,.35)] max-w-sm">
      <div class="text-7xl mb-3">${p.tipo === "escudo" ? "🛡️" : p.tipo === "jackpot" ? "💎" : "🪙"}</div>
      <div class="text-2xl font-black text-white">${esc(p.titulo)}</div>
      <div class="text-slate-300 mt-2">${esc(p.texto)}</div><div class="text-sm text-[#fcd34d] mt-2">+${p.xp} XP</div>
      <button class="mt-6 px-6 py-3 rounded-xl bg-[#f59e0b] text-slate-950 font-black">Bora estudar mais</button></div>`;
    document.body.appendChild(f);
    f.onclick = () => { f.remove(); render(alvo); };
  }

  function editarPorque(pq, nota, alvo) {
    M.editar({
      titulo: "💭 O meu porquê",
      valores: { ...pq, nota_meta: nota.meta },
      campos: [
        { nome: "motivo", rotulo: "Por que eu quero passar?", tipo: "area", alto: 3, dica: "Escreva com as suas palavras. Vai aparecer no topo desta aba todo dia." },
        { nome: "salario", rotulo: "O que muda na minha vida (salário, estabilidade...)", dica: "Ex.: R$ 7.000 + benefícios, estabilidade, ajudar a família" },
        { nome: "sonho", rotulo: "A primeira coisa que vou fazer quando passar", dica: "Uma imagem concreta funciona melhor que uma ideia vaga." },
        { nome: "nota_meta", rotulo: "Minha nota-alvo na prova (de 100)", tipo: "numero", dica: "Usada no velocímetro da nota prevista." },
        { nome: "carta", rotulo: "Carta para o eu do dia da prova", tipo: "area", alto: 5, dica: "Ela fica guardada aqui. Releia nos dias difíceis." },
      ],
      aoSalvar: async (d) => { await P.salvarPorque(d); toast("💭 Guardado."); render(alvo); },
    });
  }

  // v2.23: mapa do edital — cada assunto é uma casa que acende conforme você domina (🔒 = falta base antes dele)
  function mapaEdital(rank) {
    const cor = (t) => t.taxa === null ? (t.estudado ? "bg-slate-600 border-slate-500" : "bg-slate-800 border-slate-700")
      : t.taxa >= 0.75 ? "bg-emerald-500 border-emerald-300" : t.taxa >= 0.5 ? "bg-[#f59e0b] border-[#fcd34d]" : "bg-[#b91c1c] border-red-400";
    const mats = {};
    rank.forEach((t) => (mats[t.materia] = mats[t.materia] || []).push(t));
    const acesos = rank.filter((t) => t.taxa !== null && t.taxa >= 0.75).length;
    return `<div class="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h3 class="text-xl font-black text-white">🗺️ Mapa do edital</h3>
        <span class="text-sm text-slate-300"><b class="text-emerald-300 text-lg">${acesos}</b> de ${rank.length} assuntos dominados</span></div>
      <div class="h-2 rounded-full bg-slate-800 overflow-hidden mb-4"><div class="h-full bg-gradient-to-r from-emerald-600 to-emerald-300" style="width:${Math.round(100 * acesos / Math.max(1, rank.length))}%"></div></div>
      <div class="grid md:grid-cols-2 gap-x-6 gap-y-3">${Object.entries(mats).sort((a, b) => a[0].localeCompare(b[0], "pt-BR")).map(([m, ts]) => `
        <div><div class="text-[11px] font-black uppercase text-slate-400 mb-1">${esc(m)}</div>
          <div class="flex flex-wrap gap-1.5">${ts.sort((a, b) => (a.ordem_curso ?? 999) - (b.ordem_curso ?? 999)).map((t) => `
            <button data-mapa="${t.id}" class="w-8 h-8 rounded-lg border ${cor(t)} hover:scale-110 transition text-[11px] flex items-center justify-center"
              title="${esc(t.assunto)} — ${t.taxa === null ? "sem dados" : Math.round(100 * t.taxa) + "% de acerto"}${t.base_faltando && t.base_faltando.length ? " · 🔒 falta base: " + esc(t.base_faltando.map((b) => b.aula).join(", ")) : ""}">${t.base_faltando && t.base_faltando.length ? "🔒" : ""}</button>`).join("")}</div></div>`).join("")}</div>
      <div class="flex flex-wrap gap-4 mt-4 text-[11px] text-slate-400">
        <span><i class="inline-block w-3 h-3 rounded bg-emerald-500 align-middle"></i> domina (≥ 75%)</span>
        <span><i class="inline-block w-3 h-3 rounded bg-[#f59e0b] align-middle"></i> quase (50–74%)</span>
        <span><i class="inline-block w-3 h-3 rounded bg-[#b91c1c] align-middle"></i> fraco (&lt; 50%)</span>
        <span><i class="inline-block w-3 h-3 rounded bg-slate-800 border border-slate-600 align-middle"></i> sem dados</span>
        <span>🔒 falta base antes · clique numa casa para treinar o assunto</span></div>`;
  }

  function rivalHtml(r) {
    const linha = (rot, a, b, un) => {
      const max = Math.max(a, b, 1);
      return `<div class="text-xs text-slate-400 mt-3">${rot}</div>
        <div class="flex items-center gap-2 mt-1"><span class="w-14 text-[11px] text-white font-bold">Você</span>
          <div class="flex-1 h-3 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-sky-500" style="width:${100 * a / max}%"></div></div><span class="w-16 text-right font-mono text-sm text-white">${a}${un}</span></div>
        <div class="flex items-center gap-2 mt-1"><span class="w-14 text-[11px] text-slate-400">👻 Rival</span>
          <div class="flex-1 h-3 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-slate-500" style="width:${100 * b / max}%"></div></div><span class="w-16 text-right font-mono text-sm text-slate-400">${b}${un}</span></div>`;
    };
    const msg = r.agora.minutos === 0 && r.antes.minutos === 0 ? "Empate no zero. Quem começar primeiro hoje sai na frente."
      : r.vencendo ? `Você está <b class="text-emerald-300">${r.diferenca_min} min à frente</b> do seu fantasma.`
      : `O fantasma está <b class="text-orange-300">${-r.diferenca_min} min à frente</b>. Dá para virar hoje.`;
    return `<div class="text-sm text-slate-200">${msg}</div>
      ${linha("Minutos de estudo desde segunda", r.agora.minutos, r.antes.minutos, " min")}
      ${linha("Itens respondidos no Treino", r.agora.itens, r.antes.itens, "")}
      <div class="text-[10px] text-slate-500 mt-3">O rival é você mesmo, nos mesmos dias de 4 semanas atrás (desde ${esc(M.fmtData(r.desde))}).</div>`;
  }

  function combinadoHtml(c) {
    const frase = c.onde || c.passo
      ? `<div class="text-lg font-black text-white leading-snug">Às ${esc(c.hora)}${c.onde ? `, ${esc(c.onde)}` : ""}${c.passo ? `, eu ${esc(c.passo)}` : ""}.</div>`
      : `<div class="text-sm text-slate-400">Decida QUANDO, ONDE e o PRIMEIRO PASSO. Ex.: "Às 19:00, na mesa da sala, eu abro o Estudar agora e faço os flashcards". Quem combina consigo mesmo estuda bem mais.</div>`;
    return `${frase}
      <div class="text-xs mt-2 ${c.ativo ? "text-emerald-300" : "text-slate-500"}">${c.ativo ? `🔔 Lembrete do Windows ligado às ${esc(c.hora)} — o aviso mostra este combinado.` : "🔕 Lembrete do Windows desligado."}</div>
      <div class="flex gap-2 mt-3 flex-wrap"><button data-combinado class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">${c.onde || c.passo ? "Mudar o combinado" : "Fazer o combinado"}</button>
        <button data-lembrete class="px-3 py-2 rounded-xl ${c.ativo ? "bg-slate-800 text-slate-300" : "bg-sky-700 text-white"} text-xs font-bold">${c.ativo ? "Desligar lembrete" : "Ligar lembrete"}</button></div>`;
  }

  async function render(alvo) {
    alvo.innerHTML = `<div class="text-slate-400 p-6">Carregando…</div>`;
    let d, rank;
    try { [d, rank] = await Promise.all([P.motivacaoPainel(), P.prioridades("")]); }
    catch (e) { alvo.innerHTML = `<div class="${card} text-red-300">${esc(e.message)}</div>`; return; }
    const n = d.nota, pq = d.porque, s = d.semana;
    const alav = n.materias.filter((m) => m.alavanca).sort((a, b) => b.itens * (100 - b.pct) - a.itens * (100 - a.pct))[0];
    const barraMat = (m) => `<div class="grid grid-cols-[90px_1fr_52px] items-center gap-2 text-xs">
        <span class="text-slate-300 font-bold truncate">${esc(m.materia)}</span>
        <div class="h-3 rounded-full bg-slate-800 overflow-hidden" title="${m.itens} itens na prova · ${m.cobertura}% com dados">
          <div class="h-full ${m.pct >= 50 ? "bg-emerald-500" : m.pct >= 20 ? "bg-[#f59e0b]" : "bg-[#f97316]"}" style="width:${Math.max(2, m.pct)}%"></div></div>
        <span class="text-right font-mono text-slate-300">${m.nota}/${m.itens}</span></div>`;
    const porqueHtml = pq.motivo || pq.sonho || pq.salario
      ? `<div class="text-lg text-white font-bold leading-snug">“${esc(pq.motivo || pq.sonho)}”</div>
         ${pq.salario ? `<div class="text-sm text-emerald-300 mt-2">💼 ${esc(pq.salario)}</div>` : ""}
         ${pq.sonho && pq.motivo ? `<div class="text-sm text-sky-300 mt-1">✨ ${esc(pq.sonho)}</div>` : ""}`
      : `<div class="text-slate-400 text-sm">Escreva por que você quer passar. Quem lembra do porquê aguenta o como.</div>`;

    alvo.innerHTML = `
      <div class="relative overflow-hidden rounded-3xl border border-[#f59e0b]/30 p-7 bg-gradient-to-br from-slate-900 via-slate-900 to-[#7c2d12]/40">
        <div class="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-[#f59e0b]/10 blur-3xl"></div>
        <div class="relative flex flex-wrap items-center gap-6">
          <div class="flex-1 min-w-[260px]">
            <div class="text-[11px] font-black uppercase tracking-widest text-[#fcd34d]">Hoje</div>
            <div class="text-2xl md:text-3xl font-black text-white leading-tight mt-1">${esc(d.frase)}</div>
          </div>
          ${d.prova.dias !== null ? `<div class="text-center px-6 py-4 rounded-2xl bg-slate-950/60 border border-slate-700">
            <div class="text-5xl font-black text-white">${d.prova.dias}</div>
            <div class="text-xs text-slate-400">dias para a prova${d.prova.estimada ? " (data estimada)" : ""}</div></div>` : ""}
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <div class="${card} lg:col-span-2">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="text-xl font-black text-white">🎯 Se a prova fosse hoje</h3>
            <span class="text-[11px] text-slate-500">${n.formato === "multipla" ? `${esc(n.banca || "Múltipla escolha")}: sem desconto, chute vale 1 em 5` : "Cebraspe: certo +1, errado −1, branco 0"} · confiança ${n.confianca}%</span></div>
          <div class="grid md:grid-cols-2 gap-6 mt-4 items-center">
            <div>${gauge(n.nota, n.maxima, n.meta)}
              <div class="grid grid-cols-2 gap-2 mt-3 text-center text-xs">
                <div class="rounded-xl p-2 ${n.p1 >= 8 ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}">P1 básicos<br><b class="text-lg">${n.p1}</b> <span class="text-slate-500">mín. 8</span></div>
                <div class="rounded-xl p-2 ${n.p2 >= 18 ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}">P2 específicos<br><b class="text-lg">${n.p2}</b> <span class="text-slate-500">mín. 18</span></div>
              </div>
              ${n.eliminado_por.length ? `<div class="text-xs text-orange-300 mt-2 text-center">Hoje: ${esc(n.eliminado_por.join(" · "))}. É o ponto de partida — não o fim.</div>` : `<div class="text-xs text-emerald-300 mt-2 text-center">Hoje você passaria nos cortes. Agora é subir.</div>`}
            </div>
            <div class="space-y-2">${n.materias.map(barraMat).join("")}
              <div class="text-[10px] text-slate-500 pt-1">Usa o seu acerto por assunto (Treino, QConcursos e roteiro); assunto sem dados conta como branco. Aulas com ⚠ no Banco Roteiro (só erros marcados) puxam a nota para baixo.</div></div>
          </div>
          ${n.simulado && n.simulado.areas.length ? `<div class="mt-4 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
            <div class="text-sm font-black text-white mb-2">📝 Simulado de verdade × previsão do app <span class="text-[11px] font-normal text-slate-500">(último: ${esc(n.simulado.nome)}, ${esc(n.simulado.data)} · % de acerto)</span></div>
            ${n.simulado.areas.map((a) => { const d = a.previsto === null ? null : a.real - a.previsto;
              return `<div class="flex items-center gap-3 text-xs py-1"><b class="w-24 text-slate-300">${esc(a.area)}</b>
                <span class="w-28 text-white">simulado <b>${a.real}%</b></span><span class="w-28 text-slate-400">previsto ${a.previsto === null ? "—" : a.previsto + "%"}</span>
                <span class="${d === null ? "text-slate-500" : d < -10 ? "text-orange-300" : d > 10 ? "text-emerald-300" : "text-slate-400"}">${d === null ? "sem dados no app" : d < -10 ? "⚠ o app está otimista: na prova você acertou menos" : d > 10 ? "✓ você foi melhor que o previsto" : "≈ a previsão bateu"}</span></div>`; }).join("")}
            <div class="text-[10px] text-slate-500 mt-1">Se o app estiver otimista numa área, faça mais questões dela no Treino: a previsão vai se ajustar.</div></div>` : ""}
          ${alav ? `<div class="mt-4 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex flex-wrap items-center gap-3">
            <div class="flex-1 text-sm text-slate-200">📈 <b>O que mais sobe a sua nota agora:</b> ${esc(alav.alavanca)} <span class="text-slate-400">(${esc(alav.materia)}, ${alav.itens} itens na prova)</span></div>
            <button data-alav class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-black">Treinar agora →</button></div>` : ""}
        </div>

        <div class="space-y-6">
          <div class="${card}"><div class="text-xs font-black uppercase text-slate-400 mb-3">Ofensiva</div>${chamas(d.sequencia)}</div>
          <div class="${card}"><div class="text-xs font-black uppercase text-slate-400 mb-3">Baú do dia</div>${bauHtml(d.bau)}</div>
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <div class="${card}">
          <div class="flex justify-between items-center mb-3"><div class="text-xs font-black uppercase text-slate-400">💭 O meu porquê</div>
            <button data-porque class="text-xs text-sky-300 hover:text-white font-bold">editar</button></div>
          ${porqueHtml}
          ${pq.carta ? `<details class="mt-4"><summary class="cursor-pointer text-sm text-[#fcd34d] font-bold">✉️ Carta para o dia da prova${pq.carta_data ? ` (escrita em ${esc(M.fmtData(pq.carta_data))})` : ""}</summary>
            <div class="mt-2 text-sm text-slate-300 whitespace-pre-line border-l-2 border-[#f59e0b]/50 pl-3">${esc(pq.carta)}</div></details>` : ""}
        </div>

        <div class="${card}">
          <div class="text-xs font-black uppercase text-slate-400 mb-3">🏁 Recompensa da semana</div>
          ${s.texto ? `<div class="text-lg font-black text-white">${esc(s.texto)}</div>` : `<div class="text-sm text-slate-400">Escolha algo que você quer muito (ex.: pizza no sábado). Só destrava com 80% do plano da semana.</div>`}
          <div class="h-3 rounded-full bg-slate-800 overflow-hidden mt-3"><div class="h-full ${s.pct >= 80 ? "bg-emerald-500" : "bg-[#f59e0b]"}" style="width:${Math.min(100, s.pct)}%"></div></div>
          <div class="text-xs text-slate-400 mt-1">${s.pct}% do plano da semana (${s.feito} de ${s.plano} min) · meta 80%</div>
          <div class="flex gap-2 mt-3">
            <button data-semana-editar class="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">${s.texto ? "Trocar" : "Escolher recompensa"}</button>
            ${s.resgatada ? `<span class="px-3 py-2 text-xs text-emerald-300 font-bold">✅ Resgatada. Aproveite!</span>`
              : s.liberada ? `<button data-semana-resgatar class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">🎉 Resgatar</button>` : ""}
          </div>
        </div>

        <div class="${card}">
          <div class="text-xs font-black uppercase text-slate-400 mb-3">🏆 Mural de vitórias</div>
          ${d.vitorias.length ? `<div class="space-y-2 max-h-64 overflow-y-auto pr-1">${d.vitorias.map((v) => `<div class="flex gap-3 items-start p-2 rounded-xl bg-slate-800/40">
            <div class="text-xl">${v.icone}</div><div><div class="text-sm font-bold text-white">${esc(v.texto)}</div><div class="text-[11px] text-slate-500">${esc(v.sub)}</div></div></div>`).join("")}</div>`
            : `<div class="text-sm text-slate-400">As suas vitórias aparecem aqui: assuntos dominados, aulas concluídas, erros revisados.</div>`}
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <div class="${card} lg:col-span-2">${mapaEdital(rank)}</div>
        <div class="space-y-6">
          <div class="${card}"><div class="text-xs font-black uppercase text-slate-400 mb-3">👻 Você contra você</div>${rivalHtml(d.rival)}</div>
          <div class="${card}"><div class="text-xs font-black uppercase text-slate-400 mb-3">📌 Meu combinado</div>${combinadoHtml(d.combinado)}</div>
        </div>
      </div>`;

    const q = (s_) => alvo.querySelector(s_);
    alvo.querySelectorAll("[data-mapa]").forEach((b) => (b.onclick = () => {
      const t = rank.find((x) => String(x.id) === b.dataset.mapa);
      if (t) M.abrirFerramenta("treino", t);
    }));
    const c = d.combinado;
    q("[data-combinado]").onclick = () => M.editar({
      titulo: "📌 Meu combinado", valores: { onde: c.onde, passo: c.passo },
      campos: [
        { nome: "onde", rotulo: "Onde você vai estudar", dica: "Ex.: na mesa da sala, na biblioteca, no quarto com o celular fora" },
        { nome: "passo", rotulo: "Qual é o primeiro passo (bem pequeno)", dica: "Ex.: abro o Estudar agora e faço os flashcards" },
      ],
      aoSalvar: async (x) => { await P.salvarCombinado(x.onde, x.passo); toast("📌 Combinado feito."); render(alvo); },
    });
    q("[data-lembrete]").onclick = async () => {
      if (c.ativo) {
        try { await P.desativarLembrete(); toast("🔕 Lembrete desligado."); render(alvo); } catch (e) { toast(e.message); }
        return;
      }
      M.editar({
        titulo: "🔔 Lembrete do Windows", valores: { hora: c.hora || "19:00" },
        campos: [{ nome: "hora", rotulo: "Que horas o Windows deve te lembrar (HH:MM)", dica: "O aviso aparece todo dia nesse horário, se a meta do dia ainda não foi batida." }],
        aoSalvar: async (x) => { await P.ativarLembrete(String(x.hora || "").trim()); toast("🔔 Lembrete ligado."); render(alvo); },
      });
    };
    if (d.bau.pronto && !d.bau.aberto) q("#mv-bau").onclick = () => abrirBau(alvo);
    q("[data-porque]").onclick = () => editarPorque(pq, n, alvo);
    if (q("[data-alav]")) q("[data-alav]").onclick = () => M.abrirFerramenta("treino", { materia: alav.materia, assunto: alav.alavanca });
    q("[data-semana-editar]").onclick = () => M.editar({
      titulo: "🏁 Recompensa da semana", valores: { texto: s.texto },
      campos: [{ nome: "texto", rotulo: "O que você ganha se cumprir 80% do plano", dica: "Algo concreto e bom: um passeio, um jantar, um jogo novo." }],
      aoSalvar: async (x) => { await P.salvarRecompensaSemana(x.texto); render(alvo); },
    });
    if (q("[data-semana-resgatar]")) q("[data-semana-resgatar]").onclick = async () => {
      try { await P.resgatarRecompensaSemana(); toast("🎉 Merecido. Aproveite sem culpa!"); render(alvo); } catch (e) { toast(e.message); }
    };
  }

  M.registrar({ id: "motivacao", ordem: 0.5, titulo: "Motivação", icone: "fa-fire", grupo: "Plano de Estudo", render,
    subtitulo: "A sua nota prevista, a ofensiva, o baú do dia e o porquê de tudo isso.",
    ajuda: "Nada aqui recompensa só abrir o programa: a nota sobe quando você acerta mais, o baú abre depois de estudar de verdade e os escudos vêm de dias cumpridos." });
})();
