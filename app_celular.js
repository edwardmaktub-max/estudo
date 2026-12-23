// Modo app do celular (v2.43): barra de baixo (4 atalhos + Menu), menu de tela cheia com todas as abas,
// nome da aba na faixa de cima (página de fora) e tabelas como cartões. Só na cópia que vai para o celular.
(function () {
  "use strict";
  var ATALHOS = [["aba-estudar", "Estudar"], ["aba-flashcards", "Flashcards"], ["aba-cronometro", "Boss"], ["aba-dashboard", "Geral"]];
  var d = document;
  if (parent.VISITANTE) ATALHOS[2] = ["aba-cronometro", "Foco"];   // sem a caveira do "Boss"

  function abaAtual() {
    var a = d.querySelector(".aba-conteudo:not(.hidden)");
    return a ? a.id : "";
  }
  function icone(id, reserva) {
    var i = d.querySelector("#btn-" + id + " i");
    return i ? i.outerHTML : '<i class="fas ' + reserva + '"></i>';
  }

  function marcar() {
    var id = abaAtual();
    var menuAberto = !d.getElementById("cel-menu").hidden;
    d.querySelectorAll("#cel-barra button").forEach(function (b) {
      b.classList.toggle("ativo", menuAberto ? b.dataset.aba === "menu" : b.dataset.aba === id);
    });
    var btn = d.getElementById("btn-" + id);
    var nome = btn ? btn.innerText.trim() : (d.getElementById("titulo-pagina") || {}).innerText || "";
    var alvo = parent.document.getElementById("faixa-aba");
    if (alvo) alvo.textContent = nome;
  }

  function abrirMenu(abrir) {
    var menu = d.getElementById("cel-menu");
    if (abrir) {
      var lateral = d.querySelector("aside nav");
      menu.innerHTML = lateral ? lateral.innerHTML : "";
      // as cópias não guardam os eventos: o toque chama o botão original (que continua no menu lateral escondido)
      menu.querySelectorAll("[onclick]").forEach(function (el) { el.removeAttribute("onclick"); });
      menu.querySelectorAll("[id]").forEach(function (el) { el.dataset.original = el.id; el.removeAttribute("id"); });
      menu.scrollTop = 0;
    }
    menu.hidden = !abrir;
    marcar();
  }

  // Rótulo de cada coluna, juntando cabeçalhos de vários andares (colspan/rowspan): "Português · Q".
  function rotulosDe(thead) {
    var grade = [];
    [].forEach.call(thead.rows, function (tr, ri) {
      grade[ri] = grade[ri] || [];
      var c = 0;
      [].forEach.call(tr.cells, function (th) {
        while (grade[ri][c] !== undefined) c++;
        for (var r = 0; r < (th.rowSpan || 1); r++) {
          grade[ri + r] = grade[ri + r] || [];
          for (var k = 0; k < (th.colSpan || 1); k++) grade[ri + r][c + k] = th.innerText.trim();
        }
        c += th.colSpan || 1;
      });
    });
    var n = Math.max.apply(null, grade.map(function (l) { return l.length; }));
    return Array.from({ length: n }, function (_, i) {
      var partes = [];
      grade.forEach(function (l) { if (l[i] && partes.indexOf(l[i]) < 0) partes.push(l[i]); });
      return partes.join(" · ");
    });
  }

  // visitante: palavras de jogo viram palavras de estudo (o cronômetro reescreve estes textos, por isso passa a cada mudança)
  function semJogo() {
    if (!parent.VISITANTE) return;
    [["#btn-toggle-crono", "INICIAR ATAQUE", "INICIAR ESTUDO"], ["#crono-status", "AGUARDANDO COMBATE", "PRONTO PARA COMEÇAR"],
     ["#crono-status", "TÁTICA: ", ""]].forEach(function (t) {
      var el = d.querySelector(t[0]);
      if (!el) return;
      [].forEach.call(el.childNodes, function (n) { if (n.nodeType === 3 && n.data.indexOf(t[1]) >= 0) n.data = n.data.replace(t[1], t[2]); });
    });
  }

  function rotularTabelas() {
    semJogo();
    d.querySelectorAll(".aba-conteudo table:not(.cel-cartao)").forEach(function (t) {
      var thead = t.querySelector(":scope > thead");
      if (!thead) return;
      var rotulos = rotulosDe(thead);
      if (rotulos.length < 3) return;   // tabelinhas de 2 colunas já cabem
      t.classList.add("cel-cartao");
      t.dataset.rotulos = JSON.stringify(rotulos);
    });
    d.querySelectorAll("table.cel-cartao").forEach(function (t) {
      var rotulos = JSON.parse(t.dataset.rotulos);
      t.querySelectorAll(":scope > tbody > tr").forEach(function (tr) {
        [].forEach.call(tr.children, function (td, i) { if (!td.hasAttribute("data-rotulo")) td.setAttribute("data-rotulo", rotulos[i] || ""); });
      });
    });
  }

  function montar() {
    var barra = d.createElement("nav");
    barra.id = "cel-barra";
    barra.innerHTML = ATALHOS.map(function (a, n) {
      var i = parent.VISITANTE && n === 2 ? '<i class="fas fa-stopwatch"></i>' : icone(a[0], ["fa-play", "fa-clone", "fa-skull", "fa-chart-pie"][n]);
      return '<button type="button" data-aba="' + a[0] + '">' + i + a[1] + "</button>";
    }).join("") + '<button type="button" data-aba="menu"><i class="fas fa-bars"></i>Menu</button>';
    var menu = d.createElement("div");
    menu.id = "cel-menu";
    menu.hidden = true;
    d.body.appendChild(menu);
    d.body.appendChild(barra);

    barra.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.aba === "menu") return abrirMenu(d.getElementById("cel-menu").hidden);
      abrirMenu(false);
      window.mudarAba(b.dataset.aba);
      d.querySelector("main").scrollTo(0, 0);
    });
    menu.addEventListener("click", function (e) {
      var b = e.target.closest("[data-original]");
      if (!b) return;
      var original = d.getElementById(b.dataset.original);
      if (!original || !/^(BUTTON|A)$/.test(original.tagName)) return;
      abrirMenu(false);
      original.click();
      d.querySelector("main").scrollTo(0, 0);
      marcar();
    });

    var mudar = window.mudarAba;
    window.mudarAba = function () { var r = mudar.apply(this, arguments); setTimeout(marcar, 0); return r; };
    var espera = null;
    new MutationObserver(function () { clearTimeout(espera); espera = setTimeout(rotularTabelas, 150); })
      .observe(d.body, { childList: true, subtree: true });
    rotularTabelas();
    marcar();
  }

  window.addEventListener("load", function () { setTimeout(montar, 0); });
})();
