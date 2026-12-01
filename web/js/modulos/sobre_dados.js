/*
 * SOBRE O CONCURSO (v2.26): dados pesquisados em 29/11/2026.
 * "conf" = de onde veio: "oficial" (edital, ACT, Petrobras, Cebraspe/Cesgranrio), "imprensa" (jornais e
 * sites de concurso, com divergências), "estimativa" (conta do programa), "rumor" (blog sem fonte, fórum,
 * opinião: aparece com aviso e pode ser escondido). Para atualizar, edite só este arquivo.
 */
window.SOBRE = {
  atualizado: "30/11/2026 (v2.32)",
  atualizado_iso: "2026-11-30",   // usado pelo aviso de dados antigos

  // ---------------------------------------------------------------- situação agora
  situacao: [
    { t: "Não há edital novo da Petrobras para nível técnico", d: "Em 17/11/2026 a Petrobras disse que não há edital nem data de prova. O único processo válido é o PSP RH 2023.2 (Cebraspe).", conf: "oficial", fonte: "estrategia26" },
    { t: "O concurso atual vale até 17/06/2027", d: "O PSP 2023.2 foi prorrogado. Até lá a Petrobras chama gente do cadastro de reserva (em 2025 foram cerca de 1.780 técnicos). O próximo edital técnico tende a sair perto do fim dessa validade.", conf: "imprensa", fonte: "estrategia26" },
    { t: "A próxima banca deve ser a Cesgranrio", d: "Vários sites citam um contrato da Cesgranrio com a Petrobras até 2028. Isso não foi confirmado oficialmente. Se for a Cesgranrio, a prova muda de Certo/Errado para múltipla escolha (veja Bizus).", conf: "imprensa", fonte: "querobolsa26" },
    { t: "Transpetro 2026: prova em 06/12/2026", d: "Editais de 11/08/2026 (Cesgranrio), com 451.754 inscritos e provas em 52 municípios (notícias de 18 a 25/11/2026). Para nível técnico: salário básico de R$ 3.776,64 e remuneração mínima de R$ 6.539,54.", conf: "imprensa", fonte: "transpetro26" },
    { t: "Validade só pode ser prorrogada uma vez", d: "A prorrogação de 18 meses saiu no Diário Oficial em dez/2025. O edital (item 8.7) só permite prorrogar uma vez: depois de 17/06/2027 o cadastro do PSP 2023.2 acaba de vez.", conf: "imprensa", fonte: "estrategia26" },
    { t: "PDV de 2026 teve baixa adesão", d: "Só 470 empregados aderiram ao programa de desligamento voluntário, 42,7% da meta de 1.100 (jun/2026). A Petrobras diz que não faz reposição automática: cada vaga pode ser coberta por mobilidade interna ou por concurso.", conf: "imprensa", fonte: "folhapdv" },
    { t: "Cerca de 3,1 mil aprovados ainda esperam no cadastro", d: "Número geral (todas as ênfases), sem divisão por Operação. A planilha oficial \"Relatório de Convocação\" do PSP 2023.2 foi atualizada em 01/04/2026 na página de concursos da Petrobras.", conf: "imprensa", fonte: "petroconcursos" },
    { t: "Reajuste de 4,22% em 01/09/2026", d: "O ACT 2025-2027 reajusta as tabelas pelo IPCA de 12 meses. O IPCA de set/2025 a ago/2026 fechou em 4,22% (IBGE, 11/09/2026). Em 2025 o reajuste tinha sido de 5,13%.", conf: "oficial", fonte: "ipca26" },
    { t: "Macaé deve voltar a ter voos comerciais em fev/2027", d: "Isso facilita a vida de quem embarca pela Bacia de Campos e mora longe, como em Natal. Hoje é preciso voar até o Rio e seguir de carro.", conf: "imprensa", fonte: "macaevoos" },
    { t: "Helicópteros de Búzios trocaram Cabo Frio por Maricá", d: "A Petrobras mudou as operações aéreas do campo de Búzios para o aeroporto de Maricá, mais perto do Rio. O transporte aéreo offshore passou de 2,5 milhões de passageiros (+21%).", conf: "imprensa", fonte: "marica" },
    { t: "A Cesgranrio confirmou o planejamento em jan/2026", d: "Em 15/01/2026 a banca disse que um novo concurso da Petrobras estava no planejamento da fundação. Até 30/11/2026, nenhum edital foi publicado.", conf: "imprensa", fonte: "qcfolha" },
    { t: "A Cesgranrio diz que está pronta para a Petrobras", d: "O presidente da Cesgranrio disse que o edital da Petrobras está no cronograma, sem data. A Petrobras afirma não ter previsão nem aprovação de novo processo, e o contrato com a banca vai até julho de 2028.", conf: "imprensa", fonte: "qcfolha" },
  ],

  // ---------------------------------------------------------------- salário
  salario: {
    edital2023: { basico: 3446.23, minima: 5878.82 },
    // valores de início de carreira (Júnior) pelo ACT 2025-2027, segundo blog de concurso (não é tabela oficial)
    regimes: [
      { id: "adm", nome: "Administrativo (8h, seg a sex)", total: 6638.64, cor: "sky",
        desc: "Horário comercial, em escritório ou unidade. Não tem os adicionais de turno." },
      { id: "turno", nome: "Turno ininterrupto (12h, refinaria/terra)", total: 9858.85, cor: "orange",
        desc: "Escala de revezamento 24h por dia. Inclui adicional noturno, hora de repouso e alimentação (HRA) e periculosidade." },
      { id: "embarque", nome: "Embarcado (14 x 21, plataforma)", total: 11345.15, cor: "emerald",
        desc: "14 dias na plataforma e 21 em casa, em regime de sobreaviso ou turno a bordo. É o que mais paga." },
    ],
    fonte_regimes: "zero1act",
    componentes: [
      { n: "Salário básico", p: "≈ 52% do total administrativo", d: "Valor fixo da tabela (R$ 3.446,23 no edital de 2023). É sobre ele que incidem vários adicionais." },
      { n: "Complemento da RMNR", p: "diferença até o mínimo", d: "RMNR = Remuneração Mínima por Nível e Regime. Se o básico + vantagens não alcançam o mínimo do seu nível e regime, a Petrobras paga a diferença. Reajustada em 5,66% em 01/09/2025." },
      { n: "Adicional de periculosidade", p: "30% do básico", d: "Lei (CLT art. 193), para quem trabalha exposto a inflamáveis. O ACT diz que a Petrobras concede \"dentro da legislação\", onde couber." },
      { n: "Adicional noturno", p: "mínimo de 20% da hora", d: "Lei (CLT art. 73) para trabalho entre 22h e 5h. O ACT prevê o pagamento no turno de 12h." },
      { n: "HRA (hora de repouso e alimentação)", p: "≈ 30% do básico (exemplo da Transpetro)", d: "Paga a quem não pode sair do posto para comer e descansar. O ACT da Transpetro fixou 30% do básico (39% somando a periculosidade). O percentual da Petrobras não foi confirmado." },
      { n: "Turno x administrativo", p: "+48,5%", d: "Diferença entre os totais de turno e administrativo (R$ 9.858,85 ÷ R$ 6.638,64)." },
      { n: "Embarcado x administrativo", p: "+70,9%", d: "Diferença entre os totais de embarque e administrativo (R$ 11.345,15 ÷ R$ 6.638,64)." },
    ],
    reajuste_2026: 4.22,
    reajuste: "Tabelas reajustadas pelo IPCA de 12 meses em 01/09/2026 (ACT 2025-2027). A RMNR teve +5,66% em 01/09/2025.",
    carreira: "A carreira começa como Júnior e sobe por avanço de nível (mérito, avaliação anual) e por promoção (Pleno, depois Sênior). Os critérios e a tabela de níveis estão nos anexos do ACT. A calculadora usa um avanço anual que você pode mudar (padrão: 2,5% ao ano além da inflação).",
  },

  beneficios: [
    { n: "PLR (Participação nos Lucros)", v: "Piso de R$ 52.000 (exercício 2025, pago em 2026)", d: "Os cinco indicadores corporativos bateram 100% em 2025. O piso vale para as menores remunerações e o teto foi de R$ 208.000 (executivos). Para 2024, a média foi de cerca de R$ 36 mil por empregado.", conf: "imprensa", fonte: "fnpplr" },
    { n: "Vale-alimentação / refeição", v: "R$ 2.083,85 por mês", d: "Valor do ACT 2025-2027. A partir de 01/01/2026 o benefício passou a ser pago mensalmente como vale-alimentação para quem está em efetivo exercício.", conf: "oficial", fonte: "act2527" },
    { n: "Saúde Petrobras (antiga AMS)", v: "Plano para você e dependentes", d: "Cobre empregados ativos, aposentados e dependentes. Relatos falam em divisão de cerca de 70% empresa e 30% empregado.", conf: "imprensa", fonte: "aprovabenef" },
    { n: "Previdência Petros (PP-3)", v: "Você põe 6% a 11%, a Petrobras põe igual", d: "É dinheiro em dobro para a aposentadoria. Também reduz o Imposto de Renda (até 12% da renda).", conf: "imprensa", fonte: "aprovabenef" },
    { n: "Auxílio-creche e auxílio-ensino", v: "Do pré-escolar ao ensino médio", d: "Valores atualizados não foram encontrados; estão no ACT.", conf: "imprensa", fonte: "aprovabenef" },
    { n: "Seguro de vida, 13º e férias", v: "13º salário + férias com adicional", d: "Garantidos por lei e pelo ACT.", conf: "oficial", fonte: "act2527" },
    { n: "Estabilidade de empresa pública", v: "Demissão só com motivo", d: "É contrato CLT, mas a entrada é por concurso e a saída exige processo.", conf: "imprensa", fonte: "estrategiacargos" },
  ],

  // ---------------------------------------------------------------- a prova
  prova: {
    ultima: [
      ["Banca", "Cebraspe (PSP RH 2023.2)"],
      ["Data da prova", "24/03/2024"],
      ["Itens", "100 itens Certo/Errado: 40 de básicos (Português e Matemática) e 60 de específicos"],
      ["Pontuação", "Cada item certo vale +1, cada errado vale −1, e o item em branco vale 0 (edital, subitem 6.13.2)"],
      ["Eliminação", "Os mínimos estão configurados na aba \"A Prova\" (P1 ≥ 8, P2 ≥ 18, total ≥ 30 pontos líquidos)"],
      ["Polos de Operação", "Sudeste, Sul e Ipojuca (PE). Você concorre só no polo escolhido."],
      ["Vagas (Operação)", "254 imediatas + 1.778 de cadastro de reserva (a ênfase com mais vagas)"],
      ["Inscritos", "Ênfase Operação, Sudeste: 15.531 inscritos (ranking olhonavaga)"],
      ["Resultado final", "Edital nº 11, de 17/06/2024 (com várias retificações até 2025)"],
    ],
    notas: [
      { polo: "Sudeste (Operação)", info: "1º lugar com 88 pontos. Pelo ranking, por volta da 42ª à 50ª posição as notas estavam em 76. O polo teve 123 vagas finais.", conf: "imprensa", fonte: "olhonavaga" },
      { polo: "Geral (Operação)", info: "Um blog cita cortes de 68 a 71 pontos (de 100) na ampla concorrência, sem dizer a fonte.", conf: "imprensa", fonte: "zero1corte" },
      { polo: "Concorrência 2023.2 (Operação)", info: "Sudeste: 15.531 inscritos para 206 vagas imediatas (75 por vaga). Ipojuca: 2.820 para 26 (108 por vaga). Sul: 2.123 para 22 (97 por vaga). Faltaram 34,75% no dia: contando só quem foi, cerca de 49, 71 e 63 por vaga imediata.", conf: "oficial", fonte: "demanda2023" },
      { polo: "Primeiros colocados (Cesgranrio, 2017 e 2018)", info: "No técnico de 2017.1, os primeiros ficaram entre 28 e 38 acertos de 40 nas específicas. Em 2018, entre 32 e 37. Nenhum fechou a prova.", conf: "imprensa", fonte: "itatiaia" },
      { polo: "Corte de Operação por região (Cesgranrio)", info: "Um blog lista 26 de 40 no Sudeste/RJ (65%), 27 na Bahia (67,5%) e 28 em Sergipe (70%), citando 2017.1. Não diz de qual documento tirou os números.", conf: "rumor", fonte: "zero1corte2" },
      { polo: "Transpetro 2023 (Cesgranrio)", info: "O mesmo blog estima o corte do técnico entre 27 e 35 de 40 nas específicas.", conf: "rumor", fonte: "zero1transp" },
      { polo: "Concursos antigos (Cesgranrio)", info: "No nível técnico, os cortes ficavam geralmente entre 23 e 35 acertos, mas o formato era outro (múltipla escolha, sem desconto por erro).", conf: "imprensa", fonte: "zero1corte" },
    ],
    // metas usadas na barra de previsão (pontos líquidos em 100)
    metas: [
      { n: "Mínimo para não ser eliminado", v: 30, cor: "#ef4444" },
      { n: "Corte provável de cadastro (estimativa)", v: 55, cor: "#f59e0b" },
      { n: "Corte da ampla concorrência citado (68–71)", v: 70, cor: "#38bdf8" },
      { n: "Zona de vaga imediata no Sudeste (≈ 76)", v: 76, cor: "#10b981" },
      { n: "1º lugar do Sudeste", v: 88, cor: "#a78bfa" },
    ],
  },

  // ---------------------------------------------------------------- histórico
  historico: [
    { ano: "2008", banca: "Cespe/UnB", vagas: "≈ 208 (técnico)", obs: "As fontes divergem: outra fala em cerca de 3.000 vagas no total.", conf: "imprensa" },
    { ano: "2010", banca: "Cesgranrio", vagas: "≈ 2.000", obs: "Vários editais no ano.", conf: "imprensa" },
    { ano: "2011", banca: "Cesgranrio", vagas: "—", obs: "Fontes não confirmam os números.", conf: "imprensa" },
    { ano: "2012", banca: "Cesgranrio", vagas: "≈ 1.116", obs: "", conf: "imprensa" },
    { ano: "2014", banca: "Cesgranrio", vagas: "6.365 (com cadastro)", obs: "O maior da década, antes da crise de 2015.", conf: "imprensa" },
    { ano: "2017/2018", banca: "Cesgranrio", vagas: "≈ 108 (técnico, 2018)", obs: "Período de corte de pessoal e venda de ativos.", conf: "imprensa" },
    { ano: "2021", banca: "Cebraspe", vagas: "757 (nível superior)", obs: "Não teve nível técnico.", conf: "imprensa" },
    { ano: "2023/2024", banca: "Cebraspe", vagas: "916 imediatas + 5.496 cadastro = 6.412", obs: "Edital publicado em dez/2023, inscrições até 31/01/2024, prova em 24/03/2024, resultado em 17/06/2024. Válido até 17/06/2027.", conf: "oficial" },
    { ano: "2025", banca: "—", vagas: "≈ 1.780 técnicos convocados", obs: "Chamadas do cadastro de reserva do PSP 2023.2.", conf: "imprensa" },
    { ano: "Próximo", banca: "Cesgranrio (provável)", vagas: "Estimativas de 1.100 a 1.400 (todos os níveis)", obs: "Sem edital nem data oficial. Tende a sair perto do fim da validade atual (jun/2027).", conf: "imprensa" },
  ],
  operacao_vagas: "Somando os últimos seis concursos, Operação teve 2.286 vagas, mais que o dobro da 2ª ênfase. A concorrência foi abaixo de 18 por vaga.",

  // ---------------------------------------------------------------- requisitos e cursos
  requisitos: [
    "Ter curso técnico de nível médio reconhecido pelo MEC (ou conselho estadual) numa das áreas aceitas pela ênfase.",
    "Ter registro no conselho de classe como técnico (ex.: CRQ para Química, CFT/CRT para as industriais).",
    "Comprovar tudo na admissão: protocolo de conclusão não vale. Dá para fazer a prova antes de terminar o curso, desde que você tenha o diploma quando for chamado.",
    "Cursos com outro nome valem se estiverem na Tabela de Convergência do Catálogo Nacional de Cursos Técnicos do MEC.",
  ],
  cursos: ["Química", "Petróleo e Gás", "Petroquímica", "Mecânica", "Eletrotécnica", "Eletromecânica", "Eletrônica", "Eletroeletrônica",
           "Automação Industrial", "Análises Químicas", "Construção Naval", "Instrumentação", "Processos Químicos", "Refrigeração e climatização", "…e outros (26 no total em 2023)"],
  depois: [
    { t: "Exames e admissão", d: "Exames médicos, documentação e comprovação de requisitos. A convocação segue a ordem do seu polo." },
    { t: "Curso de formação (6 a 8 meses)", d: "Para técnicos, o curso não é centralizado no Rio, e o conteúdo depende do destino: refinaria tem foco em processo, equipamentos e segurança." },
    { t: "Treinamentos de segurança", d: "Normas Regulamentadoras (NR-10, NR-13, NR-20, NR-33, NR-35…). Para embarcar há os cursos de sobrevivência offshore (como o CBSP) e o de escape de aeronave submersa (HUET), dados pela empresa." },
  ],

  // ---------------------------------------------------------------- o trabalho
  trabalho: {
    faz: [
      "Opera as unidades de processo: refinaria, plataforma, unidade de gás, termelétrica.",
      "Fica na sala de controle acompanhando pressão, temperatura, vazão e nível nos painéis (sistemas automatizados).",
      "Faz rondas no campo para conferir equipamentos, abrir e fechar válvulas e registrar anomalias.",
      "Faz manobras de partida e parada de bombas, fornos, compressores e torres, sempre com permissão de trabalho e checklist.",
      "Age na emergência: é a primeira linha de segurança da unidade.",
    ],
    escalas: [
      { n: "Embarcado 14 x 21", d: "14 dias na plataforma e 21 em casa: cerca de 60% do ano de folga. A bordo há plantões de cerca de 12h, alojamento, refeições e lazer. O transporte é de helicóptero, saindo de bases como Macaé, Jacarepaguá ou Vitória.", fonte: "correio26" },
      { n: "Turno de 12h em terra", d: "Revezamento 24h por dia (dia e noite alternados). Em troca, há folgas longas entre os blocos de plantão e os maiores adicionais em terra. Material antigo da Petrobras fala em turnos de 8h, mas o ACT atual permite 12h.", fonte: "act2527" },
      { n: "Administrativo", d: "8h por dia, de segunda a sexta. Paga menos, mas tem rotina de horário comercial.", fonte: "zero1regimes" },
    ],
    relatos: [
      { q: "Trabalhava em escala 14 x 21 em revezamento, com plantões das 6h30 às 20h ou das 18h30 às 8h.", de: "Ex-técnico de operação de plataforma, depoimento num processo trabalhista (TRT-1)", fonte: "trt1" },
      { q: "Grande parte da rotina acontece em salas de controle, monitorando painéis e variáveis de processo, além das rondas operacionais.", de: "Guia do cargo, Estratégia Concursos", fonte: "estrategiaop" },
      { q: "Persistência é a palavra-chave para trabalhar a bordo.", de: "Reportagem \"Rotina de embarcado\", Além da Superfície", fonte: "alemsup" },
    ],
    pros: ["Um dos melhores salários de nível técnico do país", "PLR anual que pode passar de 5 salários", "Folga longa no embarque (21 dias seguidos)", "Plano de saúde e previdência fortes", "Carreira com promoções e chance de fazer faculdade com o tempo livre"],
    contras: ["Turno noturno cansa e mexe com o sono", "No embarque você fica 14 dias longe da família", "Ambiente de risco: inflamáveis, altura, espaço confinado", "Pode ser lotado longe de casa (depende do polo e da vaga)", "Treinamentos e normas rígidas o tempo todo"],
  },

  // ---------------------------------------------------------------- onde trabalha (mapa)
  regioes: [
    { r: "Sudeste", n: 41389 }, { r: "Nordeste", n: 5253 }, { r: "Sul", n: 2415 }, { r: "Norte", n: 733 }, { r: "Centro-Oeste", n: 283 }, { r: "Exterior", n: 614 },
  ],
  regioes_total: 50687,
  regioes_fonte: "Formulário de referência 2026, citado pelo site Dado Bruto. A divisão por estado não é publicada.",
  // grade do mapa (coluna, linha) + presença: 3 = muita, 2 = média, 1 = pouca, 0 = quase nenhuma
  estados: {
    RR: [3, 0, 0], AP: [5, 0, 0], AM: [2, 1, 1], PA: [4, 1, 0], MA: [5, 1, 0], CE: [6, 1, 1], RN: [7, 1, 1],
    AC: [1, 2, 0], RO: [2, 2, 0], MT: [3, 2, 0], TO: [4, 2, 0], PI: [5, 2, 0], PB: [7, 2, 0], PE: [6, 2, 2],
    BA: [5, 3, 1], AL: [7, 3, 0], SE: [6, 3, 1], GO: [4, 3, 0], DF: [3, 3, 0], MS: [3, 4, 0], MG: [4, 4, 2], ES: [5, 4, 2],
    SP: [3, 5, 3], RJ: [4, 5, 3], PR: [3, 6, 2], SC: [3, 7, 1], RS: [2, 8, 2],
  },
  locais: {
    RJ: { u: ["Sede (Centro do Rio)", "REDUC: Refinaria Duque de Caxias", "Polo GasLub (ex-Comperj), em Itaboraí", "Macaé: base da Bacia de Campos e saída para o embarque", "Plataformas das Bacias de Campos e Santos"],
          mais: "É o estado com mais vagas de operação e de embarque.", menos: "Custo de vida alto, trânsito e violência em algumas regiões." },
    SP: { u: ["REPLAN (Paulínia): a maior refinaria do país", "REVAP (São José dos Campos)", "RPBC (Cubatão)", "RECAP (Mauá)", "UTGCA (Caraguatatuba): gás do pré-sal", "Santos: base da Bacia de Santos"],
          mais: "Muitas refinarias, cidades com boa estrutura e muitas faculdades.", menos: "Custo de vida alto. A RPBC e a RECAP ficam em áreas industriais."  },
    ES: { u: ["Vitória: base de operações", "UTGC Cacimbas (Linhares)", "UTG Sul Capixaba (Anchieta)", "Plataformas do Parque das Baleias"],
          mais: "Mistura de terra e embarque, com custo de vida menor que RJ e SP.", menos: "Menos unidades, então menos vagas." },
    MG: { u: ["REGAP: Refinaria Gabriel Passos (Betim)"], mais: "Região metropolitana de BH, com custo de vida médio.", menos: "Só uma refinaria, poucas vagas por concurso." },
    PR: { u: ["REPAR: Refinaria Presidente Getúlio Vargas (Araucária)"], mais: "Grande Curitiba, boa qualidade de vida. Polo Sul no concurso.", menos: "Inverno frio, uma refinaria só." },
    RS: { u: ["REFAP: Refinaria Alberto Pasqualini (Canoas)"], mais: "Grande Porto Alegre. Polo Sul no concurso.", menos: "Poucas unidades. A região sofreu enchentes em 2024." },
    PE: { u: ["RNEST: Refinaria Abreu e Lima (Ipojuca)", "Complexo de Suape"], mais: "Polo Ipojuca teve muitas vagas em 2023 (expansão do Trem 2), perto de Recife e das praias.", menos: "Concorrência local alta, e a carreira em PE tem menos opções de transferência." },
    BA: { u: ["A refinaria RLAM foi vendida em 2021 (hoje Refinaria de Mataripe, da Acelen)", "Presença menor que no passado"], mais: "Histórico forte do petróleo baiano.", menos: "Muitos ativos foram vendidos, então hoje há poucas vagas da Petrobras." },
    CE: { u: ["LUBNOR (Fortaleza): lubrificantes e asfalto"], mais: "Capital com praias e custo de vida menor.", menos: "Unidade pequena, com raras vagas." },
    AM: { u: ["Província de Urucu (Coari): gás em terra no meio da Amazônia (confirmar a situação atual)", "A refinaria REMAN foi vendida em 2022"], mais: "Experiência única e adicionais de região remota.", menos: "Isolamento: acesso só por avião ou barco." },
    SE: { u: ["Projeto de águas profundas de Sergipe (SEAP), ainda futuro"], mais: "Pode virar um polo novo de embarque.", menos: "Hoje há poucas vagas." },
    RN: { u: ["Os campos em terra (Polo Potiguar) foram vendidos em 2023"], mais: "—", menos: "Pouca presença da Petrobras hoje." },
    SC: { u: ["Terminal de São Francisco do Sul (Transpetro)"], mais: "Vaga possível na Transpetro.", menos: "Quase sem vagas na Petrobras." },
  },

  // ---------------------------------------------------------------- cidades para morar (v2.32). km = estrada desde Natal; iv = ida e volta (R$, estimativa)
  natal_nota: "Os valores de distância, viagem, passagem e aluguel são estimativas do app, feitas em 30/11/2026 com dados públicos (FipeZap, anúncios e a malha aérea de Natal). Passagens variam muito: compre com antecedência.",
  embarque_casa: "No embarque você se apresenta no aeroporto ou na base no dia marcado. Muita gente mora em outro estado e viaja a cada folga, mas não achei uma regra oficial sobre quem paga essa viagem. Conte que é por sua conta até ver o ACT ou o edital.",
  cidades: [
    {"id": "ipojuca", "uf": "PE", "nome": "Ipojuca / Recife (RNEST)", "onde": "Refinaria Abreu e Lima (RNEST) e Complexo de Suape. Trem 2 em expansão.", "tipo": "Refinaria (turno)", "polo": "Ipojuca", "km": 340, "voo": "Não precisa: 4h30 de carro ou ônibus pela BR-101. Também há voo Natal–Recife (cerca de 50 min).", "viagem": "4h30", "iv": 300, "aluguel": "Recife: R$ 63,64/m² (FipeZap mai/2026), cerca de R$ 3.800 por 60 m². Cabo de Santo Agostinho e Ipojuca: cerca de R$ 1.500 a R$ 2.000.", "aluguelN": 2000, "custo": 3, "clima": "Igual ao de Natal: quente o ano todo, chuva de abril a julho.", "turismo": "Porto de Galinhas fica dentro do próprio município. Recife, Olinda, Carneiros e Fernando de Noronha (voo de Recife).", "mais": ["A opção mais perto da família: dá para ir em casa em toda folga, de carro", "Comida, clima e sotaque iguais aos de casa", "RNEST em expansão (Trem 2): pode abrir mais vagas", "Cabo e Ipojuca são baratos para morar"], "menos": ["Poucas vagas: 26 imediatas de Operação em 2023.2", "A maior concorrência dos três polos (108 inscritos por vaga imediata)", "Recife tem aluguel caro e trânsito pesado", "BR-101 cheia nos fins de semana"], "conf": "estimativa", "fonte": "demanda2023"},
    {"id": "fortaleza", "uf": "CE", "nome": "Fortaleza (LUBNOR)", "onde": "Lubrificantes e Derivados do Nordeste (asfalto e lubrificantes).", "tipo": "Fábrica (turno/adm)", "polo": "—", "km": 530, "voo": "Voo direto (cerca de 1h) ou 7h de carro.", "viagem": "1h a 7h", "iv": 700, "aluguel": "Cerca de R$ 2.400 por 2 quartos (estimativa).", "aluguelN": 2400, "custo": 2, "clima": "Quente e com vento o ano todo.", "turismo": "Praias (Cumbuco, Canoa Quebrada, Jericoacoara), Beach Park.", "mais": ["Perto de Natal", "Capital grande com custo médio"], "menos": ["Unidade pequena: quase nunca tem vaga de Operação", "Não foi polo em 2023.2"], "conf": "estimativa", "fonte": ""},
    {"id": "natal", "uf": "RN", "nome": "Natal / Guamaré (RN)", "onde": "A Petrobras vendeu os campos em terra (Polo Potiguar) em 2023. Ainda opera a descoberta de Pitu, em águas profundas da Bacia Potiguar, e pôs 40% à venda.", "tipo": "Quase nada hoje", "polo": "—", "km": 0, "voo": "Você já está aqui.", "viagem": "—", "iv": 0, "aluguel": "Referência: Natal.", "aluguelN": 2200, "custo": 2, "clima": "Casa.", "turismo": "—", "mais": ["Morar com a família", "Se Pitu virar produção, pode surgir embarque perto de casa (sem prazo)"], "menos": ["Hoje não há vaga de técnico de operação da Petrobras no RN"], "conf": "imprensa", "fonte": "eixospitu"},
    {"id": "macae", "uf": "RJ", "nome": "Macaé (Bacia de Campos)", "onde": "Base de operações, Porto de Imbetiba, Parque de Tubos e aeroporto de Macaé (helicópteros). Heliporto do Farol de São Tomé, em Campos.", "tipo": "Embarque 14 x 21 e base em terra", "polo": "Sudeste", "km": 2450, "voo": "Voo direto Natal–Rio (cerca de 3h) + 3h de carro ou ônibus. Voos comerciais para Macaé devem voltar em fev/2027.", "viagem": "7h a 9h", "iv": 1500, "aluguel": "Cerca de R$ 2.300 por 2 quartos mobiliado no Centro (anúncio real). Mais barato longe da praia.", "aluguelN": 2300, "custo": 3, "clima": "Quente, com praia. Chuvas fortes no verão.", "turismo": "Praias de Cavaleiros e Imbetiba, Arquipélago de Sant'Ana, Serra de Sana. Perto de Búzios, Rio das Ostras e Arraial do Cabo.", "mais": ["A capital do petróleo: muita vaga de embarque", "Aluguel mais barato que o Rio", "Muitos colegas na mesma escala, fácil dividir moradia", "Vida de praia"], "menos": ["Longe de Natal: voo + 3h de estrada, até voltarem os voos de Macaé", "Trânsito na RJ-106 e cidade cara para o tamanho", "Violência em alguns bairros"], "conf": "estimativa", "fonte": "macaevoos"},
    {"id": "rio", "uf": "RJ", "nome": "Rio de Janeiro (sede e Jacarepaguá)", "onde": "Sede da Petrobras (Centro), CENPES (Ilha do Fundão) e o aeroporto de Jacarepaguá, de onde saem mais helicópteros para as plataformas (22,7% dos passageiros offshore).", "tipo": "Embarque e administrativo", "polo": "Sudeste", "km": 2630, "voo": "Voo direto Natal–Rio, cerca de 3h.", "viagem": "4h a 5h", "iv": 1300, "aluguel": "Cerca de R$ 3.500 por 2 quartos na Zona Oeste ou na Barra (estimativa).", "aluguelN": 3500, "custo": 5, "clima": "Quente e úmido, verão muito quente.", "turismo": "Tudo: praias, Cristo, Pão de Açúcar, Paraty e Ilha Grande perto.", "mais": ["Voo direto para Natal: dá para ir e voltar no mesmo dia", "Maior oferta de embarque (Búzios, Bacia de Santos)", "Muita opção de faculdade, saúde e lazer"], "menos": ["O mais caro para morar", "Violência e trânsito", "Calor forte no verão"], "conf": "estimativa", "fonte": "aereooffshore"},
    {"id": "itaborai", "uf": "RJ", "nome": "Itaboraí e Maricá", "onde": "Polo GasLub (ex-Comperj) em Itaboraí. Em Maricá, o novo aeroporto dos helicópteros de Búzios, que substituiu Cabo Frio.", "tipo": "Gás e refino (turno) e embarque", "polo": "Sudeste", "km": 2580, "voo": "Voo direto Natal–Rio + cerca de 1h de carro.", "viagem": "5h a 6h", "iv": 1400, "aluguel": "Itaboraí: cerca de R$ 1.800. Maricá e Niterói: R$ 2.800 ou mais (o aluguel em Niterói subiu 17% em 2026).", "aluguelN": 2300, "custo": 3, "clima": "Quente, com praia em Maricá.", "turismo": "Praias de Maricá, Niterói, Itacoaratiara, Região dos Lagos.", "mais": ["Unidade nova e em expansão (Rota 3 do gás)", "Maricá cresce com royalties e tem boa estrutura"], "menos": ["Itaboraí tem pouca estrutura", "Violência na região metropolitana"], "conf": "estimativa", "fonte": "marica"},
    {"id": "duque", "uf": "RJ", "nome": "Duque de Caxias (REDUC)", "onde": "Refinaria Duque de Caxias, uma das maiores do país.", "tipo": "Refinaria (turno)", "polo": "Sudeste", "km": 2600, "voo": "Voo direto Natal–Rio. A refinaria fica a cerca de 30 min do Galeão.", "viagem": "4h", "iv": 1300, "aluguel": "Em Duque, cerca de R$ 1.500, mas muita gente mora na Zona Norte ou em Petrópolis (R$ 2.500 ou mais).", "aluguelN": 2000, "custo": 3, "clima": "Quente. Em Petrópolis, frio de serra.", "turismo": "Petrópolis e a serra fluminense ao lado.", "mais": ["Muitas vagas de turno", "Perto do aeroporto: fácil visitar Natal"], "menos": ["Duque tem violência alta e poluição industrial"], "conf": "estimativa", "fonte": ""},
    {"id": "paulinia", "uf": "SP", "nome": "Paulínia / Campinas (REPLAN)", "onde": "REPLAN, a maior refinaria do país.", "tipo": "Refinaria (turno)", "polo": "Sudeste", "km": 2980, "voo": "Voo direto Natal–Campinas (Viracopos, Azul), cerca de 3h20, e mais 30 min até Paulínia.", "viagem": "4h a 5h", "iv": 1400, "aluguel": "Cerca de R$ 2.800 por 2 quartos em Campinas (estimativa).", "aluguelN": 2800, "custo": 4, "clima": "Inverno seco e frio para quem é de Natal. Verão quente.", "turismo": "Campinas, Holambra, São Paulo a 1h30.", "mais": ["Voo direto para Natal", "Cidade rica, com Unicamp, boas escolas e boa saúde", "A maior refinaria: mais vagas"], "menos": ["Longe do mar", "Custo de vida de interior paulista"], "conf": "estimativa", "fonte": ""},
    {"id": "sjc", "uf": "SP", "nome": "São José dos Campos (REVAP)", "onde": "Refinaria Henrique Lage.", "tipo": "Refinaria (turno)", "polo": "Sudeste", "km": 2870, "voo": "Voo direto Natal–Guarulhos (cerca de 3h20) + 1h de carro.", "viagem": "5h a 6h", "iv": 1400, "aluguel": "Cerca de R$ 2.800 (estimativa).", "aluguelN": 2800, "custo": 4, "clima": "Ameno, com frio no inverno.", "turismo": "Campos do Jordão, Ubatuba e o litoral norte.", "mais": ["Cidade planejada, com ITA e indústria forte", "Boa qualidade de vida"], "menos": ["Frio no inverno", "Longe do mar (1h30 até Ubatuba)"], "conf": "estimativa", "fonte": ""},
    {"id": "santos", "uf": "SP", "nome": "Santos e Cubatão (RPBC e Bacia de Santos)", "onde": "Refinaria Presidente Bernardes (Cubatão) e a base da Bacia de Santos.", "tipo": "Refinaria (turno) e embarque", "polo": "Sudeste", "km": 3020, "voo": "Voo direto Natal–Guarulhos + cerca de 1h30, descendo a serra.", "viagem": "6h", "iv": 1400, "aluguel": "Santos: cerca de R$ 3.300 (estimativa). Cubatão é mais barato, mas pouca gente mora lá.", "aluguelN": 3300, "custo": 4, "clima": "Quente e úmido. Muita chuva em Cubatão.", "turismo": "Praias de Santos e Guarujá, centro histórico.", "mais": ["Santos tem ótima qualidade de vida, à beira-mar"], "menos": ["Cubatão é poluída e chuvosa", "A serra fecha em dias de neblina"], "conf": "estimativa", "fonte": ""},
    {"id": "caragua", "uf": "SP", "nome": "Caraguatatuba e São Sebastião", "onde": "UTGCA, que trata o gás do pré-sal, e o terminal da Transpetro em São Sebastião.", "tipo": "Gás (turno)", "polo": "Sudeste", "km": 2900, "voo": "Voo direto Natal–Guarulhos + cerca de 2h pela Rodovia dos Tamoios.", "viagem": "6h", "iv": 1400, "aluguel": "Cerca de R$ 2.500 (estimativa).", "aluguelN": 2500, "custo": 3, "clima": "Quente, de praia.", "turismo": "Ilhabela, Ubatuba e as praias do litoral norte.", "mais": ["Vida de praia no litoral norte de SP"], "menos": ["Longe dos aeroportos", "A estrada de serra lota no verão"], "conf": "estimativa", "fonte": ""},
    {"id": "vitoria", "uf": "ES", "nome": "Vitória (Espírito Santo)", "onde": "Base da Petrobras no ES, embarque para o Parque das Baleias e a UTG Sul Capixaba (Anchieta).", "tipo": "Embarque e gás", "polo": "Sudeste", "km": 2150, "voo": "Sem voo direto: 1 conexão, cerca de 5h.", "viagem": "6h a 7h", "iv": 1600, "aluguel": "R$ 57,06/m² (FipeZap set/2026), cerca de R$ 3.400 por 60 m².", "aluguelN": 3400, "custo": 4, "clima": "Quente, de praia.", "turismo": "Guarapari, Itaúnas, Pedra Azul e Domingos Martins.", "mais": ["Embarque e terra no mesmo estado", "Cidade média, com praia"], "menos": ["Sem voo direto para Natal", "Menos vagas que RJ e SP"], "conf": "estimativa", "fonte": "fipezap"},
    {"id": "linhares", "uf": "ES", "nome": "Linhares (Cacimbas)", "onde": "UTGC Cacimbas: unidade de tratamento de gás.", "tipo": "Gás (turno)", "polo": "Sudeste", "km": 2050, "voo": "Voo com conexão até Vitória + cerca de 2h de carro.", "viagem": "8h", "iv": 1600, "aluguel": "Cerca de R$ 1.600 (estimativa).", "aluguelN": 1600, "custo": 2, "clima": "Quente.", "turismo": "Praias de Regência e Pontal do Ipiranga.", "mais": ["Custo de vida baixo"], "menos": ["Cidade pequena", "Longe de aeroporto"], "conf": "estimativa", "fonte": ""},
    {"id": "betim", "uf": "MG", "nome": "Betim / Belo Horizonte (REGAP)", "onde": "Refinaria Gabriel Passos.", "tipo": "Refinaria (turno)", "polo": "Sudeste", "km": 2250, "voo": "Voo direto Natal–Confins, cerca de 2h50, + 1h de carro.", "viagem": "4h a 5h", "iv": 1300, "aluguel": "Cerca de R$ 3.000 por 2 quartos em BH (estimativa).", "aluguelN": 3000, "custo": 3, "clima": "Ameno, com inverno seco.", "turismo": "Inhotim (ao lado, em Brumadinho), Ouro Preto, Tiradentes, gastronomia mineira.", "mais": ["Voo direto para Natal", "BH tem custo médio e ótima gastronomia"], "menos": ["Sem praia", "Só uma refinaria: poucas vagas"], "conf": "estimativa", "fonte": ""},
    {"id": "araucaria", "uf": "PR", "nome": "Araucária / Curitiba (REPAR)", "onde": "Refinaria Presidente Getúlio Vargas.", "tipo": "Refinaria (turno)", "polo": "Sul", "km": 3370, "voo": "Voo direto só na alta temporada (Azul). Fora dela, 1 conexão, 5h a 6h.", "viagem": "6h a 7h", "iv": 1800, "aluguel": "Cerca de R$ 2.800 em Curitiba (estimativa).", "aluguelN": 2800, "custo": 3, "clima": "Frio de verdade no inverno (pode passar de 0 °C), um choque para quem é de Natal.", "turismo": "Curitiba, Ilha do Mel, Foz do Iguaçu.", "mais": ["Curitiba tem ótima qualidade de vida", "Polo Sul: 22 vagas imediatas e 2.123 inscritos em 2023.2"], "menos": ["Muito longe de Natal", "Frio intenso"], "conf": "estimativa", "fonte": ""},
    {"id": "canoas", "uf": "RS", "nome": "Canoas / Porto Alegre (REFAP)", "onde": "Refinaria Alberto Pasqualini.", "tipo": "Refinaria (turno)", "polo": "Sul", "km": 3970, "voo": "1 conexão, cerca de 6h.", "viagem": "7h a 8h", "iv": 1900, "aluguel": "Cerca de R$ 2.500 em Porto Alegre (estimativa).", "aluguelN": 2500, "custo": 3, "clima": "Inverno frio e úmido, verão muito quente.", "turismo": "Gramado, Canela, Serra Gaúcha.", "mais": ["Custo médio, cultura gaúcha forte"], "menos": ["A opção mais longe de Natal", "Enchentes de 2024 atingiram a região"], "conf": "estimativa", "fonte": ""},
    {"id": "coari", "uf": "AM", "nome": "Urucu (Coari, Amazonas)", "onde": "Província petrolífera de Urucu, no meio da floresta.", "tipo": "Produção em terra (turno longo)", "polo": "—", "km": 0, "voo": "Não há estrada: voo até Manaus (com conexão) e depois o avião fretado da empresa.", "viagem": "1 a 2 dias", "iv": 2500, "aluguel": "Não se mora lá: alojamento da empresa.", "aluguelN": 0, "custo": 1, "clima": "Equatorial, muita chuva.", "turismo": "Manaus e o Encontro das Águas.", "mais": ["Adicional de região remota", "Folgas longas"], "menos": ["Isolamento total", "Não foi polo em 2023.2"], "conf": "estimativa", "fonte": ""},
  ],

  // ---------------------------------------------------------------- Transpetro
  transpetro: [
    ["O que é", "Subsidiária de logística da Petrobras: dutos, terminais e navios."],
    ["Último edital técnico", "Edital nº 03/2026 (Terra, nível médio/técnico), de 11/08/2026"],
    ["Banca", "Cesgranrio (múltipla escolha)"],
    ["Inscrições", "12/08 a 14/09/2026, taxa de R$ 81,50"],
    ["Prova", "06/12/2026, em 52 municípios, com 451.754 inscritos (notícias de nov/2026; confirme no site da Cesgranrio)"],
    ["Salário (nível técnico)", "Básico R$ 3.776,64 e remuneração mínima R$ 6.539,54"],
    ["Cargos técnicos", "Técnico de Operação (dutos e terminais), de Manutenção, de Inspeção, de Suprimentos e de Segurança do Trabalho"],
    ["Vagas (resumo da imprensa)", "281 imediatas e 3.890 de cadastro, somando todos os editais, com salários de até R$ 15.034,81 (o teto deve ser de nível superior)"],
    ["Vagas", "Números divergentes entre as fontes (44 imediatas no edital 03, segundo um site; cerca de 4.171 somando os 4 editais e o cadastro)"],
    ["Diferença para a Petrobras", "Trabalho em terminais e dutos por todo o litoral, menos embarque em plataforma. Tem um quadro de marítimos com edital próprio."],
  ],

  // ---------------------------------------------------------------- bizus
  bizus: [
    { t: "No Cebraspe, o branco é estratégia", d: "Errar custa 1 ponto. Só marque se a chance de acertar for maior que 50%. A nota prevista do app já conta assim (vale 2p − 1 por item)." },
    { t: "P2 decide, mas a P1 elimina", d: "São 60 itens de específicos contra 40 de básicos. Priorize específicos, mas sem deixar Português e Matemática abaixo do mínimo." },
    { t: "Concorra no polo certo", d: "Você só disputa vagas no polo escolhido. Polos com mais vagas (como Ipojuca em 2023) podem ter corte menor. Pense onde aceitaria morar." },
    { t: "Prepare-se para a Cesgranrio também", d: "Se a próxima banca for a Cesgranrio, a prova é de múltipla escolha, sem desconto por erro: chute sempre. Treine os dois formatos." },
    { t: "Faça provas antigas cronometradas", d: "Petrobras 2023 (Cebraspe) e as antigas da Cesgranrio (2010 a 2018) e da Transpetro. Os temas de Química, Física e processos se repetem muito." },
    { t: "Revisão espaçada vence volume", d: "O app já agenda revisões em 1, 7, 15, 30, 60 e 90 dias. Não pule: é o que segura a matéria até a prova." },
    { t: "Siga a base", d: "Física e Química antes de Mecânica, Eletricidade e Controle (a tela Prioridades mostra o caminho 🌳)." },
    { t: "Tenha o técnico e o registro em dia", d: "Sem diploma e registro no conselho na hora da admissão, a vaga é perdida, mesmo aprovado." },
  ],

  // ---------------------------------------------------------------- inspiração
  frases: [
    "Cada item certo hoje é um dia a menos longe da plataforma.",
    "Daqui a pouco você vai contar folgas de 21 dias, não horas de estudo.",
    "Quem domina a P2 escolhe o polo. Quem não domina, espera o cadastro.",
    "O operador que você vai ser já está estudando agora: é você.",
    "A PLR de um ano paga o curso, o técnico e o tempo que você está investindo, várias vezes.",
    "Não é sorte. É revisão espaçada, branco bem usado e P2 forte.",
    "Um dia você vai olhar a sala de controle e lembrar desta tela.",
    "Constância pequena todos os dias vale mais que maratona uma vez por mês.",
    "Seu crachá da Petrobras está do outro lado desta semana de estudo.",
    "Disciplina hoje, escala 14 x 21 amanhã.",
    "A prova não pergunta quanto tempo você estudou. Ela pergunta o que você sabe.",
    "Cada revisão feita é uma questão que não vai te pegar no dia.",
  ],
  vida: [
    "Você acorda no último dia de folga e escolhe: praia, família ou curso de inglês, com o salário caindo do mesmo jeito.",
    "Seu nome sai no Diário Oficial na lista de convocados. Você manda o print para quem duvidou.",
    "Plano de saúde de primeira para a família, previdência em dobro e uma PLR que vira entrada de apartamento.",
    "Na sala de controle, você entende cada variável do painel, porque estudou Física, Química e Controle direito.",
    "Folga de 21 dias: tempo para a faculdade de Engenharia que você sempre quis fazer.",
  ],
  midia: [
    { n: "Rotina de embarcado (vídeos)", u: "https://www.youtube.com/results?search_query=rotina+embarcado+plataforma+petrobras&sp=CAI%253D" },
    { n: "Técnico de operação Petrobras (vídeos)", u: "https://www.youtube.com/results?search_query=t%C3%A9cnico+de+opera%C3%A7%C3%A3o+petrobras&sp=CAI%253D" },
    { n: "Aprovados Petrobras contando a história", u: "https://www.youtube.com/results?search_query=aprovado+concurso+petrobras+t%C3%A9cnico&sp=CAI%253D" },
    { n: "Canal oficial da Petrobras (YouTube)", u: "https://www.youtube.com/@petrobras" },
    { n: "Fotos oficiais: Agência Petrobras", u: "https://agencia.petrobras.com.br/" },
    { n: "Instagram oficial @petrobras", u: "https://www.instagram.com/petrobras/" },
    { n: "Notícias do concurso (Google Notícias)", u: "https://news.google.com/search?q=concurso%20petrobras%20t%C3%A9cnico&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
    { n: "Página de concursos da Petrobras", u: "https://petrobras.com.br/quem-somos/trabalhe-conosco" },
  ],

  // ---------------------------------------------------------------- conteúdo da prova (edital 2023.2, Operação)
  conteudo: [
    { bloco: "Básicos (P1)", itens: 40, temas: ["Língua Portuguesa: interpretação, ortografia, morfossintaxe, pontuação, concordância, regência, crase", "Matemática: conjuntos, funções, porcentagem, razão e proporção, geometria, probabilidade, sequências"] },
    { bloco: "Específicos: Química", itens: null, temas: ["Ácidos, bases, sais e óxidos", "Reações de oxirredução", "Estequiometria", "Transformações químicas e equilíbrio", "Soluções aquosas e dispersões", "Natureza elétrica da matéria", "Química orgânica: hidrocarbonetos e polímeros", "Termoquímica"] },
    { bloco: "Específicos: Física", itens: null, temas: ["Estática, cinemática e dinâmica (leis de Newton)", "Conservação da energia mecânica", "Hidrostática", "Termologia: escalas, gases, propriedades e processos térmicos", "Máquinas térmicas e termodinâmica básica", "Eletrostática, cargas em movimento e eletromagnetismo", "Radiação eletromagnética"] },
    { bloco: "Específicos: Processo", itens: null, temas: ["Noções de operações unitárias (bombas, trocadores, destilação…)", "Noções de instrumentação", "Noções de controle de processo"] },
  ],

  // ---------------------------------------------------------------- Petrobras em números (por que vão precisar de operadores)
  numeros: [
    { v: "2,4 mi", u: "barris de óleo por dia em 2025", d: "Projeção do Plano 2026-2030 (2024: 2,15 mi)" },
    { v: "2,7 mi", u: "barris/dia no pico, em 2028", d: "3,4 mi de barris equivalentes contando o gás" },
    { v: "8", u: "novos sistemas de produção até 2030", d: "7 já contratados, e mais 10 projetos depois de 2030" },
    { v: "11", u: "FPSOs em Búzios até 2027", d: "P-78, P-79, P-80, P-82, P-83… Cada plataforma nova precisa de operadores" },
    { v: "1,8 → 2,1 mi", u: "barris/dia de refino até 2030", d: "Ampliação das refinarias existentes (ex.: RNEST Trem 2)" },
    { v: "US$ 109 bi", u: "de investimento em 2026-2030", d: "US$ 69,2 bi em exploração e produção" },
    { v: "50.687", u: "empregados próprios", d: "E cerca de 120 mil terceirizados (estudo ILAESE, 2024)" },
    { v: "270 mil", u: "barris/dia num só FPSO", d: "Recorde da plataforma Almirante Tamandaré" },
  ],

  // ---------------------------------------------------------------- linha do tempo do último concurso
  linha: [
    { d: "dez/2023", t: "Edital publicado", s: "PSP RH 2023.2: 916 vagas + cadastro (6.412 no total)" },
    { d: "31/01/2024", t: "Fim das inscrições", s: "Cerca de 2 meses depois do edital" },
    { d: "24/03/2024", t: "Prova objetiva", s: "≈ 3 meses depois do edital" },
    { d: "17/06/2024", t: "Resultado final", s: "Edital nº 11 (com retificações até 2025)" },
    { d: "2024–2026", t: "Convocações", s: "≈ 1.780 técnicos chamados só em 2025" },
    { d: "17/06/2027", t: "Fim da validade", s: "Prorrogado. Depois disso, só com edital novo" },
  ],

  // ---------------------------------------------------------------- um dia embarcado (rotina típica, ilustrativa)
  dia: [
    ["Dia 0", "Voo de helicóptero da base (Macaé, Jacarepaguá ou Vitória) até a plataforma, depois o briefing de segurança"],
    ["06h30", "Passagem de turno: a equipe que sai conta o que aconteceu (alarmes, manobras, pendências)"],
    ["07h00", "DDS (Diálogo Diário de Segurança) e emissão das permissões de trabalho"],
    ["Manhã", "Rondas no campo: bombas, separadores, compressores, vazamentos e leituras locais"],
    ["Tarde", "Sala de controle: acompanhar as variáveis, fazer manobras de partida e parada, apoiar a manutenção"],
    ["18h30", "Troca de turno de novo: relatório do plantão e passagem para a equipe da noite"],
    ["Folga a bordo", "Refeitório, academia, sala de TV, internet e descanso no camarote"],
    ["Dia 14", "Desembarque. Começam os 21 dias em casa"],
  ],

  glossario: [
    ["RMNR", "Remuneração Mínima por Nível e Regime: o piso do seu nível e da sua escala. A Petrobras completa a diferença."],
    ["HRA", "Hora de Repouso e Alimentação: adicional de quem não pode sair do posto para comer e descansar."],
    ["ACT", "Acordo Coletivo de Trabalho entre a Petrobras e os sindicatos. Define salários, adicionais e benefícios (o atual é 2025-2027)."],
    ["PLR", "Participação nos Lucros e Resultados: paga uma vez por ano, conforme as metas."],
    ["Polo", "Região em que você concorre (Sudeste, Sul, Ipojuca…). Você só disputa as vagas do polo escolhido."],
    ["Ênfase", "A especialidade do cargo (Operação, Manutenção, Inspeção…). Cada uma tem prova e vagas próprias."],
    ["Cadastro de reserva", "Aprovados além das vagas imediatas, chamados conforme a necessidade até o fim da validade."],
    ["Pontos líquidos", "No Cebraspe: certos menos errados. O branco vale 0."],
    ["FPSO", "Navio-plataforma que produz, armazena e transfere o petróleo (a maioria das plataformas do pré-sal)."],
    ["DDS", "Diálogo Diário de Segurança: conversa curta antes do trabalho sobre os riscos do dia."],
    ["PT", "Permissão de Trabalho: documento obrigatório antes de qualquer serviço de risco."],
    ["CBSP / HUET", "Cursos obrigatórios para embarcar: sobrevivência no mar e escape de helicóptero submerso."],
    ["NR", "Normas Regulamentadoras de segurança: NR-10 (eletricidade), NR-13 (caldeiras e vasos), NR-20 (inflamáveis), NR-33 (espaço confinado), NR-35 (altura)."],
    ["Sobreaviso", "Regime em que você fica disponível para ser chamado, comum no embarque."],
  ],

  faq: [
    ["Posso fazer a prova sem ter terminado o técnico?", "Sim. O diploma e o registro no conselho são cobrados na admissão, não na inscrição. Mas, sem eles quando for chamado, você perde a vaga."],
    ["Posso escolher onde vou trabalhar?", "Você escolhe o polo na inscrição. A cidade e a unidade dentro do polo são definidas pela Petrobras na convocação."],
    ["Quanto tempo depois do resultado sou chamado?", "Depende da classificação e da necessidade. No PSP 2023.2 houve chamadas de 2024 até 2026, por ordem, dentro de cada polo."],
    ["Dá para fazer faculdade trabalhando?", "Sim. As folgas longas do turno e do embarque permitem. Muita gente entra como técnico e cursa Engenharia."],
    ["O salário do turno é garantido?", "Os adicionais de turno e de embarque dependem do regime em que você está. Se mudar para o administrativo, eles saem, e a RMNR passa a ser a do novo regime."],
    ["Qual a idade mínima ou máxima?", "18 anos na admissão. Não há idade máxima. É preciso passar nos exames médicos admissionais."],
    ["A próxima prova vai ser igual à de 2024?", "Não necessariamente. Se a banca for a Cesgranrio, é múltipla escolha, sem desconto por erro. O app já calcula a nota prevista nos dois formatos (veja A Prova)."],
  ],

  checklist: [
    "Curso técnico em área aceita: concluído ou com data para concluir antes de 2027",
    "Registro no conselho de classe (CRQ, CFT ou CRT) providenciado",
    "Decidi o polo onde aceito morar",
    "Fiz pelo menos 1 prova anterior inteira cronometrada",
    "Nota prevista ≥ 70 na aba Motivação",
    "Nenhuma matéria da P1 abaixo do mínimo",
    "Revisões espaçadas em dia por 30 dias seguidos",
    "Sei a estratégia de branco (Cebraspe) e de chute (Cesgranrio)",
    "Documentos em dia: RG, CPF, título de eleitor, reservista, comprovante de escolaridade",
  ],

  comparativo: { salario_medio_brasil: 3400, salario_minimo: 1518 },

  // ---------------------------------------------------------------- ano a ano (cada edição em detalhe)
  edicoes: [
    { id: "2008", nome: "PSP 2008", banca: "Cespe/UnB", fatos: [
      ["Formato Certo/Errado, como em 2023/2024. Os editais e provas ainda estão no site da Cebraspe.", "oficial", "cebraspe2008"],
      ["Vagas de técnico: cerca de 208. Outra fonte fala em cerca de 3.000 no total, com todos os níveis.", "imprensa", "zero1vagas"]] },
    { id: "2010", nome: "PSP 2010", banca: "Cesgranrio", fatos: [
      ["Cerca de 2.000 vagas somando técnico e superior, em vários editais no ano.", "rumor", "aprovaguia"],
      ["Edital de março de 2010 com cargos de Técnico(a) Júnior. O trecho encontrado não traz as vagas de Operação.", "imprensa", "aprovaguia"]] },
    { id: "2012", nome: "PSP 2012", banca: "Cesgranrio", fatos: [
      ["Cerca de 1.116 vagas e cadastro de reserva (guia sem fonte oficial).", "rumor", "aprovaguia"]] },
    { id: "2014", nome: "PSP 2014 (dois editais)", banca: "Cesgranrio", fatos: [
      ["1º edital: 1.232 vagas (100 imediatas e 1.132 de cadastro) e 113.460 inscritos. Técnico de Operação Júnior foi o cargo mais disputado, com 49.986 inscritos.", "imprensa", "gran2014"],
      ["2º edital: 8.088 vagas somando médio, técnico e superior. Inscrições de 25/09 a 20/10/2014 e prova em 07/12/2014, cerca de 1,5 mês depois.", "imprensa", "gran2014"],
      ["Foi o último concurso grande antes da crise de 2015 (Lava Jato e queda do petróleo).", "imprensa", "zero1vagas"]] },
    { id: "2017", nome: "PSP 2017.1 e 2017.2", banca: "Cesgranrio", fatos: [
      ["2017.1: 954 vagas no total. Técnico de Operação Júnior teve 78 imediatas e 390 de cadastro.", "imprensa", "jc2017"],
      ["Prova de 60 questões de múltipla escolha (A a E), em 4h30, numa só etapa.", "imprensa", "qc2017"],
      ["Primeiros colocados do técnico: de 28 a 38 acertos de 40 nas específicas.", "imprensa", "itatiaia"],
      ["Corte de Operação: 26 de 40 no Sudeste e 28 em Sergipe (blog, sem documento citado).", "rumor", "zero1corte2"],
      ["2017.2: edital de 28/12/2017.", "oficial", "psp2017"]] },
    { id: "2018", nome: "PSP 2018.1", banca: "Cesgranrio", fatos: [
      ["666 vagas no início, reduzidas depois que a retificação de 21/02/2018 tirou o cargo de Segurança.", "imprensa", "psp2018"],
      ["Cerca de 108 vagas de técnico (período de corte de pessoal e venda de ativos).", "imprensa", "zero1vagas"],
      ["Primeiros colocados do técnico: de 32 a 37 acertos de 40.", "imprensa", "itatiaia"]] },
    { id: "2021", nome: "PSP 2021", banca: "Cebraspe", fatos: [
      ["Só nível superior: 757 vagas. Não teve técnico. A validade já acabou.", "imprensa", "estrategia26"]] },
    { id: "2023.1", nome: "PSP 2023.1", banca: "Cebraspe", fatos: [
      ["Edital no Diário Oficial em 09/02/2023, só para Profissional de Nível Técnico Júnior.", "oficial", "petroconcursos"],
      ["1.119 vagas (373 imediatas e 746 de cadastro). Outro site fala em 1.492.", "imprensa", "folha2023"],
      ["Inscrições de 15/02 a 17/03/2023, taxa de R$ 62,79. Básico de R$ 3.294,36 e remuneração mínima de R$ 5.563,90.", "oficial", "petroconcursos"],
      ["Resultado final (Edital nº 9) em 12/07/2023: cerca de 5 meses entre edital e resultado.", "oficial", "petroconcursos"]] },
    { id: "2023.2", nome: "PSP 2023.2 (o atual)", banca: "Cebraspe", fatos: [
      ["Edital em dez/2023: 916 imediatas e 5.496 de cadastro (6.412). Operação teve 254 imediatas (Sudeste 206, Ipojuca 26, Sul 22) e 1.778 no total.", "oficial", "demanda2023"],
      ["161.460 inscritos e 34,75% de faltosos na prova de 24/03/2024: cerca de 105 mil fizeram a prova.", "imprensa", "folhafaltas"],
      ["Inscritos em Operação: Sudeste 15.531, Ipojuca 2.820, Sul 2.123.", "oficial", "demanda2023"],
      ["100 itens Certo/Errado. Candidatos relataram que a Matemática estava muito difícil.", "imprensa", "folhafaltas"],
      ["1º lugar de Operação no Sudeste: 88 pontos líquidos. Perto da 42ª a 50ª posição, 76.", "imprensa", "olhonavaga"],
      ["Resultado final em 17/06/2024. Prorrogado por 18 meses em dez/2025: vale até 17/06/2027.", "oficial", "resultado2024"],
      ["Em 2025 foram chamados cerca de 1.780 técnicos do cadastro.", "imprensa", "mixvale"]] },
    { id: "tp2023", nome: "Transpetro 2023", banca: "Cesgranrio", fatos: [
      ["Prova em 10/12/2023. Técnico: 10 de Português, 10 de Matemática e 40 específicas.", "imprensa", "zero1transp"],
      ["As básicas só eliminam: a classificação usa as 40 específicas.", "rumor", "zero1transp"],
      ["Corte estimado do técnico: 27 a 35 de 40.", "rumor", "zero1transp"]] },
    { id: "tp2026", nome: "Transpetro 2026", banca: "Cesgranrio", fatos: [
      ["Editais de 11/08/2026, inscrições até 14/09, prova em 06/12/2026 com 451.754 inscritos em 52 municípios.", "imprensa", "transpetro26"],
      ["Técnico: básico R$ 3.776,64 e remuneração mínima R$ 6.539,54.", "imprensa", "transpetro26"],
      ["Prova de 06/12/2026: o resultado mostra como a Cesgranrio está cobrando hoje. Vale resolver essa prova quando sair.", "estimativa", ""]] },
  ],

  // ---------------------------------------------------------------- palpites com base nos anos anteriores
  palpites: [
    { t: "Quando sai o próximo edital técnico", p: "2º semestre de 2027 (mais provável)", chance: 60,
      base: "O cadastro atual morre em 17/06/2027 e não pode ser prorrogado de novo. Em 2023 a Petrobras emendou o 2023.1 (fev) e o 2023.2 (dez) para não ficar sem cadastro. A Cesgranrio diz estar pronta e tem contrato até jul/2028. Contra: a Petrobras diz que não tem processo aprovado e o PDV não obriga contratar." },
    { t: "Quem vai organizar", p: "Cesgranrio", chance: 80,
      base: "Contrato com a Petrobras até jul/2028 e organizou a Transpetro 2023 e 2026. A Cebraspe fez os PSPs de 2021 e 2023, mas o contrato novo é da Cesgranrio." },
    { t: "Como deve ser a prova", p: "60 questões A a E: 10 Português + 10 Matemática + 40 específicas", chance: 65,
      base: "É o modelo da Cesgranrio nos técnicos da Petrobras (2017/2018) e da Transpetro 2023. Nesse modelo as básicas costumam só eliminar e a classificação sai das 40 específicas: Química, Física e processo valem ainda mais." },
    { t: "Quantas vagas de Operação", p: "≈ 300 a 400, contando o cadastro", chance: 40,
      base: "Os sites estimam 1.100 a 1.400 vagas no total. Operação costuma ficar com 25% a 30% (27,7% das imediatas em 2023.2). Já houve de 78 + 390 (2017.1) a 254 + 1.524 (2023.2): a faixa é larga." },
    { t: "Onde vão estar as vagas", p: "Sudeste com 70% a 80% das vagas de Operação", chance: 70,
      base: "Em 2023.2 o Sudeste ficou com 206 das 254 imediatas (81%). As novas plataformas de Búzios e da Bacia de Santos são todas do Sudeste." },
    { t: "Nota de corte se for Cesgranrio", p: "Vaga imediata: 30 a 33 de 40 nas específicas (75% a 83%). Cadastro: 26 a 28 de 40 (65% a 70%)", chance: 50,
      base: "Os cortes antigos citados ficam entre 26 e 28 de 40, e os primeiros colocados entre 28 e 38. Para a Transpetro 2023 o blog estima 27 a 35. Mire em 80% de acerto nas específicas." },
    { t: "Nota de corte se for Cebraspe", p: "Vaga imediata: 70 a 76 pontos líquidos de 100", chance: 50,
      base: "Em 2024, no Sudeste, perto da 42ª a 50ª posição as notas eram 76, e um blog cita cortes de 68 a 71 na ampla concorrência." },
    { t: "Tempo entre o edital e a prova", p: "2 a 4 meses", chance: 75,
      base: "2014.2: 1,5 mês entre o fim das inscrições e a prova. 2023.2: cerca de 3 meses. Transpetro 2026: 4 meses. Não dá para começar a estudar depois do edital." },
    { t: "Salário no próximo edital", p: "Remuneração mínima de R$ 6.000 a R$ 6.500", chance: 55,
      base: "O edital de 2023 dizia R$ 5.878,82. Com os reajustes de 5,13% (2025) e 4,22% (2026), e com a Transpetro 2026 já em R$ 6.539,54, o próximo deve ficar nessa faixa." },
    { t: "Concorrência", p: "≈ 50 a 80 por vaga imediata no Sudeste; bem menos contando o cadastro", chance: 50,
      base: "Em 2023.2 foram 75 inscritos por vaga imediata no Sudeste (cerca de 49 contando só quem foi). Um blog fala em cerca de 7 por vaga somando o cadastro e tirando os faltosos." },
  ],

  // ---------------------------------------------------------------- comentários, relatos e opiniões da internet
  comentarios: [
    { q: "A parte de matemática do concurso da Petrobras estava dificílima.", de: "Candidato do PSP 2023.2, ouvido pela Folha Dirigida (mar/2024)", conf: "imprensa", fonte: "folhafaltas" },
    { q: "A chance de embarcar em Operação fica perto de 30% a 40%. Quem quer só embarque mira Operação de Lastro, depois Operação.", de: "Blog Concurseiro Zero1, citando um especialista sem nome", conf: "rumor", fonte: "zero1embarque" },
    { q: "Nas termelétricas da Petrobras a escala típica é 4 x 6: 4 dias de 12h (dia e noite) e 6 de folga.", de: "Blog Concurseiro Zero1", conf: "rumor", fonte: "zero1termo" },
    { q: "Técnico embarcado: R$ 11.145,33. Turno em terra: R$ 9.685,23, sem contar PLR.", de: "Click Petróleo e Gás (2025). Os valores diferem um pouco dos usados no app.", conf: "imprensa", fonte: "clickpetro" },
    { q: "O líquido do técnico embarcado fica entre R$ 13.992 e R$ 17.238 por mês.", de: "Blog Concurseiro Zero1. Não diz se inclui PLR, horas extras ou dobras: desconfie.", conf: "rumor", fonte: "zero1embarcado" },
    { q: "Para subir na carreira, até gerente de plataforma, pesa experiência prática, avaliação de desempenho e histórico de segurança.", de: "Blog Concurseiro Zero1", conf: "rumor", fonte: "zero1gerente" },
    { q: "A companhia não trabalha com reposição automática de vagas.", de: "Resposta da Petrobras à Folha Dirigida sobre o PDV (jun/2026)", conf: "imprensa", fonte: "folhapdv" },
    { q: "Trabalhava em escala 14 x 21 em revezamento, com plantões das 6h30 às 20h ou das 18h30 às 8h.", de: "Ex-técnico de operação, num processo no TRT-1", conf: "oficial", fonte: "trt1" },
  ],
  comentarios_nota: "Procurei relatos no Reddit, Glassdoor e fóruns. Não apareceu nenhum relato de técnico de operação que desse para conferir. Quase tudo vem de blogs de cursinho, que vendem preparação, por isso muitos estão marcados como não confirmados.",

  // ---------------------------------------------------------------- explicação de cada seção
  explica: {
    inicio: "Resumo de tudo: quanto ganha, a situação do concurso hoje e o que vem pela frente. As etiquetas dizem de onde veio cada dado: OFICIAL (edital, ACT, Petrobras, IBGE), IMPRENSA/SITES (jornais e sites de concurso), ESTIMATIVA (conta do app) e ⚠ NÃO CONFIRMADO (blog sem fonte, fórum ou opinião). O botão no topo esconde ou mostra os não confirmados.",
    radar: "O app olha a página da Cesgranrio e o Google Notícias uma vez por dia. O que não estava lá na vez anterior aparece como NOVO. EDITAL? marca manchetes com palavras como edital publicado ou inscrições abertas.",
    salario: "O salário da Petrobras tem um básico e vários adicionais. A RMNR garante um mínimo por nível e regime: se o básico mais os adicionais não chegam lá, a empresa completa. Por isso o mesmo cargo paga diferente no administrativo, no turno e no embarque. A calculadora tira INSS, Petros e IR e soma 13º, férias, PLR e vale-alimentação.",
    beneficios: "Além do salário, a Petrobras paga PLR uma vez por ano, plano de saúde, previdência com contrapartida (a empresa põe o mesmo que você) e vale-alimentação. Valores do ACT 2025-2027 quando havia; o resto vem de sites.",
    prova: "Na Cebraspe cada item certo vale +1 e cada errado tira 1, então o branco é estratégia. Na Cesgranrio não há desconto: chute sempre. A nota de corte é a nota do último chamado em cada polo e só se sabe depois do resultado, por isso os números abaixo são de concursos passados.",
    conteudo: "O conteúdo de Operação em 2023.2 e onde estão os seus pontos hoje, pela nota prevista do app. Laranja é o que você ainda pode ganhar em cada matéria.",
    historico: "Todos os concursos técnicos desde 2008. Use os botões para ver um ano em detalhe ou Geral para a tabela comparada. A Petrobras alterna fases de muita contratação (2010-2014, 2023) com fases de quase nada (2015-2021).",
    palpites: "Palpites do app com base nos concursos anteriores. Não são notícia: cada um mostra a base e uma chance aproximada. Use para planejar, não para relaxar.",
    numeros: "Números do Plano de Negócios 2026-2030. Mais produção, novas plataformas e refinarias ampliadas pedem mais operadores.",
    requisitos: "Para Operação é preciso um curso técnico aceito e registro no conselho, comprovados na admissão (não na inscrição).",
    trabalho: "O técnico de operação controla a unidade: sala de controle, rondas e manobras. A escala depende de onde você for lotado: embarque 14 x 21, turno de 12h em terra ou administrativo.",
    mapa: "Clique num estado ou numa linha da tabela para ver a cidade em detalhe: distância e viagem até Natal, aluguel, custo de vida, clima, turismo, vantagens e desvantagens. O simulador calcula quanto custa visitar a família. A Petrobras concentra quase tudo no Sudeste (82% dos empregados). Clique num estado para ver as unidades e os prós e contras de morar lá.",
    transpetro: "A Transpetro é a empresa de logística da Petrobras. O concurso é separado, mas o conteúdo é parecido e a banca é a mesma provável da Petrobras (Cesgranrio).",
    comentarios: "O que se fala na internet: relatos, opiniões e números que circulam em blogs, jornais e processos. Cada um diz quem falou e se dá para confiar.",
    bizus: "Dicas práticas que valem para os dois formatos de prova.",
    checklist: "Marque o que já fez. Fica salvo neste computador.",
    duvidas: "Respostas curtas para dúvidas comuns e o significado das siglas que você vai ouvir.",
    inspiracao: "Frases e links que mudam com o tempo para manter a motivação.",
    fontes: "Todos os links usados. Na dúvida, vale sempre o edital oficial.",
  },

  // ---------------------------------------------------------------- fontes
  fontes: {
    estrategia26: ["Estratégia Concursos: concurso Petrobras 2026", "https://www.estrategiaconcursos.com.br/blog/concurso-petrobras/"],
    querobolsa26: ["Quero Bolsa: concurso Petrobras 2026", "https://querobolsa.com.br/revista/concurso-petrobras-2026"],
    transpetro26: ["Gran Cursos: remunerações Transpetro", "https://blog.grancursosonline.com.br/concurso-transpetro-remuneracoes/"],
    edital2023: ["Edital de abertura PSP 2023.2 (Petrobras)", "https://petrobras.com.br/documents/d/f3a44542-113e-11ee-be56-0242ac120002/edital_abertura_psp_2023-2"],
    cebraspe: ["Cebraspe: Petrobras abre 916 vagas", "https://www.cebraspe.org.br/petrobras-abre-processo-seletivo-publico-para-916-vagas/"],
    zero1act: ["Concurseiro Zero1: salário pelo ACT 2025-2027", "https://concurseirozero1.com.br/blog/salario-petrobras-2026-quanto-voce-vai-ganhar-de-verdade-segundo-o-act-2025-2027/"],
    act2527: ["ACT Petrobras 2025-2027", "https://petrobras.com.br/documents/d/f3a44542-113e-11ee-be56-0242ac120002/minuta-act-2025-2027ajustada-final-limpa?download=true"],
    fnpplr: ["FNP: detalhes da PLR 2025", "https://fnpetroleiros.org.br/petrobras-informa-detalhes-da-plr-2025-apos-cumprimento-integral-de-metas/"],
    aprovabenef: ["Aprova Concursos: pacote de benefícios", "https://www.aprovaconcursos.com.br/noticias/concurso-petrobras-pacote-de-beneficios-2025/"],
    estrategiacargos: ["Estratégia: cargos e carreira na Petrobras", "https://concursos.estrategia.com/portal/tudo-sobre-os-cargos-e-carreira-do-concurso-petrobras/"],
    olhonavaga: ["Olho na Vaga: classificação Operação Sudeste 2024", "https://olhonavaga.com.br/ordenarResultados?id=11355"],
    zero1corte: ["Concurseiro Zero1: técnico de operação, muitas vagas", "https://concurseirozero1.com.br/blog/tecnico-de-operacao-petrobras-o-cargo-com-maior-numero-de-vagas-e-menor-concorrencia/"],
    correio26: ["Correio Braziliense: como trabalhar embarcado", "https://www.correiobraziliense.com.br/aqui/2026/06/22/como-trabalhar-embarcado-em-uma-plataforma-de-petroleo-da-petrobras/"],
    zero1regimes: ["Concurseiro Zero1: regimes de trabalho", "https://concurseirozero1.com.br/blog/regimes-de-trabalho-petrobras/"],
    trt1: ["TRT-1: processo de técnico de operação (escala 14x21)", "https://www.jusbrasil.com.br/jurisprudencia/trt-1/885290326/inteiro-teor-885290388"],
    estrategiaop: ["Estratégia: o que faz o técnico de operação", "https://www.estrategiaconcursos.com.br/blog/tecnico-operacao-petrobras-o-que-faz/"],
    alemsup: ["Além da Superfície: rotina de embarcado", "https://alemdasuperficie.org/mercado/rotina-de-embarcado-persistencia-e-a-palavra-chave-para-trabalhar-a-bordo/"],
    dadobruto: ["Dado Bruto: Petrobras em números (empregados por região)", "https://dadobruto.com/empresas/petrobras"],
    zero1vagas: ["Concurseiro Zero1: vagas por ênfase", "https://concurseirozero1.com.br/blog/quantas-vagas-abriram-nos-ultimos-concursos-da-petrobras-analise-por-enfase/"],
    zero1formacao: ["Concurseiro Zero1: curso de formação", "https://concurseirozero1.com.br/blog/blog-curso-de-formacao-petrobras/"],
    zero1cursos: ["Concurseiro Zero1: cursos aceitos em Operação", "https://concurseirozero1.com.br/blog/operacao-no-concurso-da-petrobras-e-a-melhor-enfase/"],
    resultado2024: ["Cebraspe: resultado final PSP 2023.2 (Edital 11)", "https://cdn.cebraspe.org.br/concursos/petrobras_23_ntj/arquivos/ED_11_PETROBRAS_PSP_23_2_RESULTADO_FINAL_BIO_CONCURSO.PDF"],
    transpetroed: ["Edital nº 03/2026 Transpetro (cópia)", "https://arquivos.qconcursos.com/f/edital-3-2026-concurso-transpetro.pdf"],
    qcfolha: ["Folha Dirigida/QConcursos: sem prever concurso, Petrobras investe em IA", "https://folha.qconcursos.com/n/concurso-petrobras-2027-tecnologia-ia"],
    plano2630: ["Agência Petrobras: Plano de Negócios 2026-2030", "https://agencia.petrobras.com.br/w/petrobras-aprova-plano-de-neg%C3%B3cios-2026-2030"],
    tecverticalizado: ["TEC Concursos: edital verticalizado Operação 2023", "https://www.tecconcursos.com.br/guias/petrobras-2023/profissional-petrobras-de-nivel-tecnico-petrobras/operacao/-/edital-verticalizado"],
    ilaese: ["ILAESE: Petrobras entre as gigantes do petróleo (2026)", "https://ilaese.org.br/wp-content/uploads/2026/10/ESTUDO-MUNDIAL-PETROBRAS-2026-1.pdf"],
    demanda2023: ["Petrobras: demanda de candidatos por vaga, PSP 2023.2", "https://petrobras.com.br/documents/d/f3a44542-113e-11ee-be56-0242ac120002/petrobras_23_ntj___demanda_candidatos_por_vaga"],
    folhafaltas: ["Folha Dirigida: 160 mil inscritos e 34% de faltosos", "https://folha.qconcursos.com/n/concurso-petrobras-2024-inscritos-e-faltosos"],
    folhapdv: ["Folha Dirigida: baixa adesão ao PDV afeta novo edital?", "https://folha.qconcursos.com/n/concurso-petrobras-2026-adesao-ao-pdv"],
    folha2023: ["Folha Dirigida: edital PSP 2023.1 publicado", "https://folha.qconcursos.com/n/concurso-petrobras-2023-edital-publicado"],
    petroconcursos: ["Petrobras: página oficial de concursos", "https://petrobras.com.br/quem-somos/concursos"],
    ipca26: ["IPCA de 12 meses até ago/2026: 4,22%", "https://www.dgabc.com.br/Noticia/4346322/ipca-em-12-meses-fica-em-4-22-e-segue-dentro-da-meta-em-agosto"],
    itatiaia: ["Itatiaia: notas dos primeiros colocados (Cesgranrio 2017/2018)", "https://www.itatiaia.com.br/emprego-e-concursos/concurso-da-petrobras-2026-veja-as-notas-dos-primeiros-colocados/"],
    zero1corte2: ["Concurseiro Zero1: nota de corte Cesgranrio", "https://concurseirozero1.com.br/blog/nota-de-corte-do-concurso-petrobras-cesgranrio-a-verdade-que-ninguem-te-conta/"],
    zero1transp: ["Concurseiro Zero1: notas de corte da Transpetro", "https://concurseirozero1.com.br/blog/nota-de-corte-transpetro/"],
    zero1embarque: ["Concurseiro Zero1: ênfases que embarcam", "https://concurseirozero1.com.br/blog/trabalho-embarcado-petrobras/"],
    zero1termo: ["Concurseiro Zero1: termelétricas da Petrobras", "https://concurseirozero1.com.br/blog/termeletrica-petrobras-tecnico-operacao/"],
    zero1embarcado: ["Concurseiro Zero1: salário real do embarcado", "https://concurseirozero1.com.br/blog/salario-real-do-tecnico-embarcado-na-petrobras/"],
    zero1gerente: ["Concurseiro Zero1: de técnico a gerente de plataforma", "https://concurseirozero1.com.br/?p=40879"],
    clickpetro: ["Click Petróleo e Gás: técnico em operação 2025", "https://clickpetroleoegas.com.br/petrobras-2025-tecnico-em-operacao-tem-mais-vagas-concorrencia-abaixo-de-18-por-vaga-e-salario-de-r-11-14533-embarcado-btl96/"],
    cebraspe2008: ["Cebraspe: edital PSP 2008 nível médio", "https://cdn.cebraspe.org.br/concursos/_antigos/2008/PETROBRASNM2008/arquivos/ED_2008_PSP_PETROBRAS_NM_ABT.PDF"],
    aprovaguia: ["Aprova Concursos: guia do concurso Petrobras", "https://www.aprovaconcursos.com.br/blog/concurso-petrobras-guia-completo/"],
    gran2014: ["Gran Cursos: Petrobras 2014 com mais de 300 mil inscritos", "https://blog.grancursosonline.com.br/petrobras-concurso-tem-mais-de-300-mil-inscritos-provas-em-dezembro/amp/"],
    jc2017: ["JC Concursos: Petrobras 2017", "https://jcconcursos.com.br/noticia/concursos/concurso-petrobras-66671"],
    qc2017: ["QConcursos: prova Técnico de Operação Júnior 2017", "https://www.qconcursos.com/questoes-de-concursos/provas/cesgranrio-2017-petrobras-tecnico-de-operacao-junior/questoes"],
    psp2017: ["Petrobras: edital PSP RH 2017.2", "https://agencia.petrobras.com.br/documents/d/f3a44542-113e-11ee-be56-0242ac120002/psp-rh-2017-2"],
    psp2018: ["Petrobras: edital PSP 2018.1", "https://agencia.petrobras.com.br/documents/d/f3a44542-113e-11ee-be56-0242ac120002/psp-2018-1-edital-de-abertura-petrobras-final"],
    macaevoos: ["O Povo: Macaé voltará a receber voos comerciais (nov/2026)", "https://www.opovo.com.br/noticias/brasil/2026/11/17/rj-polo-petrolifero-macae-voltara-a-receber-voos-comerciais.html"],
    marica: ["Folha Vitória: Petrobras troca Cabo Frio por Maricá", "https://www.folhavitoria.com.br/economia/petrobras-troca-aeroporto-de-cabo-frio-pelo-de-marica-para-otimizar-logistica-de-buzios/"],
    aereooffshore: ["Correio da Manhã: transporte aéreo offshore passa de 2,5 mi", "https://www.correiodamanha.com.br/economia/2026/06/amp/294715-fluxo-aereo-no-setor-de-petroleiro-cresce-21-e-ultrapassa-25-mi-de-passageiros.html"],
    fipezap: ["FipeZap: aluguel por m² nas capitais (2026)", "https://diariodocomercio.com.br/economia/aluguel-sobe-dobro-inflacao-2026/"],
    voosnatal: ["Brasilturis: malha do aeroporto de Natal (2026)", "https://brasilturis.com.br/2026/09/17/aeroporto-natal-melhor-agosto-passageiros-2026/"],
    eixospitu: ["eixos: Petrobras e a Bacia Potiguar (Pitu)", "https://eixos.com.br/petroleo-e-gas/petrobras-planeja-perfurar-este-ano-em-aguas-profundas-do-rio-grande-do-norte/"],
    mixvale: ["Mixvale: 1.780 técnicos convocados em 2025", "https://www.mixvale.com.br/2025/04/10/concurso-petrobras-convoca-1-780-tecnicos-em-2025-saiba-o-que-esperar-do-proximo-edital/"],
  },
};
