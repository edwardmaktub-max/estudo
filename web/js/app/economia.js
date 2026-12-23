/*
 * Banco Central e Loja: saldo, inflação, loja, empréstimo, simulador de horas e Recovery.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function renderEconomiaBase() {
    if (!db.eco) return;
    if($('eco-patrimonio')) $('eco-patrimonio').innerText = db.eco.patrimonio || 0;
    if($('eco-saldo')) $('eco-saldo').innerText = db.eco.saldo || 0;
    if($('eco-ganhos-hoje')) $('eco-ganhos-hoje').innerText = db.eco.ganhosHoje || 0;
    if($('eco-ganhos-semana')) $('eco-ganhos-semana').innerText = db.eco.ganhosSemana || 0;

    // Inflação (v2.6): preço = base × fator; sobe quando os gastos na loja passam de 70% dos ganhos de 7 dias
    if($('eco-inflacao')) $('eco-inflacao').innerText = `x${(db.eco.inflacaoAtual || 1).toFixed(2)}`;
    let tInf = $('eco-inflacao-txt');
    if (tInf) {
        const f = db.eco.inflacaoAtual || 1;
        if (f > 1) { tInf.innerText = `Preços +${Math.round((f - 1) * 100)}% (gastando demais)`; tInf.className = "text-[10px] text-red-500 font-bold mt-1"; }
        else { tInf.innerText = "Estável (preços normais)"; tInf.className = "text-[10px] text-green-500 font-bold mt-1"; }
        tInf.title = (db.eco.inflacaoMotivo || "") + ` Acima de ${ajuste('eco_infl1_pct', 70)}% dos ganhos: preços +${ajuste('eco_infl1_aum', 10)}%; acima de ${ajuste('eco_infl2_pct', 100)}%: +${ajuste('eco_infl2_aum', 20)}%.`;
        if ($('eco-inflacao')) $('eco-inflacao').title = tInf.title;
        // Atualizador Garantido da Dívida Ativa
let dividaCalculada = Number(db.gamificacao ? db.gamificacao.emprestimoSaldo || 0 : 0);
if ($('eco-patrimonio') && dividaCalculada > 0) {
    $('eco-patrimonio').title = `Dívida ativa pendente: ${dividaCalculada} moedas`;
}
    }


    if($('tbody-eco-ledger') && db.eco.ledgerRecente) {
        $('tbody-eco-ledger').innerHTML = db.eco.ledgerRecente.map(l => {
            let cor = l.moedas > 0 ? 'text-green-500' : 'text-red-500';
            return `<tr class="hover:bg-slate-800/80 transition ${l.fraude==='SIM'?'opacity-50':''}">
                <td class="p-4 text-slate-500">${l.data}</td>
                <td class="p-4 font-bold text-slate-300">${l.tipo}</td>
                <td class="p-4 text-slate-400 truncate max-w-[150px]">${l.desc}</td>
                <td class="p-4 text-right font-black ${cor}">${l.moedas > 0 ? '+'+l.moedas : l.moedas}</td>
                <td class="p-4 text-right font-bold text-white">${l.saldo}</td>
            </tr>`;
        }).join('');
    }

    if($('top-lazer-balance')) $('top-lazer-balance').innerText = db.eco.saldo || 0;
    if($('mercado-lazer-balance')) $('mercado-lazer-balance').innerText = db.eco.saldo || 0;
}

function renderGraficosEconomia() {
    if (!db.eco || !$('chartEcoFluxo') || !$('chartEcoFontes')) return;
    if (chartEcoFontes) chartEcoFontes.destroy();
    chartEcoFontes = new Chart($('chartEcoFontes'), {
        type: 'doughnut',
        data: { labels: Object.keys(db.eco.historicoRendas || {}), datasets: [{ data: Object.values(db.eco.historicoRendas || {}), backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }
    });

    if (chartEcoFluxo) chartEcoFluxo.destroy();

    // ⚡ CORREÇÃO: Lógica para o JavaScript ordenar cronologicamente
    let labelsFluxo = Object.keys(db.eco.historicoDiario || {}).sort((a, b) => {
        let [d1, m1, y1] = a.split('/');
        let [d2, m2, y2] = b.split('/');
        return new Date(y1, m1 - 1, d1) - new Date(y2, m2 - 1, d2);
    });

    let ganhosData = labelsFluxo.map(k => db.eco.historicoDiario[k].ganhos);
    let gastosData = labelsFluxo.map(k => db.eco.historicoDiario[k].gastos);

    chartEcoFluxo = new Chart($('chartEcoFluxo'), {
        type: 'line',
        data: { labels: labelsFluxo, datasets: [ { label: 'Ganhos', data: ganhosData, borderColor: '#10b981', backgroundColor: '#10b981', tension: 0.4 }, { label: 'Gastos', data: gastosData, borderColor: '#ef4444', backgroundColor: '#ef4444', tension: 0.4 } ] },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { color: '#94a3b8' }, grid: { display: false } }, y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } } }, plugins: { legend: { labels: { color: '#94a3b8' } } } }
    });
}

function comprarItemMercado(id, nome, custo) {
    if (db.eco.saldo >= custo) {
        mostrarToast("Validando transação com Banco Central...");
        google.script.run
            .withSuccessHandler(novoSaldo => {
                db.eco.saldo = novoSaldo; 
                renderEconomiaUI(); 
                tocar('audio-coin'); 
                mostrarToast(`Compra de ${nome} aprovada!`);
            })
            .withFailureHandler(err => {
                tocar('audio-error'); 
                alert(err.message);
                if (typeof google !== 'undefined' && google.script && google.script.run) {
                    google.script.run.withSuccessHandler(res => { if(res.success) initApp(res.data); }).getAppData();
                }
            })
            .comprarItemLojaBack(id, nome, custo);
    } else { 
        tocar('audio-error'); 
        abrirAvisoLoja(custo - db.eco.saldo, nome); 
    }
}

function abrirAvisoLoja(moedasFaltantes, nomeItem) {
    // (v2.6) a inflação já está no preço; o ritmo de ganho é a taxa única (antes multiplicava de novo)
    let minutosFaltantes = Math.ceil(moedasFaltantes / taxaMoedasPorMinuto());
    let h = Math.floor(minutosFaltantes / 60);
    let m = minutosFaltantes % 60;

    $('aviso-loja-nome').innerText = nomeItem;
    $('aviso-loja-moedas').innerText = moedasFaltantes.toFixed(0);
    $('aviso-loja-tempo').innerText = `${h}h e ${m}m`;

    $('modal-loja-aviso').classList.remove('hidden');
}

function salvarRecompensaCustom() {
    let n = $('add-rec-nome').value, 
        c = parseInt($('add-rec-custo').value), 
        i = $('add-rec-icone').value || 'fa-star',
        cat = $('add-rec-dopamina') ? $('add-rec-dopamina').options[$('add-rec-dopamina').selectedIndex].text.split(' ')[0] : "Personalizado";

    if (!n || !c) return alert("Preencha Nome e Custo.");

    $('modal-add-recompensa').classList.add('hidden'); 
    mostrarToast("Enviando para o Banco Central...");

    google.script.run.withSuccessHandler((sucesso) => { 
        mostrarToast("Recompensa criada e ativa!"); 

        // ⚡ Injeta o item localmente na Loja em TEMPO REAL sem dar reload na página
        let novoItem = { id: "item_custom_" + new Date().getTime(), nome: n, cat: cat, custoBase: c, custoAtual: c, icone: i, trend: 'STABLE' };
        if (!db.eco) db.eco = {};
        if (!db.eco.loja) db.eco.loja = [];

        db.eco.loja.push(novoItem);
        renderEconomiaUI(); // Rerenderiza os cards na tela sem travar a interface!

        // Limpa os campos do formulário
        $('add-rec-nome').value = '';
        $('add-rec-custo').value = '';
    }).withFailureHandler((err) => {
        alert("Erro ao salvar recompensa: " + err.message);
    }).adicionarItemLojaInteligente(n, cat, c, i);
}

/* FIM FASE 1 */
/* =====================================================================
   INÍCIO FASE 2: LÓGICA DO PAINEL FINANCEIRO E IA CENTRAL
   ===================================================================== */

function atualizarFinanceiroCompacto() {
    try {
        if(!db.eco) return;
        let saldo = db.eco.saldo || 0;
        let patrimonio = db.eco.patrimonio || 0;

        // ⚡ Leitura em Tempo Real baseada na aba ativa
        let ganhosHoje = 0;
        let gastosHoje = 0;
        let hojeStr = getDtBr(new Date());

        if(db.eco.ledgerRecente) {
            db.eco.ledgerRecente.forEach(l => {
                let dataTrx = String(l.data).split(' ')[0];
                if(dataTrx === hojeStr) {
                    if (l.moedas < 0) gastosHoje += Math.abs(l.moedas);
                    if (l.moedas > 0 && l.fraude !== "SIM") ganhosHoje += l.moedas;
                }
            });
        }

        if($('fin-saldo')) $('fin-saldo').innerText = saldo;
        if($('fin-ganho')) $('fin-ganho').innerText = "+" + ganhosHoje;
        if($('fin-gasto')) $('fin-gasto').innerText = "-" + gastosHoje;
        if($('fin-patrimonio')) $('fin-patrimonio').innerText = patrimonio;

        let mediaSemana = (db.eco.ganhosSemana || 1) / 7;
        let evolucao = Math.round(((ganhosHoje - mediaSemana) / Math.max(mediaSemana, 1)) * 100);

        if($('fin-evolucao')) {
            $('fin-evolucao').innerText = (evolucao > 0 ? "+" : "") + evolucao + "%";
            $('fin-evolucao').className = `text-xl font-black font-mono ${evolucao >= 0 ? 'text-green-400' : 'text-red-400'}`;
        }

        // Eficiência (v2.6) = quanto do que você ganhou em 7 dias ficou guardado. Antes dava "A+" quando
        // você ganhava POUCO (inflação > 1 significava estudar menos).
        let ganhos7 = db.eco.ganhosSemana || 0, gastos7 = db.eco.gastosSemana || 0;
        let poupanca = ganhos7 > 0 ? 1 - gastos7 / ganhos7 : (gastos7 > 0 ? -1 : 0);
        let efi = ganhos7 === 0 && gastos7 === 0 ? "—" : (poupanca >= 0.5 ? "A" : (poupanca >= 0.3 ? "B" : (poupanca >= 0 ? "C" : "D")));
        if($('fin-eficiencia')) {
            $('fin-eficiencia').innerText = efi;
            $('fin-eficiencia').title = `Guardou ${Math.round(poupanca * 100)}% do que ganhou nos últimos 7 dias`;
            $('fin-eficiencia').className = `text-xl font-black font-mono ${efi === "A" ? 'text-green-400' : (efi === "B" || efi === "—" ? 'text-yellow-400' : 'text-red-400')}`;
        }
    } catch(e) { logError("Erro Financeiro Compacto", e.message); }
}

// 2. IA de Precificação da Loja baseada na regra 80/20 e Nível de Dopamina
function calcularPrecoIALoja() {
    let tempo = parseInt($('add-rec-tempo').value) || 30;
    let fatorDopamina = parseFloat($('add-rec-dopamina').value) || 1.0;
    let baseMinuto = taxaMoedasPorMinuto();   // v2.6: taxa única

    // ⚡ Regra 80/20 com Diferenciação de Dopamina Ponderada
    // Baixa Dopamina (1.0) = ~24 moedas/h (~2.5h de estudo)
    // Média Dopamina (1.5) = ~36 moedas/h (~3.5h de estudo)
    // Alta Dopamina (2.0)  = ~48 moedas/h (~4.5h de estudo)
    let fatorAjustado = Math.min(fatorDopamina, 2.0); // Teto tático de segurança
    let custoFinal = Math.round((tempo * baseMinuto * 2) * fatorAjustado);

    animarNumero('add-rec-custo', custoFinal, 800);
    $('add-rec-custo').value = custoFinal;
    pulsarElemento('add-rec-custo', 'text-glow-purple');
    mostrarToast(`Precificado com sucesso! Fator Dopamina: x${fatorAjustado.toFixed(1)}`);
}

// 3. Grid de Ícones Rápidos na Loja
const ICONES_DISPONIVEIS = ['fa-gamepad', 'fa-tv', 'fa-pizza-slice', 'fa-burger', 'fa-mug-hot', 'fa-bed', 'fa-instagram', 'fa-tiktok', 'fa-youtube', 'fa-headphones', 'fa-book', 'fa-dice'];

function renderizarIconesLoja() {
    let grid = $('grid-icones-loja');
    if(!grid) return;
    grid.innerHTML = ICONES_DISPONIVEIS.map(ic => `
        <div onclick="selecionarIconeLoja(this, '${ic}')" class="icone-loja-opt w-10 h-10 bg-slate-900 border border-slate-700 rounded-lg flex items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-800 hover:text-purple-400 transition">
            <i class="fa-solid ${ic}"></i>
        </div>
    `).join('');
    // Seleciona o primeiro por padrão
    setTimeout(() => { if(document.querySelector('.icone-loja-opt')) selecionarIconeLoja(document.querySelector('.icone-loja-opt'), ICONES_DISPONIVEIS[0]); }, 100);
}

function selecionarIconeLoja(elemento, icone) {
    document.querySelectorAll('.icone-loja-opt').forEach(el => { el.classList.remove('border-purple-500', 'text-purple-500', 'bg-purple-900/20'); el.classList.add('border-slate-700', 'text-slate-400'); });
    elemento.classList.remove('border-slate-700', 'text-slate-400');
    elemento.classList.add('border-purple-500', 'text-purple-500', 'bg-purple-900/20');
    $('add-rec-icone').value = icone;
}

// Inicia os ícones ao abrir o app
setTimeout(renderizarIconesLoja, 1500);

// 4. Deleção na Loja Inteligente (Front-end API)
function apagarItemLoja(id, nome) {
    if(confirm(`IA Central: Tem certeza que deseja destruir a recompensa "${nome}" permanentemente?`)) {
        mostrarToast("Apagando do Banco Central...");
        google.script.run.withSuccessHandler(sucesso => {
            if (sucesso) {
                mostrarToast("Recompensa destruída!");
                db.eco.loja = db.eco.loja.filter(i => i.id !== id);
                renderEconomiaUI(); // Rerenderiza a loja
            } else {
                mostrarToast("Erro ao apagar. Item pode não existir.");
            }
        }).removerItemLojaBack(id);
    }
}

    // --- CALCULADORA TÁTICA DA LOJA INTELIGENTE (SISTEMA DE MODAL) ---
function calcularHorasParaMetaLoja(moedasDesejadas) {
    let qtdMoedas = parseFloat(moedasDesejadas) || 0;
    if (qtdMoedas <= 0) return { horas: 0, minutos: 0, texto: "0h 0m" };

    // (v2.6) tempo para GANHAR moedas = moedas ÷ taxa única. A inflação muda o preço, não o ritmo de ganho.
    let minutosNecessarios = Math.ceil(qtdMoedas / taxaMoedasPorMinuto());
    let horas = Math.floor(minutosNecessarios / 60);
    let minutos = minutosNecessarios % 60;

    return { horas: horas, minutos: minutos };
}

window.abrirSimuladorHorasLoja = function() {
    let modal = document.getElementById('modal-simulador-horas');
    if (modal) {
        modal.classList.remove('hidden');
        let input = document.getElementById('simulador-moedas-input');
        if (input) {
            input.value = "100";
            atualizarSimulacaoModal();
            setTimeout(() => input.focus(), 100);
        }
    }
};

window.fecharModalSimulador = function() {
    let modal = document.getElementById('modal-simulador-horas');
    if (modal) modal.classList.add('hidden');
};

window.atualizarSimulacaoModal = function() {
    let inputVal = document.getElementById('simulador-moedas-input').value;
    let moedas = parseFloat(inputVal) || 0;

    let inflacao = (typeof db !== 'undefined' && db.eco && db.eco.inflacaoAtual)
                   ? parseFloat(db.eco.inflacaoAtual) : 1.0;

    let resElem = document.getElementById('simulador-resultado-tempo');
    let fatElem = document.getElementById('simulador-fator-val');

    if (fatElem) fatElem.innerText = `x${inflacao.toFixed(2)}`;

    if (moedas <= 0) {
        if (resElem) resElem.innerText = "0h 0m";
        return;
    }

    let estimativa = calcularHorasParaMetaLoja(moedas);

    if (resElem) {
        resElem.innerText = `${estimativa.horas}h ${estimativa.minutos}m`;
    }
};

// --- LÓGICA DO MODAL DE EMPRÉSTIMO TÁTICO FLEXÍVEL ---
window.abrirModalEmprestimo = function() {
    let devedorAtual = Number(db.gamificacao ? db.gamificacao.emprestimoSaldo || 0 : 0);

    let cardDivida = $('card-divida-modal');
    if (cardDivida) {
        if (devedorAtual > 0) {
            cardDivida.classList.remove('hidden');
            if ($('txt-divida-modal')) $('txt-divida-modal').innerText = `${devedorAtual} moedas`;
            if ($('barra-divida-modal')) {
                let pct = Math.min((devedorAtual / 300) * 100, 100);
                $('barra-divida-modal').style.width = `${pct}%`;
            }
        } else {
            cardDivida.classList.add('hidden');
        }
    }

    let modal = document.getElementById('modal-emprestimo-tatico');
    if (modal) {
        modal.classList.remove('hidden');
        let input = document.getElementById('input-valor-emprestimo');
        if (input) {
            input.value = "50";
            if (typeof atualizarResumoEmprestimo === 'function') atualizarResumoEmprestimo();
            setTimeout(() => input.focus(), 100);
        }
    }
};

window.fecharModalEmprestimo = function() {
    let modal = document.getElementById('modal-emprestimo-tatico');
    if (modal) modal.classList.add('hidden');
};

window.atualizarResumoEmprestimo = function() {
    let input = document.getElementById('input-valor-emprestimo');
    let txtDivida = document.getElementById('txt-divida-total');
    if (!input || !txtDivida) return;

    let val = parseFloat(input.value) || 0;
    const juros = ajuste('eco_rigida_on', true) === false ? 0 : ajuste('eco_juros_pct', 20);   // economia leve = sem juros (igual ao programa)
    let dividaCalculada = Math.ceil(val * (1 + juros / 100)); // juros da Central de Ajustes
    txtDivida.innerText = `${dividaCalculada} moedas`;
};

window.confirmarEmprestimoTatico = function() {
    let input = document.getElementById('input-valor-emprestimo');
    let valCredito = parseFloat(input.value) || 0;

    if (isNaN(valCredito) || valCredito < 10 || valCredito > 500) {
        return alert("O empréstimo vai de 10 a 500 moedas.");
    }

    fecharModalEmprestimo();

    mostrarToast("Processando crédito com Banco Central...");

    if (typeof google !== 'undefined' && google.script && google.script.run && typeof google.script.run.tomarEmprestimoTaticoBack === 'function') {
        google.script.run.withSuccessHandler(r => {
            const novoSaldo = r.saldo;
            db.eco.saldo = novoSaldo;
            if (!db.gamificacao) db.gamificacao = {};

            // (v2.97) a dívida vem do programa, que aplica os juros da Central de Ajustes (antes: 20% fixo aqui)
            let novaDividaTotal = r.divida;
            db.gamificacao.emprestimoSaldo = novaDividaTotal;
            if (typeof gData !== 'undefined') gData.emprestimoSaldo = novaDividaTotal;
            db.eco.divida = novaDividaTotal;

            if ($('top-lazer-balance')) $('top-lazer-balance').innerText = novoSaldo;
            if ($('mercado-lazer-balance')) $('mercado-lazer-balance').innerText = novoSaldo;

            mostrarToast(`💰 Crédito de ${valCredito} moedas liberado! Dívida total: ${novaDividaTotal} moedas.`);
            tocar('audio-coin');
            renderEconomiaUI();
        }).tomarEmprestimoTaticoBack(valCredito);
    } else {
        mostrarToast("Serviço do Banco Central indisponível no momento.", "erro");
    }
};

// --- FUNÇÃO DEDICADA DE PREENCHIMENTO DO MODAL (BLINDADA) ---
// Chave inclui o IR atual: se o valor mudar (ex: 12 -> 0), o modal reabre automaticamente
window.getChaveVistoRecovery = function() {
    let diaStr = new Date().toLocaleDateString('pt-BR');
    let irAtual = Number(db?.recovery?.ir ?? 0);
    return `RecReport_Visto_${diaStr}_IR${irAtual}`;
};

// v2.18: "Assimilar" antes só fechava. Agora o botão aplica os ajustes sugeridos para a próxima semana (quando há).
window.assimilarRecoveryReport = async function(aplicar) {
    localStorage.setItem(window.getChaveVistoRecovery(), 'SIM');
    window.recoveryAberto = false;
    if (aplicar) {
        try {
            await programa.responderRevisaoSemana(true);
            mostrarToast("✅ Ajustes aplicados: o plano da próxima semana já usa as novas horas/pesos.");
            if (window.PlanoInteligente && PlanoInteligente.limpar) PlanoInteligente.limpar();
        } catch (e) { mostrarToast("Não consegui aplicar: " + e.message, "erro"); }
    }
    let modal = document.getElementById('modal-recovery-report');
    if (modal) modal.classList.add('hidden');
    if (window.Boletim) Boletim.talvezAbrir();
};

// v2.18: janela reformulada — a nota vem do SEU plano (app/servicos/recovery.py), cada parte com o motivo em números.
window.abrirRecoveryReportModal = async function() {
    window.recoveryAberto = true;   // o Boletim do dia espera esta janela fechar
    window.recoveryMostrado = true; // v2.71: no layout novo o boletim não vem logo depois (boletim.js)
    const rec = (db && db.recovery) ? db.recovery : {};
    const esc = window.esc;
    const ir = Number(rec.ir ?? 0), desconto = Number(rec.desconto ?? 0);
    let m = rec.metricas ?? {};
    if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = {}; } }
    const mx = m.maximos || { plano: 40, constancia: 20, qualidade: 15, pratica: 15, descanso: 10 };
    const d = m.detalhes || {};
    const hm = (x) => `${Math.floor((x || 0) / 60)}h${String(Math.round((x || 0) % 60)).padStart(2, "0")}`;
    const nivel = ir >= 85 ? ["Excelente", "text-emerald-400"] : ir >= 70 ? ["Boa", "text-sky-400"] : ir >= 50 ? ["Regular", "text-[#fbbf24]"] : ir > 0 ? ["Fraca", "text-orange-400"] : ["Sem estudo", "text-red-400"];

    // sugestão para a próxima semana (Revisão da semana, v2.10): só quando é desta mesma semana e ainda não foi respondida
    let rev = null;
    try { rev = await programa.revisaoSemana(); } catch (_) {}
    const [dd, mm, aa] = String(rec.semana || "").split("/");
    const semanaISO = aa ? `${aa}-${mm}-${dd}` : "";
    const sug = rev && rev.pendente && rev.inicio === semanaISO && rev.sugestao && (rev.sugestao.minutos || rev.sugestao.pesos) ? rev.sugestao : null;

    const linhas = d.dias ? [
        ["plano", "⏱ Plano cumprido", `${hm(d.feito_min)} de ${hm(d.plano_min)} planejadas (${d.pct}%)`],
        ["constancia", "📅 Constância", `${d.dias_ok} de ${d.dias_plano} dias com pelo menos metade do plano do dia`],
        ["qualidade", "⭐ Qualidade das sessões", d.qualidade_media != null ? `nota média ${d.qualidade_media}% em ${d.sessoes} sessão(ões)` : "nenhuma sessão avaliada"],
        ["pratica", "🎯 Prática", `${d.questoes} de ${d.meta_questoes} questões · ${d.aulas} de ${d.meta_aulas} aula(s) do roteiro`],
        ["descanso", "🔋 Descanso", d.energia_media != null ? `energia média ${d.energia_media}% (vale inteiro com 70% do plano feito)` : "sem check-in na semana"],
    ] : [];
    const barra = ([k, rot, txt]) => {
        const v = Number(m[k] ?? 0), pct = Math.round(100 * v / mx[k]);
        const cor = pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-[#f59e0b]" : "bg-orange-500";
        return `<div><div class="flex justify-between text-xs"><span class="text-slate-200 font-bold">${rot}</span><span class="text-slate-400 font-mono">${v.toFixed(1).replace(".0", "")}/${mx[k]}</span></div>
            <div class="h-2 rounded-full bg-slate-800 overflow-hidden my-1"><div class="h-full ${cor}" style="width:${pct}%"></div></div>
            <div class="text-[11px] text-slate-500">${esc(txt)}</div></div>`;
    };
    const dias = (d.dias || []).map((x) => {
        const p = x.plano ? Math.min(100, Math.round(100 * x.feito / x.plano)) : (x.feito ? 100 : 0);
        const cor = !x.plano ? "bg-slate-600" : p >= 50 ? "bg-emerald-500" : p > 0 ? "bg-[#f59e0b]" : "bg-red-500/60";
        return `<div class="flex-1 text-center" title="${esc(x.dia)}: ${x.feito} de ${x.plano} min">
            <div class="h-16 bg-slate-800 rounded-md flex items-end overflow-hidden"><div class="w-full ${cor}" style="height:${Math.max(4, p)}%"></div></div>
            <div class="text-[10px] text-slate-400 mt-1">${esc(x.dia.slice(0, 3))}</div><div class="text-[10px] text-slate-500">${x.feito}/${x.plano}</div></div>`;
    }).join("");

    const modal = document.getElementById('modal-recovery-report');
    if (!modal) return;
    modal.innerHTML = `
      <div class="bg-slate-900 border border-blue-500/50 p-6 rounded-3xl max-w-lg w-full mx-4 shadow-[0_0_40px_rgba(59,130,246,0.2)] relative max-h-[92vh] overflow-y-auto">
        <button onclick="assimilarRecoveryReport(false)" class="absolute top-4 right-4 text-slate-400 hover:text-white transition"><i class="fa-solid fa-xmark text-xl"></i></button>
        <div class="flex items-center gap-3 mb-5">
          <div class="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 text-2xl"><i class="fa-solid fa-bed-pulse"></i></div>
          <div><h3 class="text-xl font-bold text-white">Fechamento da semana</h3>
            <p class="text-xs text-blue-300">Semana de ${esc(rec.semana || "")} · nota medida contra o seu plano</p></div>
        </div>
        <div class="flex items-center gap-4 bg-blue-900/10 border border-blue-500/30 p-4 rounded-xl mb-5">
          <div class="text-4xl font-black text-white font-mono">${ir}<span class="text-lg text-slate-500">/100</span></div>
          <div class="text-sm"><div>Semana <b class="${nivel[1]}">${nivel[0]}</b></div>
            <div class="text-slate-300">Desconto na loja: <b class="text-green-400">${desconto}%</b></div></div>
        </div>
        ${linhas.length ? `<div class="space-y-3 mb-5">${linhas.map(barra).join("")}</div>
          <div class="text-[10px] font-bold text-slate-500 uppercase mb-1">Minutos feitos / planejados por dia</div>
          <div class="flex gap-1 mb-5">${dias}</div>` : `<div class="text-xs text-slate-500 mb-5">Semana calculada pela regra antiga (sem detalhes).</div>`}
        <div class="text-xs text-slate-300 leading-relaxed border-l-2 border-blue-500/50 pl-3 mb-5">${esc(rec.resumo || "")}</div>
        ${sug ? `<div class="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 mb-5">
            <div class="text-xs font-black text-emerald-300 uppercase mb-1">Ajustes sugeridos para a próxima semana</div>
            <ul class="text-xs text-slate-300 list-disc pl-5 space-y-1">${sug.textos.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
          <div class="flex gap-2">
            <button onclick="assimilarRecoveryReport(true)" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 rounded-xl text-sm">Aplicar ajustes</button>
            <button onclick="assimilarRecoveryReport(false)" class="px-5 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl text-sm">Agora não</button></div>`
        : `<button onclick="assimilarRecoveryReport(false)" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-3 rounded-xl text-sm">Entendi</button>`}
      </div>`;
    modal.classList.remove('hidden');
};

let chartRecInstance;

function renderGraficoRecovery() {
    let canvas = document.getElementById('chartRecovery');
    if (!canvas || !db.recovery || !db.recovery.historico) return;

    let hist = db.recovery.historico.slice(-10);
    if (hist.length === 0) return;

    let labels = hist.map(h => String(h.semana || '').substring(0,5));
    let data = hist.map(h => Number(h.ir || 0));

    if (chartRecInstance) chartRecInstance.destroy();
    chartRecInstance = new Chart(canvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Capital de Recuperação (IR)',
                data: data,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#60a5fa',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 0, max: 100, ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } }
            }
        }
    });
}

// ---------------------------------------------------------------------------
// renderEconomiaUI: atualiza números do Banco Central, dívida, animação do saldo e a loja.
// (Antes eram 5 versões encadeadas; a loja era desenhada 3 vezes seguidas.)
// ---------------------------------------------------------------------------
function renderEconomiaUI() {
    const saldoAntes = parseInt($('top-lazer-balance')?.innerText.replace(/[^0-9]/g, '') || 0);
    renderEconomiaBase();
    if (typeof atualizarFinanceiroCompacto === 'function') atualizarFinanceiroCompacto();
    atualizarPainelDivida();
    animarSaldoMoedas(saldoAntes);
    renderLojaInteligente();
}

function atualizarPainelDivida() {
    // Atualiza mostrador de Dívida do Crédito Tático
    let divida = Number(db.gamificacao ? db.gamificacao.emprestimoSaldo || 0 : 0);
    let painelDivida = $('painel-divida-ativa');
    if (painelDivida) {
        if (divida > 0) {
            painelDivida.classList.remove('hidden');
            $('display-divida-ativa').innerText = `-${divida} Moedas`;
            if ($('barra-divida-ativa')) {
                let pct = Math.min((divida / 300) * 100, 100);
                $('barra-divida-ativa').style.width = `${pct}%`;
            }
        } else {
            painelDivida.classList.add('hidden'); // Esconde se a dívida foi quitada
        }
    }
}

function animarSaldoMoedas(saldoAntes) {
    let novoSaldo = db.eco.saldo || 0;
    if (saldoAntes !== novoSaldo) {
        // Rola os números suavemente
        animarNumero('top-lazer-balance', novoSaldo, 1500);
        pulsarElemento('top-lazer-balance', 'text-glow-green');

        if(!$('aba-economia').classList.contains('hidden')) {
            animarNumero('eco-saldo', novoSaldo, 1500);
            pulsarElemento('eco-saldo', 'text-glow-green');
        }
    }
}

// Loja com o desconto do Recovery aplicado
// v2.22: loja com sentido — desejo (barra até o item), preço em tempo de estudo, recompensa da semana e economia leve.
window.lojaExtras = null;
async function carregarLojaExtras() {
    try {
        const [ex, aj] = await Promise.all([programa.lojaExtras(), programa.ajustesValores()]);
        window.lojaExtras = { ...ex, rigida: aj.eco_rigida_on };
        renderLojaInteligente();
    } catch (e) { console.warn("loja extras:", e); }
}
function tempoDeEstudo(moedas) {
    const ph = (window.lojaExtras && window.lojaExtras.moedas_por_hora) || 10, min = Math.max(0, Math.round(60 * moedas / ph));
    return min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`;
}
function painelLojaExtras(precoDe) {
    const ex = window.lojaExtras;
    if (!ex) return '';
    const saldo = Number((db.eco && db.eco.saldo) || 0);
    const des = (db.eco.loja || []).find(i => String(i.id) === String(ex.desejo));
    let desejo = `<div class="text-sm text-slate-400">Clique na ⭐ de um item para marcar o seu <b class="text-white">desejo</b>: aparece aqui uma barra mostrando quanto estudo falta.</div>`;
    if (des) {
        const preco = precoDe(des), pct = Math.min(100, Math.round(100 * saldo / Math.max(1, preco))), falta = Math.max(0, preco - saldo);
        desejo = `<div class="flex items-center gap-3"><div class="w-12 h-12 rounded-full bg-[#f59e0b]/20 text-[#fbbf24] flex items-center justify-center text-2xl"><i class="fa-solid ${des.icone}"></i></div>
            <div class="flex-1"><div class="text-xs font-black uppercase text-[#fcd34d]">⭐ Seu desejo</div><div class="text-lg font-black text-white">${des.nome}</div></div>
            <div class="text-right text-sm ${falta ? 'text-slate-300' : 'text-emerald-300 font-black'}">${falta ? `faltam <b>${Math.ceil(falta)}</b> moedas<br><span class="text-xs text-slate-400">≈ ${tempoDeEstudo(falta)} de estudo</span>` : 'Dá para comprar! 🎉'}</div></div>
            <div class="h-3 rounded-full bg-slate-900 overflow-hidden mt-3"><div class="h-full bg-gradient-to-r from-[#f59e0b] to-emerald-400" style="width:${pct}%;transition:width 1s"></div></div>`;
    }
    const s = ex.semana;
    return `<div class="grid md:grid-cols-3 gap-4 mb-6">
        <div class="md:col-span-2 bg-slate-800 border border-[#f59e0b]/30 rounded-3xl p-5">${desejo}</div>
        <div class="bg-slate-800 border border-slate-700 rounded-3xl p-5 cursor-pointer hover:border-emerald-500" onclick="Modulos.abrir('motivacao')" title="Abrir a aba Motivação">
            <div class="text-xs font-black uppercase text-slate-400">🏁 Recompensa da semana</div>
            <div class="text-white font-black mt-1 truncate">${s.texto || 'Escolha na aba Motivação'}</div>
            <div class="h-2 rounded-full bg-slate-900 overflow-hidden mt-2"><div class="h-full ${s.pct >= 80 ? 'bg-emerald-500' : 'bg-[#f59e0b]'}" style="width:${Math.min(100, s.pct)}%"></div></div>
            <div class="text-[11px] text-slate-400 mt-1">${s.resgatada ? '✅ resgatada' : s.liberada ? '🎉 liberada!' : `${s.pct}% de 80% do plano`}</div></div>
      </div>
      <div class="flex items-center justify-between gap-3 mb-4 text-xs text-slate-400">
        <span>Cada item mostra quanto <b class="text-slate-200">estudo</b> ele custa (${ex.moedas_por_hora} moedas por hora).</span>
        <button onclick="alternarEconomiaRigida()" class="px-3 py-2 rounded-xl font-bold ${ex.rigida ? 'bg-slate-700 text-slate-200' : 'bg-emerald-700 text-white'}"
          title="Rígida: inflação, juros e multa por distração. Leve: sem punições (a dívida já feita continua sendo paga).">
          <i class="fa-solid ${ex.rigida ? 'fa-scale-unbalanced' : 'fa-feather'}"></i> Economia ${ex.rigida ? 'rígida' : 'leve'}</button></div>`;
}
window.alternarEconomiaRigida = async function () {
    const nova = !(window.lojaExtras && window.lojaExtras.rigida);
    try { await programa.salvarAjustesCentral({ eco_rigida_on: nova }); } catch (e) { return mostrarToast(e.message, "erro"); }
    mostrarToast(nova ? "Economia rígida: inflação, juros e multa voltam a valer." : "Economia leve: sem inflação, juros ou multa. Foco em estudar.");
    carregarLojaExtras();
};
window.marcarDesejo = async function (id) {
    const ja = window.lojaExtras && String(window.lojaExtras.desejo) === String(id);
    try { await programa.salvarDesejo(ja ? "" : id); } catch (e) { return mostrarToast(e.message, "erro"); }
    carregarLojaExtras();
};

function renderLojaInteligente() {
    let lojaContainer = document.getElementById('loja-inteligente-container');
    if (lojaContainer && !window.lojaExtras && !window.lojaExtrasPedido) { window.lojaExtrasPedido = true; carregarLojaExtras(); }
    let extras = document.getElementById('loja-extras');
    if (lojaContainer && !extras) { extras = document.createElement('div'); extras.id = 'loja-extras'; lojaContainer.parentNode.insertBefore(extras, lojaContainer); }
    if (lojaContainer && db.eco && db.eco.loja) {
        let descPct = (db.recovery && db.recovery.isAtivo) ? Number(db.recovery.desconto ?? 0) : 0;
        let recDesconto = descPct / 100;

        const precoDe = (item) => Math.round(Number(item.custoAtual ?? item.custo ?? 0) * (1.0 - recDesconto));
        if (extras) extras.innerHTML = painelLojaExtras(precoDe);
        const desejoId = window.lojaExtras ? String(window.lojaExtras.desejo) : "";
        lojaContainer.innerHTML = db.eco.loja.map(item => {
            let custoBase = Number(item.custoAtual ?? item.custo ?? 0);
            let precoDesc = Math.round(custoBase * (1.0 - recDesconto));
            let badge = recDesconto > 0 ? `<span class="absolute top-4 left-4 text-[9px] font-black text-blue-400 bg-blue-900/40 px-2 py-1 rounded border border-blue-500/50 shadow-md animate-pulse">-${descPct}% RECOVERY</span>` : '';
            let trendHtml = (item.trend === 'UP' && recDesconto === 0) ? `<span class="absolute top-4 left-4 text-[10px] font-black text-red-500 bg-red-500/10 px-2 py-1 rounded">↑ Alta</span>` : '';

            return `
            <div class="bg-slate-800 border border-slate-700 p-6 rounded-3xl flex flex-col items-center text-center hover:border-purple-500 transition cursor-pointer group relative">
                ${badge} ${trendHtml}
                <button onclick="apagarItemLoja('${item.id}', '${item.nome}')" class="absolute top-4 right-4 text-slate-600 hover:text-red-500 transition z-20" title="Apagar Recompensa"><i class="fa-solid fa-trash-can"></i></button>
                <button onclick="event.stopPropagation(); marcarDesejo('${item.id}')" class="absolute top-11 right-4 transition z-20 ${String(item.id) === desejoId ? 'text-[#fbbf24]' : 'text-slate-600 hover:text-[#fbbf24]'}" title="${String(item.id) === desejoId ? 'Tirar dos desejos' : 'Marcar como meu desejo'}"><i class="fa-solid fa-star"></i></button>
                <div onclick="comprarItemMercado('${item.id}', '${item.nome}', ${precoDesc})" class="w-full flex flex-col items-center mt-3">
                    <div class="w-16 h-16 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-3xl mb-4 group-hover:scale-110 transition"><i class="fa-solid ${item.icone}"></i></div>
                    <h4 class="font-bold text-white text-lg mb-1">${item.nome}</h4>
                    <p class="text-xs text-slate-400 mb-1">${item.cat}</p>
                    <p class="text-xs text-emerald-300 mb-4" title="Quanto estudo vale este item">⏱ ≈ ${tempoDeEstudo(precoDesc)} de estudo</p>
                    ${recDesconto > 0 ? `<div class="text-[10px] text-slate-500 line-through mb-1">De ${custoBase}</div>` : ''}
                    <button class="w-full ${recDesconto > 0 ? 'bg-blue-600/20 text-blue-400 border-blue-500/30 hover:bg-blue-600' : 'bg-slate-900 text-purple-400 border-purple-500/30 hover:bg-purple-600'} border font-black py-2 rounded-xl group-hover:text-white transition shadow-sm">
                        Gastar ${precoDesc}
                    </button>
                </div>
            </div>`;
        }).join('');
    }
}

// Instala o indicador e o gráfico do Recovery (chamado pelo initApp)
function inicializarRecoveryUI() {
    if (db && db.recovery) {
        // 1. Instalação Dinâmica do Indicador no HTML da Loja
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

        // 2. Instalação do Gráfico na Aba Economia
        let abaEconomia = document.getElementById('aba-economia');
        if (abaEconomia && !document.getElementById('chartRecovery')) {
            let chartDiv = document.createElement('div');
            chartDiv.className = 'bg-slate-800/30 border border-slate-700 rounded-3xl p-6 shadow-sm mt-6 fade-in-up';
            chartDiv.innerHTML = `
                <h3 class="text-white font-bold text-sm uppercase mb-4"><i class="fa-solid fa-heart-pulse text-blue-500 mr-2"></i> Analytics: Índice de Recuperação Semanal (IR)</h3>
                <div class="w-full relative min-h-[250px]"><canvas id="chartRecovery"></canvas></div>`;
            abaEconomia.appendChild(chartDiv);
        }

        // 3. Atualiza indicador da Loja
        let indRec = document.getElementById('indicador-recovery-dinamico');
            if (indRec && db.recovery.isAtivo) {
                indRec.classList.remove('hidden');
                indRec.classList.add('cursor-pointer');
                indRec.title = "Clique para rever o Recovery Report";
                indRec.onclick = () => abrirRecoveryReportModal();
                if (document.getElementById('ind-rec-ir')) document.getElementById('ind-rec-ir').innerText = `${Number(db.recovery.ir ?? 0)}/100`;
                if (document.getElementById('ind-rec-desc')) document.getElementById('ind-rec-desc').innerText = `${Number(db.recovery.desconto ?? 0)}%`;
            } else if (indRec) {
                indRec.classList.add('hidden');
            }

            if (db.recovery.isAtivo) {
                if (!localStorage.getItem(window.getChaveVistoRecovery())) {
                    abrirRecoveryReportModal();
                }
            }

        // 5. Renderiza Gráfico Analytics
        renderGraficoRecovery();

        // 6. Atualiza a loja
        renderEconomiaUI();
    }
}
