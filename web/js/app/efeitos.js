/*
 * Efeitos visuais: animações CSS extras, números rolando, pulsos.
 * (parte do antigo app.js, reorganizado por assunto)
 */

/* FIM FASE 3 */

/* =====================================================================
   INÍCIO FASE 4: DASHBOARD VIVO (ANIMAÇÕES, ROLLERS E EFEITOS VISUAIS)
   ===================================================================== */

// 1. Injeta CSS dinâmico para animações extras sem precisar alterar o <head>
const stylePhase4 = document.createElement('style');

stylePhase4.innerHTML = `
    .fade-in-up {
        animation: fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }
    @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(15px); }
        to { opacity: 1; transform: translateY(0); }
    }
    .text-glow-green { text-shadow: 0 0 15px rgba(74, 222, 128, 0.8); }
    .text-glow-yellow { text-shadow: 0 0 15px rgba(250, 204, 21, 0.8); }
`;

document.head.appendChild(stylePhase4);

// 2. Função Utilitária: "Rolling Numbers" (Efeito conta-giros)
function animarNumero(idObjeto, valorFinal, duracaoMs = 1000) {
    try {
        let obj = document.getElementById(idObjeto);
        if (!obj) return;
        // Remove qualquer texto que não seja número (ex: '+', '%', ' XP')
        let textoAtual = obj.innerText.replace(/[^0-9-]/g, '');
        let start = parseInt(textoAtual) || 0;
        let end = parseInt(valorFinal) || 0;
        if (start === end) return;

        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duracaoMs, 1);
            // Calcula a interpolação suave (Ease-out)
            const easeOutProgress = 1 - Math.pow(1 - progress, 3);
            let currentVal = Math.floor(easeOutProgress * (end - start) + start);

            // Preserva a formatação se o original tiver '%' ou outros sufixos via HTML interno
            obj.innerText = currentVal;

            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.innerText = end; // Garante o valor final exato
            }
        };
        window.requestAnimationFrame(step);
    } catch(e) { console.warn("Erro no Rolling Numbers", e.message); }
}

// 3. Função Utilitária: Efeito Pulse (Destaque visual)
function pulsarElemento(idObjeto, classeCor = 'text-glow-green') {
    let el = document.getElementById(idObjeto);
    if(!el) return;
    el.classList.add('scale-125', classeCor, 'transition-transform', 'duration-300');
    setTimeout(() => {
        el.classList.remove('scale-125', classeCor);
    }, 400);
}
