/*
 * Caderno de Erros: cadastro, leitura de questões do QConcursos, analytics e filtros.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function atualizarDatalistTopicos(mat) {
  if($('lista-topicos-roteiro') && db.roteiro) $('lista-topicos-roteiro').innerHTML = db.roteiro.filter(r => r.materia && r.materia.toLowerCase() === mat.toLowerCase()).map(a => `<option value="${a.aula}">`).join('');
}

    // =====================================================================
// 🧠 MOTOR NLP QCONCURSOS -> ROTEIRO PETROBRAS (100% PRECISÃO)
// =====================================================================


// =====================================================================
// ATUALIZADA: ADICIONAR ERRO COM MACHINE LEARNING E INTEGRAÇÃO AO ROTEIRO
// =====================================================================
function adicionarErroBase() { 
    let s = $('erro-simulado').value, 
        m = $('erro-materia').value, 
        q = $('erro-questao').value, 
        t = $('erro-topico').value, 
        o = $('erro-motivo').value, 
        c = $('erro-causa').value; 

    let isDuvida = $('erro-duvida') && $('erro-duvida').checked;
    if (!m || !q || !t) return alert("Preencha Matéria, Questão e Tópico no Edital!"); 

    if (isDuvida) {
        c = c || "Acerto por Intuição / Chute";
        o = "[CÍRCULO] " + o;
    }

    addXP(100, isDuvida ? "Dúvida Mapeada" : "Erro Mapeado");
    // (v2.4) a missão "Caderno de Erros" agora conta erros REVISADOS (199 estavam parados), não anotados
    if (!isDuvida) dispararVozDaFaccao(m, 'erro');

    let btnSalvar = $('btn-salvar-erro') || document.querySelector('button[onclick="adicionarErro()"]');
    let textoOriginal = "Registrar no Banco";
    if(btnSalvar) {
        textoOriginal = btnSalvar.innerHTML;
        btnSalvar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Inserindo...';
        btnSalvar.disabled = true;
    }

    // ⚡ MÁGICA: ATUALIZA O ROTEIRO LOCALMENTE
    let aulaRoteiro = db.roteiro.find(x => String(x.materia).toLowerCase() === String(m).toLowerCase() && String(x.aula).toLowerCase() === String(t).toLowerCase());

    if (aulaRoteiro) {
        aulaRoteiro.questoes += 1; // Conta +1 questão feita
        if (isDuvida) {
            aulaRoteiro.acertos += 1; // Se foi "Acertei com Círculo", conta +1 acerto
        }
    }

    google.script.run.withSuccessHandler(ms => {
        mostrarToast(ms && ms.flashcard ? "Registrado! 🃏 Sua anotação virou flashcard." : "Registrado com sucesso!");
        if(!db.erros) db.erros = []; 
        db.erros.unshift([getDtBr(), s, (ms && ms.materia) || m, (ms && ms.topico) || t, q, o, c, "PENDENTE", ms && ms.id]); // 9ª posição = id no banco

        // ⚡ SALVA OS NÚMEROS DO ROTEIRO NO GOOGLE SHEETS
        if (aulaRoteiro && typeof google !== 'undefined' && google.script.run.salvarRoteiroAuto) {
            google.script.run.salvarRoteiroAuto(aulaRoteiro.linha, aulaRoteiro.status, aulaRoteiro.questoes, aulaRoteiro.acertos, aulaRoteiro.dataConclusao);
        }

        renderErros(); 
        gerarRadar(); 
        gerarPriorizacao();
        renderRotViews(); // Sincroniza a Tabela do Roteiro (Mostra o Badge Novo e os Novos Números)
        atualizarStatsDash(); // Atualiza a % geral de acertos no painel

        $('erro-questao').value = '';
        $('erro-topico').value = '';
        $('erro-motivo').value = '';
        $('erro-causa').value = '';
        if($('erro-duvida')) $('erro-duvida').checked = false;
        if($('erro-certeza')) $('erro-certeza').checked = false;

        if(btnSalvar) {
            btnSalvar.innerHTML = textoOriginal;
            btnSalvar.disabled = false;
        }
        $('erro-questao').focus();

    }).withFailureHandler(err => {
        // Não gravou: desfaz a contagem local, libera o botão e mantém o que foi digitado
        if (aulaRoteiro) { aulaRoteiro.questoes -= 1; if (isDuvida) aulaRoteiro.acertos -= 1; }
        if (btnSalvar) { btnSalvar.innerHTML = textoOriginal; btnSalvar.disabled = false; }
        avisarFalhaGravacao("o erro não foi registrado", err);
    }).salvarMapeamentoErro(s, m, t, q, c, o, !!($('erro-certeza') && $('erro-certeza').checked));
}

function togStErroBase(i) { 
    // Identifica o erro correto caso você esteja usando os filtros Analytics
    let realIndex = i;

    let e = db.erros[realIndex]; if(!e) return; 
    let statusAntes = e[7] || "PENDENTE";
    let nS = e[7] === "REVISADO" ? "PENDENTE" : "REVISADO";
    if (!e[8]) return avisarFalhaGravacao("não achei este erro no banco; feche e abra o programa");
    e[7] = nS;

    mostrarToast("Atualizando..."); 
    renderErros(); // Re-renderiza Analytics e a Lista
    gerarPriorizacao(); 

    google.script.run.withSuccessHandler(()=>{
        mostrarToast("Revisão registrada!");
        if (nS === "REVISADO") Recompensa.dar("erro", 1, "erro:" + e[8]);   // uma vez por erro (v2.4)
        if (nS === "REVISADO") programa.erroRevisado(e[8]).catch(() => {});   // v2.22: conta para o baú do dia
        renderRotViews(); // Limpa o Badge vermelho do Roteiro em tempo real!
        atualizarStatsDash();
    }).withFailureHandler(err => {
        e[7] = statusAntes;
        renderErros();
        avisarFalhaGravacao("a revisão do erro não foi gravada", err);
    }).marcarStatusErro(e[8], nS); // pelo id: a posição na tela não é a mesma do banco
}

function abrirRaioX(mN) { let tM={}; if (db.erros) { db.erros.forEach(e=>{let m=e[2]||"", n=m.toLowerCase(), s=mN.toLowerCase(); if(n===s||(s.includes("português")&&n.includes("português"))||(s.includes("matemática")&&n.includes("matemática"))||(s.includes("específic")&&!n.includes("português")&&!n.includes("matemática"))){let t=e[3]||"Sem Tópico";if(!tM[t])tM[t]=[];tM[t].push({q:e[4]||"",o:e[5]||"",s:e[1]||""});}}); } $('modal-raiox-materia').innerText=`Raio-X: ${mN}`; $('modal-raiox-conteudo').innerHTML=Object.keys(tM).length?Object.entries(tM).map(([t,l])=>`<div class="mb-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700"><h4 class="font-bold text-slate-800 dark:text-slate-200 mb-2 text-base flex justify-between items-center">${t} <span class="text-xs bg-red-500/20 text-red-500 font-black px-2 py-0.5 rounded-full">${l.length} erros</span></h4><div class="text-xs text-slate-600 dark:text-slate-400 font-mono bg-white dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 leading-relaxed">${l.map(i=>`#${i.q}${i.s?` (${i.s})`:''}${i.o?` - "${i.o}"`:''}`).join('<br>')}</div></div>`).join(''):'<p class="text-slate-500 italic text-sm p-4 text-center">Nenhum erro.</p>'; $('modal-raiox').classList.remove('hidden'); }

// =====================================================================
// TRADUTOR QCONCURSOS -> ROTEIRO PETROBRAS (SMART PASTE)
// =====================================================================

window.processarColagemQC = function(textoBruto) {
    if (!textoBruto || textoBruto.trim() === '') return;

    // 1. Limpeza de ruídos do copiar e colar do QC
    let txt = textoBruto.replace(/\( assuntos\)\.?/gi, '').replace(/\.\.\./g, '').trim();

    // 2. Extração do ID da Questão (Ex: 83Q199814 ou apenas Q884188)
    let idMatch = txt.match(/(\d*Q\d+)/i);
    let qId = idMatch ? idMatch[1] : '';

    // 3. Reconhecimento da Matéria e Isolamento dos Tópicos
    // Adicione outras matérias do edital se precisar
    let materias = ["Português", "Matemática", "Física", "Química", "Língua Portuguesa"];
    let materiaBase = "";
    let assuntosBrutos = "";

    for (let m of materias) {
        let regex = new RegExp(m, "i");
        if (regex.test(txt)) {
            materiaBase = m;
            // Isola tudo que vem depois da matéria
            let idx = txt.toLowerCase().indexOf(m.toLowerCase()) + m.length;
            assuntosBrutos = txt.substring(idx).replace(/^[,\-\s\n]+/, '').trim();
            break;
        }
    }

    if (!materiaBase && !qId) return; // Se não tem cara de QConcursos, ignora.

    // 4. Formatação semântica dos assuntos
    assuntosBrutos = assuntosBrutos.replace(/\n/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
    if (assuntosBrutos.endsWith(',')) assuntosBrutos = assuntosBrutos.slice(0, -1);
    if (assuntosBrutos.endsWith('.')) assuntosBrutos = assuntosBrutos.slice(0, -1);

    // =================================================
    // ATUALIZAÇÃO MÁGICA DA INTERFACE
    // =================================================

    // A. Joga o ID da questão
    if (qId) $('erro-questao').value = qId;

    // B. Seleciona a Matéria no Dropdown nativo do App
    if (materiaBase) {
        let selectMat = $('erro-materia');
        for (let i = 0; i < selectMat.options.length; i++) {
            if (selectMat.options[i].text.toLowerCase().includes(materiaBase.toLowerCase())) {
                selectMat.selectedIndex = i;
                atualizarDatalistTopicos(selectMat.options[i].value); // Preenche o datalist com as aulas reais
                break;
            }
        }
    }

    // C. Correlação Mágica: Tópico QC ->// C. Correlação Mágica: Tópico QC -> PDF Roteiro
    if (assuntosBrutos) {
        // Algoritmo procura a aula do seu Roteiro que mais se parece com as palavras do QC
        let aulaMatch = encontrarAulaMaisProxima(materiaBase, assuntosBrutos);

        if (aulaMatch) {
            // SUCESSO: A IA encontrou o PDF!
            $('erro-topico').value = aulaMatch; 
            $('erro-motivo').value = `[QC: ${assuntosBrutos}] `; 

            // Joga o cursor para a Causa Raiz para você finalizar rápido
            setTimeout(() => { $('erro-causa').focus(); }, 600);
        } else {
            // FALHA (Fallback Manual): A IA não encontrou correspondência.
            $('erro-topico').value = ""; // Deixa em branco para você selecionar na lista
            $('erro-motivo').value = `[QC: ${assuntosBrutos}] `; // Salva a referência para não perder

            // Joga o cursor no campo Tópico para forçar você a fazer o link manual
            setTimeout(() => { 
                mostrarToast("Aula não identificada. Selecione na lista!");
                $('erro-topico').focus(); 
            }, 600);
        }
    } else {
        setTimeout(() => { $('erro-causa').focus(); }, 600);
    }

    // Animação de Feedback
    pulsarElemento('qc-paste-area', 'text-glow-purple');
    $('qc-paste-area').value = ''; // Limpa o paste para o próximo erro PDF Roteiro
    if (assuntosBrutos) {
        // Algoritmo procura a aula do seu Roteiro que mais se parece com as palavras do QC
        let aulaMatch = encontrarAulaMaisProxima(materiaBase, assuntosBrutos);

        if (aulaMatch) {
            $('erro-topico').value = aulaMatch; // Vinculou perfeitamente ao PDF!
            $('erro-motivo').value = `[QC: ${assuntosBrutos}] `; // Guarda a trilha do QC para segurança
        } else {
            $('erro-topico').value = assuntosBrutos; // Não achou? Joga o texto bruto
        }
    }

    // Animação de Feedback e Auto-Focus
    pulsarElemento('qc-paste-area', 'text-glow-purple');
    mostrarToast("Traduzido do QConcursos! 🪄");

    setTimeout(() => { 
        $('qc-paste-area').value = ''; // Limpa o paste para o próximo erro
        $('erro-causa').focus(); // Joga o cursor para você apenas escolher a causa raiz e dar ENTER
    }, 600);
};

// ALGORITMO DE DISTÂNCIA E INTERSEÇÃO DE PALAVRAS
window.encontrarAulaMaisProxima = function(materia, topicosQC) {
    let txtLower = topicosQC.toLowerCase();

    // 1. MODO SNIPER: Procura exatidão na aba "Mapeamento_Taxonomia"
    if (db.taxonomia && db.taxonomia.length > 0) {
        let match = db.taxonomia.find(item => {
            let matchMat = item.materia.toLowerCase().includes(materia.toLowerCase()) || materia.toLowerCase().includes(item.materia.toLowerCase());
            if (!matchMat) return false;

            // Procura a sequência de palavras exata usando vírgulas como separador
            let temKw = item.keywords.split(',').some(kw => {
                let k = kw.trim();
                return k.length > 2 && txtLower.includes(k);
            });

            return temKw;
        });
        // Se bater, devolve exatamente a aula atrelada na planilha
        if (match) return match.aulaPdf;
    }

    // 2. MODO GUERRILHA (Fallback): A IA deduz pela aba Roteiro
    if (!db.roteiro) return null;
    let aulasMat = db.roteiro.filter(r => (r.materia || "").toLowerCase().includes(materia.toLowerCase()));
    if (aulasMat.length === 0) return null;

    let palavrasQC = txtLower.replace(/[,.:\-()]/g, ' ').split(' ').filter(p => p.trim().length > 3);
    let melhorAula = null;
    let maiorScore = 0;

    aulasMat.forEach(a => {
        let score = 0;
        // O pulo do gato restaurado: Lê o nome da aula + a coluna oculta de assuntos/tags do roteiro
        let textoBusca = (a.aula + " " + (a.assuntos || "")).toLowerCase();

        palavrasQC.forEach(p => { if (textoBusca.includes(p)) score++; });
        if (score > maiorScore) { maiorScore = score; melhorAula = a.aula; }
    });

    return maiorScore > 0 ? melhorAula : null;
};

/* =====================================================================
       INÍCIO FASE 7: MOTOR ANALÍTICO DE ERROS AVANÇADO (FILTROS CRUZADOS)
       ===================================================================== */

    let chartCausasInst = null;

let chartTopicosInst = null;

function preencherFiltrosErrosAnalytics() {
    if (!db.erros || db.erros.length === 0) return;

    let simulados = new Set();
    let materias = new Set();

    db.erros.forEach(e => {
        if (e[1]) simulados.add(e[1]);
        if (e[2]) materias.add(e[2]);
    });

    let simSelect = $('filtro-erros-simulados');
    if (simSelect && simSelect.options.length <= 1) {
        simSelect.innerHTML = `<option value="TODOS" selected class="font-black text-purple-500">📌 Selecionar Todos</option>` + 
            [...simulados].sort().map(s => `<option value="${s}">${s}</option>`).join('');
    }

    let matSelect = $('filtro-erros-materia');
    if (matSelect && matSelect.options.length <= 1) {
        matSelect.innerHTML = `<option value="TODAS" selected class="font-black text-blue-500">📚 Todas as Matérias</option>` + 
            [...materias].sort().map(m => `<option value="${m}">${m}</option>`).join('');
    }
}

window.resetarFiltrosErros = function() {
    let sim = $('filtro-erros-simulados');
    if (sim) {
        for (let i = 0; i < sim.options.length; i++) sim.options[i].selected = false;
        sim.options[0].selected = true; // Volta pro "TODOS"
    }
    let mat = $('filtro-erros-materia');
    if (mat) mat.value = "TODAS";

    renderErrosAnalytics();
}

window.renderErrosAnalytics = function() {
    if (!db.erros) return;

    // 1. Captura os valores selecionados nos filtros
    let matFiltro = $('filtro-erros-materia') ? $('filtro-erros-materia').value : 'TODAS';
    let simSelect = $('filtro-erros-simulados');
    let selSimulados = [];

    if (simSelect) {
        selSimulados = Array.from(simSelect.selectedOptions).map(o => o.value);
        // Se não tiver nada selecionado, força "TODOS"
        if (selSimulados.length === 0) selSimulados = ['TODOS'];
    }

    // 2. Cria um array espelho preservando o index original (necessário para o botão de Revisão funcionar)
    let dadosComIndex = db.erros.map((row, idx) => ({ row: row, originalIndex: idx }));

    // 3. Aplica os filtros matematicamente
    let filtrados = dadosComIndex.filter(item => {
        let row = item.row;
        if (!row[0] && !row[1] && !row[2]) return false; // Ignora linhas em branco

        let passaSimulado = selSimulados.includes('TODOS') || selSimulados.includes(row[1]);
        let passaMateria = matFiltro === 'TODAS' || row[2] === matFiltro;

        return passaSimulado && passaMateria;
    });

    // 4. Cálculos para KPIs e Gráficos
    let causas = {};
    let topicos = {};

    filtrados.forEach(item => {
        let r = item.row;
        let causa = r[6] || "Indefinida";
        let topico = r[3] || "Sem Tópico";

        causas[causa] = (causas[causa] || 0) + 1;
        topicos[topico] = (topicos[topico] || 0) + 1;
    });

    // Atualiza KPIs
    if($('kpi-erros-total')) {
        $('kpi-erros-total').innerText = filtrados.length;
        pulsarElemento('kpi-erros-total', 'text-glow-yellow');
    }

    if($('kpi-erros-gargalo')) {
        let topCausa = Object.keys(causas).length > 0 ? Object.keys(causas).reduce((a, b) => causas[a] > causas[b] ? a : b) : "Nenhuma";
        $('kpi-erros-gargalo').innerText = topCausa;
    }

    if($('kpi-erros-topico')) {
        let topTopico = Object.keys(topicos).length > 0 ? Object.keys(topicos).reduce((a, b) => topicos[a] > topicos[b] ? a : b) : "Nenhum";
        $('kpi-erros-topico').innerText = topTopico;
    }

    // 5. Renderiza Gráfico 1: Causas (Doughnut)
    let isDark = document.documentElement.classList.contains('dark');
    let textColor = isDark ? '#94a3b8' : '#64748b';
    let gridColor = isDark ? '#334155' : '#e2e8f0';

    if(chartCausasInst) chartCausasInst.destroy();
    let ctxCausas = $('chartErrosCausas');
    if (ctxCausas && Object.keys(causas).length > 0) {
        chartCausasInst = new Chart(ctxCausas, {
            type: 'doughnut',
            data: {
                labels: Object.keys(causas),
                datasets: [{
                    data: Object.values(causas),
                    backgroundColor: ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#a855f7', '#64748b'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'right', labels: { color: textColor, font: { size: 10 } } } }
            }
        });
    }

    // 6. Renderiza Gráfico 2: Tópicos Críticos (Bar Horizontal)
    if(chartTopicosInst) chartTopicosInst.destroy();
    let ctxTopicos = $('chartErrosTopicos');
    if (ctxTopicos && Object.keys(topicos).length > 0) {
        // Pega apenas os Top 5 para o gráfico não ficar esmagado
        let sortedTopicos = Object.entries(topicos).sort((a, b) => b[1] - a[1]).slice(0, 5);

        chartTopicosInst = new Chart(ctxTopicos, {
            type: 'bar',
            data: {
                labels: sortedTopicos.map(t => t[0].length > 25 ? t[0].substring(0, 25) + '...' : t[0]),
                datasets: [{
                    label: 'Erros Registrados',
                    data: sortedTopicos.map(t => t[1]),
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y', // Barras Horizontais para facilitar a leitura dos nomes
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } }
                }
            }
        });
    }

    // 7. Renderiza a Tabela Filtrada utilizando o array processado
    renderTabelaErrosUI(filtrados);
}

// Função auxiliar isolada para gerar o HTML da tabela
function renderTabelaErrosUI(filtrados) {
    let tbody = $('tabela-erros-body');
    if (!tbody) return;

    if(filtrados.length === 0){ 
        tbody.innerHTML = '<tr><td colspan="7" class="p-8 text-center text-slate-500 font-bold"><i class="fa-solid fa-check-double text-4xl mb-3 text-emerald-500/50 block"></i>Nenhum erro encontrado para este filtro. Muito bem!</td></tr>'; 
        return; 
    } 

    tbody.innerHTML = filtrados.map(item => {
        let r = item.row;
        let originalIndex = item.originalIndex; // PONTO CHAVE: Passa o índice original pro botão

        let c = r[6] || "N/A";
        let ir = r[7] === "REVISADO"; 

        let cc = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
        if (c.includes("Dúvida") || c.includes("Chute") || (r[5] && r[5].includes("[CÍRCULO]"))) {
            cc = "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border border-yellow-500/30";
        } else if (c.includes("Distração") || c.includes("Branco")) {
            cc = "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400";
        } else if (c.includes("Base") || c.includes("Conta")) {
            cc = "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
        }

        return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition ${ir ? 'opacity-40' : ''}">
            <td class="p-4 text-slate-500 font-semibold whitespace-nowrap text-xs">${r[0]||''}</td>
            <td class="p-4 font-bold text-slate-900 dark:text-white text-xs">${r[1]||''}</td>
            <td class="p-4">
                <div class="font-bold text-xs text-blue-600 dark:text-blue-400 uppercase tracking-wide">${r[2]||''}</div>
                <div class="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">${r[3]||''}</div>
            </td>
            <td class="p-4 text-center font-black text-slate-900 dark:text-white text-lg">#${r[4]||''}</td>
            <td class="p-4 text-center">
                <button onclick="togStErro(${originalIndex})" class="text-[9px] font-black px-2.5 py-1 rounded-full border transition hover:scale-105 ${ir ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/40' : 'bg-red-500/10 text-red-400 border-red-500/30'}">
                    ${ir ? '✅ REVISADO' : '⏳ PENDENTE'}
                </button>
            </td>
            <td class="p-4 text-center"><span class="text-[9px] uppercase font-black px-2 py-1 rounded ${cc}">${c}</span></td>
            <td class="p-4 text-slate-600 dark:text-slate-300 italic max-w-xs text-xs truncate" title="${r[5]||''}">${r[5]||''}</td>
        </tr>`;
    }).join(''); 
}

// adicionarErro: registra o erro e avisa o Mundo Vivo (exceto dúvidas)
function adicionarErro() {
    let m = document.getElementById('erro-materia')?.value;
    let q = document.getElementById('erro-questao')?.value;
    let isDuvida = document.getElementById('erro-duvida') && document.getElementById('erro-duvida').checked;
    adicionarErroBase();
    if (m && q && !isDuvida) {
        CentralDeGatilhos.disparar('ERRO_MAPEADO', { materia: m, questao: q });
    }
}

// togStErro: marca o erro como revisado/pendente e avisa o Mundo Vivo
function togStErro(i) {
    togStErroBase(i);
    try { 
        let e = db.erros[i]; 
        if(e) CentralDeGatilhos.disparar('ERRO_REVISADO', { materia: e[2], questao: e[4] }); 
    } catch(e){}
}

// renderErros: filtros + painel Analytics de erros
function renderErros() {
    preencherFiltrosErrosAnalytics();
    renderErrosAnalytics();
}
