/*
 * v2.68 — Cópia no banco do que só existia no navegador do app (pasta "navegador", fora do backup):
 * tempo por aba (Evolução), checklist da aba Sobre e recorde do aquecimento.
 * Fica em estudo_config, chave "copia_navegador". Ao abrir, devolve o que faltar (backup restaurado ou PC novo).
 */
(function () {
  "use strict";
  const CHAVE = "copia_navegador";
  const guardar = (k) => k.startsWith("AbasTempo:") || k === "SobreChecklist" || k === "AquecimentoRecorde" || k === "AbasMigrado";   // v2.89: a marca vai junto, para os dias antigos não entrarem duas vezes no banco
  let ultima = "";

  function juntar() {
    const tudo = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (guardar(k)) tudo[k] = localStorage.getItem(k);
    }
    // shortcut: só os últimos 400 dias do tempo por aba (≈ 250 KB); o gráfico vai até 1 ano
    const dias = Object.keys(tudo).filter((k) => k.startsWith("AbasTempo:")).sort();
    dias.slice(0, Math.max(0, dias.length - 400)).forEach((k) => delete tudo[k]);
    return tudo;
  }

  async function enviar() {
    const tudo = juntar(), txt = JSON.stringify(tudo);
    if (txt === ultima) return;
    try { await programa.salvarConfig(CHAVE, tudo); ultima = txt; } catch (_) { /* tenta de novo na próxima vez */ }
  }

  async function iniciar() {
    try {
      const copia = (await programa.lerConfig(CHAVE)) || {};
      Object.entries(copia).forEach(([k, v]) => { if (guardar(k) && localStorage.getItem(k) === null) localStorage.setItem(k, v); });
    } catch (_) { /* sem cópia ainda */ }
    enviar();
    setInterval(enviar, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") enviar(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
