// Carregado só na cópia do index.html que vai para o celular (ver app/servicos/celular.py, SHIM).
// Troca o fetch("/api/<função>") do ponte.js pela chamada ao Python que roda no Pyodide da página de fora.
(function () {
  "use strict";
  var pai = window.parent;
  if (pai.VISITANTE) {   // memória no lugar do localStorage: o visitante não vê nem muda o que é do dono
    document.write('<link rel="stylesheet" href="../visitante.css">');
    var dados = new Map();
    Object.defineProperty(window, "localStorage", { value: {
      getItem: function (k) { return dados.has(String(k)) ? dados.get(String(k)) : null; },
      setItem: function (k, v) { dados.set(String(k), String(v)); },
      removeItem: function (k) { dados.delete(String(k)); },
      clear: function () { dados.clear(); },
      key: function (i) { return Array.from(dados.keys())[i] || null; },
      get length() { return dados.size; }
    } });
  }
  var fetchOriginal = window.fetch.bind(window);

  function chamar(url, corpo) {
    var nome = decodeURIComponent(url.slice(5).split("?")[0]);
    if (nome === "ping") return JSON.stringify({ ok: true, app: "celular", versao: "", inicio: pai.INICIO_CELULAR });
    var args = corpo ? (JSON.parse(corpo).args || []) : [];
    return pai.pyChamar(nome, JSON.stringify(args));
  }

  window.fetch = function (url, opcoes) {
    var u = String(url);
    if (u.indexOf("/api/") !== 0) return fetchOriginal(url, opcoes);
    return new Promise(function (ok) {
      setTimeout(function () {   // deixa a tela respirar antes do Python
        ok(new Response(chamar(u, opcoes && opcoes.body), { headers: { "Content-Type": "application/json" } }));
      }, 0);
    });
  };

  navigator.sendBeacon = function (url, dados) {
    if (String(url).indexOf("/api/") !== 0) return false;
    chamar(String(url), typeof dados === "string" ? dados : null);
    return true;
  };
})();
