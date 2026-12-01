/*
 * Navegação: troca de abas e tema.
 * (parte do antigo app.js, reorganizado por assunto)
 */

function mudarAbaBase(id) {
  document.querySelectorAll('.aba-conteudo').forEach(a => a.classList.add('hidden')); $(id).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(b => { b.classList.remove('bg-yellow-500','text-slate-950','shadow-md'); b.classList.add('text-slate-600','dark:text-slate-400'); });
  let b = $('btn-'+id); if(b) { b.classList.add('bg-yellow-500','text-slate-950','shadow-md'); b.classList.remove('text-slate-600','dark:text-slate-400'); }
  const titulos = { 'aba-dashboard':'Visão Geral', 'aba-economia':'Banco Central (IA)', 'aba-cronograma':'Planejamento', 'aba-roteiro':'Banco Roteiro', 'aba-cronometro':'Treinamento (Foco)', 'aba-simulados':'Simulados', 'aba-erros':'Mapear Erros', 'aba-perfil': 'Meu Perfil RPG', 'aba-mercado': 'Mercado Inteligente' };
  $('titulo-pagina').innerText = titulos[id] || 'OS Petrobras';
  if(id === 'aba-cronometro') renderGrafTempo();
  if(id === 'aba-economia') renderGraficosEconomia();

  // NOVA LÓGICA DO HEADER DINÂMICO
  let hEsq = document.getElementById('header-esquerda');
  let hDir = document.getElementById('header-direita');
  if(hEsq && hDir) {
      if (id === 'aba-dashboard') {
          hEsq.classList.remove('hidden');
          hDir.classList.remove('hidden');
      } else {
          hEsq.classList.add('hidden');
          hDir.classList.add('hidden');
      }
  }
}

// v2.8: tema claro = o tema escuro com as cores invertidas na tela (estilo.css, .tema-claro).
// Antes tirava a classe "dark", mas a maior parte da tela só tem cores escuras e ficava meio a meio.
function toggleTheme() {
  const claro = document.documentElement.classList.toggle('tema-claro');
  localStorage.setItem('tema', claro ? 'claro' : 'escuro');
  if ($('theme-icon')) $('theme-icon').className = claro ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
}
document.addEventListener('DOMContentLoaded', () => { if ($('theme-icon') && document.documentElement.classList.contains('tema-claro')) $('theme-icon').className = 'fa-solid fa-sun'; });

// Aplica o fade-in na aba inicial assim que o sistema carrega
setTimeout(() => {
    let abaInicial = document.querySelector('.aba-conteudo:not(.hidden)');
    if(abaInicial) abaInicial.classList.add('fade-in-up');
}, 1000);

// ---------------------------------------------------------------------------
// mudarAba: troca a aba visível, com animação e avisando os módulos novos.
// ---------------------------------------------------------------------------
function mudarAba(id) {
    mudarAbaBase(id);
    animarTrocaDeAba(id);
    if (window.Modulos && typeof Modulos.aoMudarAba === 'function') Modulos.aoMudarAba(id);
    if (id === 'aba-cronograma' && typeof renderSugestaoCronograma === 'function') renderSugestaoCronograma();
}

function animarTrocaDeAba(id) {
    // Aplica a animação de entrada suave no conteúdo da aba recém-aberta
    let abaAtiva = document.getElementById(id);
    if (abaAtiva) {
        abaAtiva.classList.remove('fade-in-up'); // Reseta a animação
        void abaAtiva.offsetWidth; // Trigger de reflow do navegador (macete ninja)
        abaAtiva.classList.add('fade-in-up'); // Inicia a animação
    }
}
