/*
 * Base: utilidades ($, datas, toasts), estado global, inicialização (window.onload), áudio.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function logError(title, details) {
    let ov = document.getElementById('debug-overlay');
    let logs = document.getElementById('debug-logs');
    if (ov && logs) {
        ov.classList.remove('hidden');
        logs.innerHTML += `\n\n[=== ${title.toUpperCase()} ===]\n${details}\n`;
    }
    console.error(title, details);
}

window.onerror = function(msg, url, line, col, error) {
    logError("Erro de Interface (JavaScript)", `Msg: ${msg}\nLinha: ${line}\nColuna: ${col}\nStack: ${error ? error.stack : 'N/A'}`);
    return false;
};

window.onunhandledrejection = function(event) {
    logError("Promise Rejection", `Reason: ${event.reason}`);
};

const $ = id => document.getElementById(id);

const getDtObj = (s) => { 
    if (!s) return new Date();
    if (s instanceof Date) return s;
    let str = String(s).split(' ')[0];
    let parts = str.includes('-') ? str.split('-') : str.split('/');
    if (parts.length === 3) {
        if (parts[0].length === 4) return new Date(parts[0], parts[1]-1, parts[2]);
        return new Date(parts[2], parts[1]-1, parts[0]);
    }
    return new Date(s);
};

const getDtBr = (d) => { 
    let x = d ? (d instanceof Date ? d : getDtObj(d)) : new Date(); 
    if (isNaN(x.getTime())) x = new Date(); 
    return `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}/${x.getFullYear()}`; 
};

const calcPct = (a, q) => q > 0 ? Math.round((a/q)*100) : 0;
// v2.21: "A Fazer" também é pendente (antes só "PENDENTE" contava; "A Fazer" virava aula concluída há 999 dias)
const aulaPendente = (s) => !String(s || "").toUpperCase().includes("CONCLU");

const corPct = (p) => p >= 80 ? 'text-green-500' : (p >= 60 ? 'text-yellow-600' : 'text-red-500');

let db = {};

let chartRadar, chartEcoFluxo, chartEcoFontes, saveTimeout, gamiTimeout, cronoInt;

let windowChartDataValues;

let radarConfig = { mode: 'ia', port: 50, mat: 50, esp: 50 };

let cronoOn = false, cronoSeg = 0, pomoState = 'FOCO', pomoSeg = 0, pausaSeg = 0, combo = 1.0, isHard = false;

let metaDiariaNotificadaHoje = false; // Trava contra disparos repetidos

let audioMuted = false;
try {   // mudo lembrado da última vez (v1.6): ícones acertados quando a página termina de carregar
    if (localStorage.getItem('somMudo') === '1') {
        audioMuted = true;
        window.addEventListener('load', () => {
            if ($('icone-audio')) $('icone-audio').className = 'fa-solid fa-volume-xmark text-red-500';
            if ($('btn-toggle-audio')) $('btn-toggle-audio').classList.add('border-red-500/50');
            if ($('icone-audio-crono')) $('icone-audio-crono').className = 'fa-solid fa-volume-xmark text-red-500 mr-1.5';
        });
    }
} catch (e) {}

let hjGlobSeg = 0, danoSessao = 0, bossLvlAnt = 1, bossMult = 1.0, bossInfo = "100%";

let countPausasManuais = 0, countOvertimePausa = 0, countOvertimeFoco = 0, inGameAcertos = 0, inGameErros = 0;

let metaH = parseFloat(localStorage.getItem('metaDiaria')) || 4, metaTaticaH = metaH, estadoTatico = null, payloadSessaoAtual = null; 

let gData = { xp: 0, level: 1, streak: 0, lastDate: "", quests: [], badges: [] };

const RANKS = [{m:5,n:"Trainee"},{m:10,n:"Estagiário"},{m:20,n:"Assistente"},{m:30,n:"Analista Jr"},{m:45,n:"Eng Pleno"},{m:60,n:"Eng Sênior"},{m:999,n:"Diretor"}];

const BDG = [{id:"b1",ic:"fa-droplet",c:"text-blue-500",n:"Primeiro Sangue",r:"rot"},{id:"b2",ic:"fa-fire",c:"text-orange-500",n:"Máquina Térmica",r:"s3"},{id:"b3",ic:"fa-fire-flame-curved",c:"text-red-500",n:"Reação em Cadeia",r:"s7"},{id:"b4",ic:"fa-crown",c:"text-yellow-400",n:"Gabarito",r:"s80"},{id:"b5",ic:"fa-skull",c:"text-slate-200",n:"Foco de Aço",r:"c2"}];

// Moedas por minuto de estudo: UMA fonte para pagamento, loja e estimativas (v2.6; antes 10/h aqui e 12/h nas estimativas)
// Central de Ajustes (v2.9): valores carregados no initApp (programa.ajustesValores). Antes de chegar, usa o padrão.
function ajuste(chave, padrao) {
    const v = window.AJUSTES && window.AJUSTES[chave];
    return v === undefined || v === null ? padrao : v;
}
async function carregarAjustes() {
    try { window.AJUSTES = await programa.ajustesValores(); } catch (e) { console.warn("ajustes:", e); return; }
    if (db && db.eco && db.eco.configuracoes) db.eco.configuracoes.eco_base_peso_minuto = window.AJUSTES.eco_base_peso_minuto;
    document.querySelectorAll('.aj-retencao').forEach((el) => (el.textContent = ajuste('eco_retencao_pct', 50) + '%'));
    document.querySelectorAll('.aj-juros').forEach((el) => (el.textContent = (ajuste('eco_rigida_on', true) === false ? 0 : ajuste('eco_juros_pct', 20)) + '%'));
}

function taxaMoedasPorMinuto() {
    const t = Number(db && db.eco && db.eco.configuracoes && db.eco.configuracoes.eco_base_peso_minuto);
    return t > 0 ? t : 1 / 6;
}

const AIEconomista = {
    calcularRecompensa: function(focoSec, numPausas, ovPausa, ovFoco, dif, acertos, erroFlag) {
        if (erroFlag) return { moedas: 0, justificativa: "Zero. Comportamento considerado como fraude." };
        if (focoSec < 300) return { moedas: 0, justificativa: "Zero. Tempo inferior a 5 min não gera capital." };

        let minutosFoco = focoSec / 60;
        // Taxa ÚNICA (v2.6): a mesma da loja e das estimativas — eco_base_peso_minuto (padrão 1/6 = 10 moedas por hora)
        let moedasBase = minutosFoco * taxaMoedasPorMinuto();

        // Modificadores e Penalidades rigorosas
        let multDif = 1 + (dif * 0.05); 
        let penPausa = numPausas * 0.2; 
        let penOvertimePausa = (ovPausa / 60) * 0.1; 

        // Cálculo Final
        let totalMoedas = (moedasBase * multDif) - penPausa - penOvertimePausa;

        if (acertos > 0) totalMoedas += (acertos / 10); // Leve bônus por acertos (+1 a cada 10)
        if (ovFoco > 0) totalMoedas += (ovFoco / 60) * taxaMoedasPorMinuto(); // Overtime rende na mesma taxa

        totalMoedas = Math.max(0, Math.floor(totalMoedas));

        return { 
            moedas: totalMoedas, 
            justificativa: `Auditoria concluída. Taxa de ${Math.round(taxaMoedasPorMinuto() * 60)} moedas por hora de foco`
        };
    }
};

window.onload = () => { 
    try {
        if($('input-meta-diaria')) $('input-meta-diaria').value = metaH;
        $('status-sync').innerHTML = "<i class='fa-solid fa-spinner fa-spin mr-2'></i>Carregando seus dados...";
        $('status-sync').classList.remove('text-slate-500');
        $('status-sync').classList.add('text-blue-500');

        google.script.run
            .withFailureHandler(e => {
                $('status-sync').innerHTML = "Falha de Conexão ❌";
                $('status-sync').className = "text-sm font-bold mt-1 text-red-500";
                logError("Falha de Rede (Back-end)", e.message);
            })
            .withSuccessHandler(res => {
                if (!res) {
                    $('status-sync').innerHTML = "Sem dados ❌";
                    logError("Resposta Vazia", "O servidor retornou um dado nulo.");
                    return;
                }
                if (res.success === false) {
                    $('status-sync').innerHTML = "Erro ao carregar os dados ❌";
                    $('status-sync').className = "text-sm font-bold mt-1 text-red-500";
                    logError("Erro no programa (Back-end)", `Passo: ${res.step}\nMensagem: ${res.error}\nStack: ${res.stack}`);
                    return;
                }
                try {
                    $('status-sync').innerHTML = "<i class='fa-solid fa-cogs fa-spin mr-2'></i>Montando App...";
                    initApp(res.data);
                } catch(e) {
                    $('status-sync').innerHTML = "Erro na Renderização ❌";
                    $('status-sync').className = "text-sm font-bold mt-1 text-red-500";
                    logError("Erro na Renderização da Tela (Front-end)", e.message + "\n\nStack:\n" + e.stack);
                }
            })
            .getAppData();
    } catch (e) {
         $('status-sync').innerHTML = "Erro Fatal Inicial ❌";
         logError("Erro Fatal OnLoad", e.message);
    }
};

// ---------------------------------------------------------------------------
// Relógio dos cronômetros (v1.4): conta pelo tempo que passou de verdade.
// Com a janela minimizada ou coberta, o navegador interno atrasa os avisos de "1 segundo";
// aqui, quando o aviso atrasa, os segundos que faltaram são repostos.
// Salto maior que LIMITE_SALTO_SEG = PC suspenso/travado: esse tempo NÃO conta como estudo.
//   aoPassar(n): passaram n segundos · aoSaltar(n): n segundos ignorados
// Devolve o id para clearInterval().
// ---------------------------------------------------------------------------
const LIMITE_SALTO_SEG = 120;

let repondoSegundos = false; // true enquanto repõe segundos atrasados (sem som e sem voz)

function iniciarRelogio(aoPassar, aoSaltar) {
    let ultimo = performance.now();
    return setInterval(() => {
        const agora = performance.now();
        const n = Math.floor((agora - ultimo) / 1000);
        if (n <= 0) return;
        if (n > LIMITE_SALTO_SEG) {
            ultimo = agora;
            if (aoSaltar) aoSaltar(n);
            return;
        }
        ultimo += n * 1000;
        aoPassar(n);
    }, 250);
}

// Chama umSegundo() n vezes; só o último toca som/voz.
function reporSegundos(n, umSegundo) {
    for (let i = 1; i <= n; i++) {
        repondoSegundos = i < n;
        try { umSegundo(i === n); } finally { repondoSegundos = false; }
    }
}

    const tocar = id => {
  if (audioMuted || repondoSegundos) return;
  let a = $(id); 
  if(a){ a.currentTime = 0; a.play().catch(() => {}); } 
};

window.toggleAudio = function() {
  audioMuted = !audioMuted;
  try { localStorage.setItem('somMudo', audioMuted ? '1' : ''); } catch (e) {}   // lembra ao reabrir (v1.6)
  if (audioMuted) { try { speechSynthesis.cancel(); } catch (e) {} }            // cala a voz na hora
  const icone = $('icone-audio');
  const btn = $('btn-toggle-audio');
  const iconeCrono = $('icone-audio-crono'); 

  if (audioMuted) {
    if (icone) icone.className = 'fa-solid fa-volume-xmark text-red-500';
    if (btn) btn.classList.add('border-red-500/50');
    if (iconeCrono) iconeCrono.className = 'fa-solid fa-volume-xmark text-red-500 mr-1.5';
    mostrarToast('Sons do App Mutados 🔇');
  } else {
    if (icone) icone.className = 'fa-solid fa-volume-high text-yellow-500';
    if (btn) btn.classList.remove('border-red-500/50');
    if (iconeCrono) iconeCrono.className = 'fa-solid fa-volume-high text-yellow-500 mr-1.5';
    mostrarToast('Sons do App Ativados 🔊');
    tocar('audio-coin'); 
  }
};

window.ocultarTempo = false;

window.toggleEsconderTimer = function() {
    window.ocultarTempo = !window.ocultarTempo;
    let btn = document.getElementById('btn-hide-timer');
    let display = document.getElementById('crono-display');

    if(btn) {
        if (window.ocultarTempo) {
            btn.innerHTML = '<i class="fa-solid fa-eye mr-1.5"></i> Mostrar Tempo';
            btn.classList.add('text-yellow-500');
            if (display) display.innerText = "--:--:--"; // Muda imediatamente ao clicar
        } else {
            btn.innerHTML = '<i class="fa-solid fa-eye-slash mr-1.5"></i> Esconder Tempo';
            btn.classList.remove('text-yellow-500');
            if (display) {
                // Devolve o tempo atual imediatamente ao desocultar
                let isPmo = document.getElementById('toggle-pomodoro') && document.getElementById('toggle-pomodoro').checked;
                display.innerText = formatTime(isPmo && pomoState === 'PAUSA' ? pausaSeg : cronoSeg);
            }
        }
    }
};

const getRank = l => RANKS.find(r => l <= r.m)?.n || "Lenda";

const mostrarToast = m => { if (document.documentElement.classList.contains('novo')) m = String(m).replace(/!+(?=\s|$)/g, '.').replace(/\.\./g, '.'); $('toast-msg').innerText=m; $('toast').classList.remove('translate-y-20','opacity-0'); setTimeout(()=>$('toast').classList.add('translate-y-20','opacity-0'),3000); };

const formatTime = sec => `${Math.floor(sec/3600).toString().padStart(2,'0')}:${Math.floor((sec%3600)/60).toString().padStart(2,'0')}:${(sec%60).toString().padStart(2,'0')}`;
