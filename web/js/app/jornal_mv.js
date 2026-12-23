/*
 * O DIÁRIO DA REFINARIA (v2.47): jornal de papel dinâmico do Terminal Mundo Vivo.
 * - Manchetes e notícias boas/ruins geradas a partir dos seus números reais (e de cada mudança de reputação).
 * - Quatro líderes de facção em pixel art, cada um com personalidade e várias falas por situação.
 * - Mapa de territórios que ondula (animado) e cresce com a reputação de cada facção.
 * Só lê dados (db, jornalDoDia); não grava nada além de notícias e a foto da reputação anterior (localStorage).
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------- líderes e falas
  // situações: subiu, caiu, forte (≥50%), parado, meta (nota acima da meta), silencio (dia sem estudo),
  // bau (baú aberto), revisao (revisões vencidas). {pct}, {min}, {rev}, {nota}, {meta} são preenchidos.
  const LIDERES = {
    "Português": {
      nome: "Ordem dos Scribas", lider: "Prof. Orion", cargo: "Guardião das Letras",
      como: "questões, flashcards e revisões de Português", sprite: "orion",
      pal: { h: "#d1d5db", c: "#2563eb", g: "#e5e7eb" },
      abre: ["Caro operador, ", "Nas margens do livro, ", "Como dizem os antigos, ", "Na biblioteca, "],
        fecha: [" Leia mais uma página.", " O livro não se escreve sozinho.", " Vamos ao próximo capítulo.", " Silêncio e atenção."],
      falas: {
        subiu: ["Hum… {pct}%. Cada página lida é um tijolo a mais nesta biblioteca.", "Os Scribas sobem a {pct}%. O conhecimento é paciente, e você também está sendo.", "Que bela leitura! {pct}% de influência. Continue assim, aluno.", "Anotei no meu caderno: {pct}%. Assim se escreve uma história.", "Vejo progresso nas suas margens. {pct}% de respeito dos Scribas.", "Uma boa palavra vale mil cliques. Vocês chegaram a {pct}%."],
        caiu: ["Oh… {pct}%. Uma página rasgada não apaga o livro inteiro. Volte à leitura.", "Os Scribas recuam para {pct}%. Não há pressa, mas há ausência.", "Perdemos terreno nas letras. {pct}% agora. Abra um resumo e recomece.", "Silêncio nas bibliotecas… {pct}%. O saber não foge de quem volta.", "Faltou revisão nas margens. Os Scribas caíram para {pct}%.", "Meu caro, o texto ficou sem leitor. {pct}% é o retrato disso."],
        forte: ["Os Scribas dominam {pct}% das prateleiras. A biblioteca é sua aliada.", "Com {pct}%, nossas letras são respeitadas em toda a refinaria.", "Mantenha o ritmo: {pct}% é um território que se conquista com calma."],
        parado: ["Nenhuma mudança nas letras hoje. {pct}% continuam firmes.", "Os Scribas aguardam. {pct}% de influência, sem novidades.", "Um dia de pausa na biblioteca. {pct}%, e o livro segue aberto."],
        meta: ["Sua nota prevista passou da meta. Um bom capítulo, de verdade!", "Hoje a biblioteca se orgulha: meta batida, com estudo de qualidade.", "Excelente! O conhecimento está onde deveria estar."],
        silencio: ["Hoje nenhuma página foi lida. A biblioteca espera você.", "Sem estudo registrado. Um texto curto já salva o dia.", "Silêncio nos corredores. Abra um resumo, nem que seja por dez minutos."],
        bau: ["O baú foi aberto! Um presente para quem lê com atenção.", "Tesouro guardado nas prateleiras. Bom trabalho, leitor."],
        revisao: ["Há revisões esquecidas nas margens. Não as deixe envelhecer.", "{rev} cartões de revisão aguardam. Eles também são parte do livro."]
      }
    },
    "Matemática": {
      nome: "Engenheiros da Matriz", lider: "Eng. Helena", cargo: "Chefe de Cálculo",
      como: "questões e revisões de Matemática", sprite: "helena",
      pal: { h: "#111827", c: "#06b6d4", g: "#f8fafc" },
      abre: ["Operador, os dados dizem que ", "Pelo gráfico, ", "Sem rodeios: ", "Conferi a planilha e "],
        fecha: [" Próximo cálculo.", " Repita o exercício.", " Os números não mentem.", " Confira o caderno de erros."],
      falas: {
        subiu: ["{pct}%. Os números não mentiram: a Matriz subiu. Continue com a conta.", "Resultado: {pct}% de influência. Eficiência acima da média.", "Gráfico positivo, operador. A Matriz agora está em {pct}%.", "Ótimo. Cada questão certa é um parafuso bem apertado. {pct}% agora.", "A curva subiu. {pct}% dos engenheiros estão ao seu lado.", "Confirmado: {pct}%. Não me peça para ficar feliz em voz alta, mas estou."],
        caiu: ["{pct}%. A curva caiu. Vamos ver onde o erro se escondeu.", "Os engenheiros caíram para {pct}%. Erro sem análise é erro repetido.", "Números em queda: {pct}%. Revise o caderno de erros hoje.", "A Matriz perdeu força: {pct}%. Não se desespere, se corrige.", "Atenção: {pct}%. Sem prática a fórmula esquece. Volte aos exercícios.", "Queda registrada: {pct}%. Eu não gosto de números assim."],
        forte: ["A Matriz domina {pct}% da refinaria. Mantenha a precisão.", "Com {pct}%, os cálculos da refinaria são confiáveis.", "{pct}%. Estável e forte. Não baixe a guarda."],
        parado: ["Sem variação hoje. {pct}%. Números estáveis também informam.", "A Matriz está em {pct}% e não se mexeu. Isso não é bom nem ruim, é só dado.", "{pct}%. Parado. Um pouco de prática e a curva sobe."],
        meta: ["Nota prevista acima da meta. A conta fechou, operador!", "Meta batida. Agora é manter o padrão e não perder a precisão.", "Resultado positivo: a meta foi atingida. Registre isso."],
        silencio: ["Nenhum cálculo hoje. A Matriz está em silêncio.", "Sem estudo registrado. Uma só questão já move o gráfico.", "Dia vazio na planilha. Comece pelo mais fácil."],
        bau: ["O baú de hoje abriu. Prêmio calculado com precisão.", "Recompensa liberada. Bom cálculo, operador."],
        revisao: ["{rev} cartões vencidos. A revisão espaçada não perdoa o esquecimento.", "Há revisões atrasadas: {rev}. Fórmula sem revisão vira chute."]
      }
    },
    "Física": {
      nome: "Guardiões do Reator", lider: "Capitão Atlas", cargo: "Comandante do Reator",
      como: "questões e revisões de Física e Química", sprite: "atlas",
      pal: { h: "#6b7280", c: "#dc2626", g: "#f8fafc", l: "#9ca3af" },
      abre: ["Atenção, operador! ", "Relatório do painel: ", "Comandante na linha: ", "Sem rodeios, soldado: "],
        fecha: [" Dispensado.", " Missão é missão.", " Cumpra o turno.", " Rápido, sem desculpas."],
      falas: {
        subiu: ["Reator estável! {pct}% de controle. Assim é que se opera.", "Subimos para {pct}%. Ordem na linha, soldado.", "Bom trabalho. {pct}% de potência e nenhuma falha no painel.", "{pct}%. Eu esperava menos. Parabéns, recruta.", "Os Guardiões avançam: {pct}%. Não relaxe.", "Sinal verde no reator: {pct}% agora."],
        caiu: ["Alerta! Caímos para {pct}%. Reatores não perdoam descuido.", "Perda de controle: {pct}%. Volte ao treino imediatamente.", "{pct}%. Atenção na linha, operador. Revise Física hoje.", "A potência caiu para {pct}%. Não se abale, mas não repita.", "Recuo: {pct}%. Quem para de estudar perde o reator.", "Mau sinal: {pct}%. Ação, não desculpa."],
        forte: ["Os Guardiões dominam {pct}%. Reator sob controle.", "{pct}% de potência. Continue com disciplina.", "Com {pct}%, ninguém passa pela nossa linha."],
        parado: ["Reator em regime estável: {pct}%. Nada a relatar.", "Sem alterações. {pct}%. Manutenção de rotina.", "{pct}%. Parado, mas pronto para o combate."],
        meta: ["Meta batida! O reator operou no limite e voltou inteiro.", "Missão cumprida. Nota prevista acima da meta.", "Excelente. Esse é o padrão de um Guardião."],
        silencio: ["Dia sem treino. O reator esfria. Volte ao painel.", "Nenhum estudo registrado. Um bloco curto já reacende a linha.", "Sem operação hoje. Amanhã é outro turno."],
        bau: ["Baú liberado! Equipamento de reposição entregue.", "Recompensa do turno. Bom serviço, soldado."],
        revisao: ["{rev} revisões vencidas. Equipamento sem manutenção falha.", "Há cartões vencidos: {rev}. Manutenção agora, não depois."]
      }
    },
    "Geral": {
      nome: "Pesquisadores de Campo", lider: "Dra. Lyra", cargo: "Bióloga de Campo",
      como: "qualquer estudo, Boss Fight e sessões de foco", sprite: "lyra",
      pal: { h: "#7c2d12", c: "#a855f7", g: "#f8fafc" },
      abre: ["Anotei no diário de campo: ", "Hmm, interessante… ", "Olhe só: ", "No campo, "],
        fecha: [" Vamos observar de novo.", " Não desista da expedição.", " A natureza recompensa quem persiste.", " Boa coleta!"],
      falas: {
        subiu: ["Descoberta! Os Pesquisadores chegaram a {pct}%. Que achado!", "Ótimo! {pct}% de presença em campo. Anote tudo.", "Uma espécie nova de progresso: {pct}%. Estou encantada.", "Subimos para {pct}%. Saiam do laboratório, o mundo espera.", "Campo fértil! {pct}% de influência. Continue explorando.", "Dados animadores: {pct}%. Eu sabia que você ia longe."],
        caiu: ["Hmm… {pct}%. Algo mudou no ecossistema. Vamos investigar.", "Os Pesquisadores recuaram para {pct}%. Um dia ruim não é extinção.", "Queda: {pct}%. Volte ao campo, mesmo que seja só por um pouco.", "Perdemos {pct}% de presença. Sem observação, nada se descobre.", "{pct}%. Não desista da expedição.", "Alerta de queda: {pct}%. Recomece a coleta amanhã."],
        forte: ["Os Pesquisadores dominam {pct}% do campo. Pesquisa de ponta!", "{pct}%. Presença forte em toda a refinaria.", "Com {pct}%, o campo é nosso laboratório."],
        parado: ["Campo calmo: {pct}%. Hora de observar.", "{pct}%, sem novidades. Às vezes a natureza descansa.", "Nada de novo em {pct}%. Eu fico de olho."],
        meta: ["Nota prevista acima da meta! Isso é pesquisa de verdade.", "Meta atingida. Vamos publicar esse resultado.", "Dados confirmam: meta batida. Parabéns, pesquisador."],
        silencio: ["Nenhuma coleta hoje. O campo está vazio.", "Sem estudo registrado. Saia para campo, nem que seja por dez minutos.", "Dia sem observação. Amanhã recomeçamos."],
        bau: ["O baú se abriu! Achado raro no campo.", "Recompensa coletada. Excelente expedição."],
        revisao: ["{rev} amostras vencidas esperando revisão.", "Revisões atrasadas: {rev}. Não deixe a pesquisa apodrecer."]
      }
    }
  };

  // ---------------------------------------------------------------- pixel art (12×12)
  // k = contorno, s = pele, m = boca, h = cabelo, c = roupa, g = óculos/brilho, w = colarinho, l = capacete
  const SPRITES = {
    orion: ["....kkkk....", "...khhhhk...", "..khhhhhhk..", "..kssssssk..", "..kgssssgk..", "..kssssssk..", "...ksmmsk...", "....kkkk....", "...kccccck..", "..kccwwccck.", ".kccccccck..", "kkkkkkkkkkkk"],
    helena: ["...kkkkkk...", "..khhhhhhk..", ".khhhhhhhhk.", ".khssssssk..", "..kgssssgk..", "..ksssssk...", "...ksmmsk...", "....kkkk....", "...kccccck..", "..kccwwccck.", ".kccccccck..", "kkkkkkkkkkkk"],
    atlas: ["....kkkk....", "...kllllk...", "..kllllllk..", "..kssssssk..", "..kgssssgk..", "..kssssssk..", "...ksmmsk...", "....kkkk....", "...kccccck..", "..kccwwccck.", ".kccccccck..", "kkkkkkkkkkkk"],
    lyra: ["...kkkkkk...", ".khhhhhhhhk.", "khhhhhhhhhhk", "khssssssshk.", "khgssssghk..", "khssssssk...", "khssmmsshk..", "kkhhhhhhkk..", "...kccccck..", "..kccwwccck.", ".kccccccck..", "kkkkkkkkkkkk"]
  };
  function desenharSprite(canvas, nome, pal) {
    const linhas = SPRITES[nome];
    const ctx = canvas.getContext("2d");
    const cor = { k: "#0b0b0b", s: "#f2c9a0", m: "#7f1d1d", h: pal.h, c: pal.c, g: pal.g || "#f2c9a0", w: "#f8fafc", l: pal.l || pal.h };
    canvas.width = 12; canvas.height = 12;
    ctx.clearRect(0, 0, 12, 12);
    linhas.forEach((linha, y) => {
      for (let x = 0; x < 12; x++) {
        const ch = linha[x];
        if (ch && cor[ch]) { ctx.fillStyle = cor[ch]; ctx.fillRect(x, y, 1, 1); }
      }
    });
  }

  // ---------------------------------------------------------------- manchetes (boas e ruins)
  const pick = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const preencher = (txt, v) => String(txt).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));

  const MANCHETES = {
    bom: ["SUBIDA HISTÓRICA: {faccao} alcança {pct}%", "OPERADOR ELOGIADO: {faccao} sobe a {pct}%", "GRANDE NOTÍCIA: {faccao} ganha terreno", "CAMPO EM ALTA: {faccao} se fortalece"],
    ruim: ["ALERTA: {faccao} recua para {pct}%", "QUEDA NA REFINARIA: {faccao} perde terreno", "PREOCUPAÇÃO: {faccao} cai a {pct}%", "REVES PARA {faccao}: {pct}% agora"],
    meta: ["META BATIDA! Nota prevista de {nota} pontos", "A PROVA SE APROXIMA — e a sua nota passou da meta de {meta}", "DIA DE CONQUISTA: a refinaria comemora"],
    silencio: ["DIA SILENCIOSO: a refinaria aguarda o primeiro operador", "SEM SINAIS DE ESTUDO: o campo está vazio hoje", "CALMARIA TOTAL: nenhum estudo registrado"],
    bau: ["BAÚ ABERTO: prêmio distribuído aos operadores", "TESOURO ENCONTRADO na refinaria"],
    revisao: ["ATENÇÃO: {rev} revisões vencidas", "ESQUECIDO? {rev} cartões aguardam revisão"]
  };

  function leitura(valor) { return Math.round(Number(valor) || 0); }

  // ---------------------------------------------------------------- estado e snapshot
  function lerSnap() { try { return JSON.parse(localStorage.getItem("MV_snap")) || null; } catch (_) { return null; } }
  function gravarSnap(rep) { localStorage.setItem("MV_snap", JSON.stringify(rep)); }

  // Cada mudança de reputação vira uma notícia (boa ou ruim), com a fala do líder.
  function noticiasDasMudancas(rep, anterior) {
    const novas = [];
    if (!anterior) return novas;
    Object.keys(LIDERES).forEach((chave) => {
      const d = leitura(rep[chave]) - leitura(anterior[chave]);
      if (d === 0) return;
      const L = LIDERES[chave];
      const v = { pct: leitura(rep[chave]), faccao: L.nome };
      const tom = d > 0 ? "bom" : "ruim";
      novas.push({ tom, titulo: preencher(pick(MANCHETES[tom]), v), detalhe: preencher(pick(L.falas[d > 0 ? "subiu" : "caiu"]), v), lider: L.lider, chave });
    });
    return novas;
  }

  function publicarNoticias(lista) {
    if (!lista.length) return;
    const agora = new Date();
    const hora = agora.toLocaleTimeString("pt-BR").substring(0, 5);
    const data = agora.toLocaleDateString("pt-BR");
    window.historicoNoticiasGuerra = window.historicoNoticiasGuerra || [];
    lista.forEach((n) => window.historicoNoticiasGuerra.unshift({ hora, data, titulo: n.titulo, detalhe: n.detalhe, tom: n.tom, lider: n.lider, chave: n.chave }));
    window.historicoNoticiasGuerra.splice(50);
    localStorage.setItem("noticias_guerra", JSON.stringify(window.historicoNoticiasGuerra));
  }

  // ---------------------------------------------------------------- montagem do jornal
  const COR_TOM = { bom: "#15803d", ruim: "#b91c1c", neutra: "#78716c" };
  const ETIQUETA = { bom: "BOA NOTÍCIA", ruim: "MÁ NOTÍCIA", neutra: "NOTA" };

  function montar() {
    const raiz = document.getElementById("mv-jornal-raiz");
    if (!raiz) return false;
    if (raiz.dataset.pronto) return true;
    raiz.dataset.pronto = "1";
    setInterval(() => girar(), 9000);
    // o tema escuro do app pinta títulos de azul-claro; no papel, a tinta é sempre escura
    if (!document.getElementById("mv-estilo-jornal")) {
      const st = document.createElement("style");
      st.id = "mv-estilo-jornal";
      st.textContent = "#mv-jornal-raiz *:not([style]){color:#1c1917 !important}";
      document.head.appendChild(st);
    }
    const hojeLongo = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    raiz.innerHTML = `
      <div class="max-w-6xl mx-auto p-6 md:p-8" style="font-family: Georgia, 'Times New Roman', serif;">
        <div class="border-b-4 border-double border-[#1c1917] pb-2 text-center">
          <div class="flex justify-between text-[11px] italic text-[#57534e] pr-10"><span id="mv-jornal-edicao">Edição especial</span><span>${hojeLongo}</span><span>Preço: 1 min de estudo = 1 moeda</span></div>
          <div class="text-5xl md:text-6xl font-black tracking-tight my-1" style="font-family: 'Old English Text MT', Georgia, serif;">O Diário da Refinaria</div>
          <div class="text-[11px] italic text-[#57534e] border-t border-[#1c1917] pt-1" id="mv-jornal-status">Impresso com as últimas notícias da refinaria</div>
        </div>

        <div class="grid lg:grid-cols-[1.6fr_1fr] gap-6 mt-5">
          <!-- COLUNA PRINCIPAL -->
          <div>
            <div class="text-[11px] uppercase tracking-[0.3em] font-bold text-[#b91c1c]" id="mv-jornal-etiqueta">MANCHETE DO DIA</div>
            <h2 class="text-3xl md:text-4xl font-black leading-tight mt-1 mb-2" id="mv-jornal-manchete">Carregando a edição…</h2>
            <p class="text-base italic text-[#44403c] mb-4" id="mv-jornal-linha"></p>

            <div class="grid grid-cols-3 gap-2 border-y border-[#1c1917] py-3 mb-5" id="mv-jornal-secoes"></div>

            <div class="text-[11px] uppercase tracking-[0.25em] font-bold border-b border-[#1c1917] pb-1 mb-3">Notícias da refinaria</div>
            <div id="mv-noticias" class="space-y-5 columns-1 md:columns-2 gap-6 text-[15px] leading-relaxed"></div>
          </div>

          <!-- COLUNA LATERAL: líderes, território, relatório -->
          <div class="space-y-5">
            <div>
              <div class="text-[11px] uppercase tracking-[0.25em] font-bold border-b border-[#1c1917] pb-1 mb-3">Os líderes das facções</div>
              <div id="mv-lideres" class="space-y-3"></div>
            </div>

            <div>
              <div class="text-[11px] uppercase tracking-[0.25em] font-bold border-b border-[#1c1917] pb-1 mb-2">Mapa dos territórios</div>
              <div class="relative border-2 border-[#1c1917] bg-[#e9dcb9]">
                <canvas id="mapa-faccoes" class="w-full block" style="image-rendering: pixelated;"></canvas>
                <div id="mv-balao" class="hidden absolute z-10 w-52 p-2 text-xs bg-[#fdfaf0] border border-[#1c1917] shadow-md" style="transform: translate(-50%, -110%);"></div>
              </div>
              <p class="text-[11px] italic text-[#57534e] mt-1">Os territórios crescem com a reputação de cada facção e ondulam ao vivo.</p>
            </div>

            <div>
              <div class="text-[11px] uppercase tracking-[0.25em] font-bold border-b border-[#1c1917] pb-1 mb-2">Relatório do Alto Comando</div>
              <div class="grid grid-cols-2 gap-2 text-sm">
                <div class="border border-[#1c1917] p-2"><div class="text-[10px] uppercase text-[#57534e]">Ameaça (Boss)</div><div class="font-black text-lg" id="mv-stat-boss">Mk. I</div></div>
                <div class="border border-[#1c1917] p-2"><div class="text-[10px] uppercase text-[#57534e]">Aliança</div><div class="font-black text-lg" id="mv-stat-alianca">0%</div></div>
                <div class="border border-[#1c1917] p-2 col-span-2"><div class="text-[10px] uppercase text-[#57534e]">Ofensiva</div><div class="font-bold">Você domina o campo há <span id="mv-stat-streak">0 dias</span>.</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
    return true;
  }

  // ---------------------------------------------------------------- atualização (chamada a cada mudança)
  function atualizarLideres(rep) {
    const cont = document.getElementById("mv-lideres");
    if (!cont) return;
    if (!cont.dataset.pronto) {
      cont.dataset.pronto = "1";
      cont.innerHTML = Object.keys(LIDERES).map((k) => `
        <div class="flex gap-3 items-start border border-[#1c1917] p-2 bg-[#f1e7cc]">
          <canvas id="mv-sprite-${k}" class="w-16 h-16 shrink-0" style="image-rendering: pixelated;"></canvas>
          <div class="flex-1 min-w-0">
            <div class="font-black leading-tight">${LIDERES[k].lider} <span class="text-[10px] font-normal italic text-[#57534e]">· ${LIDERES[k].cargo}</span></div>
            <div class="text-[11px] uppercase text-[#57534e]">${LIDERES[k].nome}</div>
            <div class="h-2 bg-[#d6d3d1] border border-[#1c1917] mt-1"><div id="mv-barra-${k}" class="h-full bg-[#1c1917]" style="width:0%"></div></div>
            <div class="text-xs mt-1"><span id="mv-pct-${k}" class="font-bold"></span> · <span class="italic" id="mv-fala-${k}"></span></div>
          </div>
        </div>`).join("");
      Object.keys(LIDERES).forEach((k) => desenharSprite(document.getElementById("mv-sprite-" + k), LIDERES[k].sprite, LIDERES[k].pal));
    }
    Object.keys(LIDERES).forEach((k) => {
      const v = leitura(rep[k]);
      document.getElementById("mv-barra-" + k).style.width = v + "%";
      document.getElementById("mv-pct-" + k).textContent = v + "% de influência";
    });
  }

  // a fala segue o que aconteceu por último com a facção; sem novidade, depende do quanto ela controla
  function falaAtual(rep, chave, e, historico) {
    const L = LIDERES[chave];
    const v = { pct: leitura(rep[chave]), faccao: L.nome, rev: e ? e.revisoes : 0, nota: e ? e.nota : 0, meta: e ? e.meta : 0 };
    const ultima = historico.find((n) => n.chave === chave);
    let situacao;
    if (e && !(e.minutos + e.questoes + e.flashcards_vistos)) situacao = "silencio";
    else if (e && e.revisoes > 0 && chave === "Geral") situacao = "revisao";
    else if (ultima) situacao = ultima.tom === "bom" ? "subiu" : "caiu";
    else if (leitura(rep[chave]) >= 50) situacao = "forte";
    else situacao = "parado";
    let txt = pick(L.falas[situacao]);
    if (Math.random() < 0.6) txt = pick(L.abre) + txt.charAt(0).toLowerCase() + txt.slice(1);   // abertura da personalidade
    if (Math.random() < 0.5) txt = txt + pick(L.fecha);                                       // fecho da personalidade
    return preencher(txt, v);
  }

  function renderNoticias() {
    const r = window.historicoNoticiasGuerra || [];
    document.getElementById("mv-noticias").innerHTML = r.length
      ? r.slice(0, 12).map((n) => `<article class="break-inside-avoid border-t border-[#1c1917] pt-2">
          <div class="text-[10px] uppercase tracking-wider font-bold" style="color:${COR_TOM[n.tom] || COR_TOM.neutra}">${ETIQUETA[n.tom] || "NOTA"} · ${n.data} ${n.hora}</div>
          <h3 class="font-black text-lg leading-snug">${n.titulo}</h3>
          <p class="text-[#292524]">${n.detalhe}</p>
          ${n.lider ? `<p class="text-xs italic text-[#57534e] mt-1">— ${n.lider}</p>` : ""}
        </article>`).join("")
      : `<p class="italic text-[#57534e]">Nenhuma notícia ainda. Estude e a refinaria começa a falar.</p>`;
  }

  let ultimoE = null, indiceGiro = 0;

  async function atualizar() {
    if (!montar()) return;
    const rep = (typeof db !== "undefined" && db.gamificacao && db.gamificacao.reputacao) || { "Português": 20, "Matemática": 20, "Física": 20, "Geral": 20 };
    const anterior = lerSnap();
    const novas = noticiasDasMudancas(rep, anterior);
    gravarSnap(rep);
    publicarNoticias(novas);

    let e = null;
    try { if (typeof programa !== "undefined") e = await programa.jornalDoDia(); } catch (_) { e = null; }
    ultimoE = e;

    // manchete: a notícia mais recente de mudança; senão, a situação do dia
    const r = (window.historicoNoticiasGuerra || []);
    let etiqueta = "MANCHETE DO DIA", manchete, linha = "", tom = "neutra";
    if (novas.length) {
      const n = novas[0];
      manchete = n.titulo; linha = n.detalhe; tom = n.tom; etiqueta = ETIQUETA[n.tom];
    } else if (e) {
      const feito = e.minutos + e.questoes + e.flashcards_vistos;
      if (e.nota >= e.meta && e.meta) { manchete = preencher(pick(MANCHETES.meta), { nota: e.nota, meta: e.meta }); tom = "bom"; etiqueta = ETIQUETA.bom; }
      else if (!feito) { manchete = pick(MANCHETES.silencio); tom = "ruim"; etiqueta = ETIQUETA.ruim; }
      else if (e.bau_aberto) { manchete = pick(MANCHETES.bau); tom = "bom"; etiqueta = ETIQUETA.bom; }
      else { manchete = `Operador estudou ${e.minutos} min e respondeu ${e.questoes} questões hoje.`; }
      linha = r.length ? r[0].detalhe : "";
    } else { manchete = "Carregando a edição…"; }
    const elM = document.getElementById("mv-jornal-manchete");
    elM.textContent = manchete;
    elM.style.color = COR_TOM[tom] || "";
    document.getElementById("mv-jornal-etiqueta").textContent = etiqueta;
    document.getElementById("mv-jornal-etiqueta").style.color = COR_TOM[tom] || "#b91c1c";
    document.getElementById("mv-jornal-linha").textContent = linha;
    document.getElementById("mv-jornal-edicao").textContent = "Edição nº " + (r.length + 1);

    if (e) {
      const sec = (rot, val, sub) => `<div><div class="text-[10px] uppercase tracking-wider text-[#57534e]">${rot}</div><div class="text-2xl font-black">${val}</div><div class="text-[10px] italic text-[#57534e]">${sub}</div></div>`;
      document.getElementById("mv-jornal-secoes").innerHTML =
        sec("Estudo", `${e.minutos} min`, "medido hoje") + sec("Questões", `${e.acertos}/${e.questoes}`, "acertos no treino") +
        sec("Flashcards", e.flashcards_vistos, "vistos hoje") + sec("Revisões", e.revisoes, "cartões vencidos") +
        sec("Nota prevista", e.nota, `meta ${e.meta}`) + sec("Baú", e.bau_aberto ? "Aberto" : (e.bau_nivel || "Trancado"), "prêmio do dia");
    }

    atualizarLideres(rep);
    Object.keys(LIDERES).forEach((k) => { document.getElementById("mv-fala-" + k).textContent = "“" + falaAtual(rep, k, e, r) + "”"; });

    renderNoticias();
    MapaVivo_iniciar();
  }

  // manchete gira sozinha entre as últimas notícias (dinâmico, mesmo sem mudança de dados)
  function girar() {
    const r = window.historicoNoticiasGuerra || [];
    const el = document.getElementById("mv-jornal-manchete");
    if (!r.length || !el) return;
    indiceGiro = (indiceGiro + 1) % Math.min(r.length, 6);
    const n = r[indiceGiro];
    el.textContent = n.titulo;
    el.style.color = COR_TOM[n.tom] || "";
    document.getElementById("mv-jornal-etiqueta").textContent = ETIQUETA[n.tom] || "NOTA";
    document.getElementById("mv-jornal-linha").textContent = n.detalhe;
  }

  function publicar(titulo, detalhe, tom) {
    publicarNoticias([{ titulo, detalhe, tom }]);
    renderNoticias();
  }

  function pensamento(chave) {
    const rep = (typeof db !== "undefined" && db.gamificacao && db.gamificacao.reputacao) || {};
    return falaAtual(rep, chave, ultimoE, window.historicoNoticiasGuerra || []);
  }

  function MapaVivo_iniciar() {
    if (window.MapaVivo) MapaVivo.iniciar();
  }

  window.JornalMV = { atualizar, desenharMapa: MapaVivo_iniciar, publicar, pensamento, girar, LIDERES };
})();
