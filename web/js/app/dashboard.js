/*
 * Visão Geral: estatísticas, radar de risco, missão do dia, timeline, foco líquido, carga horária e edital.
 * (parte do antigo app.js, reorganizado por assunto)
 */

    function analisarVigia() {
    let lim = new Date(); lim.setDate(lim.getDate() - 14);
    let evals = (db.avaliacoes || []).filter(ev => { let d = getDtObj(ev[0]); return !d || isNaN(d) || d >= lim; });   // v2.25: 14 dias, como o diagnóstico
    if (evals.length === 0) { if ($('texto-insights')) $('texto-insights').innerText = "Nenhuma sessão de Boss Fight nos últimos 14 dias."; return; }

    let numPausasGerais = 0, sessoes = evals.length, fugas = 0;
    evals.forEach(ev => { 
        numPausasGerais += Number(ev[4]) || 0; 
        if (String(ev[11]).toLowerCase() === 'sim') fugas++; 
    });

    // 1. Taxa de Sessões Limpas (sem fuga declarada) -> Peso 50%
    let taxaFocoPuro = Math.max(0, 100 - ((fugas / sessoes) * 100));

    // 2. Taxa de Estabilidade de Pausas -> Peso 50%
    // Média ideal: 0 a 0.2 pausas/sessão. Acima disso, desconta proporcionalmente.
    let mediaPausasPorSessao = numPausasGerais / sessoes;
    let taxaEstabilidadePausas = Math.max(0, 100 - (mediaPausasPorSessao * 40));

    // 3. Disciplina Real Ponderada
    let percentFoco = Math.round((taxaFocoPuro * 0.5) + (taxaEstabilidadePausas * 0.5));

    if ($('vigia-disciplina')) {
        let corBadge = percentFoco >= 80 ? 'text-green-400 border-green-500/30' : (percentFoco >= 60 ? 'text-yellow-400 border-yellow-500/30' : 'text-red-400 border-red-500/30');
        $('vigia-disciplina').innerHTML = `Disciplina: <span class="${corBadge}">${percentFoco}%</span>`;
    }

    // 4. Diagnóstico e Texto Coerente
    let textoInsight = `Nos últimos 14 dias (${sessoes} sessões), você acumulou ${numPausasGerais} pausas manuais e ${fugas} quebras de foco. `;

    if (percentFoco >= 85) {
        textoInsight += "Excelente blindagem tática! Fluxo limpo e controlado.";
    } else if (percentFoco >= 65) {
        textoInsight += "Atenção: A retenção está boa, mas o volume de pausas manuais está fragmentando sua concentração.";
    } else {
        textoInsight += "Alerta de Dispersão: Muitas interrupções durante os blocos. Reduza o tempo de foco inicial com o Pomodoro Adaptativo.";
    }

    if ($('texto-insights')) $('texto-insights').innerText = textoInsight;

    // (v2.4) O pomodoro recomendado agora vem do diagnóstico do dia (diagnostico.js), que junta
    // check-in + disciplina dos últimos 14 dias. Antes este trecho e o check-in brigavam pelo mesmo campo.
}

    function calcIncid(r) {
    let valRaw = String(r.incidencia || "AUTO").toUpperCase().trim();

    // Contagem de erros pendentes no app
    let eT = 0;
    let aN = (r.aula || "").toLowerCase();
    let mN = (r.materia || "").toLowerCase();
    if (db.erros) {
        db.erros.forEach(e => {
            let status = String(e[7] || "").toUpperCase();
            let matErro = String(e[2] || "").toLowerCase();
            let topErro = String(e[3] || "").toLowerCase();
            if (status !== "REVISADO" && matErro.includes(mN) && (topErro.includes(aN) || aN.includes(topErro))) {
                eT++;
            }
        });
    }

    if (valRaw === "AUTO") return eT >= 3 ? 5 : (eT >= 1 ? 4 : 3);

    // ⚡ AQUI OCORRE O AUTO-HÍBRIDO AO ESCOLHER DE 1 A 5:
    let baseBanca = Number(valRaw);
    if (!isNaN(baseBanca) && baseBanca >= 1 && baseBanca <= 5) {
        let bonusErros = eT >= 5 ? 2 : (eT >= 2 ? 1 : 0);
        return Math.min(5, baseBanca + bonusErros); // Base + Bônus de Erros (Teto 5)
    }

    return 3;
}

// ---------------------------------------------------------------------------
// Prioridades da Visão Geral (v1.6): "Sugestão Tática" e "Missão Prioritária" usam o MESMO
// ranking da tela "Prioridades e revisões" (quanto cai × quanto você erra + revisão + caderno de erros).
// Antes cada uma tinha a sua conta e elas se contradiziam.
// ---------------------------------------------------------------------------
let rankingDash = null, rankingDashPedido = null, visaoDash = null;

function gerarPriorizacao() {
    clearTimeout(rankingDashPedido);           // várias chamadas seguidas = uma consulta só
    rankingDashPedido = setTimeout(async () => {
        try { [rankingDash, visaoDash] = await Promise.all([programa.prioridades(""), programa.visaoGeral()]); }
        catch (e) { return console.warn("prioridades:", e); }
        desenharPriorizacao();
        gerarMissaoHoje();
        gerarMatriz(); renderDashboardMotivacional(); gerarRadar();   // v2.25: usam o mesmo ranking
    }, 250);
}

// v2.25: tópicos com a base pronta (o mesmo critério de "Prioridades" e do plano do dia)
function rankingPronto() {
    let r = rankingDash || [];
    let ok = r.filter(t => !(t.base_faltando || []).length);
    return ok.length ? ok : r;
}

// v2.25: acerto por matéria vindo do ranking (treino + roteiro + QConcursos + flashcards), pesado pelo quanto cai.
// Antes cada bloco usava só as questões do roteiro, que em muitas aulas só têm os erros (dava 0%).
function taxaPorMateria() {
    // v2.28: a conta é do programa (app/servicos/visao_geral.py); aqui só adapta os nomes
    if (!visaoDash) return null;
    return visaoDash.por_materia.map(x => ({ materia: x.materia, taxa: x.taxa, comDados: x.com_dados, dominados: x.dominados, total: x.assuntos }));
}

window.abrirTreinoMateria = function (materia) {
    if (!materia || materia === '--' || materia === 'Faltam Dados') return mudarAba('aba-treino');
    Modulos.cache.filtroMateria = materia; Modulos.cache.treinoAssunto = "";
    Modulos.abrir('treino');
};

// clique num cartão da Sugestão Tática / Missão: revisão vai para Prioridades, treino abre o treino do assunto
window.abrirTopicoDash = function (i) {
    let t = rankingPronto()[i];
    if (!t) return mudarAba('aba-prioridades');
    let [tipo] = tipoDoTopico(t);
    if (tipo === "Treinar questões") return Modulos.abrirFerramenta('treino', t);
    mudarAba('aba-prioridades');
};

// Próxima aula pendente do roteiro ligada ao tópico (ou null)
function aulaDoTopico(t) {
    let nomes = new Set(t.aulas_ligadas || []);
    return (db.roteiro || []).find(r => nomes.has(r.aula) && r.status !== "CONCLUÍDO") || null;
}

function tipoDoTopico(t) {
    if (t.atraso !== null && t.atraso >= 0) return ["Revisão vencida", "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400"];
    if (!t.estudado) return ["Estudar", "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300"];
    return ["Treinar questões", "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400"];
}

function desenharPriorizacao() {
    let pc = $('container-priorizacao');
    if (!pc || !rankingDash) return;
    pc.innerHTML = rankingPronto().slice(0, 3).map((t, i) => {
        let [tipo, cor] = tipoDoTopico(t), aula = aulaDoTopico(t);
        return `<div onclick="abrirTopicoDash(${i})" title="${tipo === 'Treinar questões' ? 'Abrir o treino deste assunto' : 'Abrir em Prioridades e revisões'}" class="border border-slate-200 dark:border-slate-700/50 p-4 rounded-2xl flex flex-col justify-between hover:border-yellow-500 transition cursor-pointer group bg-slate-50 dark:bg-slate-800/50">
            <div class="flex justify-between items-start mb-2"><span class="text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded border ${cor}">${tipo}</span><span class="text-[10px] font-black text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded">${t.posicao}º</span></div>
            <div><h4 class="text-slate-900 dark:text-white font-bold text-xs leading-tight mb-1 truncate">${escHtml(t.materia)} · ${escHtml(t.assunto)}</h4>
            <p class="text-slate-500 dark:text-slate-400 text-[10px] font-semibold line-clamp-2">${escHtml(t.motivos.slice(0, 2).join(" · "))}${aula ? ` · próxima aula: ${escHtml(aula.aula)}` : ""}</p></div></div>`;
    }).join('') || '<p class="text-slate-500 text-xs p-2">Syllabus em dia.</p>';
}

function atualizarEntendimento(l, v) { 
    let r = db.roteiro.find(x => x.linha === l); 
    if(r) r.entendimento = Number(v); 
    gerarMatriz(); 
    google.script.run.salvarEntendimentoBack(l, v); 
}

    function gerarMatriz() {
    let sm = {}; 
    if (db.roteiro) {
        db.roteiro.forEach(r => {
            if(!sm[r.materia]) sm[r.materia] = { t: 0, entTotal: 0 };
            sm[r.materia].t++;

            // Lógica do cálculo automático vs manual
            let p = calcPct(r.acertos, r.questoes);
            let notaAuto = p >= 90 ? 5 : (p >= 75 ? 4 : (p >= 60 ? 3 : (p >= 40 ? 2 : 1)));
            let notaEfetiva = (r.entendimento === "AUTO" || !r.entendimento) ? notaAuto : Number(r.entendimento);

            sm[r.materia].entTotal += notaEfetiva;
        });
    }

    let tpm = taxaPorMateria();
    if ($('dominio-materias') && tpm) $('dominio-materias').innerHTML = tpm.sort((a, b) => (b.taxa ?? -1) - (a.taxa ?? -1)).map(x => {
        let p = x.taxa === null ? 0 : Math.round(100 * x.taxa), b = Math.round(p / 10);
        let cor = p >= 75 ? 'bg-green-500' : p >= 60 ? 'bg-[#f59e0b]' : 'bg-red-500';
        let txt = x.taxa === null ? 'Sem questões ainda' : `Acerto ${p}% · ${x.dominados}/${x.total} assuntos dominados`;
        return `<div onclick="abrirTreinoMateria(this.dataset.m)" data-m="${escHtml(x.materia)}" title="Treinar ${escHtml(x.materia)}" class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/50 pb-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded px-1 transition">
            <div class="flex-1 pr-4"><div class="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate uppercase tracking-wide">${escHtml(x.materia)}</div>
            <div class="text-[9px] font-semibold text-slate-500">${txt}</div></div>
            <div class="flex gap-0.5">${[...Array(10)].map((_, i) => `<div class="w-3 h-3 rounded-sm ${i < b ? cor : 'bg-slate-200 dark:bg-slate-700/50'}"></div>`).join('')}</div></div>`;
    }).join('');
    else if($('dominio-materias')) $('dominio-materias').innerHTML = Object.entries(sm).map(([m, d]) => { 
        let avg = d.entTotal / d.t; 
        let p = ((avg - 1) / 4) * 100; if (avg === 1) p = 10; 
        let b = Math.round(p / 10); 
        let c = i => i < b ? (avg >= 4.5 ? 'bg-green-500' : avg >= 3 ? 'bg-yellow-500' : 'bg-red-500') : 'bg-slate-200 dark:bg-slate-700/50'; 
        let txt = avg >= 4.5 ? 'Dominado (Bônus +20%)' : avg >= 3 ? 'Intermediário' : 'Iniciante';
        return `
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/50 pb-2">
            <div class="flex-1 pr-4">
                <div class="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate uppercase tracking-wide">${m}</div>
                <div class="text-[9px] font-semibold text-slate-500">Média: ${avg.toFixed(1)} - ${txt}</div>
            </div>
            <div class="flex gap-0.5">${[...Array(10)].map((_, i) => `<div class="w-3 h-3 rounded-sm ${c(i)}"></div>`).join('')}</div>
        </div>`; 
    }).join('');

    // Mantém o gráfico de Heatmap
    let hm = {}, dw = new Date(); dw.setDate(dw.getDate() - 44); 
    if (db.tempo) db.tempo.forEach(t => { let s = getDtBr(t[0]); hm[s] = (hm[s] || 0) + (Number(t[2]) || 0); });
    if($('heatmap-container')) $('heatmap-container').innerHTML = [...Array(45)].map(() => { let s = getDtBr(dw), v = hm[s] || 0, l = v > 14400 ? 4 : v > 7200 ? 3 : v > 3600 ? 2 : v > 0 ? 1 : 0; dw.setDate(dw.getDate() + 1); return `<div class="heatmap-box lvl-${l}" title="${s}: ${Math.floor(v/3600)}h ${Math.floor((v%3600)/60)}m"></div>`; }).join('');
}

function atualizarStatsDashBase() {
  let c=0, tQ=0, tA=0, ms={};
  if($('tbody-modal-questoes') && db.roteiro) $('tbody-modal-questoes').innerHTML = db.roteiro.filter(r=>r.questoes>0).map(r=>{ ms[r.materia]=ms[r.materia]||{t:0,c:0,q:0,a:0}; ms[r.materia].t++; if(r.status.includes("CONCLU")){c++;ms[r.materia].c++;} tQ+=r.questoes; tA+=r.acertos; ms[r.materia].q+=r.questoes; ms[r.materia].a+=r.acertos; return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/80 transition"><td class="p-4 font-bold text-slate-800 dark:text-slate-200">${r.materia}</td><td class="p-4 text-slate-600 dark:text-slate-400">${r.aula}</td><td class="p-4 text-center font-bold">${r.questoes}</td><td class="p-4 text-center font-bold">${r.acertos}</td><td class="p-4 text-center font-black ${corPct(calcPct(r.acertos,r.questoes))}">${calcPct(r.acertos,r.questoes)}%</td></tr>`; }).join('') || '<tr><td colspan="5" class="p-4 text-center text-slate-500">Nada.</td></tr>';
  if (db.roteiro) db.roteiro.forEach(r=>{ if(r.questoes===0){ ms[r.materia]=ms[r.materia]||{t:0,c:0,q:0,a:0}; ms[r.materia].t++; if(r.status.includes("CONCLU")){c++;ms[r.materia].c++;} } });
  if($('tbody-modal-media')) $('tbody-modal-media').innerHTML = Object.entries(ms).filter(([,s])=>s.q>0).map(([m,s])=>`<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/80 transition"><td class="p-4 font-bold text-slate-800 dark:text-slate-200">${m}</td><td class="p-4 text-center font-bold text-slate-600 dark:text-slate-400">${s.q}</td><td class="p-4 text-center font-black ${corPct(calcPct(s.a,s.q))}">${calcPct(s.a,s.q)}%</td></tr>`).join('') || '<tr><td colspan="3" class="p-4 text-center text-slate-500">Nada.</td></tr>';
  let mt={}, tS=0, dS=new Set(); 
  if (db.tempo) db.tempo.forEach(t=>{let s=Number(t[2])||0; tS+=s; mt[t[1]]=(mt[t[1]]||0)+s; dS.add(getDtBr(t[0]));});
  if($('tbody-modal-tempo')) $('tbody-modal-tempo').innerHTML = Object.entries(mt).sort((a,b)=>b[1]-a[1]).map(([m,s])=>`<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/80 transition"><td class="p-4 font-bold text-slate-800 dark:text-slate-200 uppercase">${m}</td><td class="p-4 text-center text-slate-600 dark:text-slate-400">${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m</td></tr>`).join('') || '<tr><td colspan="2" class="p-4 text-center text-slate-500">Nada.</td></tr>';
  if($('dash-aulas') && db.roteiro) $('dash-aulas').innerText = `${c} / ${db.roteiro.length}`; 
  if($('dash-questoes')) $('dash-questoes').innerText = tQ; 
  if($('dash-acertos')) $('dash-acertos').innerText = calcPct(tA,tQ)+'%'; 
  if($('dash-tempo')) $('dash-tempo').innerText = `${Math.floor(tS/3600)}h ${Math.floor((tS%3600)/60)}m`;
  let vel=c/(dS.size||1), aR=(db.roteiro?db.roteiro.length:0)-c; if($('dash-velocidade')) $('dash-velocidade').innerText=vel>0?vel.toFixed(2):"0.0";
  if($('dash-previsao')) $('dash-previsao').innerText=vel>0&&aR>0?new Date(new Date().setDate(new Date().getDate()+Math.ceil(aR/vel))).toLocaleDateString('pt-BR'):(aR===0&&db.roteiro&&db.roteiro.length?"CONCLUÍDO!":"--/--/----");
  if($('progresso-materias')) $('progresso-materias').innerHTML = Object.entries(ms).map(([m,s])=>{let p=s.t>0?Math.round((s.c/s.t)*100):0; return `<div class="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50"><div class="flex justify-between text-xs mb-2 font-bold"><span class="text-slate-800 dark:text-slate-200 uppercase truncate">${m}</span><span style="color:${p===100?'#facc15':'#94a3b8'};">${s.c}/${s.t} (${p}%)</span></div><div class="barra-progresso-container"><div class="barra-progresso-preenchimento" style="width:${p}%;"></div></div></div>`;}).join('');
  // v2.28: questões e média de todas as fontes vêm do programa (visaoGeral)
  programa.visaoGeral().then(v => {
      visaoDash = v;
      let d = v.questoes.detalhe;
      let dica = `Roteiro ${d.roteiro[0]}/${d.roteiro[1]} · Treino ${d.treino[0]}/${d.treino[1]} · QConcursos ${d.qc[0]}/${d.qc[1]} (acertos/feitas)`;
      if ($('dash-questoes')) { $('dash-questoes').innerText = v.questoes.feitas; $('dash-questoes').title = dica; }
      if ($('dash-acertos')) { $('dash-acertos').innerText = v.questoes.pct + '%'; $('dash-acertos').title = dica; }
      if ($('dash-aulas')) $('dash-aulas').innerText = `${v.aulas.concluidas} / ${v.aulas.total}`;
  }).catch(e => console.warn("visão geral:", e));
  // v2.25: Predição = a mesma nota prevista da aba Motivação (prova de 100 itens, cortes do Cebraspe).
  // Antes: fórmula dos simulados "/140" com Específicos ×3, que não é a sua prova.
  programa.notaPrevista().then(n => {
      if ($('pred-nota-txt')) $('pred-nota-txt').innerText = String(n.nota).replace('.', ',');
      if ($('pred-maxima')) $('pred-maxima').innerText = `pts/${n.maxima}`;
      let el = $('pred-evolucao');
      if (el) {
          el.innerText = n.eliminado_por.length ? `⚠ ${n.eliminado_por[0]}` : `P1 ${n.p1} · P2 ${n.p2}`;
          el.className = `text-sm font-black ${n.eliminado_por.length ? 'text-red-200' : 'text-green-200'}`;
          el.title = `P1 ${n.p1} · P2 ${n.p2} · meta ${n.meta} · confiança ${n.confianca}%`;
      }
  }).catch(e => console.warn("nota prevista:", e));
}

function toggleRadarSliders() { 
    if(radarConfig.mode === 'manual') $('radar-sliders').classList.remove('hidden'); 
    else $('radar-sliders').classList.add('hidden'); 
}

function gerarRadarBase() {
    let eP = 0, eM = 0, eE = 0, em = {}, rm = {};

    // 1. Contagem de ERROS MAPEADOS (Numerador)
    if (db.erros) {
        db.erros.forEach(e => {
            let m = (e[2] || "").toLowerCase();
            let mc = m.includes("port") ? "Português" : m.includes("mat") ? "Matemática" : "Específicos";
            if (mc === "Português") eP++; else if (mc === "Matemática") eM++; else eE++; 
            em[mc] = (em[mc] || 0) + 1;
        });
    }

    // 2. Contagem de QUESTÕES RESOLVIDAS (Denominador) -> Puxa do Roteiro
    if (db.roteiro) {
        db.roteiro.forEach(r => {
            let mc = (r.materia || "").toLowerCase().includes("port") ? "Português" : (r.materia || "").toLowerCase().includes("mat") ? "Matemática" : "Específicos"; 
            rm[mc] = (rm[mc] || 0) + (r.questoes || 0);
        });
    }

    // 3. ⚡ QUESTÕES RESOLVIDAS -> Puxa dos Simulados (Corrige o Bug do 100%)
    if (db.simulados) {
        db.simulados.forEach(s => {
            rm["Português"] = (rm["Português"] || 0) + (Number(s[2]) || 0); // Q_Port
            rm["Matemática"] = (rm["Matemática"] || 0) + (Number(s[4]) || 0); // Q_Mat
            rm["Específicos"] = (rm["Específicos"] || 0) + (Number(s[6]) || 0); // Q_Espec
        });
    }

    // Monta o texto de justificativa da IA
    let cM = {}; 
    if (db.erros) {
        db.erros.forEach(e => {
            let c = e[6] || e[5]; 
            if (c) cM[c] = (cM[c] || 0) + 1;
        });
    }

    if ($('risco-textual-container')) {
        $('risco-textual-container').innerHTML = (db.erros && db.erros.length > 0) 
            ? `<div class="text-sm text-slate-700 dark:text-slate-300 font-semibold mb-2">Gargalo tático: <span class="text-red-500 font-black">${eE > eP && eE > eM ? "Específicos" : eM > eP ? "Matemática" : "Português"}</span></div><div class="text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800">Causa primária: <strong>${Object.keys(cM).sort((a,b) => cM[b] - cM[a])[0] || 'Indefinida'}</strong>.</div>` 
            : `<div class="text-xs text-slate-500">Sem erros.</div>`;
    }

    // 4. Cálculo Matemático Blindado
    let cR = m => {
        let numErros = em[m] || 0;
        let numQuestoes = rm[m] || 1; // Protege contra divisão por zero
        // Multiplica o risco por 1.5 para atuar como alerta precoce
        return Math.min(Math.round(((numErros / numQuestoes) * 100) * 1.5), 100);
    };

    // v2.25: com o ranking carregado, risco = 100 − acerto ponderado do grupo (todas as fontes).
    // A conta antiga (erros ÷ questões do roteiro × 1,5) dava 100% porque o roteiro quase só guarda os erros.
    let tpm = taxaPorMateria();
    if (tpm) {
        let g = {};
        tpm.forEach(x => { if (x.taxa === null) return; let k = x.materia.toLowerCase().includes("port") ? "Português" : x.materia.toLowerCase().includes("mat") ? "Matemática" : "Específicos"; (g[k] = g[k] || []).push(x.taxa); });
        cR = m => g[m] ? Math.round(100 * (1 - g[m].reduce((a, b) => a + b, 0) / g[m].length)) : 100;
        if ($('risco-textual-container')) {
            let pior = ['Português', 'Matemática', 'Específicos'].sort((a, b) => cR(b) - cR(a))[0];
            $('risco-textual-container').innerHTML = `<div onclick="abrirRaioX('${pior}')" class="cursor-pointer text-sm text-slate-700 dark:text-slate-300 font-semibold mb-2" title="Ver o raio-X dos erros">Gargalo: <span class="text-red-500 font-black">${pior}</span> (${cR(pior)}% de risco)</div><div class="text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800">Causa mais comum dos erros: <strong>${escHtml(Object.keys(cM).sort((a,b) => cM[b] - cM[a])[0] || 'Indefinida')}</strong>. Clique no gráfico para o raio-X.</div>`;
        }
    }
    let valP = radarConfig.mode === 'ia' ? cR('Português') : radarConfig.port;
    let valM = radarConfig.mode === 'ia' ? cR('Matemática') : radarConfig.mat;
    let valE = radarConfig.mode === 'ia' ? cR('Específicos') : radarConfig.esp;

    if (!$('chartRadar')) return; 
    if (chartRadar) chartRadar.destroy();

    let iD = document.documentElement.classList.contains('dark');

    chartRadar = new Chart($('chartRadar'), { 
        type: 'radar', 
        data: { 
            labels: ['Português', 'Matemática', 'Específicos'], 
            datasets: [{ 
                data: [valP, valM, valE], 
                backgroundColor: 'rgba(239,68,68,0.2)', 
                borderColor: '#ef4444', 
                pointBackgroundColor: '#facc15', 
                pointRadius: 6, 
                borderWidth: 3 
            }] 
        }, 
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            plugins: { legend: { display: false } }, 
            scales: { 
                r: { 
                    angleLines: { color: iD ? '#334155' : '#e2e8f0' }, 
                    grid: { color: iD ? '#334155' : '#e2e8f0' }, 
                    pointLabels: { color: iD ? '#94a3b8' : '#475569', font: { size: 12, weight: 'bold' } }, 
                    ticks: { display: false, min: 0, max: 100 } 
                } 
            }, 
            onClick: (e, a) => { if (a.length) abrirRaioX(chartRadar.data.labels[a[0].index]); }, 
            onHover: (e, a) => e.chart.canvas.style.cursor = a.length ? 'pointer' : 'default' 
        } 
    });

    // Configuração Educacional
    let configPanel = $('radar-config-panel');
    let expl = $('radar-explicacao');
    if (configPanel && expl) {
        if (!configPanel.classList.contains('hidden') && radarConfig.mode === 'ia') {
            expl.classList.remove('hidden');
            let txt = "Risco = 100% − seu acerto no grupo (Treino, roteiro, QConcursos e flashcards, pesado pelo quanto cada assunto cai).<br><br>";
            txt += "Ex.: acerta 62% em Matemática → risco 38%. Quanto mais perto de 100%, mais pontos você está deixando na prova.";
            $('radar-explicacao-txt').innerHTML = txt;
        } else {
            expl.classList.add('hidden');
        }
    }
}

// v2.28: a janela antiga da Predição ("/140") saiu; o bloco abre a aba Motivação.

// v2.13: "Pouco tempo hoje?" usa o plano inteligente (antes só dividia os minutos 25/50/25, sem matéria nem aula)
async function gerarPlanoAdaptativo() {
    const m = parseInt($('input-minutos-adp').value) || 45;
    try { await programa.tempoHoje(m); } catch (e) { return mostrarToast('Não consegui refazer o dia: ' + e.message); }
    $('modal-adaptativo').classList.add('hidden');
    mostrarToast(`Dia refeito para ${m} min. Este é o seu plano de hoje.`);
    Diagnostico.atualizar();
    PlanoInteligente.abrirHoje();
}

/* =====================================================================
   INÍCIO FASE 1: CENTRO DE COMANDO IA & BARRA GLOBAL (NOVA ARQUITETURA)
   ===================================================================== */

function gerarMissaoHoje() {
    try {
        if (!db.roteiro || db.roteiro.length === 0) return;

        // 1. Filtra apenas aulas não concluídas
        let pendentes = db.roteiro.filter(r => r.status !== "CONCLUÍDO");

        if (pendentes.length === 0) {
            if($('missao-hoje-materia')) $('missao-hoje-materia').innerText = "Edital Concluído!";
            if($('missao-hoje-aula')) $('missao-hoje-aula').innerText = "Você fechou o edital Petrobras.";
            if($('missao-hoje-justificativa')) $('missao-hoje-justificativa').innerText = "Todas as missões foram cumpridas. Faça apenas revisões.";
            if($('missao-hoje-tipo')) $('missao-hoje-tipo').innerText = "VITÓRIA";
            if($('missao-hoje-tipo')) $('missao-hoje-tipo').className = "bg-green-500/20 border border-green-500/30 text-green-300 text-[10px] font-black uppercase px-3 py-1 rounded-full";
            return;
        }

        // 2. Missão = 1º do ranking de prioridades (o mesmo da tela Prioridades). v1.6
        if (rankingDash && rankingDash.length) {
            let t = rankingPronto()[0], aula = aulaDoTopico(t), [tipo] = tipoDoTopico(t);
            if($('missao-hoje-materia')) $('missao-hoje-materia').innerText = `${t.materia} · ${t.assunto}`;
            if($('missao-hoje-aula')) $('missao-hoje-aula').innerText = aula ? `Próxima aula: ${aula.aula}` : (t.estudado ? "Resumo, flashcards e questões do tópico" : "Comece pelo resumo do tópico");
            if($('missao-hoje-tipo')) {
                $('missao-hoje-tipo').innerText = tipo.toUpperCase();
                $('missao-hoje-tipo').className = "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase px-3 py-1 rounded-full";
            }
            let pdf = aula && aula.pagAtual > 0 ? ` Você parou na pág ${aula.pagAtual}.` : "";
            if($('missao-hoje-justificativa')) $('missao-hoje-justificativa').innerText = `${t.posicao}º no ranking (o 1º com a base pronta): ${t.motivos.join("; ")}.` + pdf;
            let tempoEst = t.estudado ? 50 : 90;
            if($('missao-hoje-tempo')) $('missao-hoje-tempo').innerText = `${tempoEst} min`;
            if($('missao-hoje-xp')) $('missao-hoje-xp').innerText = `+${tempoEst * 10} XP`;
            if($('crono-materia') && !cronoOn && cronoSeg === 0) $('crono-materia').value = t.materia;
            return;
        }

        // (sem ranking ainda: conta antiga, por aula)
        let missaoCritica = pendentes.map(x => {
            let scoreIA = 0;
            // Exatas (peso maior para Petrobras) vs outras
            let isExatas = (x.materia || "").toLowerCase().match(/física|química|mecânica|controle|eletricid|sms|termo|fluidos/);
            let w = isExatas ? 3 : ((x.materia || "").toLowerCase().includes("português") ? 1.5 : 1.2);

            // Puxa a função calcIncid() que já existe no seu código
            let inc = calcIncid(x); 
            scoreIA += (inc * w * 10);

            // Bônus: Se já começou a ler o PDF mas não terminou, prioridade máxima para finalizar
            if (x.pagAtual > 0 && x.pagAtual < x.totalPag) scoreIA += 50; 

            return { ...x, scoreIA: scoreIA, isExatas: isExatas };
        }).sort((a, b) => b.scoreIA - a.scoreIA)[0]; // Pega a top 1

        if (!missaoCritica) return;

        // 3. Atualiza UI com manipulação segura (Safe Mode)
        if($('missao-hoje-materia')) $('missao-hoje-materia').innerText = missaoCritica.materia;
        if($('missao-hoje-aula')) $('missao-hoje-aula').innerText = missaoCritica.aula;

        if($('missao-hoje-tipo')) {
            $('missao-hoje-tipo').innerText = missaoCritica.isExatas ? "EXATAS / PESO ALTO" : "LEITURA TÁTICA";
            $('missao-hoje-tipo').className = missaoCritica.isExatas ? "bg-red-500/20 border border-red-500/30 text-red-300 text-[10px] font-black uppercase px-3 py-1 rounded-full" : "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase px-3 py-1 rounded-full";
        }

        let progressoPDF = missaoCritica.pagAtual > 0 ? ` Você parou na pág ${missaoCritica.pagAtual}.` : "";
        if($('missao-hoje-justificativa')) $('missao-hoje-justificativa').innerText = `Incidência ${calcIncid(missaoCritica)}/5. Matéria prioritária.` + progressoPDF;

        // 4. Determina Tempo e XP baseado na dificuldade
        let tempoEst = missaoCritica.isExatas ? 90 : 50; 
        let xpEst = Math.floor((tempoEst * 10) * (missaoCritica.isExatas ? 1.5 : 1.2)); 

        if($('missao-hoje-tempo')) $('missao-hoje-tempo').innerText = `${tempoEst} min`;
        if($('missao-hoje-xp')) $('missao-hoje-xp').innerText = `+${xpEst} XP`;

        // 5. Automação QoL (Quality of Life): Seleciona a matéria no dropdown do Boss Fight automaticamente
        if($('crono-materia')) $('crono-materia').value = missaoCritica.materia;

    } catch (e) {
        logError("Erro na IA Centro de Comando", e.message);
    }
}

function atualizarBarraGlobalEdital() {
    try {
        if (!db.roteiro || db.roteiro.length === 0) return;

        // 1. Soma total de páginas lidas vs total de páginas do edital
        let paginasLidas = 0;
        let paginasTotais = 0;
        let concluidos = db.roteiro.filter(r => r.status.includes("CONCLU")).length;
        let totalAulas = db.roteiro.length;

        db.roteiro.forEach(r => {
            let pag = Number(r.pagAtual) || 0;
            let tot = Number(r.totalPag) || 0;
            paginasLidas += pag;
            paginasTotais += Math.max(pag, tot); // Garante o maior valor se o total estiver preenchido
        });

        let pct = paginasTotais > 0 ? Math.round((paginasLidas / paginasTotais) * 100) : Math.round((concluidos / totalAulas) * 100);

        if($('global-edital-pct')) $('global-edital-pct').innerText = `${pct}%`;
        if($('global-edital-fracao')) $('global-edital-fracao').innerText = `${paginasLidas} / ${paginasTotais} págs`;
        if($('global-edital-barra')) $('global-edital-barra').style.width = `${pct}%`;

        // 2. Calcula dias estudados únicos
        let dS = new Set(); 
        if (db.tempo) db.tempo.forEach(t => { dS.add(getDtBr(t[0])); });
        let diasEstudados = dS.size || 1;

        // 3. Velocidade em Páginas por Dia
        let velPaginas = paginasLidas / diasEstudados;

        if($('global-edital-vel')) $('global-edital-vel').innerText = velPaginas > 0 ? `${velPaginas.toFixed(1)} págs/dia` : "0.0 págs/dia";

        // 4. Projeção Real por Páginas Restantes
        let paginasRestantes = paginasTotais - paginasLidas;
        if($('global-edital-projecao')) {
            if (paginasRestantes <= 0 && paginasTotais > 0) {
                $('global-edital-projecao').innerText = "EDITAL LIDO!";
                $('global-edital-projecao').className = "text-sm font-black text-green-400";
            } else if (velPaginas > 0) {
                let diasRestantes = Math.ceil(paginasRestantes / velPaginas);
                let dataFim = new Date();
                dataFim.setDate(dataFim.getDate() + diasRestantes);
                $('global-edital-projecao').innerText = dataFim.toLocaleDateString('pt-BR');
            } else {
                $('global-edital-projecao').innerText = "--/--/----";
            }
        }
    } catch (e) {
        logError("Erro Barra Global Edital", e.message);
    }
}

// IA Central (v2.4): mostra o DIAGNÓSTICO do programa (o mesmo que define meta, pomodoro e protocolo).
// Antes: sem check-in mostrava "100% Foco Máximo", e o risco usava todas as sessões da vida.
async function abrirIACentral() {
    try {
        const d = await Diagnostico.atualizar() || Diagnostico.atual;
        if (!d) return avisarFalhaGravacao("o diagnóstico do dia não abriu");
        const bateria = d.checkin ? Math.round(d.checkin.pct_energia) : null;
        if($('ia-energia-txt')) $('ia-energia-txt').innerText = bateria === null ? "—" : bateria + "%";
        if($('ia-energia-ring')) {
            $('ia-energia-ring').style.strokeDashoffset = 226 - (226 * ((bateria || 0) / 100));
            $('ia-energia-ring').className = `${bateria === null ? 'text-slate-600' : bateria > 70 ? 'text-green-500' : bateria >= 40 ? 'text-yellow-500' : 'text-red-500'} transition-all duration-1000`;
        }
        if($('ia-estado-txt')) $('ia-estado-txt').innerText = bateria === null ? "Sem check-in hoje" : `Protocolo ${d.protocolo}`;
        if($('ia-estado-desc')) $('ia-estado-desc').innerText = bateria === null
            ? "Faça o check-in (botão Bateria no topo) para a meta e o pomodoro se ajustarem a você."
            : `Meta de hoje: ${d.meta_min} min · pomodoro ${d.foco_min}/${d.pausa_min} min.`;

        const r = d.risco_fuga;
        if($('ia-risco-pct')) {
            $('ia-risco-pct').innerText = r === null ? "—" : (r > 30 ? "ALTO" : (r > 15 ? "MÉDIO" : "BAIXO"));
            $('ia-risco-pct').className = `text-4xl font-black ${r === null ? 'text-slate-500' : r > 30 ? 'text-red-500' : (r > 15 ? 'text-yellow-500' : 'text-green-500')}`;
            $('ia-risco-pct').title = r === null ? "Nenhuma sessão nos últimos 14 dias" : `${r}% das ${d.sessoes_14d} sessões dos últimos 14 dias tiveram fuga de foco`;
        }
        if($('ia-veredito-txt')) $('ia-veredito-txt').innerText = d.conselho + "\n\nPor quê: " + d.motivos.join(" ");

        $('modal-ia-central').classList.remove('hidden');
        atualizarAnaliseIA(true);
    } catch(e) { logError("Erro IA Central", e.message); }
}

// ---------------------------------------------------------------------------
// Análise da IA (v2.7): alertas explicáveis do programa (app/servicos/ia.py), cada um com o porquê e um botão.
// ---------------------------------------------------------------------------
let alertasIA = [];
async function atualizarAnaliseIA(desenhar) {
    let r;
    try { r = await programa.analiseIA(); } catch (e) { console.warn("análise IA:", e); return; }
    alertasIA = r.alertas;
    const altos = r.alertas.filter(a => a.nivel === "alto").length, badge = $('ia-badge');
    if (badge) { badge.textContent = altos; badge.classList.toggle('hidden', !altos); }
    if ($('btn-header-ia')) $('btn-header-ia').title = r.alertas[0] ? `IA: ${r.alertas[0].titulo}` : "IA: nenhum alerta";
    if (!desenhar || !$('ia-analise')) return;
    const cor = { alto: "border-red-500/40 bg-red-500/10", medio: "border-yellow-500/40 bg-yellow-500/5", info: "border-blue-500/30 bg-blue-500/5" };
    const ico = { alto: "fa-circle-exclamation text-red-400", medio: "fa-triangle-exclamation text-yellow-400", info: "fa-circle-info text-blue-400" };
    $('ia-analise').innerHTML = r.alertas.length ? r.alertas.map((a, i) => `
        <div class="p-4 rounded-2xl border ${cor[a.nivel]}">
          <div class="flex items-start gap-3">
            <i class="fa-solid ${ico[a.nivel]} mt-1"></i>
            <div class="flex-1 min-w-0">
              <div class="font-black text-white">${escHtml(a.titulo)}</div>
              <div class="text-sm text-slate-300 mt-1">${escHtml(a.texto)}</div>
              <div class="text-[11px] text-slate-500 mt-1"><b>Por quê:</b> ${escHtml(a.porque)}</div>
            </div>
            ${a.acao ? `<button onclick="executarAcaoIA(${i})" class="flex-shrink-0 px-3 py-2 rounded-xl bg-slate-800 hover:bg-yellow-500 hover:text-slate-950 text-white text-xs font-black transition">${escHtml(a.acao.rotulo)} →</button>` : ""}
          </div>
        </div>`).join("") + (r.total > r.alertas.length ? `<p class="text-[11px] text-slate-500">+${r.total - r.alertas.length} alerta(s) de menor peso. Resolva estes primeiro.</p>` : "")
      : `<p class="text-sm text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i> Nenhum alerta: ritmo, revisões, erros e treino estão em dia. Siga o plano.</p>`;
}

window.executarAcaoIA = function (i) {
    const a = alertasIA[i] && alertasIA[i].acao;
    if (!a) return;
    $('modal-ia-central').classList.add('hidden');
    const f = a.ferramenta || {};
    if (f.tipo === "checkin") return abrirCheckinEnergia(true);
    if (f.tipo === "treino" && window.Modulos && Modulos.abrirFerramenta) return Modulos.abrirFerramenta("treino", { materia: f.materia, assunto: f.assunto });
    if (a.aba) mudarAba(a.aba);
};

/* =====================================================================
   INÍCIO FASE 3: LÓGICA DA TIMELINE DO DIA E DASHBOARD MOTIVACIONAL
   ===================================================================== */

function renderTimelineDia() {
    try {
        let container = $('timeline-hoje-container');
        if (!container) return;

        let hojeStr = getDtBr(new Date()); // Formato DD/MM/YYYY padrão do seu App
        let eventosHoje = [];

        // 1. Busca sessões do dia na aba Tempo_Estudo
        if (db.tempo) {
            db.tempo.forEach(t => {
                let dataTempo = String(t[0]).split(' ')[0]; 
                if (dataTempo === hojeStr) {
                    eventosHoje.push({
                        tipo: 'estudo',
                        titulo: t[1], // Nome da matéria
                        desc: `Foco: ${t[3]} (Bateria: ${t[4]}%)`,
                        hora: String(t[0]).split(' ')[1] || '00:00'
                    });
                }
            });
        }

        // 2. Busca simulados feitos hoje
        if (db.simulados) {
            db.simulados.forEach(s => {
                let dataSimulado = String(s[1]);
                // Conversão de segurança para bater com DD/MM/YYYY
                let parts = dataSimulado.includes('-') ? dataSimulado.split('-') : dataSimulado.split('/');
                let dsStr = parts.length === 3 ? (parts[0].length === 4 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dataSimulado) : dataSimulado;

                if (dsStr === hojeStr || dataSimulado === hojeStr) {
                     eventosHoje.push({
                        tipo: 'simulado',
                        titulo: `Simulado: ${s[0]}`,
                        desc: `XP Reivindicado`,
                        hora: '23:59' // Joga simulado pro final da timeline caso não tenha hora
                    });
                }
            });
        }

        // Ordena os eventos pela hora que aconteceram
        eventosHoje.sort((a, b) => a.hora.localeCompare(b.hora));

        // Renderização da interface
        if (eventosHoje.length === 0) {
            container.innerHTML = `
            <div class="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-slate-700"></div>
            <div class="pl-6 text-sm text-slate-500 italic">Nenhuma atividade registrada hoje ainda. A IA te aguarda!</div>`;
            return;
        }

        container.innerHTML = eventosHoje.map(ev => {
            let icone = ev.tipo === 'estudo' ? 'fa-bolt' : 'fa-file-signature';
            let corBg = ev.tipo === 'estudo' ? 'bg-blue-500' : 'bg-purple-500';
            let corBd = ev.tipo === 'estudo' ? 'border-blue-500' : 'border-purple-500';
            let corTx = ev.tipo === 'estudo' ? 'text-blue-400' : 'text-purple-400';

            return `
            <div class="relative group">
                <div class="absolute -left-[17px] top-1 w-8 h-8 rounded-full ${corBg} bg-opacity-20 border ${corBd} flex items-center justify-center text-[10px] ${corTx} shadow-md transition-transform group-hover:scale-110">
                    <i class="fa-solid ${icone}"></i>
                </div>
                <div class="pl-8">
                    <div class="text-[10px] font-bold text-slate-500 mb-0.5">${ev.hora}</div>
                    <div class="text-sm font-black text-white leading-tight">${ev.titulo}</div>
                    <div class="text-xs text-slate-400 mt-0.5">${ev.desc}</div>
                </div>
            </div>
            `;
        }).join('');

    } catch(e) { logError("Erro Timeline", e.message); }
}

function renderDashboardMotivacional() {
    try {
        // 1. Total de horas estudadas na vida
        let totalSegundos = 0;
        if (db.tempo) db.tempo.forEach(t => { totalSegundos += Number(t[2]) || 0; });
        let horasTotais = Math.floor(totalSegundos / 3600);
        if ($('mot-horas-total')) $('mot-horas-total').innerText = `${horasTotais}h`;

        // 2. Ofensiva Atual (Streak do Gamification)
        let streakAtual = Number(db.gamificacao?.streak || 0);
        if ($('mot-streak-max')) $('mot-streak-max').innerText = `${streakAtual}d`;

        // 3. IA descobrindo Melhor e Pior Matéria baseada nos seus ACERTOS e NOTA de entendimento
        let matStats = {};
        if (db.roteiro) {
            db.roteiro.forEach(r => {
                if (!matStats[r.materia]) matStats[r.materia] = { q: 0, a: 0, ent: 0, t: 0 };
                matStats[r.materia].q += r.questoes;
                matStats[r.materia].a += r.acertos;
                matStats[r.materia].ent += (r.entendimento || 1);
                matStats[r.materia].t += 1;
            });
        }

        let arrayMats = Object.entries(matStats).map(([matName, stats]) => {
            let pct = stats.q > 0 ? (stats.a / stats.q) * 100 : 0;
            let avgEnt = stats.t > 0 ? (stats.ent / stats.t) : 1;
            // IA cruza sua taxa de acerto com a nota que você deu para a matéria (peso)
            let score = (pct * 0.7) + (avgEnt * 20 * 0.3); 
            return { mat: matName, score: score, q: stats.q };
        }).filter(x => x.q > 5); // A IA só julga se tiver mais de 5 questões feitas

        arrayMats.sort((a, b) => b.score - a.score); // Maior score primeiro
        let tpm = taxaPorMateria();   // v2.25: acerto real de todas as fontes
        if (tpm) arrayMats = tpm.filter(x => x.comDados >= 2).map(x => ({ mat: x.materia, score: 100 * x.taxa, q: x.comDados })).sort((a, b) => b.score - a.score);

        if ($('mot-melhor-mat') && $('mot-pior-mat')) {
            if (arrayMats.length > 0) {
                let ult = arrayMats[arrayMats.length - 1];
                $('mot-melhor-mat').innerText = `${arrayMats[0].mat} ${Math.round(arrayMats[0].score)}%`;
                $('mot-pior-mat').innerText = `${ult.mat} ${Math.round(ult.score)}%`;
                $('mot-melhor-mat').dataset.materia = arrayMats[0].mat; $('mot-pior-mat').dataset.materia = ult.mat;
            } else {
                $('mot-melhor-mat').innerText = "Faltam Dados";
                $('mot-pior-mat').innerText = "Faltam Dados";
            }
        }

        // 4. Mentoria Analítica Automática
        if ($('mot-mensagem-ia')) {
            let msg = "";
            if (horasTotais < 10) {
                msg = "O motor está aquecendo! O começo exige disciplina mecânica. Cumpra a meta diária e não olhe para os lados.";
            } else if (streakAtual >= 7) {
                msg = `Excepcional! Ofensiva de ${streakAtual} dias. A sua consistência atual é matematicamente compatível com as notas de corte da Petrobras. Mantenha!`;
            } else if (arrayMats.length > 0 && arrayMats[arrayMats.length - 1].score < 60) {
                msg = `Atenção Tática: Sua retenção em [${arrayMats[arrayMats.length - 1].mat}] está gerando um buraco no seu escudo. A IA sugere intercalar videoaulas e mais questões.`;
            } else {
                msg = arrayMats.length ? `Seu ponto mais fraco agora é ${arrayMats[arrayMats.length - 1].mat}. Clique aqui para ver a análise completa da IA.` : "Faça questões no Treino para a IA saber onde você está forte e fraco.";
            }
            $('mot-mensagem-ia').innerText = msg;
        }

    } catch(e) { logError("Erro Dashboard Motivacional", e.message); }
}

// Função para engatilhar a Boss Fight direto da Árvore de Habilidades
function atacarDireto(materia, aula) {
    if($('crono-materia')) $('crono-materia').value = materia;
    mudarAba('aba-cronometro');
    mostrarToast(`Alvo fixado: ${aula}. Prepare-se para o combate.`);
    pulsarElemento('crono-materia', 'text-glow-yellow');
}

// Altera a função que abre o painel do radar para incluir a explicação
const openRadarBtn = document.querySelector('button[title="Configurar Radar"]');

if(openRadarBtn) {
    openRadarBtn.onclick = function() {
        document.getElementById('radar-config-panel').classList.toggle('hidden');
        gerarRadar(); // Força atualização para checar se deve mostrar a explicação
    };
}

    window.abrirAnalyticsLeitura = function() {
    let modal = document.getElementById('modal-analytics-leitura');
    if (!modal) return alert("Erro: Estrutura HTML do modal de leitura não encontrada.");

    // 1. PRIMEIRO PASSO: Abre o modal imediatamente na tela
    modal.classList.remove('hidden');

    // 2. SEGUNDO PASSO: Processa os dados com travas de segurança
    try {
        let lidasTotais = 0;
        let metaTotais = 0;
        let materiasLidas = {};

        let roteiroDados = (typeof db !== 'undefined' && db.roteiro) ? db.roteiro : [];

        roteiroDados.forEach(r => {
            let pag = Number(r.pagAtual) || 0;
            let tot = Number(r.totalPag) || 0;

            if (tot > 0 || pag > 0) {
                lidasTotais += pag;
                metaTotais += Math.max(pag, tot); 

                let mat = r.materia || "Diversos";
                materiasLidas[mat] = (materiasLidas[mat] || 0) + pag;
            }
        });

        let media = metaTotais > 0 ? Math.round((lidasTotais / metaTotais) * 100) : 0;

        // Atualiza os contadores numéricos
        if($('dl-lido')) $('dl-lido').innerText = lidasTotais;
        if($('dl-total')) $('dl-total').innerText = metaTotais;
        if($('dl-media')) {
            $('dl-media').innerText = media + "%";
            $('dl-media').className = `text-4xl font-black font-mono my-1 ${media >= 80 ? 'text-emerald-400' : (media >= 40 ? 'text-blue-400' : 'text-red-400')}`;
        }
        if($('dl-barra')) {
            $('dl-barra').style.width = media + "%";
            $('dl-barra').className = `h-2 rounded-full transition-all duration-1000 ${media >= 80 ? 'bg-emerald-400' : (media >= 40 ? 'bg-blue-400' : 'bg-red-400')}`;
        }

        // Renderiza o Gráfico de Barras por Matéria
        if(window.chartDiarioInst) window.chartDiarioInst.destroy();
        let ctx = $('chart-diario-leitura');

        if (ctx && typeof Chart !== 'undefined' && Object.keys(materiasLidas).length > 0) {
            let dadosOrdenados = Object.entries(materiasLidas).sort((a,b) => b[1] - a[1]);

            window.chartDiarioInst = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: dadosOrdenados.map(d => d[0]),
                    datasets: [{
                        label: 'Páginas Lidas',
                        data: dadosOrdenados.map(d => d[1]),
                        backgroundColor: 'rgba(59, 130, 246, 0.8)',
                        borderColor: '#3b82f6',
                        borderWidth: 1,
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
                        x: { ticks: { color: '#94a3b8', font: {size: 10} }, grid: { display: false } }
                    }
                }
            });
        }
    } catch (e) {
        console.warn("Aviso ao carregar gráficos de leitura:", e.message);
    }
};

// =====================================================================
// 🗺️ INTELIGÊNCIA DO EDITAL (PROJEÇÕES SEPARADAS E SIMULADOR)
// =====================================================================

window.chartEditalComp = null;

window.chartEditalStatus = null;

window.globalPagsPendentes = 0;

window.renderEditalAnalytics = function() {
    if (!db.roteiro || db.roteiro.length === 0) return;

    let matStats = {};
    let globalLido = 0;
    let globalTotal = 0;

    // 1. Calcula o consumo de páginas agrupado por matéria
    db.roteiro.forEach(r => {
        let m = r.materia || "Diversos";
        if (!matStats[m]) matStats[m] = { lido: 0, total: 0, diasStudados: new Set() };

        let pag = Number(r.pagAtual) || 0;
        let tot = Number(r.totalPag) || 0;
        let maxTot = Math.max(pag, tot); // Proteção contra pagAtual > totalPag

        matStats[m].lido += pag;
        matStats[m].total += maxTot;
        globalLido += pag;
        globalTotal += maxTot;
    });

    // 2. Analisa o histórico de TEMPO para descobrir os dias exatos focados em CADA matéria
    if (db.tempo) {
        db.tempo.forEach(t => {
            let dateStr = String(t[0]).split(' ')[0];
            let mTempo = t[1] || "Geral";

            // Relaciona a matéria do Tempo com as do Roteiro
            Object.keys(matStats).forEach(matKey => {
                if (matKey.toLowerCase().includes(mTempo.toLowerCase()) || mTempo.toLowerCase().includes(matKey.toLowerCase())) {
                    matStats[matKey].diasStudados.add(dateStr);
                }
            });
        });
    }

    // 3. Prepara a Renderização Visual (Cards e Variáveis)
    let cardsHtml = '';
    let chartLabels = [];
    let chartDataPeso = [];

    let hoje = new Date();
    hoje.setHours(0,0,0,0);

    // Ordena do mais pesado (mais páginas) para o menor
    Object.entries(matStats).sort((a,b) => b[1].total - a[1].total).forEach(([m, s]) => {
        chartLabels.push(m);
        chartDataPeso.push(s.total);

        let pct = s.total > 0 ? Math.round((s.lido / s.total) * 100) : 0;

        // Ritmo é as páginas lidas divididas APENAS pelos dias que vc encostou naquela matéria
        let diasUteis = s.diasStudados.size || 1; 
        let vel = s.lido / diasUteis;
        let rest = s.total - s.lido;

        let projecaoText = "--/--/----";
        let colorDate = "text-white";

        if (rest <= 0 && s.total > 0) {
            projecaoText = "CONCLUÍDO";
            colorDate = "text-emerald-400";
        } else if (vel > 0) {
            let diasParaTerminar = Math.ceil(rest / vel);
            let dataFim = new Date(hoje);
            dataFim.setDate(dataFim.getDate() + diasParaTerminar);
            projecaoText = dataFim.toLocaleDateString('pt-BR');
        }

        cardsHtml += `
        <div class="bg-slate-950 border border-slate-800 p-4 rounded-xl relative overflow-hidden group hover:border-blue-500/50 transition shadow-inner">
            <div class="flex justify-between items-center mb-2">
                <h4 class="font-black text-white text-sm truncate pr-2">${m}</h4>
                <span class="text-xs font-black ${pct >= 100 ? 'text-emerald-400' : 'text-blue-400'}">${pct}%</span>
            </div>
            <div class="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden mb-3">
                <div class="bg-gradient-to-r from-blue-600 to-blue-400 h-full" style="width: ${pct}%"></div>
            </div>
            <div class="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                <div>
                    <span class="block uppercase font-bold text-slate-500">Páginas</span>
                    <span class="font-mono text-slate-300">${s.lido} / ${s.total}</span>
                </div>
                <div>
                    <span class="block uppercase font-bold text-slate-500">Ritmo da Matéria</span>
                    <span class="font-mono text-slate-300">${vel.toFixed(1)} págs/dia</span>
                </div>
                <div class="col-span-2 mt-1 pt-2 border-t border-slate-800 flex justify-between items-center">
                    <span class="uppercase font-bold text-slate-500">Término Previsto:</span>
                    <span class="font-black text-sm ${colorDate}">${projecaoText}</span>
                </div>
            </div>
        </div>`;
    });

    document.getElementById('detalhes-edital-cards').innerHTML = cardsHtml;

    // 4. Desenhar Gráficos Analíticos
    if (chartEditalComp) chartEditalComp.destroy();
    chartEditalComp = new Chart(document.getElementById('chartEditalComposicao'), {
        type: 'doughnut',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartDataPeso,
                backgroundColor: ['#3b82f6', '#8b5cf6', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#ec4899', '#64748b'],
                borderWidth: 0,
                hoverOffset: 5
            }]
        },
        options: { 
            responsive: true, maintainAspectRatio: false, 
            plugins: { legend: { position: 'right', labels: {color: '#94a3b8', font: {size: 10}} } },
            cutout: '60%' 
        }
    });

    if (chartEditalStatus) chartEditalStatus.destroy();
    chartEditalStatus = new Chart(document.getElementById('chartEditalStatus'), {
        type: 'pie',
        data: {
            labels: ['Páginas Lidas', 'Faltam Ler'],
            datasets: [{
                data: [globalLido, Math.max(0, globalTotal - globalLido)],
                backgroundColor: ['#10b981', '#1e293b'],
                borderColor: ['#047857', '#334155'],
                borderWidth: 1
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: {color: '#94a3b8', font: {size: 11}} } } }
    });

    // 5. Preparar Simulador Automático
    window.globalPagsPendentes = Math.max(0, globalTotal - globalLido);
    document.getElementById('simulador-pags-pendentes').innerText = window.globalPagsPendentes;

    let inputDate = document.getElementById('simulador-data-alvo');
    let amanha = new Date(); 
    amanha.setDate(amanha.getDate() + 1);

    // Protege contra seleção de datas no passado
    inputDate.min = amanha.toISOString().split('T')[0];

    // Sugere uma data padrão baseada em +90 dias se o campo estiver vazio
    if(!inputDate.value) {
        let defaultDate = new Date(); 
        defaultDate.setDate(defaultDate.getDate() + 90);
        inputDate.value = defaultDate.toISOString().split('T')[0];
    }

    calcularSimuladorEdital();
};

window.calcularSimuladorEdital = function() {
    let dataAlvoStr = document.getElementById('simulador-data-alvo').value;
    if (!dataAlvoStr) return;

    // Conversão de Data blindada contra fuso-horário UTC -> Local
    let dataAlvo = new Date(dataAlvoStr);
    dataAlvo = new Date(dataAlvo.getTime() + Math.abs(dataAlvo.getTimezoneOffset() * 60000));

    let hoje = new Date();
    hoje.setHours(0,0,0,0);

    let diffTime = dataAlvo.getTime() - hoje.getTime();
    let diffDias = Math.ceil(diffTime / (1000 * 3600 * 24));

    let display = document.getElementById('simulador-resultado-meta');

    if (diffDias <= 0) {
        display.innerHTML = "<span class='text-red-500 text-sm'>Data inválida (passada ou hoje).</span>";
        return;
    }

    let paginasFaltando = window.globalPagsPendentes || 0;
    if (paginasFaltando <= 0) {
        display.innerHTML = "<span class='text-emerald-400 font-bold'>Edital Fechado!</span>";
        return;
    }

    // A Mágica do Simulador
    let ritmoNecessario = paginasFaltando / diffDias;

    let cor = ritmoNecessario > 60 ? 'text-red-400' : (ritmoNecessario > 30 ? 'text-yellow-400' : 'text-emerald-400');
    let aviso = ritmoNecessario > 60 ? '<i class="fa-solid fa-triangle-exclamation mr-1"></i> Risco Alto de Burnout' : (ritmoNecessario > 30 ? '<i class="fa-solid fa-fire mr-1"></i> Ritmo Desafiador' : '<i class="fa-solid fa-leaf mr-1"></i> Ritmo Sustentável');

    display.innerHTML = `
        <div class="text-4xl font-black font-mono ${cor}">${Math.ceil(ritmoNecessario)}</div>
        <div class="text-[10px] text-slate-400 font-bold uppercase mt-1">Págs / Dia necessárias</div>
        <div class="text-[9px] mt-2 ${cor}">${aviso}</div>
    `;
};

// =====================================================================
// BOTÃO DO MODAL EDITAL
// =====================================================================
window.abrirModalEditalDetalhado = function() {
    let modal = document.getElementById('modal-edital-detalhado');
    if (modal) {
        modal.classList.remove('hidden');
        if (typeof renderEditalAnalytics === 'function') {
            renderEditalAnalytics();
        }
    } else {
        alert("Erro: O modal do edital não foi encontrado no HTML.");
    }
};

window.fecharModalEdital = function() {
    let modal = document.getElementById('modal-edital-detalhado');
    if (modal) modal.classList.add('hidden');
};

// ========================================================
// SISTEMA DE RASTREIO DE APP ABERTO (FOCO LÍQUIDO DO DIA)
// ========================================================
window.chaveAppAberto = 'appOpenTime_' + new Date().toLocaleDateString('pt-BR');

window.tempoAppAbertoSegundos = parseInt(localStorage.getItem(window.chaveAppAberto)) || 0;

if (!window.appTrackerInt) {
    window.appTrackerInt = setInterval(() => {
        window.tempoAppAbertoSegundos++;
        if (window.tempoAppAbertoSegundos % 10 === 0) {
            localStorage.setItem(window.chaveAppAberto, window.tempoAppAbertoSegundos);

            // Atualiza a tela de Dashboard se ela estiver visível
            let abaDash = document.getElementById('aba-dashboard');
            if (abaDash && !abaDash.classList.contains('hidden')) {
                if (typeof atualizarAnalyticsDeFoco === 'function') atualizarAnalyticsDeFoco();
            }
        }
    }, 1000);
}

window.chartVazamentoInst = null;

function atualizarAnalyticsDeFoco() {
    // 1. Cálculo de Eficiência Real do Dia (O Fim dos 97% Travados)
    let focoHojeSegundos = hjGlobSeg + (typeof cronoSeg !== 'undefined' ? cronoSeg : 0);
    let appAbertoSegundos = window.tempoAppAbertoSegundos || focoHojeSegundos; 

    // Proteção matemática: o tempo focado nunca pode ser maior que o tempo de app aberto.
    if (appAbertoSegundos < focoHojeSegundos) {
        appAbertoSegundos = focoHojeSegundos;
        window.tempoAppAbertoSegundos = appAbertoSegundos;
    }

    let eficiencia = appAbertoSegundos > 0 ? Math.round((focoHojeSegundos / appAbertoSegundos) * 100) : 0;

    if (document.getElementById('dash-eficiencia-foco')) document.getElementById('dash-eficiencia-foco').innerText = `${eficiencia}%`;
    if (document.getElementById('dash-eficiencia-barra')) {
        document.getElementById('dash-eficiencia-barra').style.width = `${eficiencia}%`;
        document.getElementById('dash-eficiencia-barra').className = `h-full transition-all duration-1000 ${eficiencia >= 85 ? 'bg-emerald-500' : (eficiencia >= 70 ? 'bg-yellow-500' : 'bg-red-500')}`;
    }

    // 2. Analytics de Vazamento e Fugas (Rosca de Motivos)
    let evals = db.avaliacoes || [];
    let mapaFugas = { "Celular / Redes Sociais": 0, "Sono / Cansaço": 0, "Interrupção Externa": 0, "Pensamentos / Ansiedade": 0, "Outro": 0 };
    let teveFugaRegistrada = false;
    let toleradasSegundos = 0;

    if (evals.length > 0) {
        evals.forEach(ev => {
            let qtdPausas = Number(ev[4]) || 0; 
            let motivo = ev[12] || "Nenhum";
            toleradasSegundos += (qtdPausas * 120); 

            if (String(ev[11]).toLowerCase() === 'sim' && mapaFugas[motivo] !== undefined) {
                mapaFugas[motivo]++;
                teveFugaRegistrada = true;
            }
        });
    }

    let hmPausas = Math.floor(toleradasSegundos / 60);
    // v2.25: antes mostrava "minutos" inventados (2 min por pausa); agora a contagem real
    if (document.getElementById('dash-pausas-toleradas')) document.getElementById('dash-pausas-toleradas').innerText = `${Math.round(toleradasSegundos / 120)} pausas em ${evals.length} sessões`;

    let canvasVazamento = document.getElementById('chartVazamentoTempo');
    if (canvasVazamento && typeof Chart !== 'undefined') {
        if (chartVazamentoInst) chartVazamentoInst.destroy();

        if (!teveFugaRegistrada) {
            chartVazamentoInst = new Chart(canvasVazamento, {
                type: 'doughnut',
                data: { labels: ['Foco Absoluto'], datasets: [{ data: [1], backgroundColor: ['#10b981'], borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, cutout: '70%' }
            });
        } else {
            let chLabels = []; let chData = [];
            let cores = { "Celular / Redes Sociais": "#ef4444", "Sono / Cansaço": "#8b5cf6", "Interrupção Externa": "#f59e0b", "Pensamentos / Ansiedade": "#06b6d4", "Outro": "#64748b" };
            let chColors = [];

            Object.entries(mapaFugas).forEach(([m, qtd]) => {
                if (qtd > 0) { chLabels.push(m); chData.push(qtd); chColors.push(cores[m] || cores["Outro"]); }
            });

            chartVazamentoInst = new Chart(canvasVazamento, {
                type: 'doughnut',
                data: { labels: chLabels, datasets: [{ data: chData, backgroundColor: chColors, borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#94a3b8', font: {size: 9} } } }, cutout: '65%' }
            });
        }
    }
}

// =====================================================================
// ⏳ FILTRO ANALÍTICO DE CARGA HORÁRIA (7D, 14D, 30D, TOTAL)
// =====================================================================
window.filtroCargaHorariaAtual = 'tudo';

window.renderCargaHorariaDetalhada = function(dias, btnElem = null) {
    window.filtroCargaHorariaAtual = dias;

    if (!db.tempo) return;

    // Animação e Estilização dos Botões
    if (btnElem) {
        document.querySelectorAll('.btn-filtro-tempo').forEach(b => {
            b.classList.remove('bg-white', 'dark:bg-slate-800', 'text-slate-900', 'dark:text-white', 'shadow-sm', 'border', 'border-slate-200', 'dark:border-slate-700');
            b.classList.add('text-slate-500');
        });
        btnElem.classList.remove('text-slate-500');
        btnElem.classList.add('bg-white', 'dark:bg-slate-800', 'text-slate-900', 'dark:text-white', 'shadow-sm', 'border', 'border-slate-200', 'dark:border-slate-700');
    }

    let hoje = new Date();
    hoje.setHours(23, 59, 59, 999);

    let tempoPorMateria = {};

    // Leitor de Data Blindado
    const parseDateHR = (dVal) => {
        if (!dVal) return null;
        if (dVal instanceof Date) return dVal;
        let str = String(dVal).split(' ')[0];
        let p = str.includes('-') ? str.split('-') : str.split('/');
        if (p.length === 3) {
            if (p[0].length === 4) return new Date(p[0], p[1]-1, p[2]); 
            return new Date(p[2], p[1]-1, p[0]); 
        }
        return new Date(dVal);
    };

    // Varre a planilha e soma se a data encaixar no filtro
    db.tempo.forEach(t => {
        let segundos = Number(t[2]) || 0;
        let materia = String(t[1] || "Geral").trim();
        let dataObj = parseDateHR(t[0]);

        if (dias === 'tudo') {
            tempoPorMateria[materia] = (tempoPorMateria[materia] || 0) + segundos;
        } else {
            if (dataObj) {
                let diffDias = (hoje.getTime() - dataObj.getTime()) / (1000 * 3600 * 24);
                if (diffDias >= 0 && diffDias <= dias) {
                    tempoPorMateria[materia] = (tempoPorMateria[materia] || 0) + segundos;
                }
            }
        }
    });

    // Organiza por quem teve mais tempo e renderiza o HTML
    let html = Object.entries(tempoPorMateria)
        .sort((a, b) => b[1] - a[1]) 
        .map(([m, s], index) => {
            // Estiliza a cor baseada no tempo (Destaca a Top 1 e alerta se for < 1 hora)
            let corHoras = s < 3600 ? 'text-orange-400' : (index === 0 ? 'text-emerald-400 font-black scale-105 inline-block' : 'text-blue-400');
            let hr = Math.floor(s / 3600);
            let mn = Math.floor((s % 3600) / 60).toString().padStart(2, '0');

            return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/80 transition">
                <td class="p-4 font-bold text-slate-800 dark:text-slate-200 uppercase flex items-center gap-2">
                    ${index === 0 ? '<i class="fa-solid fa-crown text-yellow-500"></i>' : ''} ${m}
                </td>
                <td class="p-4 text-center text-slate-600 dark:text-slate-400 font-mono">
                    <span class="${corHoras} transition-all">${hr}h ${mn}m</span>
                </td>
            </tr>`;
        }).join('');

    let tbody = document.getElementById('tbody-modal-tempo');
    if (tbody) {
        tbody.innerHTML = html || `<tr><td colspan="2" class="p-8 text-center text-slate-500 font-bold"><i class="fa-solid fa-ghost text-3xl mb-3 block opacity-50"></i>Nenhum estudo focado para este período.</td></tr>`;
    }
};

// ---------------------------------------------------------------------------
// atualizarStatsDash: redesenha a Visão Geral inteira.
// (Antes eram 5 versões encadeadas.)
// ---------------------------------------------------------------------------
function atualizarStatsDash() {
    atualizarStatsDashBase();
    if (typeof gerarMissaoHoje === 'function') gerarMissaoHoje();
    if (typeof atualizarBarraGlobalEdital === 'function') atualizarBarraGlobalEdital();
    if (typeof atualizarFinanceiroCompacto === 'function') atualizarFinanceiroCompacto();
    if (typeof renderTimelineDia === 'function') renderTimelineDia();
    if (typeof renderDashboardMotivacional === 'function') renderDashboardMotivacional();
    renderProgressoPorMateria();
    // Depois da tabela crua, reescreve a carga horária com o filtro escolhido
    window.renderCargaHorariaDetalhada(window.filtroCargaHorariaAtual || 'tudo');
}

// Progressão por Disciplina (Skill Tree) e estatísticas de combate
function renderProgressoPorMateria() {
    let container = $('progresso-materias');
    if (container && db.roteiro) {
        let matAnalise = {};
        db.roteiro.forEach(r => {
            if(!matAnalise[r.materia]) matAnalise[r.materia] = { concluidos: 0, total: 0, proxAula: null, piorRetencao: 100 };
            matAnalise[r.materia].total++;
            if (r.status.includes("CONCLU")) {
                matAnalise[r.materia].concluidos++;
            } else if (!matAnalise[r.materia].proxAula) {
                matAnalise[r.materia].proxAula = r; // Primeira aula pendente
            }

            let retencao = r.questoes > 0 ? (r.acertos / r.questoes) * 100 : 100;
            if (retencao < matAnalise[r.materia].piorRetencao) matAnalise[r.materia].piorRetencao = retencao;
        });

        container.innerHTML = Object.entries(matAnalise).map(([m, s]) => {
            let p = s.total > 0 ? Math.round((s.concluidos / s.total) * 100) : 0;
            let alerta = s.piorRetencao < 60 ? `<span class="text-[9px] bg-red-900/50 text-red-400 px-2 py-0.5 rounded border border-red-500/50 uppercase font-black animate-pulse">Vazamento DPS</span>` : '';

            return `
            <div class="bg-slate-900 p-4 rounded-2xl border border-slate-800 hover:border-blue-500 transition group relative overflow-hidden flex flex-col justify-between h-full">
                <div class="absolute right-0 top-0 h-full w-1 bg-gradient-to-b from-blue-500 to-indigo-500 opacity-50"></div>
                <div>
                    <div class="flex justify-between items-start mb-2">
                        <span class="text-white font-black uppercase text-sm truncate pr-2">${m}</span>
                        ${alerta}
                    </div>
                    <div class="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden mb-1"><div class="bg-blue-500 h-1.5 rounded-full" style="width:${p}%"></div></div>
                    <div class="text-[10px] text-slate-500 font-bold mb-3">${s.concluidos}/${s.total} Missões (${p}%)</div>
                </div>
                ${s.proxAula ? `
                <div class="bg-slate-950 p-2 rounded-xl border border-slate-800 flex justify-between items-center cursor-pointer hover:bg-slate-800 transition" onclick="atacarDireto('${m}', '${s.proxAula.aula}')">
                    <div class="truncate pr-2">
                        <div class="text-[9px] text-slate-500 uppercase font-bold">Próximo Alvo</div>
                        <div class="text-xs text-blue-400 font-bold truncate">${s.proxAula.aula}</div>
                    </div>
                    <i class="fa-solid fa-crosshairs text-blue-500 opacity-50 group-hover:opacity-100"></i>
                </div>` : `<div class="text-xs text-green-500 font-black uppercase"><i class="fa-solid fa-check-double mr-1"></i> Árvore Dominada</div>`}
            </div>`;
        }).join('');
    }

    // DPS de Estudo = questões acertadas por hora estudada, no total.
    // (Correção v1.6: usava hjGlobSeg, que são só as horas de HOJE — dava 0.0 antes de estudar.)
    let totalHoras = (db.tempo || []).reduce((s, t) => s + (Number(t[2]) || 0), 0) / 3600;
    let totalAcertosGerais = 0;
    if(db.roteiro) db.roteiro.forEach(r => totalAcertosGerais += r.acertos);
    if(db.simulados) db.simulados.forEach(s => totalAcertosGerais += (Number(s[3])||0) + (Number(s[5])||0) + (Number(s[7])||0));

    let dps = totalHoras > 0 ? (totalAcertosGerais / totalHoras).toFixed(1) : "0.0";
    if($('perfil-dps')) $('perfil-dps').innerText = dps;

    // Atualiza a tabela de estatísticas de combate (RPG)
    if($('stats-combate-container')) {
        $('stats-combate-container').innerHTML = `
            <div class="flex justify-between items-center border-b border-slate-800 pb-2"><span class="text-xs text-slate-400 font-bold uppercase">Questões Abatidas</span><span id="perfil-abatidas" class="text-sm font-black text-white font-mono">${totalAcertosGerais}</span></div>
            <div class="flex justify-between items-center border-b border-slate-800 pb-2"><span class="text-xs text-slate-400 font-bold uppercase">Taxa de Crítico (Simulados >80%)</span><span class="text-sm font-black text-green-400 font-mono">${db.simulados ? db.simulados.filter(s => { let tq=Number(s[2])+Number(s[4])+Number(s[6]), ta=Number(s[3])+Number(s[5])+Number(s[7]); return tq>0 && (ta/tq)>=0.8; }).length : 0}</span></div>
            <div class="flex justify-between items-center"><span class="text-xs text-slate-400 font-bold uppercase">Bosses Derrotados</span><span class="text-sm font-black text-orange-400 font-mono">${(db.eco && db.eco.bossesDerrotados) || 0}</span></div>
        `;
        // v2.15: soma os acertos do Treino e do QConcursos (antes: só roteiro + simulados).
        // O DPS continua só com roteiro + simulados: o histórico do QC não tem as horas registradas.
        programa.acertosForaDoRoteiro().then(x => {
            const el = $('perfil-abatidas');
            if (!el) return;
            el.innerText = totalAcertosGerais + x.treino + x.qc;
            el.title = `Roteiro e simulados ${totalAcertosGerais} · Treino ${x.treino} · QConcursos ${x.qc}`;
        }).catch(e => console.warn("questões abatidas:", e));
    }
}

// gerarRadar: radar de risco + explicação matemática quando o painel está aberto
function gerarRadar() {
    gerarRadarBase();
    atualizarExplicacaoRadar();
}

function atualizarExplicacaoRadar() {
    // Se clicar na engrenagem, mostra também a explicação matemática da IA
    let configPanel = $('radar-config-panel');
    let expl = $('radar-explicacao');
    if (configPanel && expl) {
        if (!configPanel.classList.contains('hidden') && radarConfig.mode === 'ia') {
            expl.classList.remove('hidden');

            let txt = "Risco = 100% − seu acerto no grupo (Treino, roteiro, QConcursos e flashcards, pesado pelo quanto cada assunto cai).<br><br>";
            txt += "Ex.: acerta 62% em Matemática → risco 38%. Quanto mais perto de 100%, mais pontos você está deixando na prova.";
            $('radar-explicacao-txt').innerHTML = txt;
        } else {
            expl.classList.add('hidden');
        }
    }
}
