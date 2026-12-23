/*
 * Boss Fight (cronômetro): check-in, pomodoro, pausas, ignição, HP do Boss, avaliação e salvamento da sessão.
 * (parte do antigo app.js, reorganizado por assunto)
 */

// ficarNaTela = true: o botão do topo abre o check-in sem levar para o Boss Fight (v2.4)
// v2.88: indo para o Boss Fight com o check-in de hoje já feito, não pergunta de novo (refazer: botão Bateria do topo)
function abrirCheckinEnergia(ficarNaTela) {
    if (!ficarNaTela) { mudarAba('aba-cronometro'); if (window.Diagnostico && Diagnostico.atual && Diagnostico.atual.checkin) return; }
    $('modal-energia').classList.remove('hidden');
}

// v2.88: botão ⚔️ do Roteiro e do Cronograma: abre o Boss Fight já com a matéria e a aula escolhidas
function irParaBoss(linha) {
    const r = (db.roteiro || []).find((x) => x.linha === linha);
    if (!r) return;
    if (cronoOn || cronoSeg) { mostrarToast('Já tem uma sessão no Boss Fight. Termine ou salve antes de trocar de aula.'); return mudarAba('aba-cronometro'); }
    window.bossAulaPedida = r.linha;   // boss_painel.carregar usa esta aula em vez da do plano
    const sel = $('crono-materia');
    if (sel && [...sel.options].some((o) => o.value === r.materia)) { sel.value = r.materia; if (sel.onchange) sel.onchange(); }
    abrirCheckinEnergia();
    if ($('crono-aula-select')) { $('crono-aula-select').value = String(r.linha); renderBriefingBossFight(); }
}

function updateLabel(id,v,l) { $(`val-${id}`).innerText=l[v-1]; }

// Check-in (v2.4): grava no banco e depois aplica o DIAGNÓSTICO do programa (diagnostico.js).
// O protocolo, a meta e o pomodoro saem de plano_inteligente.diagnostico — antes eram calculados aqui
// e se perdiam ao recarregar a tela.
let salvandoCheckin = false;
async function iniciarBossFightComEnergia() {
    if (salvandoCheckin) return;   // clique duplo gravava dois check-ins
    salvandoCheckin = true;
    let s = parseInt($('rng-sono').value), f = parseInt($('rng-fadiga').value), m = parseInt($('rng-motivacao').value);
    let pctEnergia = Math.round(((s + f + m) / 3 / 5) * 100);
    $('modal-energia').classList.add('hidden');
    try { await programa.salvarCheckinTaticoBack(s, f, m, pctEnergia); }
    catch (e) { avisarFalhaGravacao("o check-in", e); }
    finally { salvandoCheckin = false; }
    await Diagnostico.atualizar(true);
    // v2.8: veio do "Estudar agora" → já liga o cronômetro
    const veioDoBotao = Date.now() - (window.estudarAgoraPendente || 0) < 180000;   // 3 min: check-in cancelado não liga depois
    window.estudarAgoraPendente = 0;
    if (veioDoBotao && !cronoOn) { mudarAba('aba-cronometro'); window.acionarIgniçãoTatica(); }
    // v2.71 layout novo: as perguntas rápidas do dia vêm aqui (não no meio do estudo)
    else if (document.documentElement.classList.contains('novo') && window.Calendario) Calendario.perguntarAoAbrir();
}


function alternarModoPomodoro() { 
  let c = $('toggle-pomodoro').checked;
  let d = $('pomo-dot');
  let bg = $('pomo-bg');
  let s = $('crono-status');
  let btnPmo = $('btn-pomo-switch'); 

  if(c){ 
      if($('configs-pomodoro')) $('configs-pomodoro').classList.remove('hidden'); 
      if(d) d.classList.add('translate-x-4'); 
      if(bg) bg.classList.replace('bg-slate-700','bg-red-600'); 
      if(s) s.innerText = "POMODORO: PRONTO"; 
      if(btnPmo) btnPmo.classList.remove('hidden'); 
  } else { 
      if($('configs-pomodoro')) $('configs-pomodoro').classList.add('hidden'); 
      if(d) d.classList.remove('translate-x-4'); 
      if(bg) bg.classList.replace('bg-red-600','bg-slate-700'); 
      if(s) s.innerText = "SESSÃO LIVRE"; 
      if(btnPmo) btnPmo.classList.add('hidden'); 
  } 
  pomoState = 'FOCO'; pomoSeg = 0; pausaSeg = 0; 
  if(typeof updPomoBtnUI === 'function') updPomoBtnUI();
}

function switchPomoState() {
  if (!$('toggle-pomodoro').checked) return; if (!cronoOn) return alert("Inicie o tempo (Atacar) primeiro!"); 
  let lF = Number($('pomo-foco').value) * 60, lP = Number($('pomo-pausa').value) * 60;
  if (pomoState === 'FOCO') { pomoState = 'PAUSA'; pausaSeg = 0; countPausasManuais++; if (pomoSeg < lF) mostrarToast("Pausa antecipada! Boss recuperou um pouco de HP."); let punicaoBase = (lF - pomoSeg) * 0.5; if (punicaoBase > 0) danoSessao = Math.max(0, danoSessao - punicaoBase); updPomoBtnUI(); $('crono-status').innerText = "INICIANDO PAUSA..."; } 
  // v2.4: encurtar a pausa não dá mais bônus de combo (premiava não descansar, contra o check-in)
  else { pomoState = 'FOCO'; pomoSeg = 0; if (pausaSeg < lP) mostrarToast("Pausa encurtada. Descansar também faz parte do treino."); updPomoBtnUI(); $('crono-status').innerText = "RETORNANDO AO FOCO..."; }
}

function updPomoBtnUI() {
  let btn = $('btn-pomo-switch'); if (!btn) return;
  if (pomoState === 'FOCO') { btn.innerHTML = '<i class="fa-solid fa-mug-hot mr-2"></i> Ir p/ Pausa'; btn.className = "col-span-2 bg-blue-600 hover:bg-blue-500 text-white font-black text-sm py-4 rounded-xl transition"; } 
  else { btn.innerHTML = '<i class="fa-solid fa-khanda mr-2"></i> Voltar ao Foco'; btn.className = "col-span-2 bg-red-600 hover:bg-red-500 text-white font-black text-sm py-4 rounded-xl transition"; }
}

// =====================================================================
// 🎮 FUNÇÃO DE RESPOSTA DO JOGO (GLOBAL E BLINDADA)
// =====================================================================

window.registrarRespostaInGame = function(tipo, materiaParam) {
    let materiaAtual = materiaParam;

    if (!materiaAtual || typeof materiaAtual !== 'string' || materiaAtual.trim() === "") {
        let selectMateria = document.getElementById('crono-materia');

        if (selectMateria && selectMateria.value) {
            materiaAtual = selectMateria.value;
        } else if (typeof sessaoMateria !== 'undefined' && sessaoMateria) {
            materiaAtual = sessaoMateria;
        } else {
            materiaAtual = 'Português'; 
        }
    }

    const tipoResp = String(tipo || '').toLowerCase().trim();

    if (tipoResp === 'acerto' || tipoResp === 'sucesso') {
        if (typeof inGameAcertos !== 'undefined') inGameAcertos++;
        if (typeof $ === 'function' && $('display-acertos-sessao')) {
            $('display-acertos-sessao').innerText = inGameAcertos;
            if (typeof pulsarElemento === 'function') pulsarElemento('display-acertos-sessao', 'text-glow-green');
        }
        if (typeof tocar === 'function') tocar('audio-coin');
        dispararVozDaFaccao(materiaAtual, 'sucesso');
    } else {
        if (typeof inGameErros !== 'undefined') inGameErros++;
        if (typeof $ === 'function' && $('display-erros-sessao')) {
            $('display-erros-sessao').innerText = inGameErros;
            if (typeof pulsarElemento === 'function') pulsarElemento('display-erros-sessao');
        }
        if (typeof tocar === 'function') tocar('audio-error');
        dispararVozDaFaccao(materiaAtual, 'erro');
    }

    if (typeof atualizarHPBoss === 'function') {
        atualizarHPBoss();
    }
};

    // =====================================================================
// ⚔️ BOSS FIGHT COM FALA DINÂMICA (DIRETOR NARRATIVO INTEGRADO)
// =====================================================================
// =====================================================================
// 1. BANCO GLOBAL DE CHEFES E FACÇÕES (DECLARADOS NO TOPO DO ESCOPO)
// =====================================================================
window.CHEFES_DATABASE = {
    "Português": {
        nome: "Sintax, o Tecno-Scriba",
        fases: [
            { min: 0,  max: 39,  titulo: "Sintax: Aprendiz de Traços", hpBase: 2000, avatar: "fa-book-skull", cor: "text-blue-400", fala: "Você acha que domina a norma culta?" },
            { min: 40, max: 79,  titulo: "Sintax: Tecno-Scriba de Fogo", hpBase: 5000, avatar: "fa-scroll", cor: "text-indigo-400", fala: "As conjunções adversativas vão congelar seu raciocínio!" },
            { min: 80, max: 100, titulo: "Sintax: Imperador da Semântica", hpBase: 10000, avatar: "fa-crown", cor: "text-purple-400", fala: "Sua interpretação é impecável... mas sobreviverá ao texto final?" }
        ]
    },
    "Matemática": {
        nome: "Numerus, o Autômato Quântico",
        fases: [
            { min: 0,  max: 39,  titulo: "Numerus: Núcleo Binário", hpBase: 2500, avatar: "fa-calculator", cor: "text-cyan-400", fala: "Cálculo de probabilidade de sua aprovação: 12%." },
            { min: 40, max: 79,  titulo: "Numerus: Processador Quântico", hpBase: 6000, avatar: "fa-network-wired", cor: "text-blue-500", fala: "Reescrevendo as matrizes de análise!" },
            { min: 80, max: 100, titulo: "Numerus: Singularidade Lógica", hpBase: 12000, avatar: "fa-robot", cor: "text-emerald-400", fala: "Seus acertos superaram meus algoritmos... Impossível!" }
        ]
    },
    "Física": {
        nome: "Gensai, o Leviatã da Pressão",
        fases: [
            { min: 0,  max: 39,  titulo: "Gensai: Forjador de Vapor", hpBase: 4000, avatar: "fa-volcano", cor: "text-orange-500", fala: "A pressão está subindo. Aguenta o calor?" },
            { min: 40, max: 79,  titulo: "Gensai: Reator Célula-Termo", hpBase: 8500, avatar: "fa-fire-burner", cor: "text-red-500", fala: "Superaquecimento iminente no Setor de Exatas!" },
            { min: 80, max: 100, titulo: "Gensai: Colosso do Vácuo", hpBase: 15000, avatar: "fa-dragon", cor: "text-yellow-400", fala: "Sua base teórica é inabalável... O Núcleo é seu!" }
        ]
    },
    "Geral": {
        nome: "Guardião do Edital",
        fases: [
            { min: 0,  max: 39,  titulo: "Entropia Inicial", hpBase: 2000, avatar: "fa-skull", cor: "text-slate-400", fala: "O começo exige disciplina mecânica." },
            { min: 40, max: 79,  titulo: "Sombra da Procrastinação", hpBase: 5000, avatar: "fa-ghost", cor: "text-purple-400", fala: "Não perca o ritmo diário!" },
            { min: 80, max: 100, titulo: "Titã da Aprovação", hpBase: 10000, avatar: "fa-trophy", cor: "text-yellow-400", fala: "A vaga na Petrobras está próxima!" }
        ]
    }
};

// =====================================================================
// 2. FUNÇÃO DE ATUALIZAÇÃO DO BOSS (EVOLUÇÃO DINÂMICA SEM PARAR O CRONÔMETRO)
// =====================================================================
function atualizarHPBossBase() {
    try {
        let dbChefes = window.CHEFES_DATABASE || CHEFES_DATABASE;
        if (!dbChefes) return; // Trava de proteção se o banco ainda estiver carregando

        let matSel = ($('crono-materia') && $('crono-materia').value) ? $('crono-materia').value : "";

        let chaveChefe = "Geral";
        if (matSel.toLowerCase().includes("portug")) chaveChefe = "Português";
        else if (matSel.toLowerCase().includes("matem") || matSel.toLowerCase().includes("racioc")) chaveChefe = "Matemática";
        else if (matSel.toLowerCase().includes("físic") || matSel.toLowerCase().includes("quím") || matSel.toLowerCase().includes("mecân")) chaveChefe = "Física";

        let chefeInfo = dbChefes[chaveChefe] || dbChefes["Geral"];

        let totalAulas = 0, concluidasAulas = 0;
        if (typeof db !== 'undefined' && db.roteiro) {
            let aulasMat = db.roteiro.filter(r => r.materia === matSel || chaveChefe === "Geral");
            totalAulas = aulasMat.length;
            concluidasAulas = aulasMat.filter(r => String(r.status).toUpperCase().includes("CONCLU")).length;
        }

        let pctEditalMateria = totalAulas > 0 ? Math.round((concluidasAulas / totalAulas) * 100) : 0;
        let faseAtual = chefeInfo.fases.find(f => pctEditalMateria >= f.min && pctEditalMateria <= f.max) || chefeInfo.fases[0];

        // Inicializa o contador de bosses derrotados e controle de morte na sessão
        if (typeof window.bossesDerrotadosSessao === 'undefined') {
            window.bossesDerrotadosSessao = 0;
            window.danoAcumuladoAnterior = 0;
            window.ultimoBossMortoLvl = -1;
        }

        let hpTotal = faseAtual.hpBase * (1 + (window.bossesDerrotadosSessao * 0.5));

        // Corrige o cálculo e mescla tudo em uma única declaração
        let multiplicadorHardcore = (typeof isHard !== 'undefined' && isHard) ? 1.5 : 1.0;
        // CORREÇÃO: Utiliza a variável global "danoSessao" que absorve os bônus/debuffs tick-a-tick do setInterval
        let danoSessaoAtual = (danoSessao + (inGameAcertos * 150) - (inGameErros * 100)) * multiplicadorHardcore;
        if (danoSessaoAtual < 0) danoSessaoAtual = 0;

        let danoEfetivoBoss = danoSessaoAtual - window.danoAcumuladoAnterior;
        let hpRestante = Math.min(hpTotal, Math.max(0, hpTotal - danoEfetivoBoss)); // nunca passa do máximo

        let falaDinamica = faseAtual.fala;
        let bossMorreuAgora = false;

        // --- VERIFICAÇÃO DE MORTE E TRANSIÇÃO DINÂMICA (SEM PARAR O CRONÔMETRO) ---
        if (hpRestante <= 0 && cronoSeg > 5) {
            if (window.ultimoBossMortoLvl !== window.bossesDerrotadosSessao) {
                window.ultimoBossMortoLvl = window.bossesDerrotadosSessao;
                bossMorreuAgora = true;

                // Restaura o grito clássico de morte
                falaDinamica = "ARGH! Você... superou meus cálculos... IMPOSSÍVEL!";

                if (typeof tocar === 'function') tocar('audio-levelup');
                if (typeof confetti !== 'undefined') confetti({ particleCount: 200, spread: 90, origin: { y: 0.4 } });

                // Restaura o nome exato do chefe/fase derrotado no Toast
                if (typeof mostrarToast === 'function') mostrarToast(`⚔️ VOCÊ DERROTOU ${faseAtual.titulo}!`);
                avisarCelular("Boss derrotado 🏆", faseAtual.titulo, "ok");
                if (typeof DiretorNarrativo !== 'undefined' && typeof DiretorNarrativo.ganharReputacao === 'function') DiretorNarrativo.ganharReputacao(chaveChefe, 15);
                if (typeof addXP === 'function') addXP(1000, "Boss Derrotado!");

                if (typeof db !== 'undefined' && db.eco) {
                    // Nerf: Boss dropa apenas 10 moedas base, +2 por nível extra.
                    let lootBoss = 10 + (window.bossesDerrotadosSessao * 2);
                    // Grava no extrato (correção v1.4: antes as moedas só apareciam na tela e sumiam ao reabrir)
                    google.script.run.withSuccessHandler(novoSaldo => {
                        db.eco.saldo = novoSaldo;
                        db.eco.bossesDerrotados = (db.eco.bossesDerrotados || 0) + 1;
                        db.eco.ganhosHoje = (db.eco.ganhosHoje || 0) + lootBoss;
                        if (typeof renderEconomiaUI === 'function') renderEconomiaUI();
                    }).registrarTransacaoEco("BOSS_KILL", `Boss derrotado: ${faseAtual.titulo}`, lootBoss, false);
                    setTimeout(() => { if(typeof mostrarToast === 'function') mostrarToast(`💰 Loot: +${lootBoss} moedas dropadas do Boss!`) }, 2000);
                }

                // Incrementa o nível e ajusta o acumulador de dano para o próximo tier nascer com HP cheio
                window.bossesDerrotadosSessao++;
                window.danoAcumuladoAnterior = danoSessaoAtual;
                hpTotal = faseAtual.hpBase * (1 + (window.bossesDerrotadosSessao * 0.5));
                hpRestante = Math.max(0, hpTotal - (danoSessaoAtual - window.danoAcumuladoAnterior));
            }
        }

        let pctBarra = Math.round((hpRestante / hpTotal) * 100);

        // Diálogos normais se não acabou de morrer no ciclo atual
        if (!bossMorreuAgora) {
            if (window.bossesDerrotadosSessao > 0) {
                falaDinamica = `O chefe evoluiu! Retornou na forma de Mk. ${window.bossesDerrotadosSessao + 1}!`;
            } else if (typeof DiretorNarrativo !== 'undefined' && typeof DiretorNarrativo.calcularDiasSemEstudar === 'function') {
                let diasAusente = DiretorNarrativo.calcularDiasSemEstudar(chaveChefe);
                if (diasAusente >= 7) {
                    falaDinamica = `Você sumiu por ${diasAusente} dias de ${chaveChefe}! Achou que eu não tomaria seu território?`;
                } else if (inGameAcertos >= 10) {
                    falaDinamica = `Sua sequência de acertos está destruindo minha armadura!`;
                } else if (inGameErros >= 3) {
                    falaDinamica = `Sua mente hesitou! Erros custam caro no concurso!`;
                }
            }
        }

        let tituloExibicao = window.bossesDerrotadosSessao > 0 ? `${faseAtual.titulo} (Mk. ${window.bossesDerrotadosSessao + 1})` : faseAtual.titulo;

        // Injeção visual na interface
        if ($('boss-name')) $('boss-name').innerText = `${tituloExibicao} (Edital: ${pctEditalMateria}%)`;
        if ($('boss-hp-txt')) $('boss-hp-txt').innerText = `${Math.floor(hpRestante)} / ${Math.floor(hpTotal)} HP`;
        if ($('boss-hp-barra')) $('boss-hp-barra').style.width = `${pctBarra}%`;

        if ($('crono-status')) {
            // Se morreu, força a cor do texto para vermelho piscando para destacar o grito de morte
            let corFala = bossMorreuAgora ? "text-red-500 font-black animate-pulse" : faseAtual.cor;
            $('crono-status').innerHTML = `<span class="${corFala} italic">"${falaDinamica}"</span>`;
        }

        let bossIconElem = document.querySelector('#boss-container-ui .fa-dragon, #boss-container-ui .fa-boss, #boss-container-ui .fa-book-skull, #boss-container-ui .fa-scroll, #boss-container-ui .fa-crown, #boss-container-ui .fa-calculator, #boss-container-ui .fa-network-wired, #boss-container-ui .fa-robot, #boss-container-ui .fa-volcano, #boss-container-ui .fa-fire-burner, #boss-container-ui .fa-skull, #boss-container-ui .fa-ghost, #boss-container-ui .fa-trophy');
        if (bossIconElem) {
            bossIconElem.className = `fa-solid ${faseAtual.avatar} ${faseAtual.cor} ${bossMorreuAgora ? 'opacity-50 grayscale' : ''}`;
        }

    } catch(err) {
        console.warn("Aviso na atualização do Boss:", err.message);
    }
}

function atualizarMetaRealTime() {
   let metaS = metaTaticaH * 3600, tH = hjGlobSeg + cronoSeg, pct = Math.min((tH / metaS) * 100, 100).toFixed(1);
   if ($('rt-meta-txt')) $('rt-meta-txt').innerText = `${pct}%`; if ($('rt-meta-barra')) { $('rt-meta-barra').style.width = `${pct}%`; $('rt-meta-barra').className = pct >= 100 ? "bg-green-500 h-full transition-all" : "bg-blue-500 h-full transition-all"; }
   updMeta(cronoSeg); 
}

function toggleHardcore() { isHard=$('toggle-hardcore').checked; let i=$('icone-hardcore'); if(isHard){i.classList.add('text-red-500');i.classList.remove('text-slate-600');mostrarToast("HARDCORE ATIVADO!");}else{i.classList.remove('text-red-500');i.classList.add('text-slate-600');} }

function abrirModalAvaliacaoBase() { 
  if(cronoSeg === 0) return alert("Sessão sem tempo registrado!"); 
  let materiaSelecionada = $('crono-materia').value; if(!materiaSelecionada) return alert("Selecione a matéria antes de salvar!"); 
  $('txt-modal-tempo').innerText = formatTime(cronoSeg); $('txt-modal-pausas').innerText = countPausasManuais;
  $('input-modal-acertos').value = inGameAcertos; $('input-modal-erros').value = inGameErros; $('check-concluir-aula').checked = false;
  ligarCamposQuestoes();
  let aulasDaMateria = (db.roteiro || []).filter(r => r.materia === materiaSelecionada), optionsHTML = '<option value="">Apenas Salvar Horas (Sem Roteiro)</option>';
  aulasDaMateria.forEach(a => { optionsHTML += `<option value="${a.linha}">${a.aula}</option>`; }); $('select-modal-aula').innerHTML = optionsHTML;
  $('modal-fim-sessao').classList.remove('hidden');
}

// v2.27: "feitas", "acertos" e "erros" andam juntos: feitas = acertos + erros.
// Quem só clica ✗ no Boss Fight agora diz o total no fim, e os acertos saem da conta (antes ficavam 0).
function ligarCamposQuestoes() {
    const f = $('input-modal-feitas'), a = $('input-modal-acertos'), e = $('input-modal-erros');
    if (!f) return;
    const n = (x) => Math.max(0, parseInt(x.value) || 0);
    f.value = n(a) + n(e);
    const aviso = () => {
        const so = n(e) > 0 && n(a) === 0;
        $('aviso-modal-questoes').className = `text-[11px] mb-6 ${so ? 'text-orange-400 font-bold' : 'text-slate-400'}`;
        $('aviso-modal-questoes').innerText = so
            ? `⚠ Só erros: ${n(e)} feitas e ${n(e)} erradas (0% de acerto). Se você fez mais questões, coloque o total em "Questões feitas".`
            : "Diga quantas questões fez no total. Os acertos são calculados sozinhos (feitas − erros). Não fez questões? Deixe 0.";
    };
    f.oninput = () => { if (n(e) > n(f)) e.value = n(f); a.value = n(f) - n(e); aviso(); };
    e.oninput = () => { if (n(f) < n(e)) f.value = n(e); a.value = n(f) - n(e); aviso(); };
    a.oninput = () => { f.value = n(a) + n(e); aviso(); };
    aviso();
}

    function gerarScoreESalvarSessao() {
    {   // v2.27: confirma antes de gravar "só erros" (é o que deixava o roteiro com 0% falso)
        const ac = parseInt($('input-modal-acertos').value) || 0, er = parseInt($('input-modal-erros').value) || 0;
        if (er > 0 && ac === 0 && !confirm(`Você vai salvar ${er} erro(s) e 0 acertos (0% nesta aula).

Fez só essas ${er} questões? Clique OK.
Fez mais? Clique Cancelar e coloque o total em "Questões feitas".`)) {
            $('input-modal-feitas').focus(); $('input-modal-feitas').select();
            return;
        }
    }
    let diff = Number($('eval-diff').value), 
        learn = Number($('eval-learn').value), 
        feelRadio = document.querySelector('input[name="eval-feel"]:checked'), 
        feel = feelRadio ? feelRadio.value : 'neutral', 
        fugaRadio = document.querySelector('input[name="eval-fuga"]:checked'), 
        fuga = fugaRadio ? fugaRadio.value : 'nao', 
        motivoFuga = fuga === 'sim' ? $('eval-motivo-fuga').value : 'Nenhum';

    let score = 100; 
    score -= (countPausasManuais * 2); 
    score -= Math.floor(countOvertimePausa / 60); 
    score += Math.floor(countOvertimeFoco / 60); 

    if (learn >= 4) score += 5; 
    if (learn <= 2) score -= 10; 
    if (feel === 'bad') score -= 10; 
    else if (feel === 'good') score += 10; 
    if (fuga === 'sim') score -= 15; 
    if (score > 100) score = 100; 
    if (score < 10) score = 10;

    let acertosSessao = parseInt($('input-modal-acertos').value) || 0, 
        errosSessao = parseInt($('input-modal-erros').value) || 0;

    // ⚡ FRAUDE REAL: Só invalida se o Score for extremamente baixo (<30) 
// ou se a fuga for por Celular/Redes Sociais. Cansaço e Ansiedade NÃO zeram o ganho!
let isFraude = (score < 30 || (fuga === 'sim' && motivoFuga === 'Celular / Redes Sociais'));
    let recompensaIA = AIEconomista.calcularRecompensa(cronoSeg, countPausasManuais, countOvertimePausa, countOvertimeFoco, diff, acertosSessao, isFraude);

    let lazerGanho = recompensaIA.moedas, 
        minFoco = cronoSeg / 60, 
        xpGanho = Math.floor(minFoco * 10) + (acertosSessao * 2);   // v2.27: os acertos confirmados no fim (antes: só os ✓ clicados)

    if (score >= 90) xpGanho = Math.floor(xpGanho * 1.5);
    if (isFraude) xpGanho = 0;   // v2.15: sessão invalidada retém as moedas E o XP (antes o XP vinha mesmo assim)

    let tx = `IA Economista: ${recompensaIA.justificativa}. `; 

    // Dívida (v2.6): o PROGRAMA desconta ao gravar (economia.ganhar_estudo). Aqui é só a prévia —
    // antes a tela descontava aqui mesmo, e reabrir/repetir o salvamento descontava de novo.
    let dividaAtual = Number(db.gamificacao ? db.gamificacao.emprestimoSaldo || 0 : 0);
    let valorRetido = (dividaAtual > 0 && lazerGanho > 0 && !isFraude) ? Math.min(dividaAtual, Math.ceil(lazerGanho * ajuste('eco_retencao_pct', 50) / 100)) : 0;
    if (valorRetido) tx += `\n⚠️ DÍVIDA ATIVA: ${valorRetido} das ${lazerGanho} moedas vão para a dívida. Restarão ${dividaAtual - valorRetido} a pagar. `;

    if (isFraude) {
        tx += `Sessão invalidada. Ganhos retidos para evitar inflação artificial.`;
    } else if (score >= 90 && dividaAtual <= 0) {
        tx += `Incrível. Seu foco gerou o máximo de Capital e XP possíveis.`; 
    } else if (score >= 70 && dividaAtual <= 0) {
        tx += `Boa sessão. Apesar de leves distrações, o aprendizado fluiu bem.`; 
    } else if (dividaAtual <= 0) {
        tx += `Sessão turbulenta. IA detectou interrupções que prejudicaram a absorção.`;
    }

    payloadSessaoAtual = { 
        idSessao: idDaSessao(),
        materia: $('crono-materia').value, 
        aulaNome: $('select-modal-aula').options[$('select-modal-aula').selectedIndex].text, 
        segundos: cronoSeg, 
        tempoFormatado: formatTime(cronoSeg), 
        bateria: estadoTatico ? Math.round((estadoTatico.media/5)*100) : "",   // sem check-in: vazio (v2.4)
        acertos: acertosSessao, 
        erros: errosSessao, 
        linhaRoteiro: $('select-modal-aula').value, 
        statusRoteiro: $('check-concluir-aula').checked ? "CONCLUÍDO" : "PENDENTE", 
        pausasManuais: countPausasManuais, 
        overtimeFoco: countOvertimeFoco, 
        overtimePausa: countOvertimePausa, 
        qualidadeSessao: score, 
        aprendizado: learn, 
        dificuldade: diff, 
        fugaFoco: fuga, 
        motivoFuga: motivoFuga, 
        isFraude: isFraude, 
        lazerGanho: Number(lazerGanho),      // ganho cheio; o programa desconta a dívida ao gravar
        retidoPrevisto: valorRetido,
        xpGanho: Number(xpGanho),
        pagFinal: parseInt($('input-modal-pag').value) || 0
    };   

    $('modal-fim-sessao').classList.add('hidden'); 
    $('res-score').innerText = score; 
    $('res-score').className = `text-6xl font-black mb-2 ${score>=80?'text-green-500':(score>=50?'text-yellow-500':'text-red-500')}`; 
    $('res-stars').innerText = '★'.repeat(Math.round(score/20)) + '☆'.repeat(5-Math.round(score/20));

    $('res-ia-text').innerText = tx; 
    $('res-xp').innerText = `+${xpGanho}`; 
    $('res-lazer').innerText = valorRetido ? `+${lazerGanho - valorRetido} (−${valorRetido} dívida)` : `+${lazerGanho}`;
    $('modal-score-resultado').classList.remove('hidden');

    if(score >= 80) tocar('audio-levelup'); 
    else if(isFraude) tocar('audio-error'); 
    else tocar('audio-coin');
}

    function finalizarProcessoSessaoBase() {
    let payload = payloadSessaoAtual; 
    if (!payload) return; 

    $('modal-score-resultado').classList.add('hidden'); 
    mostrarToast("Sincronizando Banco de Dados e Economia...");

    // Atualiza saldo local e ganho diário do app na hora (o desconto da dívida é o mesmo que o programa faz)
    const liquido = payload.lazerGanho - (payload.retidoPrevisto || 0);
    db.eco.saldo = (db.eco.saldo || 0) + liquido;
    db.eco.ganhosHoje = (db.eco.ganhosHoje || 0) + Math.max(0, payload.lazerGanho);
    renderEconomiaUI();

    google.script.run.withSuccessHandler(mensagemRetorno => {
        mostrarToast(mensagemRetorno);
        if (String(mensagemRetorno).startsWith("Esta sessão já estava salva")) {   // v2.97: nada novo foi gravado
            db.eco.saldo -= liquido;
            db.eco.ganhosHoje -= Math.max(0, payload.lazerGanho);
            renderEconomiaUI();
            payloadSessaoAtual = null; window.dataSessaoRecuperada = null; window.idSessao = null;
            if (typeof esquecerSessaoAberta === 'function') esquecerSessaoAberta();
            cronoSeg = 0; pomoSeg = 0; pausaSeg = 0;
            $('crono-display').innerText = "00:00:00"; botoesCronoParado(false);
            return;
        }
        if (payload.retidoPrevisto && db.gamificacao) {   // espelho só para a tela; quem grava a dívida é o programa
            db.gamificacao.emprestimoSaldo = Math.max(0, Number(db.gamificacao.emprestimoSaldo || 0) - payload.retidoPrevisto);
            gData.emprestimoSaldo = db.gamificacao.emprestimoSaldo;
            if (typeof atualizarPainelDivida === 'function') atualizarPainelDivida();
        }

        if(!db.tempo) db.tempo = [];
        db.tempo.push([payload.dataSessao || (getDtBr()+' '+new Date().toLocaleTimeString('pt-BR')), payload.materia, payload.segundos, payload.tempoFormatado, payload.bateria]);
        Diagnostico.atualizar();   // v2.9: sessão já gravada → sequência "nunca zero" e meta do dia

        db.avaliacoes = db.avaliacoes || [];
        db.avaliacoes.push([ payload.dataSessao ? payload.dataSessao.split(' ')[0] : getDtBr(),payload.materia, payload.aulaNome, payload.segundos, payload.pausasManuais, payload.overtimeFoco, payload.overtimePausa, payload.qualidadeSessao, "Salvo", payload.aprendizado, payload.dificuldade, payload.fugaFoco, payload.motivoFuga ]);

        if(payload.linhaRoteiro && db.roteiro) { 
            let r = db.roteiro.find(x => x.linha == payload.linhaRoteiro); 
            if (r) { 
                r.acertos += payload.acertos; 
                r.questoes += (payload.acertos + payload.erros); 
                // Igual ao banco: a sessão só CONCLUI a aula, nunca devolve para pendente,
                // e a data da 1ª conclusão é mantida.
                if (payload.statusRoteiro === "CONCLUÍDO" && !(r.status === "CONCLUÍDO" && r.dataConclusao)) {
                    r.status = "CONCLUÍDO";
                    r.dataConclusao = payload.dataSessao ? payload.dataSessao.split(' ')[0] : getDtBr();
                    if (typeof renderizarFilaRevisoes === 'function') renderizarFilaRevisoes();
                    if (typeof sugerirQuestoesPosAula === 'function') sugerirQuestoesPosAula(r.linha);   // v2.11
                }

                // ⚡ NOVO: Sincroniza a página lida automaticamente com o Diário
                if (payload.pagFinal > 0) {
                    r.pagAtual = payload.pagFinal;
                    if (typeof google !== 'undefined' && google.script.run) {
                        google.script.run.salvarProgressoPDF(r.linha, r.pagAtual, r.totalPag || 0, r.obsLeitura || "Atualizado via Pós-Sessão");
                    }
                }
            } 
        }

        if (payload.xpGanho > 0) addXP(payload.xpGanho, "Treinamento Finalizado");

        // Reseta contadores da sessão
        cronoSeg = 0; pomoSeg = 0; pausaSeg = 0; pomoState = 'FOCO'; danoSessao = 0; combo = 1.0; 
        inGameAcertos = 0; inGameErros = 0; countPausasManuais = 0; countOvertimeFoco = 0; countOvertimePausa = 0;
        window.bossMortoNestaSessao = false;
        // O Boss da próxima sessão nasce do zero (correção v1.4: sobrava o dano antigo e a vida passava do máximo)
        window.bossesDerrotadosSessao = 0; window.danoAcumuladoAnterior = 0; window.ultimoBossMortoLvl = -1;
        window.tempoPausadoTotalSeg = 0;
        payloadSessaoAtual = null;
        window.dataSessaoRecuperada = null;
        window.idSessao = null;   // a próxima sessão ganha outro id
        if (typeof esquecerSessaoAberta === 'function') esquecerSessaoAberta();

        $('crono-display').innerText = "00:00:00"; 
        botoesCronoParado(false); window.isPausaLimpa = false;
        if ($('pomo-timer-status')) $('pomo-timer-status').innerHTML = '';
        if ($('crono-status')) $('crono-status').innerHTML = 'AGUARDANDO COMBATE';
        $('display-acertos-sessao').innerText = "0"; 
        $('display-erros-sessao').innerText = "0"; 

        let cb=$('crono-combo'); 
        if(cb){ cb.innerText="x1.0 Combo"; cb.classList.remove('combo-text','text-orange-500'); cb.classList.add('text-yellow-500'); }

        updPomoBtnUI(); 
        atualizarDashCrono(); 
        atualizarStatsDash(); 
        gerarMatriz(); 
        atualizarHPBoss(); 
        if(payload.linhaRoteiro) renderRotViews(); 
        analisarVigia();
    }).withFailureHandler(err => {
        // Não gravou: desfaz as moedas da tela e reabre o resultado para tentar de novo. O tempo continua guardado.
        db.eco.saldo -= liquido;
        db.eco.ganhosHoje -= Math.max(0, payload.lazerGanho);
        renderEconomiaUI();
        $('modal-score-resultado').classList.remove('hidden');
        avisarFalhaGravacao("a sessão. Clique de novo em Sincronizar", err);
    }).salvarSessaoCompleta(payload);
}

    function atualizarDashCronoBase() {
      let tTotal = 0, hHoje = 0, rM={}, cM={}, bM={}, bCount={}; 
      let dw = new Date(); dw.setHours(0,0,0,0); 

      // Inicializa os últimos 7 dias para o gráfico
      for(let i=6; i>=0; i--){
          let d = new Date(); d.setDate(d.getDate()-i); 
          let st = getDtBr(d); 
          cM[st]=0; bM[st]=0; bCount[st]=0;
      }

      if (db.tempo) {
          db.tempo.forEach(x => {
              let segundos = 0;

              // 1. FORÇA a leitura pelo formato de horas primeiro, para fugir dos números quebrados na planilha
              let tempoStr = String(x[3] || '');
              if (tempoStr.includes(':')) {
                  let partes = tempoStr.split(':');
                  if (partes.length === 3) {
                      segundos = (parseInt(partes[0]) * 3600) + (parseInt(partes[1]) * 60) + parseInt(partes[2]);
                  }
              }

              // 2. Só usa os segundos brutos se o tempo formatado não existir
              if (segundos === 0) {
                  segundos = Number(x[2]) || 0;
              }

              tTotal += segundos; // Acumula histórico total da vida

              let dObj = getDtObj(x[0]), dtStr = getDtBr(dObj);
              let df = Math.floor(Math.abs(dw - dObj.getTime()) / 864e5);

              if(df === 0) hHoje += segundos; // Acumula APENAS horas de hoje

              if(df <= 7 && cM[dtStr] !== undefined) { 
                  cM[dtStr] += segundos; 
                  let bat = Number(x[4]); 
                  if (!isNaN(bat) && bat > 0) { 
                      bM[dtStr] += bat; 
                      bCount[dtStr]++; 
                  } 
              } 

              let materiaNome = x[1] || "Geral";
              rM[materiaNome] = (rM[materiaNome] || 0) + segundos; 
          });
      }

      // CORREÇÃO CRÍTICA: Boss Fight e Meta Diária DEVEM usar apenas as horas de Hoje ('hHoje')
      hjGlobSeg = hHoje; 
// Mantém o maior nível já alcançado hoje em vez de forçar o cálculo do zero se houver reload
let lvlCalculado = Math.floor(hjGlobSeg / 1800) + 1;
if (lvlCalculado > bossLvlAnt) {
    bossLvlAnt = lvlCalculado;
}
updMeta(0); 
atualizarHPBoss();

      // Carga Horária Global e RPG continuam usando 'tTotal' para não perder os dados dos dias passados
      if($('dash-tempo')) {
          let hTot = Math.floor(tTotal / 3600);
          let mTot = Math.floor((tTotal % 3600) / 60);
          $('dash-tempo').innerText = `${hTot}h ${mTot}m`;
      }

      let batData = Object.keys(cM).map(k => bCount[k] > 0 ? Math.round(bM[k]/bCount[k]) : 100); 
      windowChartDataValues = { labels: Object.keys(cM), data: Object.values(cM).map(s=>(s/3600).toFixed(2)), battery: batData }; 
    }

/* FIM FASE 4 */
/* =====================================================================
   INÍCIO FASE 5: REGRAS 80/20, CORREÇÃO DE STREAK E GRÁFICO CHECK-IN
   ===================================================================== */

// 1. Lógica da Regra 80/20 no Pomodoro
function toggleVisor8020() {
    let isAtivo = $('toggle-8020').checked;
    let icone = $('icone-8020');
    if (isAtivo) {
        icone.classList.remove('text-slate-500');
        icone.classList.add('text-purple-500', 'text-glow-purple');
        aplicarRegra8020();
        mostrarToast("Modo 80/20 Ativado! Foco e Descanso travados na proporção ideal.");
    } else {
        icone.classList.remove('text-purple-500', 'text-glow-purple');
        icone.classList.add('text-slate-500');
    }
}

function aplicarRegra8020() {
    if ($('toggle-8020') && $('toggle-8020').checked) {
        let foco = parseInt($('pomo-foco').value) || 0;
        // Se Foco é 80%, a Pausa é 20%. Logo, Pausa = Foco / 4.
        let pausaCalculada = Math.round(foco * 0.25);
        $('pomo-pausa').value = pausaCalculada;
    }
}

// 5. Gráfico de Check-in vs Foco
let chartCheckinFase5;

// Mapeamento de Teclado (Keydown) para as Setas Esquerda/Direita
document.addEventListener('keydown', function(event) {
    // Só permite usar o atalho se a aba do Boss Fight estiver aberta
    let abaCronometro = document.getElementById('aba-cronometro');
    if (abaCronometro && !abaCronometro.classList.contains('hidden')) {
        // Ignora se o usuário estiver digitando dentro de algum input (ex: meta diária)
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return;

        if (event.key === 'ArrowRight') {
            registrarRespostaInGame('acerto');
            event.preventDefault(); // Evita que a tela role para o lado
        } else if (event.key === 'ArrowLeft') {
            registrarRespostaInGame('erro');
            event.preventDefault(); // Evita que a tela role para o lado
        }
    }
});

    // ===============================================
// PAUSA LIMPA (CONGELAMENTO VIA BARRA DE ESPAÇO)
// ===============================================
window.isPausaLimpa = false;

window.acionarPausaLimpa = function() {
    if (cronoOn) {
        clearInterval(cronoInt);
        cronoOn = false;
        window.isPausaLimpa = true;

        let btnPrincipal = document.getElementById('btn-toggle-crono');
        btnPrincipal.innerHTML = '<i class="fa-solid fa-play mr-2"></i> RETOMAR FOCO (ESPAÇO)';
        btnPrincipal.className = 'w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-xl py-5 rounded-2xl transition shadow-[0_0_20px_rgba(37,99,235,0.5)] tracking-wide';
        btnPrincipal.classList.remove('hidden');
        document.getElementById('painel-pausas-crono').classList.add('hidden');

        document.getElementById('crono-status').innerHTML = `<span class="text-slate-400"><i class="fa-solid fa-snowflake"></i> TEMPO CONGELADO</span>`;
        if(document.getElementById('crono-display')) {
            document.getElementById('crono-display').classList.remove('text-white');
            document.getElementById('crono-display').classList.add('text-slate-500');
        }
        mostrarToast("⏸️ Tempo congelado. O sistema não aplicará punições.");
    }
};

document.addEventListener('keydown', function(e) {
    if (e.code !== 'Space' && e.key !== ' ' && e.keyCode !== 32) return;
    if (e.repeat) return;

    const el = document.activeElement;
    const isDigitando = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    if (isDigitando) return;

    let abaCronometro = document.getElementById('aba-cronometro');
    if (!abaCronometro || abaCronometro.classList.contains('hidden')) return;

    e.preventDefault();

    if (typeof cronoOn !== 'undefined' && cronoOn) {
        // Se está rodando, aciona a Pausa Fria
        window.acionarPausaLimpa();
    } else if (typeof window.acionarIgniçãoTatica === 'function') {
        // Se estiver parado (seja fria, banheiro ou início), retoma a sessão instantaneamente
        window.acionarIgniçãoTatica();
    }
});

    // =====================================================================
// 🎯 MÓDULO: BRIEFING DE COMBATE & PÓS-SESSÃO INTELIGENTE
// =====================================================================

// 1. Alimentar a interface ao trocar a matéria no Boss Fight
if ($('crono-materia')) {
    let cronoMatOriginal = $('crono-materia').onchange;
    $('crono-materia').onchange = function() {
        if (typeof cronoMatOriginal === 'function') cronoMatOriginal();
        popularAulasCrono(this.value);
    };
}

function popularAulasCrono(materia) {
    let sel = $('crono-aula-select');
    if (!sel) return;
    if (!materia || materia === 'Simulado') {
        sel.innerHTML = '<option value="">-- Não aplicável --</option>';
        if ($('briefing-pre-combate')) $('briefing-pre-combate').classList.add('hidden');
        if ($('btn-drive-crono-container')) $('btn-drive-crono-container').innerHTML = '';
        return;
    }

    let aulas = (db.roteiro || []).filter(r => r.materia && r.materia.toLowerCase() === materia.toLowerCase());
    sel.innerHTML = '<option value="">-- Selecione a Aula para Briefing --</option>' + 
        aulas.map(a => `<option value="${a.linha}">${a.aula}</option>`).join('');

    // Auto-seleciona a primeira pendente
    let primeiraPendente = aulas.find(a => a.status !== "CONCLUÍDO");
    if (primeiraPendente) {
        sel.value = primeiraPendente.linha;
        renderBriefingBossFight();
    }
}

function renderBriefingBossFight() {
    let linha = $('crono-aula-select')?.value;
    let card = $('briefing-pre-combate');
    let btnDrive = $('btn-drive-crono-container');
    if (!linha || !card) {
        if (card) card.classList.add('hidden');
        if (btnDrive) btnDrive.innerHTML = '';
        return;
    }

    let r = (db.roteiro || []).find(x => x.linha == linha);
    if (!r) return;

    // Atualiza estatísticas do Briefing
    card.classList.remove('hidden');
    let pctAcerto = r.questoes > 0 ? Math.round((r.acertos / r.questoes) * 100) : 0;

    if ($('briefing-data-anterior')) $('briefing-data-anterior').innerText = r.dataConclusao ? `Concluído em: ${r.dataConclusao}` : 'Em andamento';
    if ($('briefing-pags')) $('briefing-pags').innerText = `${r.pagAtual || 0} / ${r.totalPag || '?'}`;
    if ($('briefing-acertos')) {
        $('briefing-acertos').innerText = `${pctAcerto}% (${r.acertos}/${r.questoes} Q)`;
        $('briefing-acertos').className = `font-black ${pctAcerto >= 80 ? 'text-emerald-400' : (pctAcerto >= 60 ? 'text-yellow-400' : 'text-red-400')}`;
    }
    if ($('briefing-status')) {
        $('briefing-status').innerText = r.status || 'PENDENTE';
        $('briefing-status').className = `font-black text-[10px] uppercase ${r.status === 'CONCLUÍDO' ? 'text-emerald-400' : 'text-yellow-400'}`;
    }
    if ($('briefing-obs-txt')) {
        $('briefing-obs-txt').innerText = r.obsLeitura || 'Nenhuma anotação de leitura gravada.';
    }

    // Botão de Link direto para o Google Drive
    if (btnDrive) {
        let pdfLocal = window.Pdfs && Pdfs.temPdf(r.linha);   // v2.79: PDF do computador primeiro, Drive de reserva
        if (pdfLocal || r.linkMaterial) {
            btnDrive.innerHTML = `<div class="flex gap-2"><button type="button" onclick="Pdfs.abrirAula(${r.linha})" class="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition shadow-md"><i class="fa-solid ${pdfLocal ? 'fa-file-pdf' : 'fa-arrow-up-right-from-square'}"></i> ${pdfLocal ? 'Abrir PDF na pág. ' + (r.pagAtual || 1) : 'Abrir Material no Drive'}</button>`
                + (pdfLocal && r.linkMaterial ? `<a href="${r.linkMaterial}" target="_blank" title="Link do Drive (reserva)" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center"><i class="fa-solid fa-cloud"></i></a>` : '') + `</div>`;
        } else {
            btnDrive.innerHTML = `<button type="button" disabled class="w-full bg-slate-900 border border-slate-800 text-slate-500 text-xs font-bold py-2.5 px-4 rounded-xl">Sem Link no Roteiro</button>`;
        }
        // Questões desta aula no QConcursos (v1.7)
        btnDrive.innerHTML += `<div class="flex gap-2 mt-2"><button type="button" onclick="abrirQCAula(${r.linha})" class="flex-1 bg-sky-700 hover:bg-sky-600 text-white text-xs font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition"><i class="fa-solid fa-magnifying-glass"></i> Questões desta aula no QConcursos</button>
            <button type="button" onclick="editarLinkQCAula(${r.linha})" title="Colar o link do filtro/caderno" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-2.5 px-3 rounded-xl"><i class="fa-solid fa-pen"></i></button></div>`;
    }
}

// 3. Atualização do Modal Fim de Sessão Dinâmico
function atualizarAulasModalFim(materiaSelecionada) {
    let selAula = document.getElementById('select-modal-aula');
    if (!selAula) return;

    // Trava para "Simulados" e "Outros"
    if (materiaSelecionada === "Simulado" || materiaSelecionada === "Outros") {
        selAula.innerHTML = '<option value="">Apenas Salvar Horas (Sem Roteiro)</option>';
        if (document.getElementById('input-modal-pag')) document.getElementById('input-modal-pag').value = '';
        if (document.getElementById('input-modal-obs-diario')) document.getElementById('input-modal-obs-diario').value = '';
        return;
    }

    let aulas = (db.roteiro || []).filter(r => r.materia && r.materia.toLowerCase() === materiaSelecionada.toLowerCase());
    selAula.innerHTML = '<option value="">Apenas Salvar Horas (Sem Roteiro)</option>' + 
        aulas.map(a => `<option value="${a.linha}">${a.aula}</option>`).join('');

    let primeiraAula = aulas.find(a => a.status !== "CONCLUÍDO") || aulas[0];
    if (primeiraAula) {
        selAula.value = primeiraAula.linha;
        if (document.getElementById('input-modal-pag')) document.getElementById('input-modal-pag').value = primeiraAula.pagAtual || '';
        if (document.getElementById('input-modal-obs-diario')) document.getElementById('input-modal-obs-diario').value = primeiraAula.obsLeitura || '';
    }
}

// =====================================================================
// 🚀 MOTOR ANTI-PROCRASTINAÇÃO E ANALYTICS DE FOCO LÍQUIDO (BLINDADO V3)
// =====================================================================

window.tempoPausadoTotalSeg = 0;

window.contadorPausaBanheiro = 0;

window.limitePausaBanheiro = 300; // 5 minutos de tolerância

window.intervaloIgnicao = null;

window.intervaloPausaGeral = null;

// 1. A Sequência de Ignição e Retomada Rápida
window.acionarIgniçãoTatica = function() {
    if (cronoOn || window.intervaloIgnicao) return;   // v2.41: 2º clique/espaço na contagem criava uma 2ª contagem que nunca parava (apito a cada segundo e relógio reiniciando)

    let btnPrincipal = $('btn-toggle-crono');
    let painelPausas = $('painel-pausas-crono');
    let overlay = $('overlay-ignicao');
    let contText = $('ignicao-contador');

    let isRetomada = btnPrincipal.innerText.includes("RETOMAR");

    if (isRetomada) {
        // === VOLTOU DA PAUSA: RETOMADA INSTANTÂNEA ===
        // Sem contagem, sem som, volta direto para o combate!
        btnPrincipal.classList.add('hidden');
        painelPausas.classList.remove('hidden');

        clearInterval(window.intervaloPausaGeral); 

        if($('crono-display')) {
            $('crono-display').classList.remove('text-slate-500');
            $('crono-display').classList.add('text-white');
        }

        iniciarCronometroBase();

    } else if (btnPrincipal.innerText.includes("ATAQUE")) {
        // === INÍCIO DA SESSÃO: CONTAGEM DE 5 SEG (SEM SOM DE MOEDA) ===
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');

        let count = 5;
        contText.innerText = count;
        // Removido tocar('audio-coin')

        const contagem = setInterval(() => {
            count--;
            if (count > 0) {
                contText.innerText = count;
                // Removido tocar('audio-coin')
            } else {
                clearInterval(contagem);
                contText.innerText = "FOCO!";
                tocar('audio-levelup'); // Toca um som único só na hora do "FOCO!"

                setTimeout(() => {
                    window.intervaloIgnicao = null;
                    overlay.classList.add('hidden');
                    overlay.classList.remove('flex'); 

                    btnPrincipal.classList.add('hidden');
                    painelPausas.classList.remove('hidden');

                    clearInterval(window.intervaloPausaGeral); 

                    if($('crono-display')) {
                        $('crono-display').classList.remove('text-slate-500');
                        $('crono-display').classList.add('text-white');
                    }

                    iniciarCronometroBase();
                }, 800);
            }
        }, 1000);
        window.intervaloIgnicao = contagem;
    }
};

// =====================================================================
// 🎙️ SISTEMA DE RÁDIO TÁTICO (ASSISTENTE DE VOZ)
// =====================================================================
window.falar = function(texto) {
    // Só fala se o sistema não estiver no Mudo
    if (audioMuted || repondoSegundos) return;   // (v1.6: window.audioMuted não existia; a voz ignorava o mudo)
    if ('speechSynthesis' in window) {
        // Cancela qualquer fala anterior que tenha ficado travada
        window.speechSynthesis.cancel(); 

        let msg = new SpeechSynthesisUtterance(texto);
        msg.lang = 'pt-BR'; // Português do Brasil
        msg.rate = 1.1;     // Velocidade levemente mais rápida para soar dinâmico
        msg.pitch = 0.9;    // Tom levemente mais grave

        // Tenta achar uma voz do Google para ficar mais natural
        let vozes = window.speechSynthesis.getVoices();
        let vozGoogle = vozes.find(v => v.name.includes('Google português') || v.lang === 'pt-BR');
        if (vozGoogle) msg.voice = vozGoogle;

        window.speechSynthesis.speak(msg);
    }
};

// =====================================================================
// 2. O Cronômetro Base Refatorado (COMPLETO COM VOZ E POMODORO)
// =====================================================================
function iniciarCronometroBase() {
    if (typeof cronoInt !== 'undefined') clearInterval(cronoInt);

    cronoOn = true;
    $('crono-status').innerHTML = "COMBATE ATIVO";
    $('crono-status').className = "text-sm font-bold uppercase tracking-widest text-emerald-500 mb-2 h-5";

    // Conta pelo relógio de verdade (ver iniciarRelogio em base.js)
    cronoInt = iniciarRelogio(
        n => reporSegundos(n, umSegundoDeCombate),
        n => mostrarToast(`💤 O PC ficou parado por ${Math.round(n / 60)} min: esse tempo não contou como foco.`)
    );
}

// Um segundo de sessão. ultimo=false quando está repondo segundos atrasados (pula o desenho da tela).
function umSegundoDeCombate(ultimo = true) {
    {
        let lF = Number($('pomo-foco').value) * 60;
        let lP = Number($('pomo-pausa').value) * 60;
        let isPmo = $('toggle-pomodoro') && $('toggle-pomodoro').checked;
        let pElem = $('pomo-timer-status');

        if (isPmo) {
            if (pomoState === 'FOCO') {
                cronoSeg++;
                pomoSeg++;
                danoSessao += (1 * bossMult * combo);

                if (pomoSeg === lF) {
                    tocar('audio-alerta');
                    falar("Meta de foco atingida. Excelente trabalho, operador. Inicie a pausa.");
                    combo = Math.min(3.0, combo + 0.2);
                    addXP(200 * combo, "Ciclo Concluído!");
                    if(combo >= 2.0) checkBdg('c2');
                    mostrarToast("Meta de foco atingida! Inicie a pausa.");
                    avisarCelular("Foco concluído ✅", `Hora da pausa de ${$('pomo-pausa').value} min.`, "ok");
                } else if (pomoSeg > lF) {
                    countOvertimeFoco++;
                    if ((pomoSeg - lF) % 60 === 0) {
                        addXP(50, "Overtime!");
                        combo = Math.min(3.0, combo + 0.1);
                    }
                }

                if (pElem) {
                    let pStr = formatTime(pomoSeg);
                    if (pomoSeg > lF) { 
                        pElem.innerHTML = `FOCO: <span class="text-orange-500">${pStr} / ${formatTime(lF)} (OVERTIME 🔥)</span>`; 
                    } else { 
                        pElem.innerHTML = `POMODORO FOCO: <span class="text-yellow-400">${pStr} / ${formatTime(lF)}</span>`; 
                    }
                }
            } else {
                // ---------------------------------------------------------
                // MODO PAUSA DO POMODORO (COM ASSISTENTE DE VOZ)
                // ---------------------------------------------------------
                pausaSeg++;
                window.tempoPausadoTotalSeg++;

                let tempoRestantePausa = lP - pausaSeg;

                // 🎙️ AVISOS DE RÁDIO BASEADOS NO TEMPO RESTANTE
                if (tempoRestantePausa === 180) { // Faltam 3 minutos
                    falar("Atenção. Faltam 3 minutos. você é capaz.");
                } else if (tempoRestantePausa === 120) { // Faltam 2 minutos
                    falar("Faltam 2 minutos. você é capaz.");
                } else if (tempoRestantePausa === 60) { // Falta 1 minuto
                    tocar('audio-coin'); // Dá um plim sonoro
                    falar("Um minuto restante. lembre-se do seu objetivo.");
                } else if (tempoRestantePausa === 30) { // Faltam 30 segundos
                    tocar('audio-alerta'); // Dá um som de alerta leve
                    falar("Faltam 30 segundos. seja forte e corajoso.");
                }

                if (pausaSeg === lP) {
                    tocar('audio-error');
                    falar("Fim da Pausa! Retome o foco agora ou o sistema punirá seu rendimento.");
                    mostrarToast("Fim da Pausa! Retome o foco.");
                    avisarCelular("Fim da pausa ⚔️", "Volte ao foco agora.", "warn");
                } else if (pausaSeg > lP) {
                    countOvertimePausa++;
                    if ((pausaSeg - lP) % 60 === 0) {
                        combo = Math.max(1.0, combo - 0.2);
                        danoSessao = Math.max(0, danoSessao - 10);
                        mostrarToast("Atraso na pausa ⚠️");
                    }
                }

                if (pElem) {
                    let pStr = formatTime(pausaSeg);
                    if (pausaSeg > lP) { 
                        pElem.innerHTML = `PAUSA: <span class="text-red-500">${pStr} / ${formatTime(lP)} (ATRASADO ⚠️)</span>`; 
                    } else { 
                        pElem.innerHTML = `POMODORO PAUSA: <span class="text-blue-400">${pStr} / ${formatTime(lP)}</span>`; 
                    }
                }
            }
        } else {
            // SESSÃO LIVRE (SEM POMODORO)
            cronoSeg++;
            danoSessao += (1 * bossMult * combo);
            if (pElem) pElem.innerText = "";
        }

        if((!isPmo || pomoState === 'FOCO') && cronoSeg > 0 && cronoSeg % 60 === 0) progQuest('q_foco', 60);
        if (!ultimo) return;

        // Atualiza o Display Principal de Tempo (Gigante)
        if ($('crono-display')) {
            if (window.ocultarTempo) {
                $('crono-display').innerText = "--:--:--";
            } else {
                let dispSeg = (isPmo && pomoState === 'PAUSA') ? pausaSeg : cronoSeg;
                $('crono-display').innerText = formatTime(dispSeg);
            }
        }

        if(typeof atualizarHPBoss === 'function') atualizarHPBoss();
        if(typeof atualizarMetaRealTime === 'function') atualizarMetaRealTime();

        let cb = $('crono-combo');
        if(cb) {
            cb.innerText = `x${combo.toFixed(1)} Combo!`;
            if (combo > 1.0) cb.className = 'combo-text text-orange-500 font-black text-2xl';
            else cb.className = 'text-yellow-500 font-black text-2xl';
        }
    }
}


// =====================================================================
// 🚽 PAUSA LEGÍTIMA (BANHEIRO / ÁGUA) - TRAVA SINCRONIZADA
// =====================================================================
window.acionarPausaLegitima = function() {
    if (!cronoOn) return; // Se já pausou, ignora

    clearInterval(cronoInt);
    cronoOn = false;
    window.contadorPausaBanheiro = 0;

    // Troca os botões
    let btnPrincipal = document.getElementById('btn-toggle-crono');
    btnPrincipal.innerHTML = '<i class="fa-solid fa-play mr-2"></i> RETOMAR ATAQUE';
    btnPrincipal.className = 'w-full bg-orange-600 hover:bg-orange-500 text-white font-black text-xl py-5 rounded-2xl transition shadow-[0_0_20px_rgba(234,88,12,0.5)] tracking-wide';
    btnPrincipal.classList.remove('hidden');
    document.getElementById('painel-pausas-crono').classList.add('hidden');

    document.getElementById('crono-status').innerHTML = `<span class="text-blue-400"><i class="fa-solid fa-restroom"></i> PAUSA LEGÍTIMA ATIVA (Tolerância: 5 min)</span>`;

    // Deixa o relógio cinza para indicar que está congelado
    if(document.getElementById('crono-display')) {
        document.getElementById('crono-display').classList.remove('text-white');
        document.getElementById('crono-display').classList.add('text-slate-500');
    }

    clearInterval(window.intervaloPausaGeral);
    window.intervaloPausaGeral = iniciarRelogio(n => reporSegundos(n, () => {
        if (typeof window.tempoPausadoTotalSeg !== 'undefined') window.tempoPausadoTotalSeg++;
        window.contadorPausaBanheiro++;

        if (document.getElementById('crono-display') && !window.ocultarTempo) {
            let s = window.contadorPausaBanheiro;
            let mStr = Math.floor(s / 60).toString().padStart(2, '0');
            let sStr = (s % 60).toString().padStart(2, '0');
            document.getElementById('crono-display').innerText = `${mStr}:${sStr} Pausado`;
        }

        let limite = window.limitePausaBanheiro || 300; // Padrão: 5 min

        if (window.contadorPausaBanheiro === limite) {
            if(typeof tocar === 'function') tocar('audio-error');
            if(typeof mostrarToast === 'function') mostrarToast("⚠️ ALERTA DE DISPERSÃO: Tolerância excedida!");
            avisarCelular("Pausa estourada ⚠️", "Volte ao Boss Fight.", "error");
            document.getElementById('crono-status').innerHTML = `<span class="text-red-500 animate-pulse"><i class="fa-solid fa-triangle-exclamation"></i> FOCO PERDIDO! Boss Regenerando...</span>`;
            if (typeof CentralDeGatilhos !== 'undefined') CentralDeGatilhos.disparar('MULTA_PROCRASTINACAO');
        } else if (window.contadorPausaBanheiro > limite) {
            if (window.contadorPausaBanheiro % 30 === 0) {
                if (typeof danoSessao !== 'undefined') danoSessao = Math.max(0, danoSessao - 20); 
                if (typeof combo !== 'undefined') combo = 1.0;
                if (typeof atualizarHPBoss === 'function') atualizarHPBoss();
            }
        }
    }));
};

// ---------------------------------------------------------------------------
// Funções do Boss Fight que antes eram reescritas várias vezes por "monkey patch".
// ---------------------------------------------------------------------------
function atualizarHPBoss() {
    atualizarHPBossBase();     // lógica de dano
}

function atualizarDashCrono() {
    atualizarDashCronoBase();
    renderGraficoCheckinFoco();
}

// Gráfico de Check-in (energia) vs Foco dos últimos 7 dias
function renderGraficoCheckinFoco() {
    if (!$('chartCheckinTempo') || !windowChartDataValues) return;
    if (chartCheckinFase5) chartCheckinFase5.destroy();

    // Pega apenas os últimos 7 dias da matriz global
    let labels = windowChartDataValues.labels.slice(-7);
    let horas = windowChartDataValues.data.slice(-7);
    let bateria = windowChartDataValues.battery.slice(-7);

    chartCheckinFase5 = new Chart($('chartCheckinTempo'), {
        type: 'line',
        data: { 
            labels: labels, 
            datasets: [
                { label: 'Energia (%)', type: 'line', data: bateria, borderColor: '#facc15', backgroundColor: '#facc15', borderWidth: 2, tension: 0.4, yAxisID: 'yBat' },
                { label: 'Foco (h)', type: 'bar', data: horas, backgroundColor: 'rgba(59, 130, 246, 0.5)', borderColor: '#3b82f6', borderWidth: 1, yAxisID: 'yHrs', borderRadius: 4 }
            ] 
        },
        options: { 
            responsive: true, maintainAspectRatio: false, 
            plugins: { legend: { display: false } },
            scales: { 
                yBat: { display: false, min: 0, max: 100 },
                yHrs: { display: false },
                x: { grid: { display: false }, ticks: { color: '#64748b', font: {size: 9} } }
            }
        }
    });
}

// Fim da sessão: para os cronômetros, preenche e abre o modal de avaliação
function abrirModalAvaliacao() {
    pararCronometrosParaAvaliacao();
    abrirModalAvaliacaoBase();
    prepararModalFimSessao();
    marcarDistracoesNoModal();
}

// ---------------------------------------------------------------------------
// "Perdi o Foco": registra a distração na hora em que ela acontece.
// (Correção: o botão existia na tela, mas a função nunca tinha sido criada.)
// Efeitos: combo volta a 1x, o Boss recupera 20 de vida e, no fim da sessão,
// o modal de avaliação já vem marcado com "Sim, me distraí".
// ---------------------------------------------------------------------------
window.fugasNaSessao = 0;

window.acionarFugaFoco = function() {
    if (!cronoOn && cronoSeg === 0) {
        mostrarToast("Inicie uma sessão de foco antes.");
        return;
    }
    window.fugasNaSessao++;
    combo = 1.0;
    danoSessao = Math.max(0, danoSessao - 20);
    if (typeof tocar === 'function') tocar('audio-error');
    if (typeof atualizarHPBoss === 'function') atualizarHPBoss();
    const status = document.getElementById('crono-status');
    if (status) status.innerHTML = `<span class="text-orange-400"><i class="fa-solid fa-mobile-screen"></i> DISTRAÇÃO REGISTRADA (${window.fugasNaSessao}x) — Boss regenerou</span>`;
    mostrarToast(`📵 Distração registrada (${window.fugasNaSessao}x). Combo zerado. Volte ao combate!`);
};

function marcarDistracoesNoModal() {
    if (!window.fugasNaSessao) return;
    const sim = document.querySelector('input[name="eval-fuga"][value="sim"]');
    if (sim) sim.checked = true;
    document.getElementById('motivo-fuga-div')?.classList.remove('hidden');
}

// v2.89: botões do Boss Fight no estado "parado". Antes, ao finalizar, o painel de pausas ficava na tela e o
// botão de começar sumia: nenhum botão funcionava e era preciso reabrir o app.
function botoesCronoParado(retomar) {
    const b = document.getElementById('btn-toggle-crono');
    if (b) {
        b.innerHTML = retomar ? '<i class="fa-solid fa-play mr-2"></i> RETOMAR FOCO (ESPAÇO)' : '<i class="fa-solid fa-play mr-2"></i> INICIAR ATAQUE';
        b.className = retomar ? 'w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-xl py-5 rounded-2xl transition shadow-[0_0_20px_rgba(37,99,235,0.5)] tracking-wide'
                              : 'w-full bg-red-600 hover:bg-red-500 text-white font-black text-xl py-5 rounded-2xl transition shadow-[0_0_20px_rgba(220,38,38,0.5)] tracking-wide';
        b.classList.remove('hidden');
    }
    document.getElementById('painel-pausas-crono')?.classList.add('hidden');
}

function pararCronometrosParaAvaliacao() {
    if (typeof cronoInt !== 'undefined') clearInterval(cronoInt);
    if (typeof window.intervaloPausaGeral !== 'undefined') clearInterval(window.intervaloPausaGeral);
    cronoOn = false;
    botoesCronoParado(true);   // se fechar a avaliação sem salvar, dá para retomar

    let isPmo = document.getElementById('toggle-pomodoro') && document.getElementById('toggle-pomodoro').checked;
    let dispSeg = (isPmo && pomoState === 'PAUSA') ? pausaSeg : cronoSeg;
    if (document.getElementById('crono-display')) {
        document.getElementById('crono-display').innerText = formatTime(dispSeg);
        document.getElementById('crono-display').classList.remove('text-slate-500');
        document.getElementById('crono-display').classList.add('text-white');
    }
}

// Matérias (com Simulado e Outros), aula escolhida no Boss Fight e tempo de pausa
function prepararModalFimSessao() {
    // Injeta Simulado e Outros
    let selMatModal = document.getElementById('modal-fim-materia');
    let matAtual = document.getElementById('crono-materia')?.value || '';

    if (selMatModal && db.materias) {
        let matsExpandidas = [...db.materias];
        if (!matsExpandidas.includes("Simulado")) matsExpandidas.push("Simulado");
        if (!matsExpandidas.includes("Outros")) matsExpandidas.push("Outros");

        selMatModal.innerHTML = matsExpandidas.map(m => `<option value="${m}" ${m === matAtual ? 'selected' : ''}>${m}</option>`).join('');
        atualizarAulasModalFim(matAtual || matsExpandidas[0]);

        let aulaBoss = document.getElementById('crono-aula-select')?.value;
        if (aulaBoss && document.getElementById('select-modal-aula')) {
            document.getElementById('select-modal-aula').value = aulaBoss;
            let rObj = (db.roteiro || []).find(x => x.linha == aulaBoss);
            if (rObj) {
                if (document.getElementById('input-modal-pag')) document.getElementById('input-modal-pag').value = rObj.pagAtual || '';
                if (document.getElementById('input-modal-obs-diario')) document.getElementById('input-modal-obs-diario').value = rObj.obsLeitura || '';
            }
        }
    }

}

// Salvar a sessão: ajustes do modal, ofensiva, gravação, gatilhos do Mundo Vivo e telas
function finalizarProcessoSessao() {
    aplicarAjustesDoModalFim();
    const materia = document.getElementById('crono-materia')?.value || "Geral";
    const score = document.getElementById('res-score')?.innerText || "0";
    finalizarProcessoSessaoBase();
    window.fugasNaSessao = 0;
    dispararGatilhosDaSessao(materia, score);
    renderRotViews();
    if (typeof renderBriefingBossFight === 'function') renderBriefingBossFight();
}

// Corrige matéria/aula escolhidas no modal, salva progresso do PDF e mapeia erros do sub-tema
function aplicarAjustesDoModalFim() {
    // Corrige a Matéria e a Aula se você alterou no Modal de Avaliação
    let materiaFinal = $('modal-fim-materia')?.value || $('crono-materia')?.value;
    if (payloadSessaoAtual) {
        payloadSessaoAtual.materia = materiaFinal;
        payloadSessaoAtual.linhaRoteiro = $('select-modal-aula')?.value;
        payloadSessaoAtual.aulaNome = $('select-modal-aula')?.options[$('select-modal-aula').selectedIndex]?.text || '';
        if (window.dataSessaoRecuperada) payloadSessaoAtual.dataSessao = window.dataSessaoRecuperada; // sessão de outro dia
    }

    let pagFinal = parseInt($('input-modal-pag')?.value) || 0;
    let obsFinal = $('input-modal-obs-diario')?.value || '';
    let subtema = $('input-modal-subtema')?.value || '';
    let errosQtd = parseInt($('input-modal-erros')?.value) || 0;

    // Atualiza o objeto do Roteiro em tempo real
    if (payloadSessaoAtual && payloadSessaoAtual.linhaRoteiro && db.roteiro) {
        let r = db.roteiro.find(x => x.linha == payloadSessaoAtual.linhaRoteiro);
        if (r) {
            if (pagFinal > 0) r.pagAtual = pagFinal;
            if (obsFinal) r.obsLeitura = obsFinal;

            // Salva o PDF no Google Sheets
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run.salvarProgressoPDF(r.linha, r.pagAtual, r.totalPag || 0, r.obsLeitura || '');
            }
        }
    }

    // Mapeador Inteligente: Se houve erros e o operador digitou um subtema, já cadastra na aba de Erros
    // (erroJaMapeado: se a gravação falhar e você tentar de novo, o erro não entra duas vezes)
    if (errosQtd > 0 && subtema && payloadSessaoAtual && !payloadSessaoAtual.erroJaMapeado) {
        let aulaNome = payloadSessaoAtual.aulaNome || subtema;
        let obsErro = `Identificado na sessão de foco da aula: ${aulaNome}`;
        let payloadDoErro = payloadSessaoAtual;
        payloadDoErro.erroJaMapeado = true;
        google.script.run.withSuccessHandler(res => {
            (db.erros = db.erros || []).push([getDtBr(), "Treino Foco", materiaFinal, subtema, "Sessão", obsErro, "Falta de Base Teórica", "PENDENTE", res && res.id]);
            renderErros();
        }).withFailureHandler(err => {
            payloadDoErro.erroJaMapeado = false;
            avisarFalhaGravacao("o erro do sub-tema", err);
        }).salvarMapeamentoErro("Treino Foco", materiaFinal, subtema, "Sessão", "Falta de Base Teórica", obsErro);
        mostrarToast(`🎯 ${errosQtd} erro(s) mapeado(s) no sub-tema: ${subtema}!`);
    }
}


// =====================================================================
// v2.93: Boss Fight ao vivo no celular (PhoneBox, widget "Valor enviado" com a chave "boss").
// A cada 5 s manda fase, tempo e matéria; o Python repassa (ttl 30 s: fechou o app, o widget esvazia).
// avisarCelular vibra o celular (fim do foco/pausa, boss derrotado). PhoneBox fechado = nada acontece.
// =====================================================================
function avisarCelular(titulo, texto, nivel) {
    if (repondoSegundos) return;   // segundos atrasados (PC dormiu): não vibra por algo que já passou
    google.script.run.withFailureHandler(() => {}).phoneboxAviso(titulo, texto || '', nivel || 'info');
}
// v3.0: o estado do cronômetro vai ao programa a cada 0,3 s (celularSync, em ponte_qc.js) e de lá ao celular.
window.estadoParaCelular = function() {
    const btn = $('btn-toggle-crono');
    const pausado = !cronoOn && btn && !btn.classList.contains('hidden') && btn.innerText.includes('RETOMAR');
    const encerrando = !!($('modal-fim-sessao') && !$('modal-fim-sessao').classList.contains('hidden'));   // fechamento aberto no PC
    if (!cronoOn && !pausado) return { crono: 'parado', encerrando };
    const isPmo = $('toggle-pomodoro') && $('toggle-pomodoro').checked;
    const fase = pausado ? 'pausado' : !isPmo ? 'livre' : pomoState === 'PAUSA' ? 'pausa' : 'foco';
    const seg = fase === 'pausado' ? (window.contadorPausaBanheiro || 0) : fase === 'pausa' ? pausaSeg : fase === 'foco' ? pomoSeg : cronoSeg;
    const total = fase === 'foco' ? Number($('pomo-foco').value) * 60 : fase === 'pausa' ? Number($('pomo-pausa').value) * 60 : 0;
    return { encerrando, crono: pausado ? 'pausado' : 'rodando', materia: $('crono-materia') ? $('crono-materia').value : '',
             boss: { materia: $('crono-materia') ? $('crono-materia').value : '', fase, seg, total, sessao: cronoSeg, oculto: !!window.ocultarTempo } };
};

// Ordens do celular para o Boss Fight (as mesmas ações dos botões da tela)
window.celularMateria = function(m) {
    const s = $('crono-materia');
    if (!m || !s || cronoOn || cronoSeg > 0) return;   // rodando ou pausada: trocar no meio misturaria o tempo das matérias
    const op = [...s.options].find(o => o.value === m);
    if (op) { s.value = m; s.dispatchEvent(new Event('change')); }
};
window.celularIniciar = function(materia) {
    if (cronoOn || window.intervaloIgnicao) return;   // já rodando ou na contagem de 5 s
    window.celularMateria(materia);
    const btn = $('btn-toggle-crono');
    if (btn && !btn.classList.contains('hidden')) window.acionarIgniçãoTatica();
};
window.celularEncerrar = function() {
    if (cronoOn || cronoSeg > 0) abrirModalAvaliacao();   // abre o fechamento na tela do PC (precisa dos seus dados)
};
