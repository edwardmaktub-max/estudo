/* v2.94 (unslop): no layout novo a interface não usa emoji como enfeite.
   Tira os emojis do TEXTO mostrado (só na tela; nada é gravado). Ficam ✅ ❌ ✔ ✓ ✗, que dizem certo/errado,
   e o que o usuário digita (campos de texto e editores). Layout antigo: não faz nada. */
(function () {
  if (!document.documentElement.classList.contains('novo')) return;
  const EMOJI = /[\u{1F000}-\u{1FAFF}☀-⛿✀-➿⭐⬆⬇⏩-⏺⬛⬜️]/gu;
  const FICAM = new Set(['✅', '❌', '✔', '✓', '✗']);
  const PULAR = 'script,style,textarea,input,select,[contenteditable="true"],[contenteditable=""]';

  function limpar(no) {
    const t = no.nodeValue;
    if (!t || !EMOJI.test(t)) return;
    EMOJI.lastIndex = 0;
    const novo = t.replace(EMOJI, e => (FICAM.has(e) ? e : '')).replace(/^\s{1,2}(?=\S)/, '').replace(/ {2,}/g, ' ');
    if (novo !== t) no.nodeValue = novo;
  }
  function varrer(raiz) {
    if (raiz.nodeType === 3) { if (!raiz.parentElement || !raiz.parentElement.closest(PULAR)) limpar(raiz); return; }
    if (raiz.nodeType !== 1 || raiz.closest(PULAR)) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest(PULAR)) limpar(n);
  }
  varrer(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') varrer(m.target);
      else m.addedNodes.forEach(varrer);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
