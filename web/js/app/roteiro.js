/*
 * Roteiro e Cronograma: tabela/árvore de aulas, PDFs, raio-X da aula e revisões espaçadas.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function renderCrono() {
  if(!$('grid-cronograma')) return; if(!db.cronograma || !db.cronograma.length) { $('grid-cronograma').innerHTML='<div class="col-span-full bg-white dark:bg-slate-800 p-8 rounded-3xl text-center font-bold text-slate-500">Nenhum cronograma cadastrado.</div>'; return; }
  let oH='<option value="">-- Escolha --</option>'+(db.materias || []).map(m=>`<option value="${m}">${m}</option>`).join('');
  $('grid-cronograma').innerHTML = db.cronograma.map((c,i) => {
     const gB = (bN, mV, m) => {
       let dt = ''; if(m) { let pt=m.totalPag>0?Math.round((m.pagAtual/m.totalPag)*100):0, lk=(m.linkMaterial||(window.Pdfs&&Pdfs.temPdf(m.linha)))?`<a onclick="Pdfs.abrirAula(${m.linha})" class="cursor-pointer text-blue-500 hover:underline flex items-center mr-3"><i class="fa-solid fa-arrow-up-right-from-square mr-1"></i> Abrir</a>`:''; dt=`<div class="mt-3 flex flex-col h-full justify-between"><div><div class="font-bold text-xs text-slate-800 dark:text-slate-200 line-clamp-2"><i class="fa-solid fa-bullseye mr-1 text-slate-400"></i> ${m.aula}</div></div><div class="mt-3"><div class="flex justify-between text-[10px] text-slate-500 font-semibold items-center"><span>Pág: <span class="text-slate-900 dark:text-white">${m.pagAtual} / ${m.totalPag||'?'}</span></span><div class="flex items-center">${lk}<button onclick="abrirPdf(${m.linha})" class="text-yellow-600 dark:text-yellow-500 hover:underline flex items-center"><i class="fa-solid fa-book-open mr-1"></i> PDF</button><button onclick="irParaBoss(${m.linha})" title="Estudar esta aula no Boss Fight" class="ml-3 text-red-500 hover:underline flex items-center"><i class="fa-solid fa-khanda mr-1"></i> Boss</button></div></div>${m.totalPag>0?`<div class="w-full bg-slate-300 dark:bg-slate-700 h-1 mt-1.5 rounded overflow-hidden"><div class="bg-blue-500 h-1 rounded" style="width:${pt}%"></div></div>`:''}</div></div>`; } else { dt=mV?`<div class="text-xs text-slate-500 bg-white dark:bg-slate-900/50 p-2 mt-3 rounded border border-slate-200 dark:border-slate-700/50 flex items-center h-full"><i class="fa-solid fa-check-circle text-green-500 mr-2 text-lg"></i> Concluída!</div>`:''; }
       return `<div class="flex-1 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 border-t-4 ${bN==='Bloco 1'?'border-t-yellow-500':'border-t-blue-500'} flex flex-col shadow-sm"><div class="text-[10px] font-black ${bN==='Bloco 1'?'text-yellow-600 dark:text-yellow-500':'text-blue-600 dark:text-blue-400'} uppercase tracking-widest mb-2">${bN}</div><select onchange="updCroMat(${i},${bN==='Bloco 1'?1:2},this.value)" class="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-bold rounded-lg p-2 focus:border-slate-500 outline-none"><option value="${mV}" selected hidden>${mV||'Selecione'}</option>${oH}</select>${dt}</div>`;
     };
     let m1=db.roteiro.find(r=>r.materia===c.bloco1&&r.status!=="CONCLUÍDO"), m2=db.roteiro.find(r=>r.materia===c.bloco2&&r.status!=="CONCLUÍDO");
     return `<div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 flex flex-col gap-4 shadow-sm"><div class="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700 pb-3"><div class="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-500"><i class="fa-solid fa-calendar-day"></i></div><h3 class="font-black text-slate-900 dark:text-white text-lg uppercase tracking-wide">${c.dia}</h3></div><div class="flex flex-col gap-4 h-full">${gB('Bloco 1',c.bloco1,m1)} ${gB('Bloco 2',c.bloco2,m2)}</div></div>`;
  }).join('');
}

// Troca a matéria de um bloco do cronograma. i = posição do dia na lista; bloco = 1 ou 2.
// (Correção v1.5: a tela mandava (i, bloco, matéria) e a função esperava outra ordem:
//  nada era gravado e a tela de erro abria.)
function updCroMat(i, bloco, novaMateria) {
    let c = db.cronograma && db.cronograma[i];
    if (!c) return;
    let campo = bloco === 1 ? 'bloco1' : 'bloco2';
    let antes = c[campo];
    c[campo] = novaMateria;
    renderCrono();
    google.script.run
        .withSuccessHandler(() => {
            mostrarToast("Cronograma atualizado!");
            if (typeof renderSugestaoCronograma === 'function') renderSugestaoCronograma();
        })
        .withFailureHandler(err => {
            c[campo] = antes;
            renderCrono();
            avisarFalhaGravacao("a matéria do cronograma", err);
        })
        .atualizarCronogramaMateria(c.linha, bloco === 1 ? 2 : 4, novaMateria);  // 2 e 4: colunas da antiga planilha
}

function toggleViewRoteiro(t) { $('view-tabela').classList.add('hidden'); $('view-arvore').classList.add('hidden'); $('btn-view-tabela').className=$('btn-view-arvore').className="px-4 py-1.5 text-xs font-bold rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-white transition"; if(t==='tabela'){$('view-tabela').classList.remove('hidden');$('btn-view-tabela').classList.add('bg-white','dark:bg-slate-800','text-slate-900','dark:text-white','shadow-sm');}else{$('view-arvore').classList.remove('hidden');$('btn-view-arvore').classList.add('bg-white','dark:bg-slate-800','text-slate-900','dark:text-white','shadow-sm'); renderArvore();} }

function renderRotViews() { renderTabelaRot(); if(!$('view-arvore').classList.contains('hidden')) renderArvore(); }

// v2.21: 0% com questões aparece como 0% (antes "-", igual a aula sem questões); ⚠ quando só há erros registrados
function soErros(r) { return r.questoes > 0 && !(r.acertos > 0); }
function textoPct(r) { return r.questoes > 0 ? calcPct(r.acertos, r.questoes) + '%' + (soErros(r) ? ' ⚠' : '') : '-'; }

function renderTabelaRot() {
    if (!db.roteiro) return;
    let f = $('filtro-materia-roteiro').value;
    let it = f === "TODAS" ? db.roteiro : db.roteiro.filter(r => r.materia === f);
    let hj = new Date().setHours(0,0,0,0);

    $('tabela-roteiro-body').innerHTML = it.map(r => {
        let ic = r.status === "CONCLUÍDO";
        let fs = "", ac = "";

        let atrasoRev = window.aulasComRevisao ? window.aulasComRevisao.get(r.linha) : undefined;
        if (ic && atrasoRev !== undefined) {   // aula concluída cujo tópico tem revisão vencida (v1.6)
            let atrasada = atrasoRev >= 7;
            fs = `<span class="${atrasada ? 'bg-red-600' : 'bg-orange-500'} text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase ml-2">${atrasada ? 'Revisão atrasada' : 'Revisar hoje'}</span>`;
            ac = atrasada ? "bg-red-50 dark:bg-red-900/20" : "bg-orange-50 dark:bg-orange-900/10";
        }

        let p = calcPct(r.acertos, r.questoes);
        let cp = corPct(p);
        let ptPDF = r.totalPag > 0 ? Math.round((r.pagAtual / r.totalPag) * 100) : 0;
        let iv = r.incidencia || "AUTO";

        let ent = (r.entendimento !== undefined && r.entendimento !== null && r.entendimento !== "") ? r.entendimento : "AUTO";
        let notaAuto = !(r.questoes > 0) ? "—" : p >= 90 ? 5 : (p >= 75 ? 4 : (p >= 60 ? 3 : (p >= 40 ? 2 : 1)));   // v2.21: sem questões não é "1 - Fraco"

        // ⚡ NOVA LÓGICA: Busca os erros pendentes cruzados para ESTA aula
        let errosAula = (db.erros || []).filter(e => {
            let eMat = (e[2] || "").toLowerCase();
            let eTop = (e[3] || "").toLowerCase();
            let rMat = (r.materia || "").toLowerCase();
            let rTop = (r.aula || "").toLowerCase();
            return e[7] !== "REVISADO" && eMat.includes(rMat) && (eTop === rTop || eTop.includes(rTop) || rTop.includes(eTop));
        });

        // Cria a Etiqueta (Badge) se houver erros
        let qtdErros = errosAula.length;
        let safeMat = String(r.materia || "").replace(new RegExp("'", 'g'), '&#39;');
        let safeAula = String(r.aula || "").replace(new RegExp("'", 'g'), '&#39;');
        let badgeErros = qtdErros > 0 ? `<span onclick="abrirRaioXAula('${safeMat}', '${safeAula}')" class="bg-red-500/10 text-red-500 border border-red-500/30 text-[9px] font-black px-2 py-0.5 rounded-full uppercase ml-2 animate-pulse cursor-pointer hover:bg-red-500 hover:text-white transition shadow-sm" title="Você possui ${qtdErros} gargalos ativos aqui. Clique para inspecionar."><i class="fa-solid fa-bug mr-1"></i>${qtdErros} Gargalos</span>` : '';

        let infP = `<div class="flex flex-col items-center justify-center gap-1">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>${r.pagAtual}/${r.totalPag||'?'} pág.</span>
                <button onclick="abrirPdf(${r.linha})" class="text-blue-500 hover:text-blue-600 p-1"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="irParaBoss(${r.linha})" title="Estudar esta aula no Boss Fight" class="text-red-500 hover:text-red-400 p-1"><i class="fa-solid fa-khanda"></i></button>
            </div>
            <div class="w-28 bg-slate-200 dark:bg-slate-950 h-2 rounded-full overflow-hidden shadow-inner">
                <div class="bg-blue-500 h-2 rounded-full" style="width:${ptPDF}%"></div>
            </div>
        </div>`;

        let selI = `<select onchange="salvarInc(${r.linha},this.value)" class="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-[10px] font-black rounded-lg p-1.5 outline-none focus:border-yellow-500 text-center">
            <option value="AUTO" ${iv==="AUTO"?"selected":""}>🤖 AUTO</option>
            <option value="1" ${iv==="1"?"selected":""}>⚡ 1</option>
            <option value="2" ${iv==="2"?"selected":""}>⚡ 2</option>
            <option value="3" ${iv==="3"?"selected":""}>⚡ 3</option>
            <option value="4" ${iv==="4"?"selected":""}>⚡ 4</option>
            <option value="5" ${iv==="5"?"selected":""}>⚡ 5</option>
        </select>`;

        let selEnt = `<select onchange="atualizarEntendimento(${r.linha},this.value)" class="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-[10px] font-black rounded-lg p-1.5 outline-none text-center">
            <option value="AUTO" ${String(ent).toUpperCase()==="AUTO"?"selected":""}>🤖 AUTO (${notaAuto})</option>
            <option value="1" ${String(ent)==="1"?"selected":""}>1 - Fraco</option>
            <option value="2" ${String(ent)==="2"?"selected":""}>2 - Básico</option>
            <option value="3" ${String(ent)==="3"?"selected":""}>3 - Regular</option>
            <option value="4" ${String(ent)==="4"?"selected":""}>4 - Bom</option>
            <option value="5" ${String(ent)==="5"?"selected":""}>5 - Domínio</option>
        </select>`;

        // Injeta o Badge logo após o nome da Aula
        // v2.79: abre o PDF do computador na página onde parou; sem ele, o Drive (reserva)
        let pdfLocal = window.Pdfs && Pdfs.temPdf(r.linha);
        let ax = (pdfLocal || r.linkMaterial)
            ? `<a onclick="Pdfs.abrirAula(${r.linha})" title="${pdfLocal ? 'Abrir o PDF do computador na página ' + (r.pagAtual || 1) : 'Abrir no Drive'}" class="cursor-pointer text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">${r.aula} <i class="fa-solid ${pdfLocal ? 'fa-file-pdf' : 'fa-arrow-up-right-from-square'} text-[10px]"></i></a>`
            : r.aula;
        ax += badgeErros + fs;
        // Ponte com o QConcursos (v1.7): abre o filtro colado (azul cheio) ou a busca do assunto; ✎ cola o link
        ax += ` <button onclick="event.stopPropagation(); abrirQCAula(${r.linha})" title="${r.linkQC ? 'Abrir o seu filtro/caderno no QConcursos' : 'Buscar o assunto no QConcursos'}" class="ml-2 text-[9px] font-black px-1.5 py-0.5 rounded ${r.linkQC ? 'bg-sky-600 text-white' : 'border border-sky-600/60 text-sky-400'} align-middle">QC</button><button onclick="event.stopPropagation(); editarLinkQCAula(${r.linha})" title="Colar o link do filtro/caderno do QConcursos" class="ml-1 text-[10px] text-slate-500 hover:text-sky-400 align-middle"><i class="fa-solid fa-pen"></i></button>`;   // fs = selo "Revisar hoje" / "Revisão atrasada" (v1.6: antes só mudava a cor)

        return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/80 transition ${ac} ${ic&&!fs?'opacity-50':''}">
            <td class="p-4 text-center">
                <button onclick="togStRot(${r.linha})" class="w-7 h-7 rounded border-2 flex items-center justify-center transition-all ${ic&&!fs?'border-yellow-500 bg-yellow-500 text-slate-900':fs?'border-red-600 bg-red-600 text-white':'border-slate-300 dark:border-slate-600 bg-transparent text-transparent hover:border-yellow-500'}">
                    <i class="fa-solid fa-check text-xs"></i>
                </button>
            </td>
            <td class="p-4 font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wide">${r.materia}</td>
            <td class="p-4">
                <div class="font-bold text-sm ${ic&&!fs?'line-through text-slate-400':'text-slate-900 dark:text-white'}">${ax}</div>
                <div class="text-[10px] text-slate-500 uppercase mt-1">${r.metodo}</div>
                ${r.obsLeitura ? `<div class="text-[10px] text-slate-500 dark:text-slate-400 italic mt-1 truncate max-w-xs"><i class="fa-solid fa-thumbtack mr-1 text-yellow-500"></i>${r.obsLeitura}</div>` : ''}
            </td>
            <td class="p-4 text-center">${selI}</td>
            <td class="p-4 text-center align-middle">${infP}</td>
            <td class="p-4 text-center">
                <input type="number" min="0" value="${r.questoes}" oninput="svRow(${r.linha},this,'q')" class="w-16 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-center rounded p-1.5 text-sm font-bold outline-none focus:border-yellow-500">
            </td>
            <td class="p-4 text-center">
                <input type="number" min="0" value="${r.acertos}" oninput="svRow(${r.linha},this,'a')" class="w-16 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-center rounded p-1.5 text-sm font-bold outline-none focus:border-yellow-500">
            </td>
            <td class="p-4 text-center font-black ${r.questoes>0?cp:'text-slate-400'} text-xl cursor-pointer hover:scale-110 hover:text-blue-500 transition-all active:scale-95" onclick="abrirRaioXAula('${safeMat}', '${safeAula}')" title="${soErros(r) ? 'Só erros registrados? No Boss Fight, o ✓ (ou a seta →) conta acerto. Corrija os acertos aqui se for o caso.' : 'Gerar Raio-X de Erros'}" id="pct-${r.linha}">${textoPct(r)}</td>
            <td class="p-4 text-center">${selEnt}</td>
        </tr>`;
    }).join('');
}

function renderArvore() {
    if (!db.roteiro) return;
    let container = $('arvore-conteudo');
    if (!container) return;

    let filtro = $('filtro-materia-roteiro') ? $('filtro-materia-roteiro').value : "TODAS";
    let itens = filtro === "TODAS" ? db.roteiro : db.roteiro.filter(r => r.materia === filtro);

    let agrupado = {};
    itens.forEach(r => {
        if (!agrupado[r.materia]) agrupado[r.materia] = [];
        agrupado[r.materia].push(r);
    });

    let html = '<div class="skill-tree-container">';

    Object.entries(agrupado).forEach(([materia, aulas]) => {
        let concluidasCount = aulas.filter(a => a.status === "CONCLUÍDO").length;
        let progressoPct = Math.round((concluidasCount / aulas.length) * 100);

        html += `
        <div class="skill-materia-card">
            <!-- Cabeçalho do Hub da Matéria -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-black text-lg">
                        <i class="fa-solid fa-network-wired"></i>
                    </div>
                    <div>
                        <h4 class="text-slate-100 font-black text-sm uppercase tracking-wider">${materia}</h4>
                        <p class="text-slate-400 text-xs">${concluidasCount} de ${aulas.length} nós dominados (${progressoPct}%)</p>
                    </div>
                </div>

                <div class="w-32 bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                    <div class="bg-gradient-to-r from-blue-500 to-emerald-400 h-full transition-all duration-500" style="width: ${progressoPct}%"></div>
                </div>
            </div>

            <!-- Rede de Nós / Skill Tree Grid -->
            <div class="skill-nodes-grid">`;

        aulas.forEach((a, i) => {
            let isConcluido = a.status === "CONCLUÍDO";
            let isBloqueado = i > 0 && aulaPendente(a.status) && aulaPendente(aulas[i - 1].status);
            let nodeStatusClass = isConcluido ? 'concluido' : (isBloqueado ? 'bloqueado' : 'liberado');

            // Busca o link do PDF procurando por propriedades comuns ou links no objeto
            let linkFinal = a.linkMaterial || a.pdf || a.link || a.url || a.drive || a.linkPdf || a.pdfUrl || a.material || "";

            // Se o objeto for uma Array ou tiver propriedades dinâmicas, varre procurando por http/https
            if (!linkFinal && typeof a === 'object') {
                Object.values(a).forEach(val => {
                    if (typeof val === 'string' && (val.startsWith('http://') || val.startsWith('https://'))) {
                        linkFinal = val;
                    }
                });
            }

            let temLink = Boolean(linkFinal && linkFinal.length > 8);
            let acaoClique = temLink ? `onclick="window.open('${linkFinal}', '_blank')"` : '';
            let cursorEstilo = temLink ? 'cursor-pointer hover:border-blue-400 active:scale-95' : '';

            html += `
                <div class="skill-node ${nodeStatusClass} ${cursorEstilo}" ${acaoClique} title="${temLink ? 'Clique para abrir o PDF da aula' : 'PDF indisponível'}">
                    <div class="flex items-start justify-between gap-2 mb-2">
                        <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            isConcluido 
                                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/50' 
                                : (isBloqueado ? 'bg-slate-800 text-slate-500' : 'bg-blue-950/80 text-blue-300 border border-blue-800/50')
                        }">
                            ${isConcluido ? 'Nó Concluído' : (isBloqueado ? 'Bloqueado' : 'Próximo Alvo')}
                        </span>
                        <div class="flex items-center gap-1.5">
                            ${temLink ? '<i class="fa-solid fa-file-pdf text-red-400 text-xs animate-pulse" title="Abrir PDF"></i>' : ''}
                            <i class="fa-solid ${isConcluido ? 'fa-circle-check text-emerald-400' : (isBloqueado ? 'fa-lock text-slate-600' : 'fa-bolt text-amber-400')} text-xs"></i>
                        </div>
                    </div>

                    <p class="text-xs font-semibold ${isConcluido ? 'text-emerald-200 line-through' : 'text-slate-200'} line-clamp-2 mb-2">
                        ${a.aula}
                    </p>

                    <div class="text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-800/80 pt-2">
                        <span>Etapa ${i + 1}</span>
                        <span class="font-mono ${temLink ? 'text-blue-400 font-bold flex items-center gap-1' : 'text-slate-400'}">
                            ${temLink ? '<i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i> PDF' : a.status}
                        </span>
                    </div>
                </div>`;
        });

        html += `
            </div>
        </div>`;
    });

    html += '</div>';
    container.innerHTML = html;
}

function salvarNovoRoteiro() {
  let m=$('add-rot-materia').value, a=$('add-rot-aula').value, md=$('add-rot-metodo').value, l=$('add-rot-link')?.value||"";
  if(!m||!a) return alert('Matéria e Aula são obrigatórios!');
  mostrarToast('Salvando aula...'); $('modal-add-roteiro').classList.add('hidden');
  google.script.run.withSuccessHandler(res => { mostrarToast(res.mensagem || 'Salvo!'); db.roteiro.push({linha:res.linha, materia:res.materia || m, aula:a, metodo:md, status:'PENDENTE', questoes:0, acertos:0, pagAtual:0, totalPag:0, obsLeitura:'', dataConclusao:'', incidencia:'AUTO', linkMaterial:l, entendimento:1}); renderRotViews(); }).adicionarNovaAulaRoteiro(m,a,md,l);
}

function salvarInc(l,v) { let r=db.roteiro.find(x=>x.linha===l); if(r)r.incidencia=v; mostrarToast("Salvando..."); google.script.run.withSuccessHandler(()=>{mostrarToast("Ok!");gerarPriorizacao();}).salvarIncidenciaAuto(l,v); }

function togStRotBase(linha) {
    if (!db.roteiro) return;

    // 1. Localiza a aula no vetor do Roteiro pelo ID da linha
    let item = db.roteiro.find(r => r.linha == linha);
    if (!item) return alert("Erro ao identificar a aula no Roteiro.");

    let novoStatus = item.status === "CONCLUÍDO" ? "PENDENTE" : "CONCLUÍDO";
    item.status = novoStatus;
    item.dataConclusao = novoStatus === "CONCLUÍDO" ? getDtBr() : "";

    // 2. Atualiza a tela imediatamente (Feedback visual rápido)
    renderRotViews();
    if (typeof gerarPriorizacao === 'function') gerarPriorizacao();

    if (novoStatus === "CONCLUÍDO") {
        addXP(150, "Aula Concluída no Roteiro");
        tocar('audio-levelup');
        mostrarToast("✅ Aula concluída! O tópico ligado entra nas revisões (1ª amanhã).");
        sugerirQuestoesPosAula(linha);
    } else {
        mostrarToast("⏳ Aula retornada para PENDENTE.");
    }

    // 3. Grava. As revisões são as dos tópicos (v1.6): o programa liga a aula concluída ao tópico.
    google.script.run
        .withSuccessHandler(() => { if (typeof renderizarFilaRevisoes === 'function') renderizarFilaRevisoes(); })
        .withFailureHandler(err => avisarFalhaGravacao("o status da aula", err))
        .salvarStatusRoteiroBack(linha, novoStatus, item.dataConclusao);
}

function svRow(l,i,t) { let r=db.roteiro.find(x=>x.linha===l), v=Number(i.value)||0; if(t==='q')r.questoes=v;else{if(v>r.questoes){v=r.questoes;i.value=v;}r.acertos=v;} let p=calcPct(r.acertos,r.questoes); if($(`pct-${l}`)){$(`pct-${l}`).innerText=textoPct(r);$(`pct-${l}`).className=`p-4 text-center font-black ${r.questoes>0?corPct(p):'text-slate-400'} text-xl`;} clearTimeout(saveTimeout); saveTimeout=setTimeout(()=>{google.script.run.withSuccessHandler(()=>mostrarToast("Salvo!")).salvarRoteiroAuto(r.linha,r.status,r.questoes,r.acertos,r.dataConclusao);atualizarStatsDash();gerarPriorizacao();},1500); }

function abrirPdf(l) { let r=db.roteiro.find(x=>x.linha===l); if(!r)return; $('modal-pdf-linha').value=r.linha; $('modal-pdf-aula').innerText=`${r.materia} • ${r.aula}`; $('modal-pdf-pag').value=r.pagAtual||''; $('modal-pdf-total').value=r.totalPag||''; $('modal-pdf-obs').value=r.obsLeitura||''; $('modal-pdf').classList.remove('hidden'); if (window.Pdfs) Pdfs.preencherModal(r.linha); }

function salvarModalPDF() { let l=Number($('modal-pdf-linha').value), p=Number($('modal-pdf-pag').value)||0, t=Number($('modal-pdf-total').value)||0, o=$('modal-pdf-obs').value, r=db.roteiro.find(x=>x.linha===l); r.pagAtual=p; r.totalPag=t; r.obsLeitura=o; $('modal-pdf').classList.add('hidden'); renderRotViews(); renderCrono(); google.script.run.withSuccessHandler(mostrarToast).salvarProgressoPDF(l,p,t,o); }

window.classificarErroUI = function(id, causa) {
    if (!causa) return;
    programa.classificarErro(id, causa).then(() => {
        let e = (db.erros || []).find(x => x[8] === id); if (e) e[6] = causa;
        mostrarToast("Causa salva!");
        if (window._raioXAberto) abrirRaioXAula(...window._raioXAberto);
        if (typeof renderErros === "function") renderErros();
    }).catch(err => avisarFalhaGravacao("a causa não foi salva", err));
};

window.abrirRaioXAula = function(materia, aula) {
    window._raioXAberto = [materia, aula];
    // 1. Cruzamento de Dados
    let errosAula = (db.erros || []).filter(e => {
        let m = (e[2] || "").toLowerCase();
        let t = (e[3] || "").toLowerCase();
        return m.includes(materia.toLowerCase()) && t && (t === aula.toLowerCase() || t.includes(aula.toLowerCase()) || aula.toLowerCase().includes(t));
    });

    $('modal-raiox-materia').innerHTML = `<span class="text-slate-500 font-bold uppercase tracking-widest text-[10px]"><i class="fa-solid fa-microscope text-blue-500 mr-1"></i> Raio-X de Bolso</span><br><span class="text-lg font-black text-slate-800 dark:text-white">${materia}</span> <i class="fa-solid fa-angle-right text-slate-400 text-sm mx-1"></i> <span class="text-blue-600 dark:text-blue-400 font-bold text-sm">${aula}</span>`;

    if (errosAula.length === 0) {
        $('modal-raiox-conteudo').innerHTML = '<div class="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700"><i class="fa-solid fa-ghost text-4xl text-slate-400 dark:text-slate-600 mb-3"></i><p class="text-slate-600 dark:text-slate-400 font-bold text-sm">Nenhum erro mapeado para esta aula específica ainda.</p></div>';
        $('modal-raiox').classList.remove('hidden');
        return;
    }

    let pendentes = 0;
    let revisados = 0;
    let causas = {};

    errosAula.forEach(e => {
        let status = e[7] || "PENDENTE";
        if (status === "REVISADO") revisados++; else pendentes++;
        let causa = e[6] || "Sem causa";
        causas[causa] = (causas[causa] || 0) + 1;
    });

    let gargalo = Object.keys(causas).reduce((a, b) => causas[a] > causas[b] ? a : b, "Nenhuma");

    let html = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 rounded-xl flex items-center justify-between shadow-sm">
                <div>
                    <div class="text-[10px] uppercase font-bold text-slate-500 mb-1">Diagnóstico (Revisão)</div>
                    <div class="text-sm font-black text-slate-800 dark:text-white"><span class="text-red-500">${pendentes} Pendentes</span> <span class="text-slate-300 dark:text-slate-600 mx-1">|</span> <span class="text-emerald-500">${revisados} Revisados</span></div>
                </div>
                <div class="w-10 h-10 rounded-full border-4 border-slate-100 dark:border-slate-800 border-t-red-500 flex items-center justify-center text-slate-500 dark:text-slate-400 font-black text-xs">${errosAula.length}</div>
            </div>
            <div class="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-500/30 p-4 rounded-xl flex items-center gap-3 shadow-sm">
                <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-500 flex items-center justify-center text-lg shrink-0"><i class="fa-solid fa-magnifying-glass-chart"></i></div>
                <div class="truncate">
                    <div class="text-[10px] uppercase font-bold text-red-500 dark:text-red-400 mb-1">Gargalo Principal</div>
                    <div class="text-sm font-black text-red-700 dark:text-slate-200 truncate" title="${gargalo}">${gargalo}</div>
                </div>
            </div>
        </div>
        <div class="space-y-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
    `;

    errosAula.forEach((e, idx) => {
        let qId = e[4] || "N/A";
        let coment = e[5] || "Sem anotação de resolução.";
        let causa = e[6] || "Sem causa";
        let status = e[7] || "PENDENTE";
        let isRev = status === "REVISADO";
        // v2.36: sem causa = escolhe aqui mesmo (a causa é o que mostra o déficit no Raio-X)
        let seletor = !e[6] && e[8] ? `<select onchange="classificarErroUI(${e[8]}, this.value)" class="text-[10px] font-black px-2 py-1 rounded border border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"><option value="">❔ Sem causa: escolha</option>${(window.CAUSAS_ERRO || []).map(c => `<option>${c}</option>`).join('')}</select>` : '';

        let corCausa = "text-slate-500 bg-slate-100 border-slate-200 dark:text-slate-400 dark:border-slate-700 dark:bg-slate-800";
        if (causa.includes("Base") || causa.includes("Conta")) corCausa = "text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:border-red-500/30 dark:bg-red-500/10";
        else if (causa.includes("Distração") || causa.includes("Branco")) corCausa = "text-orange-600 bg-orange-50 border-orange-200 dark:text-orange-400 dark:border-orange-500/30 dark:bg-orange-500/10";
        else if (causa.includes("Intuição") || causa.includes("Chute") || causa.includes("Dúvida")) corCausa = "text-yellow-600 bg-yellow-50 border-yellow-200 dark:text-yellow-400 dark:border-yellow-500/30 dark:bg-yellow-500/10";

        html += `
            <div class="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 ${isRev ? 'opacity-60' : ''} transition hover:border-blue-500/50 shadow-sm relative group">
                <div class="flex flex-wrap gap-2 justify-between items-start mb-2">
                    <div class="flex items-center gap-2">
                        <span class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-white font-mono text-xs font-black px-2 py-1 rounded border border-slate-200 dark:border-slate-700">#${qId}</span>
                        ${seletor || `<span class="text-[9px] uppercase font-black px-2 py-1 rounded border ${corCausa}">${causa}</span>`}
                    </div>
                    <span class="text-[10px] font-bold ${isRev ? 'text-emerald-600 dark:text-emerald-500' : 'text-red-600 dark:text-red-400'}"><i class="fa-solid ${isRev ? 'fa-check-circle' : 'fa-clock'} mr-1"></i>${status}</span>
                </div>
                <p class="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed italic border-l-2 border-slate-300 dark:border-slate-700 pl-3 mt-3">${coment}</p>
            </div>
        `;
    });

    html += `</div>`;
    $('modal-raiox-conteudo').innerHTML = html;
    $('modal-raiox').classList.remove('hidden');
};

// ---------------------------------------------------------------------------
// Fila de revisão da Visão Geral (v1.6): é a MESMA das "Revisões de hoje" (tela Prioridades),
// por tópico do edital, intervalos 1-7-15-30-60-90 dias. Antes havia uma 2ª fila, por aula,
// que não conversava com a primeira.
// window.aulasComRevisao = aulas do roteiro ligadas a um tópico com revisão vencida (selo na tabela).
// ---------------------------------------------------------------------------
window.aulasComRevisao = new Map();   // id da aula -> dias de atraso
let filaRevisoesAtual = [];

window.renderizarFilaRevisoes = async function() {
    let rev;
    try { rev = await programa.revisoesDoDia(); } catch (e) { return console.warn("revisões:", e); }
    filaRevisoesAtual = rev.hoje;
    window.aulasComRevisao = new Map();
    rev.hoje.forEach(t => (t.aulas || []).forEach(id => {
        window.aulasComRevisao.set(id, Math.max(t.atraso || 0, window.aulasComRevisao.get(id) ?? -1));
    }));
    if ($('tabela-roteiro-body')) renderTabelaRot();   // selos "Revisar hoje" (a tabela pode estar escondida)

    let container = $('lista-revisoes-pendentes');
    if ($('badge-qtd-revisoes')) $('badge-qtd-revisoes').innerText = `${rev.hoje.length} Pendentes`;
    if (!container) return;

    if (rev.hoje.length === 0) {
        let prox = rev.proximas[0];
        container.innerHTML = `
            <div class="text-center p-6 bg-slate-950/40 rounded-2xl border border-slate-800">
                <i class="fa-solid fa-circle-check text-green-400 text-3xl mb-2"></i>
                <p class="text-xs font-bold text-slate-400">Sua fila de revisão está limpa!</p>
                <p class="text-[10px] text-slate-600 mt-1">${prox ? `Próxima: ${prox.assunto} (${prox.proxima_revisao.split('-').reverse().join('/')})` : "Nenhum tópico agendado."}</p>
            </div>`;
        return;
    }

    container.innerHTML = rev.hoje.map((t, i) => `
        <div class="flex items-center justify-between gap-2 p-3 bg-slate-950 border border-slate-800 rounded-xl hover:border-blue-500/50 transition">
            <button onclick="abrirRevisaoNaTelaPrioridades()" class="flex flex-col text-left min-w-0" title="Abrir em Prioridades e revisões">
                <div class="flex items-center gap-2 mb-1">
                    <span class="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-400 border border-orange-500/30">${escHtml(t.materia)}</span>
                    <span class="text-[9px] font-bold text-slate-500">Revisão ${Number(t.revisao_nivel) + 1}${t.atraso > 0 ? ` · ${t.atraso}d de atraso` : ""}</span>
                </div>
                <div class="text-xs font-bold text-white truncate max-w-[200px] md:max-w-[300px]">${escHtml(t.assunto)}</div>
            </button>
            <button onclick="concluirRevisaoDaFila(${i})" class="shrink-0 px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-400 text-xs font-bold rounded-lg transition flex items-center gap-1 shadow-sm">
                <i class="fa-solid fa-check text-[10px]"></i> Revisei
            </button>
        </div>`).join('');
};

window.abrirRevisaoNaTelaPrioridades = () => mudarAba('aba-prioridades');

// "Revisei" = "Ok" da tela Prioridades (Difícil e Fácil ficam lá)
window.concluirRevisaoDaFila = async function(i) {
    let t = filaRevisoesAtual[i];
    if (!t) return;
    try {
        let r = await programa.revisarTopico(t.id, 'ok');
        Recompensa.dar("revisao");   // v2.4
        mostrarToast(`Revisão registrada! Próxima em ${r.dias} dias ✨`);
    } catch (e) { return avisarFalhaGravacao("a revisão", e); }
    renderizarFilaRevisoes();
    if (typeof gerarPriorizacao === 'function') gerarPriorizacao();
};

const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// v2.11: aula concluída → oferece itens C/E do tópico no Treino (quantidade na Central de Ajustes; 0 = não oferece)
async function sugerirQuestoesPosAula(linha) {
    let s;
    try { s = await programa.questoesPosAula(linha); } catch (e) { return; }
    if (!s.qtd) return;
    const alvo = s.assunto || s.materia;
    if (!s.disponiveis) return mostrarToast(`Sem itens Certo/Errado de ${alvo} no banco. Cole alguns no Treino para fixar a aula.`);
    const n = Math.min(s.qtd, s.disponiveis);
    document.getElementById('pos-aula')?.remove();
    const el = document.createElement('div');
    el.id = 'pos-aula';
    el.setAttribute('role', 'dialog');
    el.className = 'fixed bottom-24 right-4 z-[90] max-w-sm p-4 rounded-2xl bg-slate-900 border border-emerald-500/50 shadow-2xl text-sm text-slate-200';
    el.innerHTML = `<div class="font-black text-white mb-1">✅ Aula concluída! Fixe agora</div>
        <div class="mb-3">${n} itens Certo/Errado de <b>${escHtml(alvo)}</b>, no formato da banca. Leva uns ${Math.ceil(n * 2.4)} min.</div>
        <div class="flex gap-2"><button data-r="sim" class="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">Fazer agora</button>
        <button data-r="nao" class="px-3 py-2 rounded-xl bg-slate-700 text-white font-bold">Depois</button></div>`;
    el.querySelector('[data-r="nao"]').onclick = () => el.remove();
    el.querySelector('[data-r="sim"]').onclick = () => {
        el.remove();
        Modulos.cache.treinoDireto = { materia: s.materia, assunto: s.assunto, modo: 'prioridade', qtd: n, formato: 'ce' };
        Modulos.abrir('treino');
    };
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 60000);
}

// togStRot: marca/desmarca aula concluída e avisa o Mundo Vivo
function togStRot(linha) {
    togStRotBase(linha);
    try { 
        let r = db.roteiro.find(x => x.linha == linha); 
        if(r && r.status === "CONCLUÍDO") {
            CentralDeGatilhos.disparar('AULA_CONCLUIDA', { aula: r.aula }); 
        } else if(r && r.status !== "CONCLUÍDO") {
            CentralDeGatilhos.disparar('AULA_PENDENTE', { aula: r.aula }); 
        }
    } catch(e){}
}
