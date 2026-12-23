/*
 * PONTE: substitui o google.script.run do Apps Script.
 *
 * A interface continua escrevendo, por exemplo:
 *     google.script.run.withSuccessHandler(fn).salvarSimulado(a, b, c)
 * e esta ponte envia a chamada para o programa (Python), que roda no seu PC.
 * A lista de funções disponíveis fica em app/api.py.
 */
(function () {
  "use strict";

  function chamarPrograma(nome, args) {
    return fetch("/api/" + encodeURIComponent(nome), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ args: args })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("O programa respondeu com erro " + r.status);
        return r.json();
      })
      .then(function (j) {
        if (!j.ok) {
          var e = new Error(j.erro || "Erro desconhecido");
          e.name = j.tipo || "Error";
          throw e;
        }
        return j.resultado;
      });
  }

  // Faixa vermelha no topo: aparece quando algo NÃO foi gravado. Fica 12 s (ou até clicar).
  // (Correção v1.4: antes procurava window.mostrarToast, que não existe, e nenhum aviso aparecia.)
  var sumir = null;
  window.avisarFalhaGravacao = function (oQue, erro) {
    var detalhe = erro && erro.message ? " (" + erro.message + ")" : "";
    console.error("[gravação] " + oQue, erro || "");
    var faixa = document.getElementById("faixa-falha-gravacao");
    if (!faixa) {
      faixa = document.createElement("div");
      faixa.id = "faixa-falha-gravacao";
      faixa.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;max-width:90vw;" +
        "background:#b91c1c;color:#fff;font-weight:700;font-size:14px;padding:12px 18px;border-radius:12px;" +
        "box-shadow:0 8px 30px rgba(0,0,0,.5);cursor:pointer";
      faixa.title = "Clique para fechar";
      faixa.onclick = function () { faixa.style.display = "none"; };
      document.body.appendChild(faixa);
    }
    faixa.textContent = "⚠️ NÃO FOI SALVO: " + oQue + detalhe;
    faixa.style.display = "block";
    clearTimeout(sumir);
    sumir = setTimeout(function () { faixa.style.display = "none"; }, 12000);
  };

  function avisarErro(nome, erro) {
    window.avisarFalhaGravacao(nome, erro);
  }

  function criarExecutor(aoSucesso, aoFalhar) {
    return new Proxy({}, {
      get: function (_alvo, prop) {
        if (prop === "withSuccessHandler") return function (fn) { return criarExecutor(fn, aoFalhar); };
        if (prop === "withFailureHandler") return function (fn) { return criarExecutor(aoSucesso, fn); };
        if (prop === "withUserObject") return function () { return criarExecutor(aoSucesso, aoFalhar); };
        if (typeof prop !== "string" || prop === "then") return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          chamarPrograma(prop, args).then(
            function (resultado) {
              if (aoSucesso) {
                try { aoSucesso(resultado); }
                catch (e) { console.error("[ponte] Erro dentro do retorno de " + prop + ":", e); throw e; }
              }
            },
            function (erro) {
              if (aoFalhar) aoFalhar(erro);
              else avisarErro(prop, erro);
            }
          );
        };
      }
    });
  }

  // Texto do usuário/IA dentro de innerHTML: uma só função para o programa todo (v2.97; antes havia 7 cópias)
  window.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  window.google = window.google || {};
  window.google.script = {
    run: criarExecutor(null, null),
    host: { close: function () {}, setHeight: function () {}, setWidth: function () {} }
  };

  // Versão moderna para código novo:  const r = await programa.salvarSimulado(...)
  window.programa = new Proxy({}, {
    get: function (_a, nome) {
      return function () { return chamarPrograma(nome, Array.prototype.slice.call(arguments)); };
    }
  });
})();
