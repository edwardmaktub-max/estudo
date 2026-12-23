/*
 * MAPA VIVO (v2.48): mapa da refinaria em pixel art, original. Ilhas, sedes das facções, líderes que andam
 * conforme a hora (manhã na sede, tarde em pontos da ilha, noite de volta), moradores, animais, nuvens,
 * dia e noite, e eventos aleatórios. Clique num líder para ver o que ele pensa agora.
 */
(function () {
  "use strict";
  const W = 160, H = 90;
  const SEDES = [
    { chave: "Português", x: 40, y: 30 }, { chave: "Matemática", x: 120, y: 30 },
    { chave: "Física", x: 40, y: 62 }, { chave: "Geral", x: 120, y: 62 }
  ];
  const COR = { "Português": "#2563eb", "Matemática": "#0891b2", "Física": "#dc2626", "Geral": "#9333ea" };
  const POIS = [[72, 18], [96, 46], [64, 48], [22, 46], [104, 78], [84, 12]];
  const EVENTOS = [
    { tipo: "chuva", titulo: "CHUVA NA ILHA", detalhe: "Nuvens pesadas cobrem a refinaria. Os moradores correm para abrigo.", tom: "ruim", dur: 12 },
    { tipo: "festival", titulo: "FESTIVAL NAS SEDES", detalhe: "Bandeirolas e música pelas ruas. Dizem que a moral subiu.", tom: "bom", dur: 10 },
    { tipo: "caravana", titulo: "CARAVANA CHEGA", detalhe: "Mais viajantes desembarcam na ilha com histórias novas.", tom: "neutra", dur: 10 },
    { tipo: "eclipse", titulo: "ECLIPSE SOBRE A REFINARIA", detalhe: "Por um instante o sol some. Os líderes olham para o céu em silêncio.", tom: "neutra", dur: 8 },
    { tipo: "raio", titulo: "TEMPESTADE NO LITORAL", detalhe: "Um raio atinge a praia. Ninguém se feriu, mas o susto correu a ilha.", tom: "ruim", dur: 4 }
  ];

  // ---------------------------------------------------------------- funções puras (testáveis)
  function periodo(h) { return h < 6 ? "madrugada" : h < 12 ? "manha" : h < 18 ? "tarde" : "noite"; }
  function escuridao(h) { return h >= 20 || h < 5 ? 0.55 : h >= 18 || h < 7 ? 0.3 : 0; }
  function ehTerra(x, y) {
    if (x < 5 || y < 5 || x >= W - 5 || y >= H - 5) return false;
    const v = Math.sin(x * 0.11 + 1.3) * Math.cos(y * 0.16) + 0.6 * Math.sin((x + 2 * y) * 0.05 + 0.7) + 0.4 * Math.sin(x * 0.23 - y * 0.19);
    return v > 0.15;
  }
  function achaTerra(x, y) {   // ponto de terra mais próximo (sedes e pontos sempre na ilha)
    for (let r = 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      if (ehTerra(x + dx, y + dy)) return [x + dx, y + dy];
    }
    return [x, y];
  }
  const aleat = (a, b) => a + Math.random() * (b - a);
  const escolha = (lista) => lista[Math.floor(Math.random() * lista.length)];

  // ---------------------------------------------------------------- terreno (desenhado uma vez)
  let fundo = null;
  function montarFundo() {
    fundo = document.createElement("canvas");
    fundo.width = W; fundo.height = H;
    const g = fundo.getContext("2d");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const terra = ehTerra(x, y);
      let c = (x + y) % 4 === 0 ? "#5f97d4" : "#4f86c6";
      if (terra) {
        const praia = !ehTerra(x - 1, y) || !ehTerra(x + 1, y) || !ehTerra(x, y - 1) || !ehTerra(x, y + 1);
        c = praia ? "#e8d9a0" : ((x * 31 + y * 17) % 23 < 3 ? "#6aa653" : "#86c26b");
      }
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    // árvores espalhadas
    for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) {
      if (ehTerra(x, y) && (x * 13 + y * 29) % 97 === 0) {
        g.fillStyle = "#2f6b34"; g.fillRect(x - 1, y - 2, 3, 2); g.fillRect(x, y, 1, 1);
        g.fillStyle = "#6b4226"; g.fillRect(x, y + 1, 1, 1);
      }
    }
  }

  // ---------------------------------------------------------------- estado vivo
  const sedes = SEDES.map((s) => { const [x, y] = achaTerra(s.x, s.y); return { ...s, x, y }; });
  const pois = POIS.map(([x, y]) => achaTerra(x, y));
  const lideres = sedes.map((s) => ({ chave: s.chave, sede: s, x: s.x, y: s.y, tx: s.x, ty: s.y, espera: 0, anda: 0, frame: 0 }));
  const moradores = Array.from({ length: 8 }, (_, i) => {
    const s = sedes[i % 4];
    return { sede: s, x: s.x + aleat(-8, 8), y: s.y + aleat(-6, 6), tx: s.x, ty: s.y, espera: aleat(0, 3), cor: escolha(["#f59e0b", "#14b8a6", "#e11d48", "#64748b"]) };
  });
  const animais = Array.from({ length: 5 }, () => {
    const [x, y] = achaTerra(aleat(10, W - 10), aleat(10, H - 10));
    return { tipo: Math.random() < 0.5 ? "ovelha" : "passaro", x, y, tx: x, ty: y, espera: aleat(0, 4), f: 0 };
  });
  const nuvens = Array.from({ length: 5 }, (_, i) => ({ x: (i * 37) % W, y: 4 + ((i * 17) % 22), v: aleat(2, 4) }));
  const estrelas = Array.from({ length: 40 }, () => [Math.floor(aleat(0, W)), Math.floor(aleat(0, 40))]);
  let evento = null, proximoEvento = 25, tempo = 0, ultimaCor = null, rodando = false, ultimo = 0;

  // ---------------------------------------------------------------- lógica
  function hora() { return new Date().getHours() + new Date().getMinutes() / 60; }

  function ownerGrid(rep) {   // a quem pertence cada pixel de terra (muda com a reputação)
    const pesos = SEDES.map((s) => Math.max(Number(rep[s.chave]) || 0, 5));
    const dono = new Int8Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!ehTerra(x, y)) continue;
      let melhor = 0, forca = -1;
      sedes.forEach((s, i) => { const v = pesos[i] / (Math.hypot(x - s.x, y - s.y) + 6); if (v > forca) { forca = v; melhor = i; } });
      dono[y * W + x] = melhor;
    }
    return dono;
  }

  function atualizar(dt) {
    tempo += dt;
    const p = periodo(hora());
    lideres.forEach((L) => {
      L.espera -= dt;
      if (p === "tarde") {   // à tarde, passeia por um ponto da ilha
        if (L.espera <= 0 && Math.hypot(L.x - L.tx, L.y - L.ty) < 0.6) { [L.tx, L.ty] = escolha(pois); L.espera = aleat(15, 30); }
      } else { L.tx = L.sede.x; L.ty = L.sede.y; }   // madrugada, manhã e noite: em casa
      const d = Math.hypot(L.tx - L.x, L.ty - L.y);
      if (d > 0.6) { const v = 14 * dt; L.x += ((L.tx - L.x) / d) * Math.min(v, d); L.y += ((L.ty - L.y) / d) * Math.min(v, d); L.anda = 1; L.frame = (L.frame + dt * 4) % 2; }
      else L.anda = 0;
    });
    moradores.forEach((m) => {
      m.espera -= dt;
      if (m.espera <= 0 && Math.hypot(m.x - m.tx, m.y - m.ty) < 0.6) { m.tx = m.sede.x + aleat(-12, 12); m.ty = m.sede.y + aleat(-8, 8); if (!ehTerra(Math.round(m.tx), Math.round(m.ty))) { m.tx = m.sede.x; m.ty = m.sede.y; } m.espera = aleat(2, 6); }
      const d = Math.hypot(m.tx - m.x, m.ty - m.y);
      if (d > 0.5) { m.x += ((m.tx - m.x) / d) * Math.min(5 * dt, d); m.y += ((m.ty - m.y) / d) * Math.min(5 * dt, d); }
    });
    animais.forEach((a) => {
      a.espera -= dt; a.f = (a.f + dt * 3) % 2;
      if (a.espera <= 0 && Math.hypot(a.x - a.tx, a.y - a.ty) < 0.6) { [a.tx, a.ty] = achaTerra(a.x + aleat(-14, 14), a.y + aleat(-10, 10)); a.espera = aleat(3, 8); }
      const d = Math.hypot(a.tx - a.x, a.ty - a.y);
      if (d > 0.5) { const v = (a.tipo === "passaro" ? 9 : 3) * dt; a.x += ((a.tx - a.x) / d) * Math.min(v, d); a.y += ((a.ty - a.y) / d) * Math.min(v, d); }
    });
    nuvens.forEach((c) => { c.x += c.v * dt; if (c.x > W + 10) { c.x = -12; c.y = 4 + Math.random() * 22; } });
    // eventos aleatórios
    proximoEvento -= dt;
    if (evento) { evento.ate -= dt; if (evento.ate <= 0) evento = null; }
    else if (proximoEvento <= 0) {
      const e = escolha(EVENTOS);
      evento = { ...e, ate: e.dur };
      proximoEvento = aleat(40, 80);
      if (window.JornalMV && JornalMV.publicar) JornalMV.publicar(e.titulo, e.detalhe, e.tom);
    }
  }

  // ---------------------------------------------------------------- desenho
  function desenharPredio(g, s, dono) {
    const c = COR[s.chave];
    g.fillStyle = "#e7dcc0"; g.fillRect(s.x - 4, s.y - 1, 9, 6);          // paredes
    g.fillStyle = c; g.fillRect(s.x - 5, s.y - 4, 11, 3);                 // telhado
    g.fillStyle = "#7c2d12"; g.fillRect(s.x - 1, s.y + 2, 3, 3);          // porta
    g.fillStyle = "#1e293b"; g.fillRect(s.x - 3, s.y, 1, 1); g.fillRect(s.x + 2, s.y, 1, 1);
  }

  function desenharPessoa(g, x, y, cor, pal, frame, parado) {
    const px = Math.round(x), py = Math.round(y);
    g.fillStyle = pal.h; g.fillRect(px - 1, py - 6, 3, 1);
    g.fillStyle = pal.s; g.fillRect(px - 1, py - 5, 3, 2);
    g.fillStyle = cor; g.fillRect(px - 1, py - 3, 3, 2);
    g.fillStyle = "#1e293b";
    if (parado || frame < 1) { g.fillRect(px - 1, py - 1, 1, 2); g.fillRect(px + 1, py - 1, 1, 2); }
    else { g.fillRect(px - 2, py - 1, 1, 2); g.fillRect(px + 2, py - 1, 1, 2); }
  }

  function desenharAnimal(g, a) {
    const x = Math.round(a.x), y = Math.round(a.y);
    if (a.tipo === "ovelha") {
      g.fillStyle = "#f8fafc"; g.fillRect(x - 2, y - 2, 4, 3);
      g.fillStyle = "#334155"; g.fillRect(x - 2, y + 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1);
    } else {
      g.fillStyle = "#1e293b";
      if (a.f < 1) { g.fillRect(x - 2, y - 1, 1, 1); g.fillRect(x + 2, y - 1, 1, 1); g.fillRect(x - 1, y, 3, 1); }
      else { g.fillRect(x - 2, y, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x - 1, y - 1, 3, 1); }
    }
  }

  function desenharNuvem(g, c, noite) {
    g.fillStyle = noite ? "#7b8bb0" : "#ffffff";
    const x = Math.round(c.x), y = Math.round(c.y);
    g.fillRect(x, y + 1, 8, 2); g.fillRect(x + 1, y, 5, 1); g.fillRect(x + 2, y - 1, 3, 1);
  }

  function desenharCeu(g, h, esc) {
    if (esc > 0) {
      g.fillStyle = "#fef9c3";
      estrelas.forEach(([x, y]) => { if (esc > 0.4 || (x + y) % 3 === 0) g.fillRect(x, y, 1, 1); });
    }
    const sol = h >= 6 && h < 18;
    const t = sol ? (h - 6) / 12 : ((h + 24 - 18) % 24) / 12;
    const sx = Math.round(t * W), sy = Math.round(12 - 9 * Math.sin(Math.PI * t));
    g.fillStyle = sol ? "#fde047" : "#e2e8f0";
    g.beginPath(); g.arc(sx, sy, 3, 0, Math.PI * 2); g.fill();
  }

  function desenhar(canvas) {
    const g = canvas.getContext("2d");
    const h = hora(), esc = escuridao(h);
    const rep = (typeof db !== "undefined" && db.gamificacao && db.gamificacao.reputacao) || {};
    const cacheChave = JSON.stringify(rep);
    if (cacheChave !== ultimaCor) { ultimaCor = cacheChave; canvas._dono = ownerGrid(rep); }
    g.drawImage(fundo, 0, 0);
    const dono = canvas._dono;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = dono[y * W + x];
      if (d < 0) continue;
      g.fillStyle = COR[SEDES[d].chave];
      g.globalAlpha = 0.18 + 0.06 * Math.sin(tempo * 1.5 + x * 0.3 + y * 0.2);   // a fronteira respira
      g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
    sedes.forEach((s) => desenharPredio(g, s, dono));
    animais.forEach((a) => desenharAnimal(g, a));
    moradores.forEach((m) => desenharPessoa(g, m.x, m.y, m.cor, { h: "#374151", s: "#f2c9a0" }, Math.floor(tempo * 3) % 2, Math.hypot(m.tx - m.x, m.ty - m.y) < 0.5));
    lideres.forEach((L) => {
      const pal = JornalMV.LIDERES[L.chave].pal;
      desenharPessoa(g, L.x, L.y, pal.c, { h: pal.h, s: "#f2c9a0" }, L.anda ? L.frame : 1, !L.anda);
      g.fillStyle = "#1c1917"; g.font = "5px Georgia, serif"; g.textAlign = "center";
      g.fillText(JornalMV.LIDERES[L.chave].lider.split(" ").pop(), Math.round(L.x), Math.round(L.y) + 4);
    });
    nuvens.forEach((c) => desenharNuvem(g, c, esc > 0));
    desenharCeu(g, h, esc);
    if (esc > 0) { g.fillStyle = `rgba(12,20,60,${esc})`; g.fillRect(0, 0, W, H); }
    if (evento) {
      if (evento.tipo === "chuva") { g.fillStyle = "#93c5fd"; for (let i = 0; i < 40; i++) g.fillRect((i * 37 + tempo * 90) % W, (i * 23 + tempo * 120) % H, 1, 3); }
      if (evento.tipo === "raio" && Math.floor(tempo * 6) % 9 === 0) { g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(0, 0, W, H); }
      if (evento.tipo === "festival") { g.fillStyle = ["#f43f5e", "#facc15", "#22c55e"][Math.floor(tempo * 4) % 3]; for (let i = 0; i < 6; i++) g.fillRect((i * 29) % W, 2 + (i * 7) % 10, 2, 2); }
      g.fillStyle = "rgba(2,6,23,.7)"; g.fillRect(W / 2 - 46, 1, 92, 7);
      g.fillStyle = "#fef3c7"; g.font = "5px Georgia, serif"; g.textAlign = "center"; g.fillText(evento.titulo, W / 2, 6);
    }
    g.fillStyle = "rgba(2,6,23,.75)"; g.fillRect(2, H - 8, 56, 7);
    g.fillStyle = "#fef3c7"; g.font = "5px Georgia, serif"; g.textAlign = "left";
    g.fillText(`${{ madrugada: "Madrugada", manha: "Manhã", tarde: "Tarde", noite: "Noite" }[periodo(h)]} · ${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`, 4, H - 3);
  }

  function clicou(canvas, e) {
    const r = canvas.getBoundingClientRect();
    const gx = ((e.clientX - r.left) / r.width) * W, gy = ((e.clientY - r.top) / r.height) * H;
    const L = lideres.find((l) => Math.hypot(l.x - gx, l.y - gy) < 7);
    const balao = document.getElementById("mv-balao");
    if (!balao) return;
    if (!L) { balao.classList.add("hidden"); return; }
    const info = JornalMV.LIDERES[L.chave];
    balao.innerHTML = `<div class="font-black">${info.lider} <span class="font-normal italic text-[11px]">· ${info.cargo}</span></div>
      <div class="italic mt-1">“${JornalMV.pensamento(L.chave)}”</div>`;
    balao.style.left = `${(L.x / W) * 100}%`; balao.style.top = `${(L.y / H) * 100}%`;
    balao.classList.remove("hidden");
  }

  function quadro(agora) {
    const canvas = document.getElementById("mapa-faccoes");
    if (!canvas || !document.body.contains(canvas)) { rodando = false; return; }
    if (canvas.closest("#modal-mundo-vivo")?.classList.contains("hidden")) { rodando = false; return; }
    const dt = Math.min(0.2, (agora - ultimo) / 1000 || 0);
    ultimo = agora;
    atualizar(dt);
    desenhar(canvas);
    requestAnimationFrame(quadro);
  }

  function iniciar() {
    const canvas = document.getElementById("mapa-faccoes");
    if (!canvas) return;
    if (!fundo) montarFundo();
    if (canvas.dataset.vivo) { if (!rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } return; }
    canvas.dataset.vivo = "1";
    canvas.width = W; canvas.height = H;
    canvas.addEventListener("click", (e) => clicou(canvas, e));
    rodando = true; ultimo = performance.now();
    requestAnimationFrame(quadro);
  }

  window.MapaVivo = { iniciar, _puras: { periodo, escuridao, ehTerra }, _lideres: () => lideres.map((l) => [l.chave, l.x, l.y]) };
})();
