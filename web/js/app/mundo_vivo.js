/*
 * Mundo Vivo: facções, narrativa, notícias de guerra, mapa e gatilhos de eventos.
 * (parte do antigo app.js, reorganizado por assunto)
 */

    // =====================================================================
    // CORREÇÃO: ECONOMIA BALANCEADA E RESET DIÁRIO DO BOSS
    // =====================================================================

    // =====================================================================
// =====================================================================
// 🎬 DIRETORES E NARRATIVA EMERGENTE (NARRATIVE DIRECTOR ENGINE)
// =====================================================================

const FACCOES_DATABASE = {
    "Português":  { nome: "Ordem dos Scribas",      lider: "Prof. Orion",      cor: "text-blue-400",    border: "border-blue-500/30" },
    "Matemática": { nome: "Engenheiros da Matriz",   lider: "Eng. Helena",      cor: "text-cyan-400",    border: "border-cyan-500/30" },
    "Física":     { nome: "Guardiões do Reator",    lider: "Capitão Atlas",    cor: "text-red-400",     border: "border-red-500/30" },
    "Geral":      { nome: "Pesquisadores de Campo", lider: "Dra. Lyra",        cor: "text-purple-400",  border: "border-purple-500/30" }
};

// NOVA FUNÇÃO: Expande a Ilha Dinâmica apenas quando houver novidade
function notificarIlha(novaMensagem) {
    let txtElem = document.getElementById('header-ticker-txt');
    let ilha = document.getElementById('bar-jornal-global');
    if(!txtElem || !ilha) return;

    // Se a mensagem for a mesma, fica quietinho e não atrapalha
    if (txtElem.innerText === novaMensagem) return;

    // Atualiza o texto
    txtElem.innerText = novaMensagem;

    // Força a expansão da ilha para baixo (Pop-out multilinhas)
    ilha.classList.add('!w-80', 'md:!w-96', '!max-h-24', '!rounded-2xl', '!border-amber-400');
    txtElem.classList.add('!whitespace-normal', '!text-clip');

    // Oculta/Retrai a ilha após 8 segundos, voltando a ficar discreta
    setTimeout(() => {
        ilha.classList.remove('!w-80', 'md:!w-96', '!max-h-24', '!rounded-2xl', '!border-amber-400');
        txtElem.classList.remove('!whitespace-normal', '!text-clip');
    }, 8000);
}

// Memória Local para as Notícias
window.historicoNoticiasGuerra = JSON.parse(localStorage.getItem('noticias_guerra') || '[]');

const DiretorNarrativo = {
    calcularDiasSemEstudar: function(materia) {
        try {
            if (!db.tempo || db.tempo.length === 0) return 999;
            let chaveMat = materia.toLowerCase();
            let ultimasSessoes = db.tempo.filter(t => {
                let m = String(t[1] || "").toLowerCase();
                return m.includes(chaveMat) || (chaveMat === "física" && (m.includes("físic") || m.includes("quím")));
            });
            if (ultimasSessoes.length === 0) return 999;
            let ultimaDataStr = ultimasSessoes[ultimasSessoes.length - 1][0];
            let ultimaData = getDtObj(ultimaDataStr);
            let hoje = new Date();
            let diffTempo = Math.abs(hoje.getTime() - ultimaData.getTime());
            return Math.floor(diffTempo / (1000 * 3600 * 24));
        } catch(e) { return 0; }
    },

    obterClimaHorario: function() {
        let hora = new Date().getHours();
        if (hora >= 5 && hora < 12) return { turno: "Turno Alvorada", clima: "A Refinaria desperta sob forte neblina. As turbinas iniciam o aquecimento." };
        else if (hora >= 12 && hora < 18) return { turno: "Turno da Tarde", clima: "Pico de operação nas caldeiras. Pressão máxima exigida nos setores." };
        else if (hora >= 18 && hora < 23) return { turno: "Troca de Guarda", clima: "Luzes de emergência acesas. O conselho avalia os relatórios." };
        else return { turno: "Operação Madrugada", clima: "Silêncio nos corredores. Apenas os operadores de elite mantêm o foco aceso." };
    },

    processarMundoVivo: function() {
        try {
            let agora = new Date();
            let hojeStr = getDtBr(agora);
            let climaInfo = this.obterClimaHorario();

            if (!db.gamificacao) db.gamificacao = {};
            if (!db.gamificacao.reputacao) db.gamificacao.reputacao = {};

            if (db.roteiro && db.roteiro.length > 0) {
                // ⚡ AGRUPAMENTO COMPLETO DAS SUAS 8 MATÉRIAS NAS 4 FACÇÕES
                const gruposFaccoes = {
                    "Português": ["português", "portugues"],
                    "Matemática": ["matemática", "matematica"],
                    "Física": ["física", "fisica", "química", "quimica", "mecânica", "mecanica", "eletricid", "controle"],
                    "Geral": ["sms"]
                };

                Object.entries(gruposFaccoes).forEach(([chaveFaccao, chavesBusca]) => {
                    // Filtra todas as aulas do roteiro que pertencem a este grupo
                    let aulasDoGrupo = db.roteiro.filter(r => {
                        let mat = (r.materia || "").toLowerCase();
                        return chavesBusca.some(c => mat.includes(c));
                    });

                    if (aulasDoGrupo.length > 0) {
                        let concluidas = aulasDoGrupo.filter(r => String(r.status).toUpperCase().includes("CONCLU")).length;
                        let pctReal = Math.round((concluidas / aulasDoGrupo.length) * 100);

                        // ⚡ CORREÇÃO CRÍTICA: Grava a porcentagem REAL exata (sem Math.max travando)
                        db.gamificacao.reputacao[chaveFaccao] = pctReal;
                    } else {
                        db.gamificacao.reputacao[chaveFaccao] = 0;
                    }
                });
            }

            let diasSemFisica = this.calcularDiasSemEstudar("Física");
            let diasSemMat = this.calcularDiasSemEstudar("Matemática");
            let streakAtual = Number(db.gamificacao.streak || 0);
            let totalHorasEstudo = Math.floor(hjGlobSeg / 3600);
            let dividaAtiva = Number(db.gamificacao.emprestimoSaldo || 0);

            let manchete = ""; let corpo = ""; let ticker = "";

            if (dividaAtiva > 0) {
                manchete = `BANCO CENTRAL EM ALERTA: Dívida de ${dividaAtiva} Moedas Mapeada!`;
                corpo = `O conselho reteve 50% dos rendimentos. Quite os créditos com estudo.`;
                ticker = `Alerta Financeiro: Risco de inadimplência operacional.`;
            } else if (diasSemFisica >= 5 && diasSemFisica < 999) {
                manchete = `GUERRA: Gensai Avança ${diasSemFisica}km sobre o Reator!`;
                corpo = `A ausência em Física por ${diasSemFisica} dias provocou perda de pressão.`;
                ticker = `Risco Crítico no Setor de Exatas! Retome os treinos na Boss Fight.`;
            } else if (diasSemMat >= 5 && diasSemMat < 999) {
                manchete = `INVASÃO LÓGICA: Linhas de Código Rompidas!`;
                corpo = `Sem treino de Matemática há ${diasSemMat} dias, os autômatos tomaram a ala de processamento.`;
                ticker = `Perda de controle numérico detectada. Recupere o setor exato.`;
            } else if (streakAtual >= 3) {
                manchete = `OFENSIVA TOTAL: Operando com ${streakAtual} Dias de Domínio!`;
                corpo = `${climaInfo.clima} Com ${streakAtual} dias de ofensiva, as facções estabeleceram um perímetro inabalável.`;
                ticker = `Moral das Tropas no Teto: Bônus de estabilidade ativo.`;
            } else {
                manchete = `BOLETIM DO ${climaInfo.turno.toUpperCase()}`;
                corpo = `${climaInfo.clima} Aguardando novas ordens no cronômetro para expandir o domínio.`;
                ticker = `Diretor Narrativo: A vitória é construída em silêncio.`;
            }

            if ($('jornal-manchete')) $('jornal-manchete').innerText = `"${manchete}"`;
            if ($('jornal-corpo'))     $('jornal-corpo').innerText = corpo;
            if ($('jornal-ticker'))    $('jornal-ticker').innerText = ticker;
            if ($('jornal-data-edicao')) $('jornal-data-edicao').innerText = `${climaInfo.turno} • ${hojeStr}`;

            this.publicarEventoInstantaneo(manchete, ticker);
            this.renderizarFaccoes();
            syncGami();

        } catch (e) { console.warn("Erro no Diretor Narrativo:", e.message); }
    },

    publicarEventoInstantaneo: function(titulo, detalhe) {
        if (!window.historicoNoticiasGuerra) window.historicoNoticiasGuerra = [];

        // 🛡️ TRAVA ANTIMURALHA: Olha as últimas 3 notícias para garantir que não vai haver ecos/duplicatas
        for(let i = 0; i < Math.min(3, window.historicoNoticiasGuerra.length); i++) {
            if (window.historicoNoticiasGuerra[i].titulo === titulo && window.historicoNoticiasGuerra[i].detalhe === detalhe) {
                return;
            }
        }

        let mancheteElem = document.getElementById('jornal-manchete');
        let tickerElem = document.getElementById('jornal-ticker');
        if (mancheteElem) mancheteElem.innerText = `"${titulo.toUpperCase()}"`;
        if (tickerElem) tickerElem.innerText = detalhe;
        if (typeof notificarIlha === 'function') notificarIlha(`${titulo}: ${detalhe}`);

        window.historicoNoticiasGuerra.unshift({
            hora: new Date().toLocaleTimeString('pt-BR').substring(0,5),
            data: getDtBr(new Date()),
            titulo: titulo,
            detalhe: detalhe
        });

        if (window.historicoNoticiasGuerra.length > 50) window.historicoNoticiasGuerra.pop();
        localStorage.setItem('noticias_guerra', JSON.stringify(window.historicoNoticiasGuerra));

        // Atualiza todos os feeds (caso haja telas duplicadas no HTML)
        if (typeof renderizarFeedMundoVivo === 'function') renderizarFeedMundoVivo();
    },

    ganharReputacao: function(materia, pontos) {
        if (!db.gamificacao) db.gamificacao = {};
        if (!db.gamificacao.reputacao) db.gamificacao.reputacao = { "Português": 20, "Matemática": 20, "Física": 20, "Geral": 20 };
        let chave = "Geral";
        let m = String(materia || "").toLowerCase();
        if (m.includes("portug")) chave = "Português";
        else if (m.includes("matem")) chave = "Matemática";
        else if (m.includes("físic") || m.includes("quím")) chave = "Física";
        db.gamificacao.reputacao[chave] = Math.min(100, (db.gamificacao.reputacao[chave] || 0) + pontos);

        if (typeof mostrarToast === 'function' && FACCOES_DATABASE[chave]) {
            mostrarToast(`🛡️ +${pontos}% Reputação com ${FACCOES_DATABASE[chave].nome}!`);
        }
        this.renderizarFaccoes();
        syncGami();
    },

    renderizarFaccoes: function() {
        let container = document.getElementById('hud-faccoes-container');
        if (!container || !db.gamificacao || !db.gamificacao.reputacao) return;
        let rep = db.gamificacao.reputacao;
        let totalMedia = Math.round(((rep["Português"]||0) + (rep["Matemática"]||0) + (rep["Física"]||0) + (rep["Geral"]||0)) / 4);

        document.querySelectorAll('#faccoes-total-pct').forEach(el => el.innerText = `${totalMedia}% Aliança`);

        let html = Object.entries(FACCOES_DATABASE).map(([key, fac]) => {
            let val = rep[key] || 0;
            return `
            <div class="bg-slate-950 p-2.5 rounded-xl border ${fac.border}">
                <div class="flex justify-between items-center text-xs mb-1">
                    <span class="font-black text-white">${fac.nome}</span>
                    <span class="font-bold ${fac.cor}">${val}%</span>
                </div>
                <div class="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div class="bg-current ${fac.cor} h-full transition-all duration-500" style="width: ${val}%"></div>
                </div>
            </div>`;
        }).join('');

        // Atualiza todas as HUDs (caso haja HTML duplicado)
        document.querySelectorAll('#hud-faccoes-container').forEach(c => c.innerHTML = html);
    }
};

window.renderizarMapaFaccoes = function() {
    // ⚡ Resolve o problema das telas duplicadas: Pinta o mapa em TODOS os canvas que encontrar
    const canvases = document.querySelectorAll('#mapa-faccoes');
    if (canvases.length === 0) return;

    let rep = db.gamificacao?.reputacao || { "Português": 20, "Matemática": 20, "Física": 20, "Geral": 20 };

    const faccoes = [
        { x: 5, y: 5, p: Math.max(Number(rep["Português"]) || 0, 5), c: "#3b82f6" },     
        { x: 55, y: 5, p: Math.max(Number(rep["Matemática"]) || 0, 5), c: "#06b6d4" },    
        { x: 5, y: 25, p: Math.max(Number(rep["Física"]) || 0, 5), c: "#ef4444" },      
        { x: 55, y: 25, p: Math.max(Number(rep["Geral"]) || 0, 5), c: "#a855f7" }  
    ];

    canvases.forEach(canvas => {
        const ctx = canvas.getContext('2d');
        const cols = 60; const rows = 30;
        canvas.width = cols; canvas.height = rows;

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, cols, rows);

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                let maxInf = 0.5; let dono = "#0f172a"; 
                faccoes.forEach(f => {
                    let dist = Math.sqrt(Math.pow(x - f.x, 2) + Math.pow(y - f.y, 2));
                    let noise = (Math.random() * 0.6) + 0.7; 
                    let inf = (f.p * noise) / (dist + 0.1); 
                    if (inf > maxInf) { maxInf = inf; dono = f.c; }
                });
                if(dono !== "#0f172a") {
                    ctx.fillStyle = dono;
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }
    });
};

// =====================================================================
// 🎯 CENTRAL MESTRE DE GATILHOS (EVENT BUS DA REFINARIA)
// Todos os eventos e notícias do aplicativo reunidos em um só lugar.
// =====================================================================
const CentralDeGatilhos = {
    disparar: function(evento, dados = {}) {
        try {
            switch(evento) {
                // 🟢 GRUPO 1: METAS, SESSÕES E PERFORMANCE
                case 'META_CUMPRIDA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "META DIÁRIA CUMPRIDA!", 
                        "O operador atingiu 100% da meta de foco diário. Caldeiras operando em capacidade máxima."
                    );
                    break;

                case 'SESSAO_EPICA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "SESSÃO ÉPICA CONCLUÍDA", 
                        `Score de ${dados.score} pts registrado na sessão de ${dados.materia}! Bônus de eficiência concedido.`
                    );
                    break;

                case 'SOBREVIVENCIA_HARDCORE':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "SOBREVIVÊNCIA HARDCORE", 
                        "Sessão concluída no Modo Hardcore! O operador resistiu à pressão sem margem para erros."
                    );
                    break;

                case 'FOCO_OVERDRIVE':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "FOCO EM OVERDRIVE", 
                        "O operador ultrapassou o tempo estipulado do Pomodoro e continua produzindo em alto ritmo!"
                    );
                    break;

                case 'SIMULADO_EPICO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "DESEMPENHO ÉPICO EM SIMULADO", 
                        `Resultado extraordinário no ${dados.nome}! Aproveitamento de ${dados.pct}% registrado no sistema.`
                    );
                    break;

                case 'STREAK_ATUALIZADO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "INVICTO NO FRONT!", 
                        `Marca de ${dados.streak} dias consecutivos de foco registrada na Refinaria!`
                    );
                    break;

                // ⚔️ GRUPO 2: COMBATE, BOSS E EDITAL
                case 'BOSS_DERROTADO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "BOSS DERROTADO!", 
                        `O chefe ${dados.titulo} foi neutralizado! Loot de +${dados.loot} moedas liberado no setor.`
                    );
                    break;

                case 'COMBO_ACERTOS':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "COMBO DE ACERTOS!", 
                        `Sequência de ${dados.qtd} acertos seguidos! A armadura do chefe está caindo.`
                    );
                    break;

                case 'FALHA_COMBATE':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "FALHA DE COMBATE", 
                        `Erro registrado em ${dados.materia}! O chefe contra-atacou e a moral do setor oscilou.`
                    );
                    break;

                case 'BOSS_EVOLUIU':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "EVOLUÇÃO DE AMEAÇA", 
                        `O chefe renasceu na forma Mk. ${dados.nivel}! Aumentem o ritmo do ataque.`
                    );
                    break;

                case 'AULA_CONCLUIDA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "AVANÇO NO EDITAL", 
                        `A aula '${dados.aula}' foi marcada como CONCLUÍDA! Mais um território conquistado.`
                    );
                    break;

                case 'AULA_PENDENTE':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "RECUO TÁTICO", 
                        `A aula '${dados.aula}' voltou ao status PENDENTE para revisão de conteúdo.`
                    );
                    break;

                // 💳 GRUPO 3: ECONOMIA E LOJA
                case 'COMPRA_APROVADA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "LAZER LIBERADO", 
                        `O Banco Central aprovou a compra de '${dados.nome}' por ${dados.custo} moedas. Aproveite a recompensa!`
                    );
                    break;

                case 'EMPRESTIMO_TOMADO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "CRÉDITO DE EMERGÊNCIA", 
                        `Empréstimo de ${dados.valor} moedas concedido pelo Banco Central. 50% dos ganhos futuros serão retidos.`
                    );
                    break;

                case 'DIVIDA_QUITADA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "DÍVIDA QUITADA!", 
                        "O operador quitou integralmente seu débito com o Banco Central! Salário de moedas 100% liberado."
                    );
                    break;

                case 'COMPRA_NEGADA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "COMPRA NEGADA", 
                        `Saldo insuficiente para adquirir '${dados.nome}'. Faltam ${dados.moedas} moedas de foco.`
                    );
                    break;

                case 'MULTA_PROCRASTINACAO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "MULTA POR DISTRAÇÃO", 
                        "A IA Economista aplicou uma taxa de retenção devido ao uso de Redes Sociais/Celular durante a sessão."
                    );
                    break;

                // 🧠 GRUPO 4: ERROS E QCONCURSOS
                case 'ERRO_MAPEADO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "GARGALO MAPEADO", 
                        `Erro registrado na questão #${dados.questao} em ${dados.materia}. O problema foi enviado ao Raio-X.`
                    );
                    break;

                case 'ERRO_REVISADO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "GARGALO ELIMINADO!", 
                        `A questão #${dados.questao} de ${dados.materia} foi revisada e marcada como resolvida!`
                    );
                    break;

                case 'IA_MATCH_QC':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "INTELIGÊNCIA ARTIFICIAL ATIVA", 
                        `A IA identificou automaticamente o tópico '${dados.topico}' através do texto do QConcursos!`
                    );
                    break;

                // 🔋 GRUPO 5: BATERIA, CONQUISTAS E RPG
                case 'CHECKIN_FADIGA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "MODO SOBREVIVÊNCIA", 
                        "Check-in tático indica fadiga alta. A IA reduziu metas para evitar esgotamento mental."
                    );
                    break;

                case 'CHECKIN_OPTIMO':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "ENERGIA NO MÁXIMO", 
                        "Check-in tático registrou 100% de prontidão mental. Condições ideais para encarar matérias pesadas."
                    );
                    break;

                case 'BADGE_DESBLOQUEADA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "NOVA CONQUISTA PLATINADA!", 
                        `O operador desbloqueou a conquista '${dados.nome}'! Bônus de prestígio ativado.`
                    );
                    break;

                case 'LEVEL_UP':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "PROMOÇÃO DE PATENTE!", 
                        `O operador subiu para o NÍVEL ${dados.nivel}! Nova patente reconhecida pelo conselho.`
                    );
                    break;

                case 'QUEST_CONCLUIDA':
                    DiretorNarrativo.publicarEventoInstantaneo(
                        "MISSÃO CUMPRIDA", 
                        `A missão diária '${dados.titulo}' foi finalizada! Recompensa de XP creditada.`
                    );
                    break;

                default:
                    console.log("Evento não mapeado:", evento);
            }
        } catch(e) {
            console.warn("Erro ao disparar gatilho narrativo:", e.message);
        }
    }
};

// =====================================================================
// 🏛️ CONSELHO DAS FACÇÕES (VERSÃO 100% BLINDADA E CORRIGIDA)
// =====================================================================

let humorFaccoesState = {
    "Português": { errosSeguidos: 0 },
    "Matemática": { errosSeguidos: 0 },
    "Física": { errosSeguidos: 0 }
};

const ConselhoFaccoes = {
    "Português": {
        nome: "Prof. Orion (Ordem dos Scribas)",
        tom: "Pedante, culto, sarcástico na medida certa e exigente",
        errosPorNivel: [
            /* Nível 1 */ [
                "Hum... um deslize. Não se preocupe, até uma boa leitura tropeça quando anda depressa.",
                "Vejo potencial em você. Justamente por isso esse erro me incomoda.",
                "Não foi uma questão difícil. Foi um momento de distração.",
                "O texto lhe entregou todas as pistas. Você apenas passou por elas rápido demais.",
                "Curioso... você respondeu antes de terminar de conversar com o texto.",
                "Não há vergonha em errar. Há vergonha em não descobrir por que errou.",
                "Um Scriba aprende a desconfiar da primeira impressão. Hoje você confiou demais nela.",
                "Essa resposta parece fruto da pressa, não da leitura.",
                "Seu raciocínio começou muito bem... e abandonou você na reta final.",
                "Considere isso apenas um lembrete: compreender vem antes de responder."
            ],
            /* Nível 2 */ [
                "Outra vez? Agora começo a suspeitar que você está lendo procurando respostas, não sentidos.",
                "Você percebe que está repetindo exatamente o mesmo comportamento?",
                "O texto continua dizendo a mesma coisa. É você quem deixou de ouvi-lo.",
                "Estou mais interessado no motivo desse erro do que no erro em si.",
                "Você está tentando vencer a banca pela velocidade. Ela adora candidatos assim.",
                "Respire. A interpretação não gosta de quem tem pressa.",
                "Dois erros seguidos costumam esconder um hábito ruim. Descubra qual é o seu.",
                "Há algo escapando da sua atenção. E receio que não seja pequeno.",
                "Não continue apenas respondendo. Comece a observar como você está pensando.",
                "Talvez o problema não esteja na gramática... mas na maneira como você está lendo."
            ],
            /* Nível 3 */ [
                "Agora sim estou preocupado.",
                "Operador, você é melhor do que esse desempenho está mostrando.",
                "Não quero outro chute. Quero um raciocínio.",
                "Estamos acumulando erros quando deveríamos estar acumulando compreensão.",
                "Pare uma questão. Reorganize seus pensamentos.",
                "Você entrou no piloto automático. E a banca adora candidatos no piloto automático.",
                "Esse já não parece um erro isolado.",
                "Está vendo como um pequeno descuido começa a contaminar toda a leitura?",
                "Não continue nesse ritmo. Você só reforçará um hábito ruim.",
                "Volte ao texto. A resposta ainda está lá esperando por você."
            ],
            /* Nível 4 */ [
                "Chega. Estamos insistindo no mesmo erro.",
                "Você continua tentando encontrar respostas antes de encontrar entendimento.",
                "Isso já deixou de ser azar.",
                "Não estou decepcionado com sua capacidade. Estou decepcionado com sua estratégia.",
                "Quanto mais você acelera, mais distante fica da resposta correta.",
                "Se eu o deixasse continuar assim, estaria ensinando o caminho errado.",
                "Hoje você está brigando com o texto. Pare de lutar contra ele.",
                "Está na hora de abandonar a pressa e recuperar o método.",
                "Não me importa quantas questões você resolve. Importa quantas você realmente compreende.",
                "Faça um favor a si mesmo: desacelere."
            ],
            /* Nível 5 */ [
                "Não. Feche as questões por um momento.",
                "Insistir agora só vai transformar distração em hábito.",
                "Hoje a teoria está pedindo sua atenção. Escute-a.",
                "Nem mais uma alternativa antes de entender onde tudo começou.",
                "Você sabe mais do que está demonstrando. Então pare de desperdiçar esse conhecimento.",
                "A Ordem dos Scribas não avança sobre fundamentos instáveis.",
                "Se continuar apenas respondendo, continuará apenas errando.",
                "Volte um passo. Grandes estudiosos fazem isso o tempo todo.",
                "Não confunda persistência com teimosia.",
                "Quando a compreensão voltar, as respostas virão naturalmente."
            ]
        ],
        falasRedencao: [
            "Viu? Eu sabia que esse aluno ainda estava aí.",
            "Agora sim. Esse acerto teve intenção, não sorte.",
            "Melhor. Muito melhor.",
            "Finalmente você voltou a conversar com o texto.",
            "É exatamente assim que eu esperava vê-lo responder.",
            "Excelente recuperação. Não desperdice esse ritmo.",
            "Esse acerto vale mais do que parece.",
            "Percebe a diferença quando você realmente lê?",
            "Agora estamos construindo conhecimento.",
            "Continue exatamente desse jeito."
        ],
        falasSucessoComum: [
            "Excelente leitura.",
            "Boa resposta. Limpa, precisa e bem fundamentada.",
            "Você encontrou exatamente o ponto em que a banca tentava confundir.",
            "Esse foi um acerto de quem realmente compreendeu o texto.",
            "Gostei da forma como você chegou à resposta.",
            "Poucos perceberiam esse detalhe tão rapidamente.",
            "Esse tipo de leitura separa candidatos comuns dos excelentes.",
            "Continue assim e logo minhas correções serão cada vez mais raras.",
            "Hoje você pensou como um verdadeiro Scriba.",
            "É gratificante ver seu raciocínio amadurecendo."
        ]
    },
    "Matemática": {
        nome: "Engenheira Helena (Engenheiros da Matriz)",
        tom: "Fria, pragmática, baseada em dados e métricas exatas",
        errosPorNivel: [
            /* Nível 1 */ [
                "Pequeno desvio no cálculo. Ajuste os parâmetros numéricos.",
                "Houve uma ligeira dispersão na lógica algébrica. Recalcule.",
                "Variável mal interpretada. O resultado pede mais atenção aos sinais.",
                "Desvio menor detectado na matriz. Corrija o percurso.",
                "Aritmética sob controle, mas a premissa falhou por um triz.",
                "Erro de atrito no raciocínio. Refaça a operação.",
                "Um tropeço isolado na matriz de dados. Ajuste o foco.",
                "Sinais trocados no meio do caminho. Volte duas casas.",
                "A fórmula estava correta; a execução preliminar, precipitada.",
                "Isso é apenas um ruído estatístico. Elimine-o."
            ],
            /* Nível 2 */ [
                "Outro erro aritmético? Verifique os sinais do domínio.",
                "A redundância de falhas começa a sobrecarregar o algoritmo.",
                "Você está ignorando as restrições do domínio da função.",
                "Dois erros de cálculo seguidos indicam falha na premissa inicial.",
                "A matriz não perdoa pressa na extração de raízes.",
                "Revise sua expansão algébrica. Há um fator escapando.",
                "O erro começa a se repetir de forma sistemática.",
                "Parâmetros numéricos instáveis. Atenção redobrada agora.",
                "Você está tentando forçar uma solução que os dados rejeitam.",
                "Estabilize o raciocínio antes de emitir o próximo resultado."
            ],
            /* Nível 3 */ [
                "Atenção: o desvio estatístico já compromete a confiabilidade dos dados.",
                "O índice de acertos está despencando abaixo da linha de segurança.",
                "Você está operando no escuro. Retorne à teoria básica.",
                "Três desvios consecutivos. O sistema exige uma pausa tática.",
                "Não adianta chutar números; a Matriz exige causalidade.",
                "O erro acumulado já distorceu toda a projeção de desempenho.",
                "Pare. Analise onde o sinal inverteu.",
                "Isso deixou de ser desatenção e virou um padrão de entropia.",
                "Recalcule a rota lógica antes de prosseguir.",
                "A margem de erro analítico chegou ao limite de alerta."
            ],
            /* Nível 4 */ [
                "Alerta crítico! A margem de erro ultrapassou o tolerável pela Matriz.",
                "O processamento está completamente poluído por falhas consecutivas.",
                "Você está quebrando todas as regras lógicas estabelecidas.",
                "Isso é um colapso na modelagem do problema.",
                "Interrompa o fluxo atual. O erro está vindo da base conceitual.",
                "A Matriz rejeita este tipo de procedimento desorganizado.",
                "Cada novo erro afasta você ainda mais da resposta otimizada.",
                "Desconsidere o resultado anterior e reconstrua o raciocínio do zero.",
                "O sistema de controle lógico está acionando travas de segurança.",
                "Retome o controle das variáveis imediatamente."
            ],
            /* Nível 5 */ [
                "Sistema travado! Interrompa os cálculos imediatamente. Reinicialização lógica necessária na base teórica!",
                "Colapso operacional na Matriz. Nenhuma linha a mais será processada sem revisão.",
                "Erro sistêmico grave. Desconecte do impulso e volte aos axiomas fundamentais.",
                "A lógica colapsou. É hora de repensar a estratégia inteira.",
                "Alerta máximo de entropia! Feche as equações e reestude a teoria.",
                "Você está colidindo contra barreiras matemáticas intransponíveis neste ritmo.",
                "Parada obrigatória de segurança. O processamento mental feneceu.",
                "Retorne ao manual base. A Matriz não aceita mais tentativas cegas.",
                "Fim do ciclo de erros. Reestruture seu pensamento analítico agora.",
                "Reinicialização forçada do setor de exatas necessária."
            ]
        ],
        falasRedencao: [
            "Finalmente. O fluxo de dados voltou a convergir.",
            "Até que enfim o algoritmo encontrou a resposta correta.",
            "Boa correção. A matriz foi estabilizada com sucesso.",
            "Cálculo recuperado com exatidão no limite do prazo.",
            "Reconstrução de rota perfeita. Sistema normalizado.",
            "A entropia foi vencida. Ótimo retorno ao padrão ótimo.",
            "Dados realinhados. O fluxo volta a operar em alta eficiência.",
            "Excelente manobra de correção lógica.",
            "Parâmetros ajustados. O sistema respira aliviado.",
            "Correção matemática impecável após a instabilidade."
        ],
        falasSucessoComum: [
            "Cálculo exato. O fluxo de dados da matriz está estabilizado.",
            "Precisão de 100%. Processamento otimizado com sucesso.",
            "Raciocínio lógico impecável. Reduzimos a entropia do sistema.",
            "Variáveis sob controle absoluto. Continue assim.",
            "Parâmetros matemáticos perfeitamente atendidos.",
            "Algoritmo mental executado com eficiência máxima. Sem redundâncias.",
            "Curva de aprendizado perfeitamente linear e ascendente.",
            "Solução elegante e de complexidade reduzida. Excelente trabalho analítico.",
            "A Matriz reconhece seu acerto. Eficiência operacional no teto.",
            "Nenhum ruído estatístico. O resultado final é matematicamente perfeito."
        ]
    },
    "Física": {
        nome: "Capitão Atlas (Guardiões do Reator)",
        tom: "Militar durão, focado em sobrevivência sob pressão extrema",
        errosPorNivel: [
            /* Nível 1 */ [
                "Pressão oscilando. Cuidado com as unidades de medida, soldado.",
                "Vetor desviado por pouco. Ajuste a mira.",
                "Falta de firmeza na aplicação da lei física. Firme o passo.",
                "Desatenção com as grandezas. O reator percebe.",
                "Quase uma boa manobra cinemática. Corrija o ângulo.",
                "O atrito comeu sua vantagem. Preste atenção nos detalhes.",
                "Deslize térmico leve. Mantenha a disciplina.",
                "A força foi aplicada no ponto errado da alavanca.",
                "Isso não passaria numa inspeção de campo.",
                "Recupere a postura tática e tente de novo."
            ],
            /* Nível 2 */ [
                "Outro erro de vetor? O reator está esquentando.",
                "Você está vacilando onde a gravidade não perdoa.",
                "Dois erros seguidos criam brechas na nossa blindagem.",
                "Soldado, a termodinâmica não aceita desculpas emocionais.",
                "O painel de pressão começou a piscar em amarelo.",
                "Mais um erro desses e teremos que evacuar o setor.",
                "Você está esquecendo as bases da dinâmica. Concentre-se!",
                "Erros repetidos em física geram catástrofes mecânicas.",
                "O núcleo está sentindo a falta de rigor no seu cálculo.",
                "Ajuste os ponteiros antes que o sistema entre em pane."
            ],
            /* Nível 3 */ [
                "Atenção ao calor! O setor de exatas está à beira do superaquecimento.",
                "Três falhas de cálculo estrutural. A ponte está balançando perigosamente.",
                "Você está operando no limite da resistência dos materiais.",
                "Acorde! O reator não vai aguentar sua falta de precisão por muito tempo.",
                "Isso é negligência com as leis de Newton. Tenha brio!",
                "O alarme secundário disparou por causa dos seus erros em cadeia.",
                "Pare de improvisar e use o método correto de combate físico.",
                "Cada erro seu é uma tonelada de pressão a mais sobre a carcaça.",
                "A situação está ficando crítica no setor de forças.",
                "Firme o pulso! A física exige comando firme."
            ],
            /* Nível 4 */ [
                "Isso é negligência com a segurança da Refinaria! Acorde, soldado!",
                "Pressão interna disparando! Seus erros estão desestabilizando o núcleo!",
                "Você está colidindo contra paredes invisíveis por pura teimosia analítica.",
                "O painel principal está vermelho vivo! Reaja!",
                "Isso já passou de erro comum; é risco de morte operacional.",
                "Você está ignorando as leis fundamentais do universo sob seu comando.",
                "O escudo térmico está cedendo devido às falhas consecutivas.",
                "Mais um erro e o reator entrará em modo de contenção total.",
                "Disciplina de combate zerada! Recupere o controle agora!",
                "A energia cinética está se voltando contra nós!"
            ],
            /* Nível 5 */ [
                "ALARME VERMELHO! Colapso térmico iminente! Purgue os cálculos e recomece do zero!",
                "Desastre iminente no reator! Interrupção forçada de emergência!",
                "Você falhou em conter a pressão! Descarga de segurança ativada!",
                "Colapso estrutural total provocado por erros seguidos na física básica!",
                "Abandone o painel de controle! Risco catastrófico na Refinaria!",
                "A blindagem rompeu! Seus erros queimaram o núcleo!",
                "Fim da linha para esta tentativa! O sistema colapsou por calor!",
                "Desligamento automático de emergência acionado pelo Capitão Atlas!",
                "Você fritou os circuitos com tanta imprecisão física!",
                "Catástrofe evitada por pouco, mas o setor foi incinerado!"
            ]
        ],
        falasRedencao: [
            "Bom. A pressão voltou ao normal, mas mantenha a guarda alta.",
            "Manobra recuperada no limite. Não vacile de novo, operador.",
            "Excelente correção sob pressão térmica extrema.",
            "Você segurou o reator na beira do abismo. Bem jogado.",
            "Recuperação digna de um operador de elite sob fogo cruzado.",
            "Vetor corrigido bem na hora do impacto. Excelente bravura.",
            "O alarme silenciou graças à sua precisão de última hora.",
            "Isso sim é sangue frio na zona de calor.",
            "Pressão estabilizada. O núcleo reconhece sua bravura.",
            "Salvou a operação no último segundo. Continue vigilante."
        ],
        falasSucessoComum: [
            "Excelente manobra sob pressão! O reator opera em rotação máxima.",
            "Operação limpa e segura. A pressão do setor está estabilizada.",
            "Força e vetor perfeitamente alinhados, soldado.",
            "Resistência de materiais testada e aprovada com louvor.",
            "Bom trabalho. O núcleo térmico agradece sua precisão.",
            "Controle total sobre as leis da termodinâmica. O Reator está seguro em suas mãos.",
            "Impacto cinemático calculado com exatidão militar. Excelente!",
            "Nenhum sinal de superaquecimento. Operação exemplar no setor de exatas.",
            "Você suportou a pressão e entregou o resultado sob o calor do reator.",
            "Postura de combate impecável diante de um problema físico complexo."
        ]
    }
};

    /* FIM FASE 6 */
    // =====================================================================
    // CORREÇÃO: CONTROLES DE COMBATE (ACERTOS E ERROS) & ATALHOS DE TECLADO
    // =====================================================================

    // Função atualizada para exibir o texto completo sem cortes abruptos
    function dispararVozDaFaccao(materia, tipo = 'erro') {
    if (Math.random() > 0.25) return; 

    let chave = "Geral";
    let m = (typeof materia === 'string' ? materia : "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (m.includes("portug")) chave = "Português";
    else if (m.includes("matem") || m.includes("racioc")) chave = "Matemática";
    else if (m.includes("físic") || m.includes("quím") || m.includes("mecân")) chave = "Física";

    if (chave === "Geral" || !ConselhoFaccoes[chave]) return;

    let faccao = ConselhoFaccoes[chave];
    if (!humorFaccoesState[chave]) humorFaccoesState[chave] = { errosSeguidos: 0 };

    let estado = humorFaccoesState[chave];
    let falaEscolhida = "";

    if (tipo === 'erro') {
        estado.errosSeguidos = (Number(estado.errosSeguidos) || 0) + 1;
        let indiceNivel = Math.min(estado.errosSeguidos - 1, 4);
        if (indiceNivel < 0) indiceNivel = 0;
        let nivelFrases = (faccao.errosPorNivel && Array.isArray(faccao.errosPorNivel[indiceNivel])) ? faccao.errosPorNivel[indiceNivel] : ["Atenção ao erro cometido, operador."];
        let randomIndex = Math.floor(Math.random() * nivelFrases.length);
        falaEscolhida = nivelFrases[randomIndex] || "Atenção ao erro.";
    } else {
        // ⚡ Bloco restaurado para os ACERTOS
        let usarRedencao = (estado.errosSeguidos >= 2) && Array.isArray(faccao.falasRedencao) && (faccao.falasRedencao.length > 0);
        let pool = usarRedencao ? faccao.falasRedencao : faccao.falasSucessoComum;
        if (!Array.isArray(pool) || pool.length === 0) pool = ["Excelente acerto, continue assim."];

        falaEscolhida = pool[Math.floor(Math.random() * pool.length)];
        if (!falaEscolhida || falaEscolhida.trim() === "") falaEscolhida = "Excelente acerto, continue assim.";
        estado.errosSeguidos = 0; 
    }

    if (typeof mostrarToast === 'function') {
        mostrarToast(`💬 ${(faccao.nome || "Facção").split(' ')[0]}: "${falaEscolhida}"`);
    }

    let mentoriaElem = document.getElementById('mot-mensagem-ia');
    if (mentoriaElem) {
        mentoriaElem.innerHTML = `<strong class="${chave === 'Português' ? 'text-blue-400' : (chave === 'Matemática' ? 'text-cyan-400' : 'text-red-400')}">${faccao.nome || chave}:</strong> "${falaEscolhida}"`;
    }
}

/* FIM FASE 7 */
// =====================================================================
// 🌍 MOTOR DO MUNDO VIVO (TERMINAL DE GUERRA E FEED DE NOTÍCIAS)
// =====================================================================


// 4. Função Principal: Abre e constrói o cenário visual
window.mapaGuerraInterval = null; // Guarda o loop da animação

    window.abrirMundoVivo = function() {
    if (!db.gamificacao || !db.gamificacao.reputacao) return;

    // ⚡ Abre todos os modais caso haja duplicação
    document.querySelectorAll('#modal-mundo-vivo').forEach(m => m.classList.remove('hidden'));

    renderizarMapaFaccoes();
    clearInterval(window.mapaGuerraInterval);

    window.mapaGuerraInterval = setInterval(() => {
        let isVisible = false;
        document.querySelectorAll('#modal-mundo-vivo').forEach(m => {
            if (!m.classList.contains('hidden')) isVisible = true;
        });

        if (!isVisible) {
            clearInterval(window.mapaGuerraInterval);
        } else {
            renderizarMapaFaccoes();
        }
    }, 300);

    let rep = db.gamificacao.reputacao;
    let faccoesHtml = '';

    let coresFaccao = {
        "Português": { bg: "bg-blue-500", glow: "shadow-[0_0_15px_rgba(59,130,246,0.6)]" },
        "Matemática": { bg: "bg-cyan-500", glow: "shadow-[0_0_15px_rgba(6,182,212,0.6)]" },
        "Física": { bg: "bg-red-500", glow: "shadow-[0_0_15px_rgba(239,68,68,0.6)]" },
        "Geral": { bg: "bg-purple-500", glow: "shadow-[0_0_15px_rgba(168,85,247,0.6)]" }
    };

    Object.entries(window.FACCOES_DATABASE || {}).forEach(([key, fac]) => {
        let val = rep[key] || 0;
        let barCores = coresFaccao[key] || coresFaccao["Geral"];

        let poderTexto = val >= 80 ? "Soberano" : (val >= 50 ? "Dominante" : (val >= 20 ? "Resistindo" : "Ameaçado"));
        let poderCor = val >= 80 ? "text-emerald-400" : (val >= 50 ? "text-blue-400" : (val >= 20 ? "text-yellow-400" : "text-red-500"));

        faccoesHtml += `
            <div>
                <div class="flex justify-between items-end mb-2">
                    <div>
                        <div class="text-white font-black uppercase text-sm">${fac.nome} <span class="text-[10px] text-slate-500 normal-case tracking-normal">(${key})</span></div>
                        <div class="text-[10px] uppercase font-bold mt-0.5 ${poderCor}">${poderTexto}</div>
                    </div>
                    <div class="text-2xl font-black text-white font-mono">${val}%</div>
                </div>
                <div class="w-full h-4 bg-slate-950 rounded-sm border border-slate-800 flex overflow-hidden relative">
                    <div class="absolute inset-0 opacity-20" style="background-image: repeating-linear-gradient(45deg, transparent, transparent 5px, #fff 5px, #fff 10px);"></div>
                    <div class="h-full ${barCores.bg} ${barCores.glow} transition-all duration-1000 relative z-10" style="width: ${val}%"></div>
                </div>
            </div>
        `;
    });

    document.querySelectorAll('#mv-territorios-container').forEach(c => c.innerHTML = faccoesHtml);

    let totalMedia = Math.round((rep["Português"] + rep["Matemática"] + rep["Física"] + rep["Geral"]) / 4);
    document.querySelectorAll('#mv-stat-alianca').forEach(el => el.innerText = `${totalMedia}%`);

    let streak = Number(db.gamificacao.streak || 0);
    document.querySelectorAll('#mv-stat-streak').forEach(el => el.innerText = `${streak} dias`);

    let defconStatus = streak >= 7 ? "DEFCON 5 (Paz Estável - Controle Total)" : (streak >= 3 ? "DEFCON 3 (Alerta Laranja - Avanço Moderado)" : "DEFCON 1 (Alerta Vermelho - Perda de Território)");
    let defconColor = streak >= 7 ? "text-emerald-400" : (streak >= 3 ? "text-yellow-400" : "text-red-500");
    document.querySelectorAll('#mv-status-global').forEach(el => el.innerHTML = `Estado Operacional: <span class="font-black ${defconColor}">${defconStatus}</span>`);

    document.querySelectorAll('#mv-stat-boss').forEach(el => el.innerText = (typeof window.bossesDerrotadosSessao !== 'undefined' && window.bossesDerrotadosSessao > 0) ? `Mk. ${window.bossesDerrotadosSessao + 1}` : "Mk. I");

    renderizarFeedMundoVivo();
};

function renderizarFeedMundoVivo() {
    let feedContainer = $('mv-feed-noticias');
    if (!feedContainer) return;

    if (window.historicoNoticiasGuerra.length === 0) {
        feedContainer.innerHTML = `<div class="text-slate-600 text-center mt-10"><i class="fa-solid fa-ghost text-4xl mb-4"></i><br>Transmissões silenciadas. Nenhuma atividade registrada no sistema.</div>`;
        return;
    }

    feedContainer.innerHTML = window.historicoNoticiasGuerra.map((noticia, index) => {
        // Efeito visual diferente para a notícia mais recente (destaque verde/glowing)
        let isNew = index === 0;
        let borderClass = isNew ? "border-l-4 border-emerald-500 bg-emerald-900/10 pl-3" : "border-l-2 border-slate-700 pl-3";
        let titleClass = isNew ? "text-emerald-400" : "text-amber-500";

        return `
            <div class="${borderClass} py-1 transition-all">
                <div class="text-[10px] text-slate-500 flex gap-2">
                    <span class="text-slate-400"><i class="fa-solid fa-clock text-[9px] mr-1"></i>${noticia.data} ${noticia.hora}</span>
                    <span>[SYS_LOG]</span>
                </div>
                <div class="font-black ${titleClass} tracking-wide mt-1">${noticia.titulo}</div>
                <div class="text-slate-300 mt-1">${noticia.detalhe}</div>
            </div>
        `;
    }).join('<div class="border-b border-slate-800/50 my-2"></div>');
}

// Mesmo banco de facções acessível como window.FACCOES_DATABASE (usado pelo Mundo Vivo)
window.FACCOES_DATABASE = FACCOES_DATABASE;

// Gatilhos do Mundo Vivo ao terminar uma sessão de foco
function dispararGatilhosDaSessao(materia, score) {
    if (Number(score) >= 90) {
        CentralDeGatilhos.disparar('SESSAO_EPICA', { score: score, materia: materia });
    } else if (Number(score) < 50) {
        CentralDeGatilhos.disparar('FALHA_COMBATE', { materia: materia });
    }
}
