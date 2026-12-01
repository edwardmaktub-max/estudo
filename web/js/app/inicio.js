/*
 * Início: initApp, que monta todas as telas quando os dados chegam.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function initAppBase(dados) {
    if(!dados) throw new Error("Os dados vieram vazios."); 
    document.documentElement.classList.add('dark');
    db = {
        roteiro: [], cronograma: [], materias: [], simulados: [], erros: [], tempo: [], avaliacoes: [], 
        gamificacao: {}, eco: { loja: [], configuracoes: {}, historicoRendas: {}, historicoDiario: {}, ledgerRecente: [] },
        ...dados
    };

    // 🛡️ BLINDAGEM OBRIGATÓRIA DA REPUTAÇÃO
    if (!db.gamificacao) db.gamificacao = {};
    if (typeof db.gamificacao.reputacao === 'string') {
        try { db.gamificacao.reputacao = JSON.parse(db.gamificacao.reputacao); } catch(e) {}
    }
    if (!db.gamificacao.reputacao || typeof db.gamificacao.reputacao !== 'object') {
        db.gamificacao.reputacao = { "Português": 20, "Matemática": 20, "Física": 20, "Geral": 20 };
    }

    $('status-sync').innerHTML = "LMS Operante ✅"; 
    $('status-sync').className = "text-sm font-bold mt-1 text-green-500";

    initGami();
    renderEconomiaUI();

    // 1. Gera as opções de matérias reais que vieram da planilha
    let optBase = '<option value="" class="bg-slate-900 text-white">-- Matéria --</option>';
    let optMaterias = (db.materias || []).map(m => `<option value="${m}" class="bg-slate-900 text-white">${m}</option>`).join('');

    // 2. Injeta o Simulado APENAS no Boss Fight (Cronômetro)
    if($('crono-materia')) {
        $('crono-materia').innerHTML = optBase + 
            '<option value="Simulado" class="bg-slate-900 text-yellow-500 font-black">🔥 Simulado Completo</option>' + 
            optMaterias;
    }

    // 3. Mantém os dropdowns de Filtro e Erros apenas com as matérias reais
    let optRoteiro = optBase + optMaterias;
    if($('filtro-materia-roteiro')) {
        $('filtro-materia-roteiro').innerHTML = `<option value="TODAS">Todas</option>` + optRoteiro.replace(/text-white/g,'text-slate-800 dark:text-slate-200').replace(/bg-slate-900/g,'bg-white dark:bg-slate-900');
    }
    if($('erro-materia')) {
        $('erro-materia').innerHTML = optRoteiro.replace(/text-white/g,'text-slate-800 dark:text-slate-200').replace(/bg-slate-900/g,'bg-white dark:bg-slate-900');
    }
    if(db.materias && db.materias.length > 0) atualizarDatalistTopicos(db.materias[0]);

    atualizarDashCrono(); 
    atualizarStatsDash(); 
    gerarPriorizacao(); 
    gerarRadar(); 
    gerarMatriz(); 
    analisarVigia(); 
    renderCrono(); 
    renderRotViews(); 
    renderSim(); 
    renderErros();

    // Renderiza as facções imediatamente de forma segura
    if (typeof DiretorNarrativo !== 'undefined' && typeof DiretorNarrativo.renderizarFaccoes === 'function') {
        DiretorNarrativo.renderizarFaccoes();
    }

    // MÓDULO RECOVERY ENGINE INICIALIZAÇÃO
    if (db && db.recovery) {
        let headerMercado = document.querySelector('#aba-mercado > div.bg-purple-900\\/20');
        if (headerMercado && !document.getElementById('indicador-recovery-dinamico')) {
            let indic = document.createElement('div');
            indic.id = 'indicador-recovery-dinamico';
            indic.className = 'bg-slate-900 border border-blue-500/30 p-4 rounded-2xl min-w-[200px] relative z-10 hidden mt-4 lg:mt-0 lg:ml-auto';
            indic.innerHTML = `
                <div class="flex justify-between items-center mb-1">
                    <span class="text-[10px] text-blue-400 font-bold uppercase tracking-widest"><i class="fa-solid fa-bed-pulse mr-1"></i> Modo Recuperação</span>
                    <span class="text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-black">ATIVO</span>
                </div>
                <div class="flex justify-between items-end mt-2">
                    <div>
                        <div class="text-xs text-slate-400">Capital (IR)</div>
                        <div class="text-lg font-black text-white" id="ind-rec-ir">0/100</div>
                    </div>
                    <div class="text-right">
                        <div class="text-xs text-slate-400">Desconto</div>
                        <div class="text-lg font-black text-green-400" id="ind-rec-desc">0%</div>
                    </div>
                </div>`;
            headerMercado.appendChild(indic);
        }

        let abaEconomia = document.getElementById('aba-economia');
        if (abaEconomia && !document.getElementById('chartRecovery')) {
            let chartDiv = document.createElement('div');
            chartDiv.className = 'bg-slate-800/30 border border-slate-700 rounded-3xl p-6 shadow-sm mt-6 fade-in-up';
            chartDiv.innerHTML = `
                <h3 class="text-white font-bold text-sm uppercase mb-4"><i class="fa-solid fa-heart-pulse text-blue-500 mr-2"></i> Analytics: Índice de Recuperação Semanal (IR)</h3>
                <div class="w-full relative min-h-[250px]"><canvas id="chartRecovery"></canvas></div>`;
            abaEconomia.appendChild(chartDiv);
        }

        let indRec = document.getElementById('indicador-recovery-dinamico');
        if (indRec && db.recovery.isAtivo) {
            indRec.classList.remove('hidden');
            if (document.getElementById('ind-rec-ir')) document.getElementById('ind-rec-ir').innerText = `${db.recovery.ir ?? 0}/100`;   // (v1.6: "|| 88" mostrava 88 quando o IR era 0)
            if (document.getElementById('ind-rec-desc')) document.getElementById('ind-rec-desc').innerText = `${db.recovery.desconto ?? 0}%`;
        } else if (indRec) {
            indRec.classList.add('hidden');
        }

        if (db.recovery.isAtivo) {
            // v2.18: a mesma chave do botão (antes eram diferentes e a janela reabria em toda abertura)
            if (!localStorage.getItem(window.getChaveVistoRecovery())) {
                abrirRecoveryReportModal();
            }
        }

        renderGraficoRecovery();
        renderEconomiaUI();
        if (typeof renderizarFilaRevisoes === 'function') renderizarFilaRevisoes();
    }

    if (typeof DiretorNarrativo !== 'undefined') {
        setTimeout(() => { DiretorNarrativo.processarMundoVivo(); }, 500);
    }
}

// ---------------------------------------------------------------------------
// initApp: monta a tela com os dados que vieram do programa.
// (Antes eram 3 versões encadeadas por "monkey patch"; agora as etapas ficam explícitas.)
// ---------------------------------------------------------------------------
function initApp(dados) {
    initAppBase(dados);          // dashboard, roteiro, cronograma, gamificação...
    carregarAjustes();           // Central de Ajustes (v2.9): recompensas, juros, textos da tela (base.js)
    inicializarRecoveryUI();     // indicador e gráfico do Recovery (economia.js)
    Diagnostico.atualizar();     // check-in de hoje, meta do plano e pomodoro (v2.4: fonte única)
    Recompensa.lancarPendentes(); // moedas de treino/revisões que ficaram para lançar (v2.4)
    setTimeout(() => atualizarAnaliseIA(false), 1500);   // contador de alertas no botão IA (v2.7), depois da tela montar
    // Dispara a leitura das facções meio segundo após o app receber os dados
    if (typeof DiretorNarrativo !== 'undefined') {
        setTimeout(() => {
            DiretorNarrativo.processarMundoVivo();
        }, 500);
    }
    verificarSessaoAberta();     // ficou sessão sem salvar? oferece recuperar (sessao_aberta.js)
}
