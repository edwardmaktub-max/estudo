/*
 * v2.43 — Evolução > ⏱ Tempo: pizza da divisão do tempo (estudo, trabalho, sono, academia, livre),
 * por dia/semana/mês/6 meses/1 ano, com comparação com o período anterior; registro rápido de hoje
 * (com previsão pela sua média); e a barra de 100% do app aberto: estudo × outras abas.
 * v2.89: o tempo nas abas vai para o banco (estudo_config uso_abas), com categoria por aba e navegação ◀ ▶.
 */
(function () {
  "use strict";
  const M = window.Modulos;
  const { P, esc } = M;
  const card = "bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6";
  const PERIODOS = [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["semestre", "6 meses"], ["ano", "1 ano"]];
  const CORES = { estudo: "#3b82f6", trabalho: "#f97316", sono: "#8b5cf6", academia: "#10b981", livre: "#475569" };
  const NOMES = { estudo: "Estudo", trabalho: "Trabalho", sono: "Sono", academia: "Academia", livre: "Tempo livre" };
  const toast = (m) => (typeof mostrarToast === "function" ? mostrarToast(m) : console.log(m));
  const h = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);
  const hojeIso = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };

  // ---- medição das abas (só enquanto o app está aberto e visível) ----
  // v2.89: o segundo a segundo fica pendente aqui e vai para o banco a cada minuto (entra no backup e guarda anos).
  // Se o app fechar antes de enviar, o pendente vai na próxima vez que abrir.
  const PEND = "AbasPendente";
  const lerPend = () => { try { return JSON.parse(localStorage.getItem(PEND)) || {}; } catch (_) { return {}; } };
  const somarPend = (dia, v) => {
    const p = lerPend(), d = (p[dia] = p[dia] || {});
    Object.entries(v).forEach(([a, s]) => (d[a] = (d[a] || 0) + s));
    localStorage.setItem(PEND, JSON.stringify(p));
  };
  if (!localStorage.getItem("AbasMigrado")) {   // dias medidos antes da v2.89 (ficavam só no navegador)
    Object.keys(localStorage).filter((k) => k.startsWith("AbasTempo:")).forEach((k) => {
      try { const v = JSON.parse(localStorage.getItem(k)); somarPend(k.slice(10), { ...(v.abas || {}), _estudo: v.estudo || 0 }); } catch (_) {}
    });
    localStorage.setItem("AbasMigrado", "1");
  }
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const atual = document.querySelector(".aba-conteudo:not(.hidden)")?.id || "";
    if (!atual) return;
    somarPend(hojeIso(), { [atual === "aba-cronometro" && typeof cronoOn !== "undefined" && cronoOn ? "_estudo" : atual]: 1 });   // estudo de verdade
  }, 1000);
  let enviando = false;
  async function enviar() {
    if (enviando) return;
    enviando = true;
    const p = lerPend();
    localStorage.removeItem(PEND);
    for (const [dia, v] of Object.entries(p)) {
      try { await P.somarUsoAbas(dia, v); } catch (_) { somarPend(dia, v); }   // falhou: volta para o pendente
    }
    enviando = false;
  }
  setInterval(enviar, 60000);
  setTimeout(enviar, 5000);

  const nomeAba = (id) => id === "_estudo" ? "Boss Fight (cronômetro rodando)" : id === "aba-cronometro" ? "Boss Fight (parado)"
    : (document.getElementById("btn-" + id)?.innerText || id.replace(/^aba-/, "")).replace(/\s+/g, " ").trim();
  const CAT = { estudo: ["Estudo", "#3b82f6"], organizar: ["Organizar", "#eab308"], perda: ["Perda de tempo", "#ef4444"] };
  const PROX = { estudo: "organizar", organizar: "perda", perda: "estudo" };
  let voltarAbas = 0;

  async function cartaoAbas(caixa, periodo) {
    await enviar();
    const r = await P.resumoUsoAbas(periodo, voltarAbas);
    const tot = Object.values(r.total).reduce((a, b) => a + b, 0);
    const br = (iso) => iso.split("-").reverse().slice(0, 2).join("/") + "/" + iso.slice(2, 4);
    const quando = r.dias === 1 ? (voltarAbas === 0 ? "hoje" : voltarAbas === 1 ? "ontem" : br(r.inicio)) : `${br(r.inicio)} a ${br(r.fim)}`;
    const seg2h = (s) => (s < 60 ? (s ? "menos de 1 min" : "0 min") : h(Math.round(s / 60)));
    const barra = tot ? `<div class="h-6 rounded-xl overflow-hidden flex text-[11px] font-black text-white">${Object.entries(CAT).map(([k, [n, cor]]) => {
        const pc = Math.round((100 * r.total[k]) / tot);
        return pc ? `<div class="flex items-center justify-center" style="width:${pc}%;background:${cor}">${pc >= 12 ? n.toLowerCase() + " " + pc + "%" : ""}</div>` : "";
      }).join("")}</div>` : `<p class="text-slate-500 text-sm">Nenhum tempo medido neste período.</p>`;
    const comp = Object.entries(CAT).map(([k, [n, cor]]) => {
      const a = r.anterior[k], d = r.total[k] - a;
      const seta = a ? `${d >= 0 ? "▲" : "▼"} ${Math.abs(Math.round((100 * d) / a))}%` : d ? "novo" : "—";
      const bom = k === "perda" ? d <= 0 : d >= 0;
      return `<div class="p-3 rounded-xl bg-slate-800/50"><div class="text-[11px] font-black" style="color:${cor}">${n}</div>
        <div class="text-white font-black">${seg2h(r.total[k])}</div><div class="text-[11px] ${bom ? "text-emerald-400" : "text-red-400"}">${seta} vs anterior (${seg2h(a)})</div></div>`;
    }).join("");
    const lista = Object.entries(r.abas).sort((a, b) => b[1] - a[1]).map(([id, s]) => {
      const c = r.categorias[id] || "perda", [n, cor] = CAT[c];
      return `<div class="flex items-center justify-between gap-2 text-sm py-1 border-b border-slate-800/60"><span class="text-white flex-1">${esc(nomeAba(id))}</span>
        ${id === "_estudo" ? `<span class="text-[11px] px-2 py-0.5 rounded-lg font-black" style="color:${cor}">${n}</span>`
          : `<button data-cat="${esc(id)}" data-prox="${PROX[c]}" title="Clique para mudar a categoria" class="text-[11px] px-2 py-0.5 rounded-lg font-black border" style="color:${cor};border-color:${cor}55">${n} ⇄</button>`}
        <span class="text-slate-400 w-24 text-right">${seg2h(s)}</span></div>`;
    }).join("") || `<p class="text-slate-500 text-sm">Nenhuma aba usada neste período.</p>`;
    caixa.innerHTML = `
      <div class="flex flex-wrap items-center gap-2 mb-1">
        <h3 class="font-black text-white flex-1 min-w-[14rem]">Uso do app: estudo × organizar × perda de tempo</h3>
        <button data-nav="1" class="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 font-black" title="Período anterior">◀</button>
        <span class="text-xs font-bold text-slate-300 min-w-[7rem] text-center">${quando}</span>
        <button data-nav="-1" ${voltarAbas ? "" : "disabled"} class="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 font-black disabled:opacity-30" title="Próximo período">▶</button></div>
      <p class="text-[11px] text-slate-500 mb-3">Só conta com o app aberto e na frente. Estudo = Boss Fight rodando e telas de estudar. Clique na etiqueta de uma aba para mudar a categoria dela.</p>
      ${barra}
      <div class="grid grid-cols-3 gap-2 mt-3">${comp}</div>
      <div class="mt-4">${lista}</div>`;
    caixa.querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => { voltarAbas = Math.max(0, voltarAbas + Number(b.dataset.nav)); cartaoAbas(caixa, periodo); }));
    caixa.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = async () => {
      try { await P.categoriaAba(b.dataset.cat, b.dataset.prox); } catch (e) { return toast(e.message); }
      cartaoAbas(caixa, periodo);
    }));
  }

  function graficoPizza(fatias, anterior) {
    const el = document.getElementById("tp-pizza");
    if (!el || typeof Chart === "undefined") return null;
    const ks = Object.keys(CORES);
    return new Chart(el, { type: "pie", data: { labels: ks.map((k) => NOMES[k]), datasets: [{ data: ks.map((k) => fatias[k]), backgroundColor: ks.map((k) => CORES[k]), borderColor: "#0f172a", borderWidth: 2 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false },
        tooltip: { callbacks: { label: (c) => ` ${c.label}: ${h(c.raw)}` } } } } });
  }

  function legenda(f, ant, total) {
    return Object.keys(CORES).map((k) => {
      const pct = total ? Math.round((100 * f[k]) / total) : 0;
      const d = f[k] - ant[k];
      const seta = ant[k] ? `${d >= 0 ? "▲" : "▼"} ${Math.abs(Math.round((100 * d) / ant[k]))}%` : d ? "novo" : "—";
      return `<div class="flex items-center justify-between gap-3 text-sm py-1.5 border-b border-slate-800/60">
        <span class="flex items-center gap-2 whitespace-nowrap"><span class="w-3 h-3 rounded-full" style="background:${CORES[k]}"></span><b class="text-white">${NOMES[k]}</b></span>
        <span class="text-slate-300 whitespace-nowrap">${h(f[k])} <span class="text-slate-500">· ${pct}%</span> <span class="text-[11px] ${d >= 0 ? "text-emerald-400" : "text-red-400"}">${ant[k] || d ? seta + " vs anterior" : ""}</span></span></div>`;
    }).join("");
  }

  function insight(f, ant, dias) {
    const dif = Object.keys(CORES).filter((k) => k !== "livre" && ant[k] > 0).map((k) => ({ k, p: (f[k] - ant[k]) / ant[k] }));
    const maior = dif.sort((a, b) => Math.abs(b.p) - Math.abs(a.p))[0];
    const estudo = f.estudo, livre = f.livre;
    const linhas = [];
    if (maior) linhas.push(`Maior mudança em relação ao período anterior: <b class="text-white">${NOMES[maior.k]}</b> ${maior.p >= 0 ? "subiu" : "caiu"} ${Math.round(Math.abs(maior.p) * 100)}%.`);
    if (estudo) linhas.push(`Você estudou ${Math.round((100 * estudo) / (dias * 1440))}% do tempo do período (${h(estudo)}); o resto foi ${h(livre)} livres.`);
    return linhas.join(" ") || "Ainda não há dados suficientes para comparar.";
  }

  async function render(alvo) {
    const periodo = localStorage.getItem("TempoPeriodo") || "semana";
    const [r, hj] = await Promise.all([P.tempoDiaResumo(periodo), P.tempoDiaHoje()]);
    const f = r.fatias, ant = r.anterior;
    const total = r.dias * 1440;
    const chips = PERIODOS.map(([k, t]) => `<button data-p="${k}" class="px-3 py-1.5 rounded-xl text-sm font-black ${periodo === k ? "bg-yellow-500 text-slate-950" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"}">${t}</button>`).join("");

    // registro de hoje: se não houver nada salvo, mostra a previsão (sua média dos mesmos dias) para você só confirmar
    const reg = hj.registro && Object.keys(hj.registro).length ? hj.registro : null;
    const valor = (k) => {
      const min = reg ? reg[k] : hj.previsto[k];
      return min == null ? "" : String(Math.round((min / 60) * 100) / 100);
    };
    const avisoPrevisto = reg ? "" : `<p class="text-[11px] text-amber-300 mt-2">Valores sugeridos pela sua média dos mesmos dias. Confirme ou corrija e salve.</p>`;
    const campo = (k, t) => `<label class="block"><span class="text-[11px] uppercase text-slate-500 font-black">${t} (h)</span>
      <input data-k="${k}" type="number" min="0" max="24" step="0.25" value="${valor(k)}" class="w-full mt-1 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"></label>`;

    alvo.innerHTML = `
      <div class="flex flex-wrap gap-2">${chips}</div>
      <div class="grid lg:grid-cols-2 gap-6">
        <div class="${card}">
          <h3 class="font-black text-white">Divisão do tempo (${r.dias} dia${r.dias > 1 ? "s" : ""})</h3>
          <p class="text-[11px] text-slate-500 mb-3">Estudo vem do cronômetro. Trabalho, sono e academia você informa. O resto é tempo livre.</p>
          <div class="h-64"><canvas id="tp-pizza"></canvas></div>
          <div class="mt-4">${legenda(f, ant, total)}</div>
          <p class="text-sm text-slate-300 mt-4">${insight(f, ant, r.dias)}</p>
        </div>
        <div class="space-y-6">
          <div class="${card}">
            <h3 class="font-black text-white">Registrar hoje (${hj.data})</h3>
            <p class="text-[11px] text-slate-500 mb-3">Só o que não é estudo. O estudo já é medido sozinho.</p>
            <div class="grid grid-cols-3 gap-3">${campo("trabalho", "Trabalho")}${campo("sono", "Sono")}${campo("academia", "Academia")}</div>
            <button id="tp-salvar" class="mt-4 px-5 py-2.5 rounded-xl bg-yellow-500 text-slate-950 font-black">Salvar hoje</button>
            ${avisoPrevisto}
          </div>
          <div class="${card}" id="tp-abas"></div>
        </div>
      </div>`;

    alvo.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { localStorage.setItem("TempoPeriodo", b.dataset.p); voltarAbas = 0; render(alvo); }));
    cartaoAbas(alvo.querySelector("#tp-abas"), periodo).catch((e) => (alvo.querySelector("#tp-abas").innerHTML = `<p class="text-red-300 text-sm">${esc(e.message || e)}</p>`));
    alvo.querySelector("#tp-salvar").onclick = async () => {
      const v = {};
      alvo.querySelectorAll("[data-k]").forEach((i) => (v[i.dataset.k] = Math.round((Number(i.value) || 0) * 60)));
      try { await P.salvarTempoDia(hj.data, v); toast("Dia salvo"); } catch (e) { toast(e.message); }
      render(alvo);
    };
    window.TempoDiaPizza?.destroy();
    window.TempoDiaPizza = graficoPizza(f, ant);
  }

  window.TempoDia = { render };
})();
