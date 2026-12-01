/*
 * Simulados: registro e tabela.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function adicionarSimuladoBase() { 
    let s=$('sim-nome').value, d=$('sim-data').value, t=$('sim-tempo').value, qp=Number($('sim-qp').value)||0, ap=Number($('sim-ap').value)||0, qm=Number($('sim-qm').value)||0, am=Number($('sim-am').value)||0, qe=Number($('sim-qe').value)||0, ae=Number($('sim-ae').value)||0; 
    if(!s||!d)return alert("Nome/Data!"); 
    let pct=calcPct(ap+am+ae,qp+qm+qe); 

    let premioSim = Number(db.eco.configuracoes.eco_premio_simulado) || 30; // mesmo padrão do programa (economia.CONFIG_BASE)
    if(pct>=80) { addXP(2000,"Simulado Épico!"); checkBdg('s80'); premioSim = Math.floor(premioSim * 1.5); }
    else addXP(1000,"Simulado"); 

    google.script.run.withSuccessHandler(m=>{
        mostrarToast(m);
        if(!db.simulados) db.simulados = [];
        db.simulados.push([s,d,qp,ap,qm,am,qe,ae,t]);
        db.eco.saldo += premioSim; renderEconomiaUI();
        renderSim();atualizarStatsDash();
        gerarMissaoHoje();
        atualizarBarraGlobalEdital();
    }).salvarSimulado(s,d,qp,ap,qm,am,qe,ae,t); 

    google.script.run.registrarTransacaoEco("SIMULADO", `Simulado: ${s}`, premioSim, false);
}

function renderSim() { if (!db.simulados) return; let v=db.simulados.filter(r=>r&&r[0]); if(!v.length){$('tabela-simulados-body').innerHTML='<tr><td colspan="16" class="p-4 text-center text-slate-500">Vazio.</td></tr>';return;} $('tabela-simulados-body').innerHTML=v.map(r=>{let [s,d,qp,ap,qm,am,qe,ae,t]=r, pp=calcPct(ap,qp), pm=calcPct(am,qm), pe=calcPct(ae,qe), tq=Number(qp||0)+Number(qm||0)+Number(qe||0), ta=Number(ap||0)+Number(am||0)+Number(ae||0), pg=calcPct(ta,tq), pt=(Number(ap||0))+(Number(am||0))+(Number(ae||0)*3); return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800 transition"><td class="font-bold text-slate-900 dark:text-white">${s}</td><td class="text-slate-500">${d}</td><td>${qp||0}</td><td>${ap||0}</td><td class="font-bold ${corPct(pp)}">${pp}%</td><td>${qm||0}</td><td>${am||0}</td><td class="font-bold ${corPct(pm)}">${pm}%</td><td>${qe||0}</td><td>${ae||0}</td><td class="font-bold ${corPct(pe)}">${pe}%</td><td class="font-bold text-slate-900 dark:text-white">${ta}</td><td class="font-bold text-slate-500">${tq}</td><td class="font-black ${corPct(pg)} text-lg">${pg}%</td><td class="font-black text-yellow-500 text-lg">${pt}/140</td><td class="text-slate-600 font-mono">${t||'-'}</td></tr>`;}).join(''); if($('lista-simulados-erros')) $('lista-simulados-erros').innerHTML=[...new Set(v.map(s=>s[0]))].map(s=>`<option value="${s}">`).join(''); }

// adicionarSimulado: registra o simulado e avisa o Mundo Vivo
function adicionarSimulado() {
    let nome = document.getElementById('sim-nome')?.value;
    let qp = Number(document.getElementById('sim-qp')?.value||0), ap = Number(document.getElementById('sim-ap')?.value||0), qm = Number(document.getElementById('sim-qm')?.value||0), am = Number(document.getElementById('sim-am')?.value||0), qe = Number(document.getElementById('sim-qe')?.value||0), ae = Number(document.getElementById('sim-ae')?.value||0);
    let pct = (qp+qm+qe) > 0 ? Math.round(((ap+am+ae)/(qp+qm+qe))*100) : 0;
    adicionarSimuladoBase();
    if (nome) CentralDeGatilhos.disparar('SIMULADO_EPICO', { nome: nome, pct: pct });
}
