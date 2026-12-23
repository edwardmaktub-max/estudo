/*
 * Menu do botão direito: abre a tela em janela (Modulos.janela), fixa/esconde no menu lateral, copia o texto marcado...
 *   - num botão que leva a uma tela: opções daquela tela
 *   - no resto da página: opções da tela aberta
 * Não aparece em campos de texto nem onde a tela já tem o seu próprio (mapas mentais). Shift + botão direito = menu do navegador.
 */
(function () {
  "use strict";
  const M = window.Modulos, esc = window.esc;
  const nome = (aba) => document.getElementById("btn-" + aba)?.textContent.trim() || "esta tela";
  let voltarFoco = null;

  function fechar() {
    const m = document.getElementById("menu-direito");
    if (!m) return;
    const tinhaFoco = m.contains(document.activeElement);
    m.remove();
    if (tinhaFoco && voltarFoco?.isConnected) voltarFoco.focus({ preventScroll: true });
  }

  // tela para onde o elemento clicado leva ("" se não for um botão de tela)
  function telaDoBotao(el) {
    const b = el.closest("[id^='btn-aba-'], [onclick*='mudarAba(']");
    const aba = b && (b.id.startsWith("btn-aba-") ? b.id.slice(4) : (b.getAttribute("onclick").match(/mudarAba\(['"](aba-\w+)['"]\)/) || [])[1]);
    return aba && document.getElementById(aba) ? aba : "";
  }

  function opcoesDaTela(aba) {
    const naJanela = M.abaNaJanela() === aba, lista = [];
    const abrir = () => { const b = document.getElementById("btn-" + aba); b ? b.click() : mudarAba(aba); };   // o do Foco passa pelo check-in
    if (document.getElementById(aba).classList.contains("hidden")) lista.push(["fa-arrow-right", naJanela ? "Abrir na tela inteira" : "Abrir " + nome(aba), abrir]);
    lista.push(naJanela ? ["fa-xmark", "Fechar a janela", M.fecharJanela]
                        : ["fa-window-restore", "Abrir em janela (fica na tela)", () => M.janela(aba)]);
    return lista;
  }
  function opcoesDoMenuLateral(aba) {
    const L = window.Layout?.tela, e = L && L(aba);
    if (!e || !document.getElementById("btn-" + aba)) return [];
    const lista = [["fa-star", e.fixa ? "Tirar dos favoritos" : "Fixar nos favoritos", () => L(aba, "fixos")]];
    if (!e.inicial && aba !== "aba-cronometro") lista.push(["fa-house", "Abrir o programa nesta tela", () => { L(aba, "inicial"); M.toast(`O programa vai abrir em ${nome(aba)}.`); }]);
    if (aba !== "aba-dashboard" && !e.oculta) lista.push(["fa-eye-slash", "Esconder do menu", () => { L(aba, "ocultos"); M.toast("Escondida. Para trazer de volta: Personalizar layout, no fim do menu."); }]);
    return lista;
  }

  function mostrar(x, y, titulo, lista) {
    fechar();
    voltarFoco = document.activeElement;
    const m = document.createElement("div");
    m.id = "menu-direito";
    m.setAttribute("role", "menu");
    m.setAttribute("aria-label", titulo);
    m.className = "fixed z-[500] w-72 p-2 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl";
    m.innerHTML = `<div class="px-3 py-1.5 text-xs font-bold text-slate-400 truncate">${esc(titulo)}</div>` + lista.map(([ic, txt], i) =>
      `<button role="menuitem" data-i="${i}" class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800 focus:bg-slate-800 outline-none"><i class="fa-solid ${ic} w-5 mr-1 text-yellow-500"></i>${esc(txt)}</button>`).join("");
    m.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) { fechar(); lista[b.dataset.i][2](); } };
    m.onkeydown = (e) => {
      e.stopPropagation();   // Esc e setas são só do menu
      const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key], bs = [...m.querySelectorAll("button")];
      if (passo) { e.preventDefault(); bs[(bs.indexOf(document.activeElement) + passo + bs.length) % bs.length].focus(); }
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); fechar(); }
    };
    document.body.appendChild(m);
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;   // com zoom, o mouse vem em pixels da tela
    m.style.left = Math.max(8, Math.min(x / z, innerWidth / z - m.offsetWidth - 8)) + "px";
    m.style.top = Math.max(8, Math.min(y / z, innerHeight / z - m.offsetHeight - 8)) + "px";
    m.querySelector("button").focus({ preventScroll: true });
  }

  document.addEventListener("contextmenu", (e) => {
    const el = e.target;
    if (e.defaultPrevented || e.shiftKey || !el.closest) return;
    if (el.closest("#menu-direito")) return e.preventDefault();
    if (el.closest("input, textarea, select, [contenteditable='true']")) return;
    const texto = String(getSelection()).trim();
    const lista = texto ? [["fa-copy", "Copiar o texto marcado", () => M.copiar(texto)]] : [];
    let titulo = "Texto marcado";
    if (!el.closest(".fixed.inset-0")) {   // com um aviso aberto por cima, só copiar
      const botao = telaDoBotao(el);
      const aba = botao || (el.closest("#mod-janela") ? M.abaNaJanela() : document.querySelector(".aba-conteudo:not(.hidden)")?.id);
      if (!aba) return;
      titulo = nome(aba);
      lista.push(...opcoesDaTela(aba));
      if (botao) lista.push(...opcoesDoMenuLateral(aba));
      else {
        lista.push(["fa-table-columns", "Abrir outra tela em janela…", () => M.janela(null)]);
        if (window.MiniCrono) lista.push(MiniCrono.rodando() ? ["fa-pause", "Pausar o mini cronômetro", MiniCrono.pausar] : ["fa-stopwatch", "Ligar o mini cronômetro", MiniCrono.ligar]);
      }
    }
    if (!lista.length) return;
    e.preventDefault();
    const r = el.getBoundingClientRect(), teclado = !e.clientX && !e.clientY;   // tecla de menu do teclado: abre junto do botão
    mostrar(teclado ? r.left : e.clientX, teclado ? r.bottom : e.clientY, titulo, lista);
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest?.("#menu-direito")) fechar(); }, true);
  window.addEventListener("blur", fechar);
  window.addEventListener("resize", fechar);
  document.addEventListener("wheel", fechar, { passive: true });
})();
