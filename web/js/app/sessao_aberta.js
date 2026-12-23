/*
 * Sessão aberta (v1.4): guarda a sessão do Boss Fight no banco a cada 10 segundos.
 * Se o programa fechar (ou a luz acabar) antes de "Finalizar Sessão", na próxima abertura
 * ele oferece continuar, finalizar ou descartar.
 * Fica em estudo_config, chave "sessao_aberta" (salvarConfig / lerConfig).
 */
const CHAVE_SESSAO_ABERTA = "sessao_aberta";
const MINIMO_PARA_RECUPERAR_SEG = 60;

let sessaoAbertaVerificada = false;   // só depois de conferir é que começa a gravar por cima
let aberturaDoPrograma = "";          // muda cada vez que o programa é aberto (/api/ping)

// Id da sessão (v2.97): o programa ignora a 2ª gravação do mesmo id (fechou durante o salvar e a sessão voltou).
function idDaSessao() {
    if (!window.idSessao) window.idSessao = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2);
    return window.idSessao;
}

function fotografarSessaoAberta() {
    return {
        id: idDaSessao(),
        quando: Date.now(),
        abertura: aberturaDoPrograma,
        dataHora: getDtBr() + ' ' + new Date().toLocaleTimeString('pt-BR'),
        materia: $('crono-materia')?.value || "",
        aula: $('crono-aula-select')?.value || "",
        pomodoro: !!$('toggle-pomodoro')?.checked,
        pomoFoco: $('pomo-foco')?.value, pomoPausa: $('pomo-pausa')?.value,
        cronoSeg, pomoSeg, pausaSeg, pomoState, danoSessao, combo, isHard, bossMult,
        inGameAcertos, inGameErros, countPausasManuais, countOvertimeFoco, countOvertimePausa,
        estadoTatico, metaTaticaH,
        fugas: window.fugasNaSessao || 0,
        tempoPausado: window.tempoPausadoTotalSeg || 0,
        bosses: window.bossesDerrotadosSessao || 0,
        danoAnterior: window.danoAcumuladoAnterior || 0,
        ultimoBoss: window.ultimoBossMortoLvl ?? -1,
        dataRecuperada: window.dataSessaoRecuperada || null
    };
}

function gravarSessaoAberta() {
    if (!sessaoAbertaVerificada || cronoSeg <= 0) return;
    programa.salvarConfig(CHAVE_SESSAO_ABERTA, fotografarSessaoAberta())
        .catch(e => avisarFalhaGravacao("a cópia de segurança da sessão", e));
}

function esquecerSessaoAberta() {
    programa.salvarConfig(CHAVE_SESSAO_ABERTA, null).catch(e => console.warn("sessao_aberta:", e));
}

setInterval(gravarSessaoAberta, 10000);

// Chamada uma vez, no fim do initApp.
async function verificarSessaoAberta() {
    if (sessaoAbertaVerificada || verificarSessaoAberta.rodando) return;
    verificarSessaoAberta.rodando = true;
    try {
        aberturaDoPrograma = (await (await fetch("/api/ping")).json()).inicio || "";
        const s = await programa.lerConfig(CHAVE_SESSAO_ABERTA);
        // Gravada nesta mesma abertura do programa: pode ser outra janela estudando agora.
        // Se continuar mudando, é dela e esta janela não mexe; se ficar 75 s parada, a janela morreu.
        while (s && s.abertura === aberturaDoPrograma && Date.now() - s.quando < 75000) {
            await new Promise(r => setTimeout(r, 5000));
            const depois = await programa.lerConfig(CHAVE_SESSAO_ABERTA);
            if (!depois || depois.quando !== s.quando) return;
        }
        if (s && s.cronoSeg >= MINIMO_PARA_RECUPERAR_SEG && cronoSeg === 0) perguntarSessaoAberta(s);
        else sessaoAbertaVerificada = true;
    } catch (e) {
        console.warn("sessao_aberta:", e);
        sessaoAbertaVerificada = true;
    }
}

function perguntarSessaoAberta(s) {
    const botao = "width:100%;padding:14px;border-radius:14px;font-weight:900;margin-top:10px;cursor:pointer;border:0;";
    const fundo = document.createElement('div');
    fundo.id = 'janela-sessao-aberta';
    fundo.style.cssText = "position:fixed;inset:0;z-index:400;background:rgba(2,6,23,.92);display:flex;align-items:center;justify-content:center;padding:16px";
    fundo.innerHTML = `
        <div style="background:#0f172a;border:1px solid #334155;border-radius:24px;padding:28px;max-width:460px;width:100%;color:#e2e8f0">
            <h3 style="font-size:20px;font-weight:900;color:#fff;margin-bottom:8px">⏱️ Você tem uma sessão não finalizada</h3>
            <p style="font-size:14px;line-height:1.5"><b id="sa-materia"></b> · <b style="color:#60a5fa">${formatTime(Number(s.cronoSeg) || 0)}</b> de foco<br>
            Parou em <span id="sa-data"></span>. O programa fechou antes de você salvar.</p>
            <button id="sa-continuar" style="${botao}background:#2563eb;color:#fff">▶ Continuar de onde parei</button>
            <button id="sa-finalizar" style="${botao}background:#eab308;color:#020617">💾 Finalizar e salvar esse tempo</button>
            <button id="sa-descartar" style="${botao}background:#1e293b;color:#fca5a5">Descartar</button>
        </div>`;
    document.body.appendChild(fundo);
    $('sa-materia').textContent = s.materia || "Sem matéria";
    $('sa-data').textContent = s.dataHora || "";
    const fechar = () => { fundo.remove(); sessaoAbertaVerificada = true; };
    $('sa-continuar').onclick = () => { fechar(); restaurarSessaoAberta(s); gravarSessaoAberta(); };
    $('sa-finalizar').onclick = () => {
        fechar();
        restaurarSessaoAberta(s);
        if (!window.dataSessaoRecuperada && s.dataHora) window.dataSessaoRecuperada = s.dataHora; // conta no dia certo
        gravarSessaoAberta();
        abrirModalAvaliacao();
    };
    $('sa-descartar').onclick = () => {
        if (!confirm(`Descartar ${formatTime(Number(s.cronoSeg) || 0)} de estudo? Não dá para desfazer.`)) return;
        fechar();
        esquecerSessaoAberta();
    };
}

// Devolve a sessão para a tela, congelada (botão "RETOMAR FOCO").
function restaurarSessaoAberta(s) {
    mudarAba('aba-cronometro');
    if ($('crono-materia')) { $('crono-materia').value = s.materia || ""; popularAulasCrono(s.materia || ""); }
    if (s.aula && $('crono-aula-select')) { $('crono-aula-select').value = s.aula; renderBriefingBossFight(); }
    if ($('toggle-pomodoro')) { $('toggle-pomodoro').checked = !!s.pomodoro; alternarModoPomodoro(); }
    if (s.pomoFoco && $('pomo-foco')) $('pomo-foco').value = s.pomoFoco;
    if (s.pomoPausa && $('pomo-pausa')) $('pomo-pausa').value = s.pomoPausa;
    if ($('toggle-hardcore')) $('toggle-hardcore').checked = !!s.isHard;

    const n = (v, padrao = 0) => Number.isFinite(Number(v)) ? Number(v) : padrao;
    cronoSeg = n(s.cronoSeg); pomoSeg = n(s.pomoSeg); pausaSeg = n(s.pausaSeg);
    pomoState = s.pomoState === 'PAUSA' ? 'PAUSA' : 'FOCO';
    danoSessao = n(s.danoSessao); combo = n(s.combo, 1) || 1; isHard = !!s.isHard; bossMult = n(s.bossMult, 1) || 1;
    inGameAcertos = n(s.inGameAcertos); inGameErros = n(s.inGameErros);
    countPausasManuais = n(s.countPausasManuais); countOvertimeFoco = n(s.countOvertimeFoco); countOvertimePausa = n(s.countOvertimePausa);
    if (s.estadoTatico) estadoTatico = s.estadoTatico;
    if (n(s.metaTaticaH) > 0) metaTaticaH = n(s.metaTaticaH);
    window.fugasNaSessao = n(s.fugas);
    window.tempoPausadoTotalSeg = n(s.tempoPausado);
    window.bossesDerrotadosSessao = n(s.bosses);
    window.danoAcumuladoAnterior = n(s.danoAnterior);
    window.ultimoBossMortoLvl = n(s.ultimoBoss, -1);
    window.dataSessaoRecuperada = s.dataRecuperada || null;
    window.idSessao = s.id || null;   // cópia antiga (sem id): ganha um novo

    if ($('display-acertos-sessao')) $('display-acertos-sessao').innerText = inGameAcertos;
    if ($('display-erros-sessao')) $('display-erros-sessao').innerText = inGameErros;
    if ($('crono-display')) $('crono-display').innerText = formatTime(cronoSeg);
    if ($('dano-multi')) $('dano-multi').innerText = bossMult.toFixed(1);
    updPomoBtnUI();
    atualizarHPBoss();
    atualizarMetaRealTime();
    cronoOn = true;              // acionarPausaLimpa só age com o cronômetro "ligado"
    window.acionarPausaLimpa();
    mostrarToast("Sessão recuperada. Aperte espaço para retomar.");
}
