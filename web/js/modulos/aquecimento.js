/*
 * v2.36: AQUECIMENTO (botão 🔥 2 min, flutuante). Para sair da inércia: 2 minutos de "Certo ou Errado relâmpago",
 * sem compromisso, com combo e recorde. No fim, a ponte: mais 2 min de jogo, começar de verdade (Boss Fight ou
 * Estudar agora) ou parar. As respostas contam no Treino (responderQuestao) e o tempo conta como estudo.
 * Cada rodada é guardada (salvarAquecimento) para o insight "depois de aquecer você continuou X% das vezes".
 */
window.Aquecimento = (function () {
  "use strict";
  const DURACAO = 120;
  const FRASES = ["O mais difícil era começar. Já foi. 🔥", "Seu cérebro já está ligado. Aproveita o embalo!",
    "2 minutos viraram estudo de verdade. Mais 25?", "Inércia quebrada. Agora é só deixar rolar."];
  const NIVEL = { "fácil": { pts: 10, cor: "bg-emerald-500/20 text-emerald-300" }, "médio": { pts: 20, cor: "bg-orange-500/20 text-orange-300" },
    "difícil": { pts: 40, cor: "bg-rose-500/20 text-rose-300" } };
  let J = null, raiz = null;
  const P = () => window.programa;
  const esc = window.esc;
  const recorde = () => Number(localStorage.getItem("AquecimentoRecorde") || 0);

  function fechar() { clearInterval(J?.relogio); document.removeEventListener("keydown", teclas); raiz?.remove(); raiz = null; J = null; }
  function tela(html) {
    if (!raiz) {
      raiz = document.createElement("div");
      raiz.className = "fixed inset-0 z-[400] bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 flex items-center justify-center p-4";
      document.body.appendChild(raiz);
      document.addEventListener("keydown", teclas);
    }
    raiz.innerHTML = `<div class="w-full max-w-2xl text-center text-white relative">
      <button data-a="fechar" class="fixed top-5 right-6 text-slate-400 hover:text-white text-2xl" title="Fechar (Esc)"><i class="fa-solid fa-xmark"></i></button>${html}</div>`;
    raiz.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => acao(b.dataset.a)));
  }

  function inicio() {
    tela(`<div class="text-7xl mb-4 animate-bounce">🔥</div>
      <h2 class="text-4xl font-black mb-2">Só 2 minutos</h2>
      <p class="text-lg text-slate-300 mb-6">Sem compromisso. <b>Certo ou Errado relâmpago</b> do que você já estudou: muitas fáceis, algumas médias e poucas difíceis. Dá para responder de cabeça.<br>Acertos seguidos multiplicam os pontos. Depois você decide se para ou continua.</p>
      <button data-a="jogar" class="px-10 py-5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-2xl font-black shadow-2xl hover:scale-105 transition">Bora! <kbd class="text-sm bg-orange-700/50 px-2 rounded">Enter</kbd></button>
      <p class="text-sm text-slate-400 mt-5">${recorde() ? `Seu recorde: <b class="text-orange-300">${recorde()} pontos</b> · ` : ""}Teclas: <b>C</b> = Certo · <b>E</b> = Errado · <b>N</b> = Não sei</p>`);
  }

  async function jogar(continuacao) {
    tela('<p class="text-xl text-slate-300">Embaralhando...</p>');
    let fila = [];
    // v2.37: itens relâmpago do que você já estudou (6 fáceis, 3 médios, 1 difícil a cada 10)
    try { fila = await P().itensAquecimento(60); } catch (_) {}
    if (!fila.length) {
      try { fila = (await P().sortearQuestoes("", "", "todas", 60, "ce")).filter((q) => q.gabarito && !q.enunciado.includes("\n\n▶ ") && q.enunciado.length < 300); } catch (_) {}
    }
    if (!fila.length) {
      tela(`<h2 class="text-2xl font-black mb-3">Ainda não há itens Certo/Errado com gabarito</h2>
        <p class="text-slate-300 mb-5">Importe itens no Treino de questões. Enquanto isso, que tal só 10 minutos de flashcards?</p>
        <button data-a="estudar" class="px-6 py-3 rounded-xl bg-orange-500 text-slate-950 font-black">Abrir Estudar agora</button>`);
      return;
    }
    const antes = J;
    J = { fila, i: 0, pontos: continuacao ? antes.pontos : 0, combo: 0, maxCombo: continuacao ? antes.maxCombo : 0,
          certos: continuacao ? antes.certos : 0, feitos: continuacao ? antes.feitos : 0, resto: DURACAO, desde: performance.now(),
          rodadas: (antes?.rodadas || 0) + 1, travado: false };
    J.fimEm = Date.now() + DURACAO * 1000;   // pelo relógio: janela em segundo plano atrasa o setInterval
    J.relogio = setInterval(() => { J.resto = Math.max(0, Math.ceil((J.fimEm - Date.now()) / 1000)); const b = raiz?.querySelector("#aq-tempo"); if (b) { b.style.width = (100 * J.resto) / DURACAO + "%"; raiz.querySelector("#aq-seg").textContent = J.resto + "s"; } if (J.resto <= 0) fim(); }, 1000);
    item();
  }

  function item(feedback = "") {
    const q = J.fila[J.i % J.fila.length];
    const mult = 1 + Math.min(4, Math.floor(J.combo / 3));
    tela(`<div class="flex justify-between items-center mb-2 text-sm font-black"><span class="text-orange-300">${J.pontos} pts</span>
        <span class="${J.combo >= 3 ? "text-orange-400 animate-pulse" : "text-slate-400"}">${J.combo >= 3 ? `🔥 combo ×${mult}` : `${J.certos}/${J.feitos} certos`}</span><span id="aq-seg" class="text-slate-300">${J.resto}s</span></div>
      <div class="h-2 bg-slate-800 rounded-full mb-6 overflow-hidden"><div id="aq-tempo" class="h-2 bg-orange-500 transition-all duration-1000" style="width:${(100 * J.resto) / DURACAO}%"></div></div>
      <div class="text-[11px] uppercase tracking-widest text-slate-400 font-black mb-2">${q.nivel ? `<span class="px-2 py-0.5 rounded-full mr-1 ${NIVEL[q.nivel]?.cor || ""}">${esc(q.nivel)} · ${NIVEL[q.nivel]?.pts || 10} pts</span>` : ""}${esc(q.materia)} · ${esc(q.assunto)}</div>
      <div class="min-h-[150px] flex items-center justify-center p-6 rounded-3xl bg-white/5 border border-white/10 text-xl leading-relaxed mb-6">${esc(q.enunciado.split("\n\n▶ ").pop())}</div>
      <div class="grid grid-cols-2 gap-4"><button data-a="C" class="py-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-2xl font-black hover:scale-105 transition">✔ Certo <kbd class="text-xs opacity-70">C</kbd></button>
        <button data-a="E" class="py-6 rounded-2xl bg-rose-600 hover:bg-rose-500 text-2xl font-black hover:scale-105 transition">✘ Errado <kbd class="text-xs opacity-70">E</kbd></button></div>
      <button data-a="NS" class="mt-3 w-full py-3 rounded-2xl border border-dashed border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800 font-black">Não sei <kbd class="text-xs opacity-70">N</kbd> <span class="text-xs font-normal opacity-70">(conta como erro e volta como revisão)</span></button>
      <div class="h-16 mt-4 text-sm">${feedback}</div>`);
  }

  async function responder(letra) {
    if (!J || J.travado || J.resto <= 0) return;
    J.travado = true;
    const q = J.fila[J.i % J.fila.length];
    let certo = letra === String(q.gabarito).toUpperCase();
    try { const r = await P().responderQuestao(q.id, letra); certo = r.correta; } catch (_) {}
    try { Recompensa.dar("questao"); } catch (_) {}
    J.feitos++; J.i++;
    if (certo) { J.certos++; J.combo++; J.pontos += (NIVEL[q.nivel]?.pts || 10) * (1 + Math.min(4, Math.floor((J.combo - 1) / 3))); J.maxCombo = Math.max(J.maxCombo, J.combo); }
    else J.combo = 0;
    J.travado = false;
    if (J.resto <= 0) return;
    item(certo ? '<span class="text-emerald-400 font-black text-lg">+ Acertou!</span>'
      : `<span class="text-rose-300 font-bold">Gabarito: ${q.gabarito === "C" ? "Certo" : "Errado"}.</span> ${q.comentario ? `<span class="text-slate-400">${esc(String(q.comentario).slice(0, 160))}</span>` : ""}`);
  }

  function fim() {
    clearInterval(J.relogio);
    try { TempoExtra.somar(J.fila[0]?.materia || "Revisão", (performance.now() - J.desde) / 1000, "treino"); } catch (_) {}
    const novo = J.pontos > recorde();
    if (novo) localStorage.setItem("AquecimentoRecorde", J.pontos);
    tela(`<div class="text-6xl mb-3">${novo ? "🏆" : "🔥"}</div>
      <h2 class="text-3xl font-black mb-1">${novo ? "Novo recorde!" : FRASES[Math.floor(Math.random() * FRASES.length)]}</h2>
      <p class="text-slate-300 mb-6"><b class="text-orange-300 text-2xl">${J.pontos} pts</b> · ${J.certos}/${J.feitos} certos · maior combo ${J.maxCombo}
        · ${J.rodadas * 2} min jogados</p>
      <div class="grid sm:grid-cols-2 gap-3 text-left">
        <button data-a="boss" class="p-5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-slate-950 hover:scale-[1.02] transition"><div class="text-xl font-black">⚔️ Começar de verdade</div><div class="text-sm font-bold opacity-80">Boss Fight (sessão de foco). Só os primeiros 10 min são difíceis.</div></button>
        <button data-a="estudar" class="p-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 hover:scale-[1.02] transition"><div class="text-xl font-black">📋 Estudar agora</div><div class="text-sm opacity-80">A próxima etapa do seu plano de hoje.</div></button>
        <button data-a="mais" class="p-5 rounded-2xl bg-white/10 hover:bg-white/15 hover:scale-[1.02] transition"><div class="text-xl font-black">🎮 Mais 2 minutos</div><div class="text-sm opacity-80">Ainda não deu o clique? Joga mais um pouco.</div></button>
        <button data-a="parar" class="p-5 rounded-2xl bg-white/5 hover:bg-white/10 transition"><div class="text-xl font-black text-slate-300">Parar por hoje</div><div class="text-sm text-slate-400">Tudo bem: hoje não foi zero.</div></button>
      </div>`);
  }

  function registrar(continuou) {
    if (!J || J.registrado) return;
    J.registrado = true;
    P().salvarAquecimento(J.feitos, J.certos, continuou).catch(() => {});
  }

  function acao(a) {
    if (a === "jogar") return jogar(false);
    if (a === "C" || a === "E" || a === "NS") return responder(a);
    if (a === "mais") return jogar(true);
    if (a === "boss") { registrar(true); fechar(); try { abrirCheckinEnergia(); } catch (_) {} return; }
    if (a === "estudar") { registrar(true); fechar(); try { mudarAba("aba-estudar"); } catch (_) {} return; }
    if (a === "parar" || a === "fechar") { if (J && J.feitos) registrar(false); fechar(); }
  }
  function teclas(ev) {
    if (ev.key === "Escape") return acao("fechar");
    const k = ev.key.toUpperCase();
    if (J && J.resto > 0 && (k === "C" || k === "E")) return responder(k);
    if (J && J.resto > 0 && k === "N") return responder("NS");
    if (ev.key === "Enter" && raiz?.querySelector('[data-a="jogar"]')) jogar(false);
  }

  function botao() {
    if (document.getElementById("btn-aquecimento")) return;
    const b = document.createElement("button");
    b.id = "btn-aquecimento";
    b.title = "Sem vontade de começar? Só 2 minutos de jogo, sem compromisso.";
    b.className = "flutuante fixed bottom-56 right-6 z-[80] px-4 py-3 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black shadow-2xl hover:scale-110 transition";
    b.innerHTML = "🔥 2 min";
    b.onclick = () => { J = null; inicio(); };
    document.body.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", botao); else botao();

  return { abrir: () => { J = null; inicio(); } };
})();
