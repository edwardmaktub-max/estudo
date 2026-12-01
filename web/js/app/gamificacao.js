/*
 * Perfil RPG: XP, nível, ofensiva, missões diárias, conquistas e meta diária.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function initGami() {
    gData = { 
        xp: Number(db.gamificacao?.xp || 0), 
        level: Number(db.gamificacao?.level || 1), 
        streak: Number(db.gamificacao?.streak || 0), 
        lastDate: db.gamificacao?.lastDate || "", 
        emprestimoSaldo: Number(db.gamificacao?.emprestimoSaldo || 0),
        metaDiariaHoras: Number(db.gamificacao?.metaDiariaHoras || metaH),
        quests: [], 
        badges: [],
        reputacao: db.gamificacao?.reputacao || { "Português": 20, "Matemática": 20, "Física": 20, "Geral": 20 }
    };

    try { 
        gData.quests = JSON.parse(db.gamificacao.quests || "[]"); 
        gData.badges = JSON.parse(db.gamificacao.badges || "[]"); 
        if (typeof db.gamificacao.reputacao === 'string') gData.reputacao = JSON.parse(db.gamificacao.reputacao);
    } catch(e) {}

    // Meta diária salva no perfil vale mais que a do navegador
    if (Number(db.gamificacao?.metaDiariaHoras) > 0) {
        metaH = Number(db.gamificacao.metaDiariaHoras);
        if (!estadoTatico) metaTaticaH = metaH;
        if ($('input-meta-diaria')) $('input-meta-diaria').value = metaH;
    }

    // ⚡ OFENSIVA DINÂMICA REAL (zera se pular dia) — cálculo em calcularOfensiva()
    const ofensiva = calcularOfensiva();
    if (ofensiva !== null) {
        gData.streak = ofensiva;
        if (db.gamificacao) db.gamificacao.streak = gData.streak;
    }

    // Missões do dia (v2.4): seguem o que o plano pede — treino, flashcards, revisões e caderno de erros.
    // Antes eram só "1h de cronômetro, 1 aula, mapear 1 erro". Dia novo ou lista antiga = lista nova
    // (o progresso de missões com o mesmo id é mantido).
    let hj = getDtBr();
    const novas = missoesDoDia();
    const desatualizada = novas.some(n => !gData.quests.find(q => q.id === n.id));
    if (gData.lastDate !== hj || !gData.quests.length || desatualizada) {
        const antigas = gData.lastDate === hj ? gData.quests : [];
        gData.quests = novas.map(n => ({ ...n, ...(antigas.find(q => q.id === n.id) || {}), title: n.title, desc: n.desc, max: n.max, xp: n.xp }));
        gData.lastDate = hj;
        syncGami();
    }
    updGamiUI(); 
    renderQuests(); 
    renderBdg();
    renderizarFilaRevisoes();
}

    // ✅ Sincronização segura da Gamificação com o servidor
// ✅ Sincronização segura da Gamificação com o servidor
function syncGami() { 
    clearTimeout(gamiTimeout); 
    gamiTimeout = setTimeout(() => {
        // Garante que a reputação mais recente seja injetada no payload de salvamento
        if (db.gamificacao && db.gamificacao.reputacao) {
            gData.reputacao = db.gamificacao.reputacao; 
        }
        if (typeof google !== 'undefined' && google.script && google.script.run && typeof google.script.run.salvarGamificacaoBack === 'function') {
            google.script.run
                .withFailureHandler(err => avisarFalhaGravacao("XP, nível e missões", err))
                .salvarGamificacaoBack(JSON.stringify(gData));
        } else {
            console.warn("Módulo salvarGamificacaoBack indisponível temporariamente na sessão. Dados mantidos na memória.");
        }
    }, 2000); 
}

// ✅ FUNÇÃO ADD XP RESTAURADA
function addXPBase(a, r="") { 
    if (typeof gData === 'undefined' || isNaN(gData.xp)) return;
    gData.xp += a; 
    if(r && typeof mostrarToast === 'function') mostrarToast(`+${a} XP (${r})`); 
    let px = gData.level * 1000; 
    if(gData.xp >= px) { 
        gData.level++; 
        gData.xp -= px; 
        if(typeof tocar === 'function') tocar('audio-levelup'); 
        if(typeof confetti !== 'undefined') confetti({particleCount:150,spread:80,origin:{y:0.6}}); 
        if(typeof mostrarToast === 'function') mostrarToast(`LEVEL UP! Nível ${gData.level}!`); 
    } 
    else if(a>0 && r && typeof tocar === 'function') tocar('audio-coin'); 

    if(typeof updGamiUI === 'function') updGamiUI(); 
    if(typeof syncGami === 'function') syncGami(); 
}

function updGamiUI() { 
  if ($('input-meta-diaria')) $('input-meta-diaria').value = Math.round((metaH || 4) * 100) / 100;   // meta do plano (o protocolo aparece no rótulo)
    let px=gData.level*1000, pct=Math.round((gData.xp/px)*100); 
    if($('top-level')) $('top-level').innerText=gData.level; 
    if($('top-rank-name')) $('top-rank-name').innerText=getRank(gData.level); 
    if($('top-xp-atual')) $('top-xp-atual').innerText=gData.xp; 
    if($('top-xp-prox')) $('top-xp-prox').innerText=px; 
    if($('top-xp-barra')) $('top-xp-barra').style.width=`${pct}%`; 
    if($('perfil-level')) $('perfil-level').innerText=gData.level; 
    if($('perfil-rank')) $('perfil-rank').innerText=getRank(gData.level); 
    if($('perfil-xp')) $('perfil-xp').innerText=gData.xp; 
    if($('perfil-streak')) $('perfil-streak').innerText=`${gData.streak} dias`; 
    if(gData.streak>=3) checkBdg('s3'); if(gData.streak>=7) checkBdg('s7'); 
}

function renderQuests() { 
    let qc = $('quest-container');
    if(qc && gData.quests) {
        // v2.25: cada missão abre a tela onde ela se cumpre
        const ABA = { q_foco: 'aba-cronometro', q_flash: 'aba-flashcards', q_treino: 'aba-treino', q_err: 'aba-erros', q_rev: 'aba-prioridades' };
        qc.innerHTML = gData.quests.map(q => `<div onclick="mudarAba('${ABA[q.conta || q.id] || 'aba-cronometro'}')" title="Ir cumprir esta missão" class="cursor-pointer hover:border-blue-500 transition bg-slate-800/80 border border-slate-700 p-4 rounded-2xl flex items-center gap-4 ${q.done?'opacity-50':''}">${q.done?'<i class="fa-solid fa-check-circle text-green-400 text-2xl"></i>':'<div class="w-6 h-6 rounded-full border-2 border-slate-600"></div>'}<div class="flex-1"><div class="flex justify-between items-center mb-1"><h4 class="text-sm font-bold text-white">${q.title}</h4><span class="text-[10px] font-black text-yellow-500 bg-yellow-500/20 px-2 py-0.5 rounded">+${q.xp} XP</span></div><div class="text-[10px] text-slate-400 mb-2">${q.desc}</div><div class="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden"><div class="bg-blue-500 h-full" style="width:${Math.min((q.current/q.max)*100,100)}%"></div></div></div></div>`).join(''); 
    }
    let pqd = $('perfil-quests-done');
    if(pqd && gData.quests) pqd.innerText = gData.quests.filter(q=>q.done).length; 
}

    function progQuest(id, v) {
        // v2.23: o contador anda em TODAS as missões ligadas a ele (fácil e difícil podem usar o mesmo)
        (gData.quests || []).filter(x => (x.conta || x.id) === id).forEach(x => progQuestUma(x, v));
    }
    function progQuestUma(q, v) {
        if(q && !q.done){ 
            q.current+=v; 
            if(q.current>=q.max){ 
                q.current=q.max; q.done=true; 
                addXP(q.xp,"Quest Concluída!"); 
                // Nerf: Missão concluída dá apenas 5 moedas
                // Exemplo de chamada segura no index.html
google.script.run
  .withSuccessHandler(function(novoSaldoConfirmado) {
      db.eco.saldo = novoSaldoConfirmado; // Atualiza com o valor real vindo do backend
      if (typeof renderEconomiaUI === 'function') renderEconomiaUI();
  })
  .registrarTransacaoEco("QUEST_DONE", "Missão: " + q.title, 5, false);
            } 
            renderQuests(); syncGami(); 
        } 
    }

function renderBdg() { if($('badges-container')) $('badges-container').innerHTML = BDG.map(b => `<div class="bg-slate-800 border border-slate-700 p-4 rounded-2xl flex flex-col items-center justify-center text-center gap-2 ${gData.badges.includes(b.id)?'':'badge-locked'} hover:bg-slate-700"><div class="w-14 h-14 rounded-full bg-slate-900 border-2 border-slate-700 flex items-center justify-center text-2xl ${b.c} shadow-inner"><i class="fa-solid ${b.ic}"></i></div><h4 class="text-xs font-black text-white leading-tight">${b.n}</h4></div>`).join(''); }

function checkBdg(req) { 
    let b=BDG.find(x=>x.r===req); 
    if(b && !gData.badges.includes(b.id)){ 
        gData.badges.push(b.id); tocar('audio-levelup'); mostrarToast(`CONQUISTA: ${b.n}`); renderBdg(); syncGami(); 
        // Nerf: Conquista dá 15 moedas
        google.script.run.withSuccessHandler(()=>{ db.eco.saldo += 15; renderEconomiaUI(); }).registrarTransacaoEco("BADGE_UNLOCK", `Conquista: ${b.n}`, 15, false);
    } 
}

// Meta diária (v2.4): UMA só. Vira a meta do Plano Inteligente para este dia da semana; o check-in
// ajusta por cima (protocolo). Antes o perfil tinha uma meta e o plano outra.
    window.alterarMetaDiaria = async function(novoValor) {
    let novaMetaH = Number(novoValor) || 0;
    if (novaMetaH <= 0) {
        if (typeof mostrarToast === 'function') mostrarToast("⚠️ A meta diária deve ser maior que 0 horas.");
        return;
    }
    let d;
    try { d = await programa.salvarMetaDeHoje(Math.round(novaMetaH * 60)); }
    catch (e) { return avisarFalhaGravacao("a meta diária", e); }

    // o perfil guarda a mesma meta (usada só se o plano não tiver nada para o dia)
    gData.metaDiariaHoras = novaMetaH;
    if (db.gamificacao) db.gamificacao.metaDiariaHoras = novaMetaH;
    try { localStorage.setItem('metaDiaria', String(novaMetaH)); } catch (e) {}
    syncGami();

    await Diagnostico.atualizar();
    if (typeof atualizarStatsDash === 'function') atualizarStatsDash();
    const dia = new Date().toLocaleDateString('pt-BR', { weekday: 'long' });
    mostrarToast(`🎯 Meta de ${dia}: ${novaMetaH}h (vale para toda ${dia} no plano)` + (d && d.meta_min !== d.meta_base_min ? ` · hoje ${d.meta_min} min pelo check-in` : "") + ". Só para hoje? Use \"Pouco tempo hoje?\".");
};

// v2.23: 3 níveis. A fácil (10 min) é sempre possível — o difícil é começar. A média e a difícil mudam com o dia
// da semana, para variar o tipo de estudo. "conta" = o contador que faz a missão andar (o mesmo de antes).
function missoesDoDia() {
    const dia = new Date().getDay();
    const medias = [
        { conta: "q_flash",  title: "🟡 Memória em dia",   desc: "Responda 20 flashcards.",                         max: 20 },
        { conta: "q_treino", title: "🟡 Treino tático",    desc: "Resolva 15 itens no Treino.",                     max: 15 },
        { conta: "q_err",    title: "🟡 Caderno de erros", desc: "Marque 3 erros do caderno como revisados.",       max: 3 },
        { conta: "q_rev",    title: "🟡 Revisão espaçada", desc: "Faça 1 revisão de tópico (Prioridades e revisões).", max: 1 },
    ];
    const dificeis = [
        { conta: "q_foco",   title: "🔴 Dia completo",     desc: "1h de estudo (Boss Fight, etapas, treino, flashcards ou ⏱).", max: 3600 },
        { conta: "q_treino", title: "🔴 Maratona de itens", desc: "Resolva 30 itens no Treino.",                    max: 30 },
    ];
    const m = medias[dia % medias.length], d = dificeis[dia % dificeis.length];
    return [
        { id: "m_facil",   conta: "q_foco", title: "🟢 Quebrar a inércia", desc: "10 minutos de estudo. Só começar já vale.", xp: 50, max: 600, current: 0 },
        { id: "m_media_" + m.conta, ...m, xp: 120, current: 0 },
        { id: "m_dificil_" + d.conta, ...d, xp: 250, current: 0 },
    ];
}

// ---------------------------------------------------------------------------
// Recompensas fora do Boss Fight (v2.4). Mesma taxa do cronômetro: 10 XP por minuto e 10 moedas por hora,
// convertida pelo tempo médio de cada atividade (item Cebraspe = 2,4 min; flashcard ≈ 30 s; revisão ≈ 10 min;
// erro revisado ≈ 2 min). Recompensa o ESFORÇO (acertar ou errar vale igual: não desestimula questão difícil).
// XP entra na hora; moedas são juntadas e lançadas no extrato em lote (uma linha, não uma por questão).
// ---------------------------------------------------------------------------
window.Recompensa = (function () {
    const TAB = {
        questao:   { xp: 24,  moedas: 0.4,  quest: "q_treino", nome: "questões" },
        flashcard: { xp: 5,   moedas: 0.08, quest: "q_flash",  nome: "flashcards" },
        revisao:   { xp: 100, moedas: 1.7,  quest: "q_rev",    nome: "revisões" },
        erro:      { xp: 20,  moedas: 0.33, quest: "q_err",    nome: "erros revisados" },
        etapa:     { xp: 30,  moedas: 0,    quest: null,       nome: "etapas" },
    };
    const PEND = "recompensaPendente", DADAS = "recompensasDadas";
    const ler = (k, p) => { try { return JSON.parse(localStorage.getItem(k)) || p; } catch (e) { return p; } };
    const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    let pend = ler(PEND, { moedas: 0, itens: {} }), timer = null;

    function acumular(moedas, nome, qtd) {
        pend.moedas += moedas; pend.itens[nome] = (pend.itens[nome] || 0) + qtd; gravar(PEND, pend);
        clearTimeout(timer); timer = setTimeout(lancarPendentes, 20000);
    }

    // chaveUnica: impede ganhar duas vezes desmarcando e marcando de novo (etapa, erro)
    function dar(tipo, qtd = 1, chaveUnica) {
        const t = TAB[tipo];
        if (!t || !(qtd > 0)) return;
        if (chaveUnica) {
            const dadas = ler(DADAS, []);
            if (dadas.includes(chaveUnica)) return;
            dadas.push(chaveUnica); gravar(DADAS, dadas.slice(-3000));
        }
        const xp = ajuste(`rec_${tipo}_xp`, t.xp), moedas = ajuste(`rec_${tipo}_moedas`, t.moedas);   // v2.9: Central de Ajustes
        if (xp) addXP(xp * qtd);
        if (t.quest) progQuest(t.quest, qtd);
        if (moedas) acumular(moedas * qtd, t.nome, qtd);
    }

    // minutos no cronômetro do "Estudar agora": mesma taxa do Boss Fight
    function tempo(segundos) {
        const min = segundos / 60;
        if (!(min > 0)) return;
        addXP(Math.round(min * 10));
        acumular(min * taxaMoedasPorMinuto(), "min de etapas", Math.round(min));
    }

    async function lancarPendentes() {
        const n = Math.floor(pend.moedas);
        if (n < 1) return;
        const itens = pend.itens;
        pend = { moedas: pend.moedas - n, itens: {} }; gravar(PEND, pend);
        const desc = "Estudo ativo: " + Object.entries(itens).map(([k, v]) => `${v} ${k}`).join(", ");
        try {
            // v2.6: o programa lança o ganho e desconta 50% para a dívida (se houver), igual ao Boss Fight
            const r = await programa.registrarGanhoEstudo("ESTUDO_ATIVO", desc, n);
            db.eco.saldo = r.saldo;
            gData.emprestimoSaldo = r.divida; if (db.gamificacao) db.gamificacao.emprestimoSaldo = r.divida;
            if (r.retido) mostrarToast(`💸 ${r.retido} moedas do estudo foram para a dívida (restam ${r.divida}).`);
            if (typeof renderEconomiaUI === 'function') renderEconomiaUI();
        } catch (e) {
            pend.moedas += n; Object.entries(itens).forEach(([k, v]) => { pend.itens[k] = (pend.itens[k] || 0) + v; }); gravar(PEND, pend);
            avisarFalhaGravacao("as moedas do estudo (vou tentar de novo)", e);
        }
    }

    return { dar, tempo, lancarPendentes, TAB };
})();

function updMeta(a=0) { 
  let ms = metaTaticaH * 3600, t = hjGlobSeg + a, p = Math.min((t/ms)*100, 100).toFixed(1); 
  if($('dash-meta-txt')) $('dash-meta-txt').innerText = `${Math.floor(t/3600)}h ${Math.floor((t%3600)/60)}m hoje`; 
  if($('dash-meta-pct')) { $('dash-meta-pct').innerText = `${p}%`; $('dash-meta-pct').style.color = p>=100 ? '#4ade80' : '#facc15'; } 
  if($('dash-meta-barra')) $('dash-meta-barra').style.width = `${p}%`; 
  if($('label-meta-diaria')) { 
    if(window.metaProgressiva) $('label-meta-diaria').innerHTML = `Meta Diária <span class="text-sky-400" title="${(window.Diagnostico?.atual?.motivos || []).join(' ').replace(/"/g, '')}">(Progressiva · ${Math.round(metaTaticaH * 60)} min):</span>`;
    else if(metaTaticaH < metaH) $('label-meta-diaria').innerHTML = 'Meta Diária <span class="text-orange-500">(Recuperação):</span>'; 
    else if(metaTaticaH > metaH) $('label-meta-diaria').innerHTML = 'Meta Diária <span class="text-green-500">(Overdrive):</span>'; 
    else $('label-meta-diaria').innerHTML = 'Meta de Foco Diário:'; 
  }

  // 🛡️ TRAVA CONTRA DISPAROS REPETIDOS + GERADOR DE FRASES DIVERSAS
  if (t >= ms && ms > 0 && !metaDiariaNotificadaHoje) {
    metaDiariaNotificadaHoje = true; // Trava para disparar APENAS UMA VEZ por dia

    let frasesMeta = [
        "Caldeiras operando em capacidade máxima. O reator atingiu estabilidade perfeita.",
        "As 4 facções reconhecem o esforço tático do operador. Pressão estabilizada.",
        "Consumo de combustível focado concluído com 100% de aproveitamento na refinaria.",
        "Sistemas operacionais em bandeira verde. Bônus de eficiência liberado para o setor."
    ];
    let detalheSorteado = frasesMeta[Math.floor(Math.random() * frasesMeta.length)];

    if (typeof CentralDeGatilhos !== 'undefined' && typeof CentralDeGatilhos.disparar === 'function') {
        CentralDeGatilhos.disparar('META_CUMPRIDA', { detalhe: detalheSorteado });
    } else if (typeof DiretorNarrativo !== 'undefined' && typeof DiretorNarrativo.publicarEventoInstantaneo === 'function') {
        DiretorNarrativo.publicarEventoInstantaneo("META DIÁRIA CUMPRIDA!", detalheSorteado);
    }

    if (typeof mostrarToast === 'function') mostrarToast("🏆 META DIÁRIA CUMPRIDA!");
    if (typeof tocar === 'function') tocar('audio-levelup');
  }
}

window.abrirHistoricoOfensiva = function() {
    if (!db.tempo || db.tempo.length === 0) return alert("Nenhum histórico de estudo encontrado ainda.");

    let diasUnicosMap = {};
    db.tempo.forEach(t => {
        let strData = String(t[0] || "").split(' ')[0].trim();
        let segs = Number(t[2]) || 0;
        diasUnicosMap[strData] = (diasUnicosMap[strData] || 0) + segs;
    });

    let listaDatas = Object.keys(diasUnicosMap);
    let totalDiasEstudados = listaDatas.length;

    // Descobre a maior ofensiva de toda a história do app
    let maxStreakHistorico = 0;
    let tempStreak = 0;
    let datasOrdenadas = listaDatas.map(d => getDtObj(d)).sort((a,b) => a - b);

    for (let i = 0; i < datasOrdenadas.length; i++) {
        if (i === 0) {
            tempStreak = 1;
        } else {
            let diffDias = Math.round((datasOrdenadas[i] - datasOrdenadas[i-1]) / (1000 * 3600 * 24));
            if (diffDias === 1) {
                tempStreak++;
            } else if (diffDias > 1) {
                tempStreak = 1; // Zera a contagem histórica
            }
        }
        if (tempStreak > maxStreakHistorico) maxStreakHistorico = tempStreak;
    }

    // Preenche a modal
    if ($('ofensiva-atual-modal')) $('ofensiva-atual-modal').innerText = `${gData.streak} Dias`;
    if ($('ofensiva-recorde-modal')) $('ofensiva-recorde-modal').innerText = `${maxStreakHistorico} Dias`;
    if ($('ofensiva-totais-modal')) $('ofensiva-totais-modal').innerText = `${totalDiasEstudados} Dias`;

    // Renderiza a lista de todos os dias
    let htmlLista = datasOrdenadas.reverse().map(dObj => {
        let dStr = getDtBr(dObj);
        let segs = diasUnicosMap[dStr] || 0;
        let hrs = Math.floor(segs / 3600);
        let mins = Math.floor((segs % 3600) / 60);

        return `
        <div class="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div class="flex items-center gap-3">
                <i class="fa-solid fa-fire text-orange-500"></i>
                <span class="text-white font-bold text-xs">${dStr}</span>
            </div>
            <span class="text-xs font-mono font-black text-blue-400">${hrs}h ${mins}m focados</span>
        </div>`;
    }).join('');

    if ($('ofensiva-lista-dias')) $('ofensiva-lista-dias').innerHTML = htmlLista;
    $('modal-historico-ofensiva').classList.remove('hidden');
};

// ---------------------------------------------------------------------------
// addXP: soma XP (com level up) e anima os números na tela.
// ---------------------------------------------------------------------------
function addXP(a, r = "") {
    addXPBase(a, r);
    animarXPGanho();
}

function animarXPGanho() {
    // Aplica as animações visuais nas interfaces
    animarNumero('top-xp-atual', gData.xp, 1500);
    pulsarElemento('top-xp-atual', 'text-glow-yellow');

    if(!$('aba-perfil').classList.contains('hidden')) {
        animarNumero('perfil-xp', gData.xp, 1500);
        pulsarElemento('perfil-xp', 'text-glow-yellow');
    }
}

// Ofensiva (streak): dias seguidos com estudo, contando até hoje (ou até ontem, se hoje ainda não estudou).
// diasExtras: datas AAAA-MM-DD a considerar além do histórico (ex.: a sessão que acabou de terminar).
// Devolve null quando não há histórico nenhum.
function calcularOfensiva(diasExtras = []) {
    if ((!db.tempo || db.tempo.length === 0) && !diasExtras.length) return null;
    let diasUnicosSet = new Set(diasExtras);
    (db.tempo || []).forEach(t => {
        let strData = String(t[0] || "").split(' ')[0].trim();
        let parts = strData.includes('-') ? strData.split('-') : strData.split('/');
        if (parts.length === 3) {
            let yyyy = parts[0].length === 4 ? parts[0] : parts[2];
            let mm = parts[1].padStart(2, '0');
            let dd = (parts[0].length === 4 ? parts[2] : parts[0]).padStart(2, '0');
            diasUnicosSet.add(`${yyyy}-${mm}-${dd}`);
        }
    });
    if (diasUnicosSet.size === 0) return null;

    const toStr = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    let hoje = new Date(); hoje.setHours(0,0,0,0);
    let ontem = new Date(hoje); ontem.setDate(ontem.getDate() - 1);
    let estudouHoje = diasUnicosSet.has(toStr(hoje));
    let estudouOntem = diasUnicosSet.has(toStr(ontem));
    if (!estudouHoje && !estudouOntem) return 0;

    let streakCount = 0;
    let currDate = estudouHoje ? new Date(hoje) : new Date(ontem);
    while (diasUnicosSet.has(toStr(currDate))) {
        streakCount++;
        currDate.setDate(currDate.getDate() - 1);
    }
    return streakCount;
}

// Ao terminar uma sessão válida, conta o dia de hoje na ofensiva.
// (Correção: antes usava gData.lastDate, a mesma data das missões diárias — como ela era
//  atualizada ao abrir o app, a ofensiva nunca subia ao terminar a primeira sessão do dia.)
// v2.9: a ofensiva é a sequência "nunca zero" calculada pelo programa (mínimo de minutos, descanso e escudos
// da Central de Ajustes). Diagnostico.atualizar aplica em gData.streak e avisa quando sobe.
// (chamada antes de gravar: a atualização de verdade fica no retorno do salvamento, em cronometro.js)
function atualizarOfensivaAposSessao() {}
