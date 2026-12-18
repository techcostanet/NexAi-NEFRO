export const SYSTEM_CHANGELOG = [
  {
    "version": "1.1.138",
    "date": "18/12/2026",
    "title": "Move Alumínio (Al) para o card de Adequação Dialítica",
    "highlights": [
      "Alumínio (Al) movido do Distúrbio Mineral Ósseo para Adequação Dialítica no prontuário, modal de lançamento e sequência padrão do histórico"
    ]
  },
  {
    "version": "1.1.137",
    "date": "18/12/2026",
    "title": "Adiciona exame anual de Alumínio (Al) no cadastro, importação e histórico",
    "highlights": [
      "Campo de Alumínio (Al) em Metabolismo Ósseo com meta anual < 30 µg/L no formulário manual e prontuário",
      "Importação automática por siglas Al / Alu / Alumínio em PDFs (Dialsist, Labicon, Pardini) e planilhas Excel",
      "Integração na tabela de histórico, tendência, evolução mensal, relatórios clínicos e exportação do sistema"
    ]
  },
  {
    "version": "1.1.136",
    "date": "18/12/2026",
    "title": "Correção do parser Mapa Exames Dialsist (Cálcio, colunas mistas e sorologias)",
    "highlights": [
      "Mapeamento case-insensitive de todas as 33 colunas do Dialsist (CaS, Cr, Glic, Hem G, Ferrit, Istr, Falc, Alb, VitD, Alu e HBsAg)",
      "Alinhamento geométrico por intervalo de coluna evitando troca HBsAg/Anti-HBs e perda de Anti-HBs Reagente",
      "Leitura correta de separador de milhar brasileiro via parseExamNumber"
    ]
  },
  {
    "version": "1.1.135",
    "date": "04/12/2026",
    "title": "Memoria persistente de laboratorios no Firestore, blindagem definitiva do par...",
    "highlights": [
      "Memoria persistente de laboratorios no Firestore, blindagem definitiva do parser Labicon e mesclagem inteligente por data"
    ]
  },
  {
    "version": "1.1.134",
    "date": "14/11/2026",
    "title": "Enriquecimento de dados cadastrais, TRS e desfechos de 33 pacientes do Salao ...",
    "highlights": [
      "Enriquecimento de dados cadastrais, TRS e desfechos de 33 pacientes do Salao 1 da Dra Maria Tereza"
    ]
  },
  {
    "version": "1.1.133",
    "date": "14/11/2026",
    "title": "Atualizacao cadastral, TRS e situacao clinica de 33 pacientes da Dra Maria Te...",
    "highlights": [
      "Atualizacao cadastral, TRS e situacao clinica de 33 pacientes da Dra Maria Tereza"
    ]
  },
  {
    "version": "1.1.132",
    "date": "14/11/2026",
    "title": "Importacao de 30 pacientes e 197 exames da Dra",
    "highlights": [
      "Importacao de 30 pacientes e 197 exames da Dra",
      "Maria Tereza (Salao 3 2o Turno Seg Qua Sex DialiZe Betim)"
    ]
  },
  {
    "version": "1.1.131",
    "date": "09/11/2026",
    "title": "Integracao de sessoes de hemodialise duracao banho e controle ponderal da fol...",
    "highlights": [
      "Integracao de sessoes de hemodialise duracao banho e controle ponderal da folha de sala DialiZe Betim"
    ]
  },
  {
    "version": "1.1.130",
    "date": "09/11/2026",
    "title": "Atualizacao cadastral dos 30 pacientes da Dra",
    "highlights": [
      "Atualizacao cadastral dos 30 pacientes da Dra",
      "Maria Tereza com historico dialitico e tempos de TRS"
    ]
  },
  {
    "version": "1.1.129",
    "date": "09/11/2026",
    "title": "Importacao de 37 pacientes e 513 exames laboratoriais do Dialsist para Dra",
    "highlights": [
      "Importacao de 37 pacientes e 513 exames laboratoriais do Dialsist para Dra",
      "Maria Tereza"
    ]
  },
  {
    "version": "1.1.128",
    "date": "09/11/2026",
    "title": "Criacao de acesso e licenca para Dra",
    "highlights": [
      "Criacao de acesso e licenca para Dra",
      "Maria Tereza (Dialize Betim)"
    ]
  },
  {
    "version": "1.1.127",
    "date": "07/11/2026",
    "title": "Correção cirúrgica no parser do Labicon: leitura de cálcio, fósforo, ureia, s...",
    "highlights": [
      "Correção cirúrgica no parser do Labicon: leitura de cálcio, fósforo, ureia, sódio, potássio e glicemia"
    ]
  },
  {
    "version": "1.1.126",
    "date": "24/10/2026",
    "title": "Correcao no salvamento do calculo de Kt/V e eliminacao de estimativa automati...",
    "highlights": [
      "Correcao no salvamento do calculo de Kt/V e eliminacao de estimativa automatica no laudo"
    ]
  },
  {
    "version": "1.1.125",
    "date": "24/10/2026",
    "title": "Seletor com 3 niveis de fonte no Boletim de Saude e alternancia compacta Graf...",
    "highlights": [
      "Seletor com 3 niveis de fonte no Boletim de Saude e alternancia compacta Grafico e Lista no Controle Ponderal",
      "Homologacao do layout LABICON para laudos de rotina e apoio DB com testes de cobertura"
    ]
  },
  {
    "version": "1.1.124",
    "date": "21/10/2026",
    "title": "Padronizacao da aba Acesso sem indicadores extras, alertas de topo discretos ...",
    "highlights": [
      "Padronizacao da aba Acesso sem indicadores extras, alertas de topo discretos e compactos no prontuario e eliminacao de simbolos duplos de mais nos botoes"
    ]
  },
  {
    "version": "1.1.123",
    "date": "17/10/2026",
    "title": "\\ feat: modulo consultorio completo com gerador de documentos e gestao financ...",
    "highlights": [
      "\\ feat: modulo consultorio completo com gerador de documentos e gestao financeira\\"
    ]
  },
  {
    "version": "1.1.122",
    "date": "17/10/2026",
    "title": "Atualizacao da landing page com modulos de evolucao mensal simplificada, LME ...",
    "highlights": [
      "Atualizacao da landing page com modulos de evolucao mensal simplificada, LME padrao SUS, novo boletim com letramento visual, calculadora Kt/V Daugirdas e portabilidade total"
    ]
  },
  {
    "version": "1.1.121",
    "date": "16/10/2026",
    "title": "Homologacao avancada do layout LABICON com suporte a laudos multi-paginas e a...",
    "highlights": [
      "Homologacao avancada do layout LABICON com suporte a laudos multi-paginas e apoio DB"
    ]
  },
  {
    "version": "1.1.120",
    "date": "14/10/2026",
    "title": "Correcao de importacao de Sparkles no DoctorDashboard",
    "highlights": [
      "Correcao de importacao de Sparkles no DoctorDashboard"
    ]
  },
  {
    "version": "1.1.119",
    "date": "14/10/2026",
    "title": "Remocao de rotulos desnecessarios e portabilidade como ultima opcao no perfil",
    "highlights": [
      "Remocao de rotulos desnecessarios e portabilidade como ultima opcao no perfil"
    ]
  },
  {
    "version": "1.1.118",
    "date": "14/10/2026",
    "title": "Correcao no leitor de Anti-HBs e Ureia Pos Labicon",
    "highlights": [
      "Correcao no leitor de Anti-HBs e Ureia Pos Labicon",
      "Calculadora clinica de Kt/V sp Daugirdas 2a geracao com pesos",
      "Diferenciacao de Permcath sem agulha com conexao Luer-Lock"
    ]
  },
  {
    "version": "1.1.117",
    "date": "14/10/2026",
    "title": "Busca automática da clínica no cadastro do paciente em receitas, boletins e d...",
    "highlights": [
      "Busca automática da clínica no cadastro do paciente em receitas, boletins e documentos"
    ]
  },
  {
    "version": "1.1.116",
    "date": "10/10/2026",
    "title": "Logomarca oficial do Dr",
    "highlights": [
      "Logomarca oficial do Dr",
      "Marcelo, cenarios clinicos com casos fora da meta para evolucao e redesign do grafico de peso"
    ]
  },
  {
    "version": "1.1.115",
    "date": "09/10/2026",
    "title": "Automação no disparo de novidades por e-mail e novo visual com categorias de ...",
    "highlights": [
      "Automação no disparo de novidades por e-mail e novo visual com categorias de melhorias"
    ]
  },
  {
    "version": "1.1.114",
    "date": "09/10/2026",
    "title": "Atualização dos parâmetros ideais de PTH, Ferritina e IST",
    "highlights": [
      "✨ Atualização dos parâmetros ideais de PTH, Ferritina e IST"
    ]
  },
  {
    "version": "1.1.113",
    "date": "09/10/2026",
    "title": "Consolidação automática do último resultado de cada exame na evolução mensal",
    "highlights": [
      "✨ Consolidação automática do último resultado de cada exame na evolução mensal evolucao mensal"
    ]
  },
  {
    "version": "1.1.112",
    "date": "09/10/2026",
    "title": "Correcao da geracao de evolucao medica e botao de copia rapida para prontuario",
    "highlights": [
      "✨ Correcao da geracao de evolucao medica e botao de copia rapida para prontuario"
    ]
  },
  {
    "version": "1.1.111",
    "date": "09/10/2026",
    "title": "Personalização modular de evolução médica por médico e cockpit universal de a...",
    "highlights": [
      "✨ Personalização modular de evolução médica por médico e cockpit universal de auditoria"
    ]
  },
  {
    "version": "1.1.110",
    "date": "09/10/2026",
    "title": "Evolução médica mensal inteligente com checklist de conformidade e impressão ...",
    "highlights": [
      "✨ Evolução médica mensal inteligente com checklist de conformidade e impressão formal A4"
    ]
  },
  {
    "version": "1.1.109",
    "date": "09/10/2026",
    "title": "Logomarca médica no perfil com emissão em laudos PDF e planilhas",
    "highlights": [
      "✨ Logomarca médica no perfil com emissão em laudos PDF e planilhascel exceto LME"
    ]
  },
  {
    "version": "1.1.108",
    "date": "08/10/2026",
    "title": "Módulo consultório com agenda médica e controle no painel administrativo",
    "highlights": [
      "✨ Módulo consultório com agenda médica e controle no painel administrativodmin"
    ]
  },
  {
    "version": "1.1.107",
    "date": "08/10/2026",
    "title": "Otimização na importação de laudos e laboratórios homologados",
    "highlights": [
      "✨ Otimização na importação de laudos e laboratórios homologadosrios homologados com siglas e busca"
    ]
  },
  {
    "version": "1.1.106",
    "date": "08/10/2026",
    "title": "Correção no carregamento e visualização de pacientes em LME",
    "highlights": [
      "✨ Correção no carregamento e visualização de pacientes em LME"
    ]
  },
  {
    "version": "1.1.105",
    "date": "08/10/2026",
    "title": "Padronização visual nas abas Acesso e LME e ordenação de exames",
    "highlights": [
      "✨ Padronização visual nas abas Acesso e LME e ordenação de examesde exames no Firestore"
    ]
  },
  {
    "version": "1.1.104",
    "date": "08/10/2026",
    "title": "Ajuste de micro espaçamento em alertas de ciclo encerrado, correção de overfl...",
    "highlights": [
      "✨ Ajuste de micro espaçamento em alertas de ciclo encerrado, correção de overflow no card de controle ponderal e reposicionamento estratégico dos cards de transplante e controle ponderal no prontuário"
    ]
  },
  {
    "version": "1.1.103",
    "date": "07/10/2026",
    "title": "Homologação e importação automática de laudos laboratoriais do DB Diagnósticos",
    "highlights": [
      "✨ Homologação e importação automática de laudos laboratoriais do DB Diagnósticos"
    ]
  },
  {
    "version": "1.1.102",
    "date": "07/10/2026",
    "title": "Adiciona exibicao e rastreio de TGP e TGO no historico cronologico de exames ...",
    "highlights": [
      "✨ Adiciona exibicao e rastreio de TGP e TGO no historico cronologico de exames com badges de metas clinicas, graficos e exportacao"
    ]
  },
  {
    "version": "1.1.101",
    "date": "05/10/2026",
    "title": "Adiciona recurso completo de Portabilidade e Backup Clínico no Perfil: export...",
    "highlights": [
      "✨ Adiciona recurso completo de Portabilidade e Backup Clínico no Perfil: exportação integral e personalizada de prontuários em planilhas Excel (.xlsx) multi-abas e dossiês PDF vetoriais em alta resolução"
    ]
  },
  {
    "version": "1.1.100",
    "date": "04/10/2026",
    "title": "Correção de espaçamento entre rótulos e valores com dois pontos nos cards de ...",
    "highlights": [
      "✨ Correção de espaçamento entre rótulos e valores com dois pontos nos cards de acesso vascular e vigilância clínica"
    ]
  },
  {
    "version": "1.1.99",
    "date": "04/10/2026",
    "title": "Base de demonstração do Dr",
    "highlights": [
      "✨ Base de demonstração do Dr",
      "✨ Marcelo 100% preenchida com consistência clínica em todos os módulos (LME, acessos, receitas, pesos, transplante e anticoagulação)"
    ]
  },
  {
    "version": "1.1.98",
    "date": "04/10/2026",
    "title": "Nova aba Acesso com histórico completo de intervenções cirúrgicas e manutençõ...",
    "highlights": [
      "✨ Nova aba Acesso com histórico completo de intervenções cirúrgicas e manutenções vasculares no prontuário"
    ]
  },
  {
    "version": "1.1.97",
    "date": "29/09/2026",
    "title": "Correcao do erro ReferenceError useMemo e ordenacao de hooks no prontuario",
    "highlights": [
      "✨ Correcao do erro ReferenceError useMemo e ordenacao de hooks no prontuario"
    ]
  },
  {
    "version": "1.1.96",
    "date": "29/09/2026",
    "title": "Correcao critica no prontuario: renderizacao condicional de modais e blindage...",
    "highlights": [
      "✨ Correcao critica no prontuario: renderizacao condicional de modais e blindagem total de datas e hooks"
    ]
  },
  {
    "version": "1.1.95",
    "date": "29/09/2026",
    "title": "Correcao critica de blindagem no prontuario: normalizacao de datas de exames ...",
    "highlights": [
      "✨ Correcao critica de blindagem no prontuario: normalizacao de datas de exames laboratoriais e prevencao de falhas em dados Firestore"
    ]
  },
  {
    "version": "1.1.94",
    "date": "29/09/2026",
    "title": "Blindagem do importador de laudos Labicon e correcao do worker local do PDF",
    "highlights": [
      "✨ Blindagem do importador de laudos Labicon e correcao do worker local do PDF"
    ]
  },
  {
    "version": "1.1.93",
    "date": "29/09/2026",
    "title": "Painel laboratorial consolidando ultimo resultado valido de cada exame coletado",
    "highlights": [
      "✨ Painel laboratorial consolidando ultimo resultado valido de cada exame coletado"
    ]
  },
  {
    "version": "1.1.92",
    "date": "29/09/2026",
    "title": "Boletim Visual: frases e dicas condicionadas estritamente a opcao Exibir com ...",
    "highlights": [
      "✨ Boletim Visual: frases e dicas condicionadas estritamente a opcao Exibir com ajuste compacto de altura do card"
    ]
  },
  {
    "version": "1.1.91",
    "date": "29/09/2026",
    "title": "Icones ludicos precisos no Boletim Visual: substituicao de escudos por osso, ...",
    "highlights": [
      "✨ Icones ludicos precisos no Boletim Visual: substituicao de escudos por osso, prato com comida, copo de agua, termometro, maca, bateria e folha"
    ]
  },
  {
    "version": "1.1.90",
    "date": "29/09/2026",
    "title": "Implementação do Boletim Visual Lúdico para pacientes com baixa instrução",
    "highlights": [
      "✨ Implementação do Boletim Visual Lúdico para pacientes com baixa instrução"
    ]
  },
  {
    "version": "1.1.89",
    "date": "28/09/2026",
    "title": "Inclusão e edição de prescrições no Boletim de Saúde com gravação de histórico",
    "highlights": [
      "✨ Inclusão e edição de prescrições no Boletim de Saúde com gravação de históricostorico"
    ]
  },
  {
    "version": "1.1.88",
    "date": "28/09/2026",
    "title": "Melhorias no Boletim: titulo com nome do exame, layout compacto e dicas pontu...",
    "highlights": [
      "✨ Melhorias no Boletim: titulo com nome do exame, layout compacto e dicas pontuais por exame"
    ]
  },
  {
    "version": "1.1.87",
    "date": "28/09/2026",
    "title": "Novo Dossie Completo de LME padrao Farmacia de Minas (SES-MG) com 9 folhas of...",
    "highlights": [
      "✨ Novo Dossie Completo de LME padrao Farmacia de Minas (SES-MG) com 9 folhas oficiais"
    ]
  },
  {
    "version": "1.1.86",
    "date": "27/09/2026",
    "title": "Seguranca Multi-Tenant: isolamento absoluto por medico na Central de Relatori...",
    "highlights": [
      "✨ Seguranca Multi-Tenant: isolamento absoluto por medico na Central de Relatorios e historico de desligamentos"
    ]
  },
  {
    "version": "1.1.85",
    "date": "27/09/2026",
    "title": "Central de Relatorios: simplificacao radical de microcopy, expansao para 26 r...",
    "highlights": [
      "✨ Central de Relatorios: simplificacao radical de microcopy, expansao para 26 relatorios com LME Alto Custo, Anticoagulacao, Gasometria e Acido-Basico, Desligamentos, Sorologias e Convenios, alem de Calcio Corrigido e UR%"
    ]
  },
  {
    "version": "1.1.84",
    "date": "26/09/2026",
    "title": "Boletim de Saude Personalizado: expansao do catalogo nefrologico completo, di...",
    "highlights": [
      "✨ Boletim de Saude Personalizado: expansao do catalogo nefrologico completo, dicas customizadas por exame, orientacao medica em branco por padrao com textos rapidos e visualizacao dinamica em tempo real"
    ]
  },
  {
    "version": "1.1.83",
    "date": "26/09/2026",
    "title": "Alinhamento e correcao do Boletim de Saude: eliminacao de sobreposicao de tex...",
    "highlights": [
      "✨ Alinhamento e correcao do Boletim de Saude: eliminacao de sobreposicao de texto no PDF, correcao de glifo de trofeu com SVGs vetoriais nativos, remocao de Meta: Meta: duplicado e padronizacao visual identica entre tela, impresso, PDF e WhatsApp"
    ]
  },
  {
    "version": "1.1.82",
    "date": "25/09/2026",
    "title": "Reorganização clínica dos exames laboratoriais (DMO com FA e Cálcio Corrigido, Adequação com Kt/V e Ureia, Gasometria e HbA1c)",
    "highlights": [
      "✨ Reorganização dos exames em 6 blocos clínicos especializados (Anemia, DMO, Adequação Dialítica, Eletrólitos & Gasometria, Nutrição & Inflamação e Glicemia/Hepático)",
      "✨ Fosfatase Alcalina (FA) e cálculo do Cálcio Corrigido pela Albumina no painel de Distúrbio Mineral Ósseo (DMO)",
      "✨ Adequação Dialítica com Kt/V, Ureia Pré/Pós e cálculo automático da Taxa de Redução de Ureia (UR%)",
      "✨ Retirada de PCR de adequação dialítica e criação de bloco dedicado de Nutrição & Inflamação",
      "✨ Destaque clínico para Hemoglobina Glicada (HbA1c) no controle de pacientes nefropatas diabéticos"
    ]
  },
  {
    "version": "1.1.81",
    "date": "24/09/2026",
    "title": "\\ Telemetria SaaS com exclusao de dr-marcelo resolucao do double-login no adm...",
    "highlights": [
      "✨ \\ Telemetria SaaS com exclusao de dr-marcelo resolucao do double-login no admin parcelamento flexivel e notificacoes de release por email com periodicidade configuravel\\"
    ]
  },
  {
    "version": "1.1.80",
    "date": "24/09/2026",
    "title": "Implementado seletor multi-visualização no Histórico de Coletas: Tabela padrã...",
    "highlights": [
      "✨ Implementado seletor multi-visualização no Histórico de Coletas: Tabela padrão, Tendência gráfica, Cards em timeline e Matriz de Metas"
    ]
  },
  {
    "version": "1.1.79",
    "date": "24/09/2026",
    "title": "Adicionado campo CNS ao cadastro médico e LME",
    "highlights": [
      "✨ Adicionado campo CNS ao cadastro médico e LME",
      "✨ atualização dos status de transplante para Contraindicação Provisória e Definitiva"
    ]
  },
  {
    "version": "1.1.78",
    "date": "23/09/2026",
    "title": "Adiciona link de checkout Asaas para o Plano Mensal",
    "highlights": [
      "✨ Adiciona link de checkout Asaas para o Plano Mensal"
    ]
  },
  {
    "version": "1.1.77",
    "date": "23/09/2026",
    "title": "Otimização mobile da landing page sem overflow",
    "highlights": [
      "✨ Otimização mobile da landing page sem overflow",
      "✨ Ajuste do teste grátis com ambiente limpo",
      "✨ Adição de canal WhatsApp para Conta Demonstração"
    ]
  },
  {
    "version": "1.1.76",
    "date": "23/09/2026",
    "title": "Suporte a PWA para instalacao no celular e tablet com icone oficial",
    "highlights": [
      "✨ Suporte a PWA para instalacao no celular e tablet com icone oficial",
      "✨ Atualizacao do plano anual para R$ 590 com link direto do Asaas"
    ]
  },
  {
    "version": "1.1.75",
    "date": "23/09/2026",
    "title": "\\ Substituicao da opcao obito pelo modulo de Desligamento de Paciente com cat...",
    "highlights": [
      "✨ \\ Substituicao da opcao obito pelo modulo de Desligamento de Paciente com catalogo de motivos de saida\\"
    ]
  },
  {
    "version": "1.1.74",
    "date": "23/09/2026",
    "title": "\\ Refinamento de microcopy nos modais e secao de LME sem barras ou caracteres...",
    "highlights": [
      "✨ \\ Refinamento de microcopy nos modais e secao de LME sem barras ou caracteres compostos\\"
    ]
  },
  {
    "version": "1.1.73",
    "date": "23/09/2026",
    "title": "\\ Design refinado: espacamento do paciente grid 3 colunas preenchido e regra ...",
    "highlights": [
      "✨ \\ Design refinado: espacamento do paciente grid 3 colunas preenchido e regra de poucas palavras em todo o sistema\\"
    ]
  },
  {
    "version": "1.1.72",
    "date": "23/09/2026",
    "title": "Implementacao do Smart Lab Registry permanente no Firestore, homologacao comp...",
    "highlights": [
      "✨ Implementacao do Smart Lab Registry permanente no Firestore, homologacao completa do LABICON Laboratorio e catalogo transparente de laboratorios"
    ]
  },
  {
    "version": "1.1.71",
    "date": "22/09/2026",
    "title": "Implementacao completa do modulo de LME e medicamentos de alto custo SUS/CEAF...",
    "highlights": [
      "✨ Implementacao completa do modulo de LME e medicamentos de alto custo SUS/CEAF com auditor PCDT e gerador de PDF oficial"
    ]
  },
  {
    "version": "1.1.70",
    "date": "22/09/2026",
    "title": "Correcao da rolagem na tela de conferencia de importacao de exames e fixacao ...",
    "highlights": [
      "✨ Correcao da rolagem na tela de conferencia de importacao de exames e fixacao do rodape com botao confirmar"
    ]
  },
  {
    "version": "1.1.69",
    "date": "22/09/2026",
    "title": "Retirada de paciente por obito e suporte ao Mapa Exames Dialsist com reconhec...",
    "highlights": [
      "✨ Retirada de paciente por obito e suporte ao Mapa Exames Dialsist com reconhecimento de nomes abreviados"
    ]
  },
  {
    "version": "1.1.68",
    "date": "21/09/2026",
    "title": "importacao de 30 pacientes Dialsist para Dr",
    "highlights": [
      "✨ importacao de 30 pacientes Dialsist para Dr",
      "✨ Danrley e suporte a CPF e Convenio"
    ]
  },
  {
    "version": "1.1.67",
    "date": "21/09/2026",
    "title": "Suporte aprimorado para importação de laudos laboratoriais do Labicon com apr...",
    "highlights": [
      "✨ Suporte aprimorado para importação de laudos laboratoriais do Labicon com aprendizado inteligente de layout e exames nefrológicos"
    ]
  },
  {
    "version": "1.1.66",
    "date": "20/09/2026",
    "title": "Atualizacao da Landing Page com novas funcionalidades de Heparina, Receituari...",
    "highlights": [
      "✨ Atualizacao da Landing Page com novas funcionalidades de Heparina, Receituario em 2 Vias, Boletim e Transplante"
    ]
  },
  {
    "version": "1.1.65",
    "date": "20/09/2026",
    "title": "Ajuste na ancoragem do rodapé e bloco final da receita na folha A4",
    "highlights": [
      "✨ Ajuste na ancoragem do rodapé e bloco final da receita na folha A4imir"
    ]
  },
  {
    "version": "1.1.64",
    "date": "20/09/2026",
    "title": "Padronizacao da barra de acoes e cabecalho em todas as contas de clientes e d...",
    "highlights": [
      "✨ Padronizacao da barra de acoes e cabecalho em todas as contas de clientes e demonstracao"
    ]
  },
  {
    "version": "1.1.63",
    "date": "20/09/2026",
    "title": "Correcao da exibicao do medicamento no PDF e padronizacao do formato da recei...",
    "highlights": [
      "✨ Correcao da exibicao do medicamento no PDF e padronizacao do formato da receita entre Baixar PDF e Imprimir"
    ]
  },
  {
    "version": "1.1.62",
    "date": "20/09/2026",
    "title": "Melhoria de design, espacamento e correcao de selecao de 40mg/20mg na anticoa...",
    "highlights": [
      "✨ Melhoria de design, espacamento e correcao de selecao de 40mg/20mg na anticoagulacao"
    ]
  },
  {
    "version": "1.1.61",
    "date": "20/09/2026",
    "title": "Implementacao do controle de heparina e anticoagulacao na hemodialise nos car...",
    "highlights": [
      "✨ Implementacao do controle de heparina e anticoagulacao na hemodialise nos cards, tabela, modal e perfil do paciente"
    ]
  },
  {
    "version": "1.1.60",
    "date": "20/09/2026",
    "title": "Unificacao dos botoes de Transplante (Prontidao Tx e Laudo Tx) em menu inteli...",
    "highlights": [
      "✨ Unificacao dos botoes de Transplante (Prontidao Tx e Laudo Tx) em menu inteligente no prontuario"
    ]
  },
  {
    "version": "1.1.59",
    "date": "20/09/2026",
    "title": "Unificacao dos botoes Prescrever e + Receita em um menu suspenso inteligente ...",
    "highlights": [
      "✨ Unificacao dos botoes Prescrever e + Receita em um menu suspenso inteligente de Prescricao"
    ]
  },
  {
    "version": "1.1.58",
    "date": "20/09/2026",
    "title": "Melhorias no Boletim Educativo do Paciente: selecao interativa de exames, liv...",
    "highlights": [
      "✨ Melhorias no Boletim Educativo do Paciente: selecao interativa de exames, live preview A4 e conduta medica com presets"
    ]
  },
  {
    "version": "1.1.57",
    "date": "14/09/2026",
    "title": "Base de demonstracao hiper-realista: 60 pacientes completos em 3 clinicas, pe...",
    "highlights": [
      "✨ Base de demonstracao hiper-realista: 60 pacientes completos em 3 clinicas, perfil atualizado do Dr",
      "✨ Marcelo e sincronizacao automatica no Cloud Firestore"
    ]
  },
  {
    "version": "1.1.56",
    "date": "12/09/2026",
    "title": "Suporte e aprendizado ao modelo de laudos do Laboratório Paula Castro",
    "highlights": [
      "✨ Suporte e aprendizado ao modelo de laudos do Laboratório Paula Castro"
    ]
  },
  {
    "version": "1.1.55",
    "date": "12/09/2026",
    "title": "Correcao da centralizacao do simbolo de nefrologia no cubo 3D e eliminacao do...",
    "highlights": [
      "✨ Correcao da centralizacao do simbolo de nefrologia no cubo 3D e eliminacao do glitch quadrado no hover do Ai"
    ]
  },
  {
    "version": "1.1.54",
    "date": "12/09/2026",
    "title": "Centralizacao do nome no login e inclusao do simbolo de nefrologia no centro ...",
    "highlights": [
      "✨ Centralizacao do nome no login e inclusao do simbolo de nefrologia no centro da logomarca 3D"
    ]
  },
  {
    "version": "1.1.53",
    "date": "12/09/2026",
    "title": "Nova identidade visual e logomarca 3D interativa com efeito hover e padroniza...",
    "highlights": [
      "✨ Nova identidade visual e logomarca 3D interativa com efeito hover e padronizacao global do nome Nex-Ai.NEFRO"
    ]
  },
  {
    "version": "1.1.52",
    "date": "12/09/2026",
    "title": "Indicadores laboratoriais tricolores e badges compactos no historico de coletas",
    "highlights": [
      "✨ Indicadores laboratoriais tricolores e badges compactos no historico de coletas"
    ]
  },
  {
    "version": "1.1.51",
    "date": "12/09/2026",
    "title": "Auto-gestao de credenciais, temas pasteis e responsividade mobile/tablet",
    "highlights": [
      "✨ Auto-gestao de credenciais, temas pasteis e responsividade mobile/tablet"
    ]
  },
  {
    "version": "1.1.50",
    "date": "12/09/2026",
    "title": "Correcao da tela branca em receitas e simplificacao visual de termos duplos",
    "highlights": [
      "✨ Correcao da tela branca em receitas e simplificacao visual de termos duplos"
    ]
  },
  {
    "version": "1.1.49",
    "date": "12/09/2026",
    "title": "Motor de Impressao Isolada e Exportacao de PDFs Vetoriais em Alta Resolucao (...",
    "highlights": [
      "✨ Motor de Impressao Isolada e Exportacao de PDFs Vetoriais em Alta Resolucao (@react-pdf/renderer) e Automacao de Notas de Versao"
    ]
  },
  {
    version: "1.1.48",
    date: "11/09/2026",
    title: "Design Médico Limpo, Objetivo e Redução de Textos Explicativos",
    highlights: [
      "🧹 Design Médico Limpo: Otimização e redução de textos explicativos em todo o sistema para interface clínica ágil e sem ruídos.",
      "🩺 Foco no Fluxo de Atendimento: Painéis despoluídos priorizando a visualização rápida dos dados de diálise e evolução do paciente."
    ]
  },
  {
    version: "1.1.47",
    date: "11/09/2026",
    title: "Padronização Visual de Botões no Prontuário e Tipografia Ponderal",
    highlights: [
      "🎨 Padronização ergonômica: Harmonização dos botões de ação e abas no prontuário do paciente.",
      "⚖️ Tipografia de controle de peso: Refinamento visual dos cards de pesagem pré/pós diálise e cálculo de % PIDG."
    ]
  },
  {
    version: "1.1.46",
    date: "11/09/2026",
    title: "Boletim Educativo e Conquistas do Paciente com Impressão A4",
    highlights: [
      "🏆 Boletim de Saúde & Conquistas: Avaliação visual das metas laboratoriais e de peso do paciente em linguagem humana e acessível.",
      "📱 Integração com WhatsApp: Botão de compartilhamento instantâneo com formatação amigável para familiares e pacientes.",
      "🖨️ Prévia em Folha A4: Layout colorido e motivacional com mensagens personalizadas da equipe de enfermagem e nefrologia."
    ]
  },
  {
    version: "1.1.45",
    date: "11/09/2026",
    title: "Universalização do Importador de Laudos e Cadastro Hepático (TGP/TGO)",
    highlights: [
      "📑 Importador Universal: Máquina de estados de blocos para interpretação inteligente de laudos laboratoriais multi-formato.",
      "🧪 Monitoramento Hepático: Inclusão oficial dos exames TGP (ALT) e TGO (AST) no perfil laboratorial de vigilância dialítica."
    ]
  },
  {
    version: "1.1.44",
    date: "07/09/2026",
    title: "Central de Relatórios com 20 Relatórios Especializados (XLS/PDF) e Correção de Capitalização",
    highlights: [
      "📊 Nova Central de Relatórios: 20 relatórios clínicos e gerenciais categorizados em 5 áreas essenciais (Censo & Demografia, Acessos Vasculares, Metas Laboratoriais, Farmacoterapia e Transplante/SBN).",
      "📥 Exportação Dual em Alta Fidelidade: download instantâneo de planilhas Excel estruturadas (.xlsx) e geração de documentos timbrados em PDF/A4 para impressão oficial.",
      "🔍 Painel de Filtros Avançados: filtros por Unidade/Clínica, Turno, Escala Semanal, Tipo de Acesso, Transplante, Apenas c/ Alertas Críticos e Busca Livre por nome/CPF.",
      "🔠 Preservação da Capitalização do Paciente: correção definitiva que impedia a gravação do nome do paciente em caixa normal/mista após salvar edições."
    ]
  },
  {
    version: "1.1.43",
    date: "07/09/2026",
    title: "Receituário em 1 Única Folha A4 e Padronização Tipográfica ao Padrão do Sistema",
    highlights: [
      "📄 Garantia de impressão em 1 única folha A4: ajuste dimensional rigoroso com eliminação definitiva da quebra de página que empurrava a assinatura para a folha 2.",
      "🩺 Cabeçalho médico sempre visível: remoção de regras genéricas de ocultação no CSS de impressão que suprimiam o timbrado do médico.",
      "🎨 Padronização tipográfica e visual: histórico de receituários reformatado exatamente na mesma escala tipográfica, densidade, badges e botões da aba 'Evoluções Clínicas'.",
      "💊 Saneamento de fármacos: prevenção automática de duplicação de nomes de medicamentos (ex: 'Zolpidem Zolpidem') na importação e na exibição."
    ]
  },
  {
    version: "1.1.42",
    date: "07/09/2026",
    title: "Isolamento Estrito de Impressão A4, Layout Padrão CFM e Aba Simplificada",
    highlights: [
      "🖨️ Isolamento total da impressão de receituário: eliminação de todos os elementos de fundo do site, banners e barras de rolagem no PDF/A4.",
      "📄 Layout médico padrão CFM: receituário limpo, simples e objetivo, estritamente calibrado para 1 única folha sem excessos visuais.",
      "🎯 Alinhamento padrão da aba de receitas: botão '+ Nova Receita' reposicionado à direita no mesmo formato de 'Evoluções', além de atalho rápido '+ Receita' no topo do prontuário.",
      "✨ Interface limpa: remoção dos cards promocionais de opções, mantendo a tela do paciente despoluída e pronta para o histórico de receitas."
    ]
  },
  {
    version: "1.1.40",
    date: "07/09/2026",
    title: "Emissão de Receituário Médico, Controle Especial (2 Vias) e Impressão A4",
    highlights: [
      "📋 Nova aba e botão 'Receituário' na navegação clínica ao lado de Evoluções com contador dinâmico de receitas emitidas.",
      "⚡ Função 'Puxar Medicamentos Ativos' em 1 clique que importa prescrições em uso no paciente direto para o receituário sem redigitação.",
      "⚖️ Suporte integral aos modelos normativos CFM/ANVISA: Receita Simples (1 via), Controle Especial (2 vias - Portaria 344/98 com campos de Comprador/Farmácia), Antimicrobianos (2 vias - RDC 20/2011) e Alto Custo (LME/SUS).",
      "🖨️ Pré-visualização ao vivo em folha timbrada oficial A4 com regras avançadas de @media print e geração instantânea de PDF limpo.",
      "☁️ Persistência 100% Cloud Firestore com histórico de receitas emitidas, duplicação rápida para renovação e ações de exclusão segura."
    ]
  },
  {
    version: "1.1.34",
    date: "07/09/2026",
    title: "Gestão Financeira Dinâmica, Descontos Comerciais e Notas de Versão",
    highlights: [
      "💰 Sincronização em tempo real dos planos cadastrados na aba Financeiro com os formulários de cadastro e edição de médicos.",
      "🏷️ Novo campo de desconto comercial flexível (em R$ ou %) aplicável a cada cliente com cálculo automático do valor final cobrado.",
      "🔄 Modal de renovação atualizado com precificação dinâmica baseada nos planos ativos e suporte a desconto promocional.",
      "📜 Revisão e atualização completa do histórico de Notas de Versão (Release Notes) com todos os marcos evolutivos do sistema."
    ]
  },
  {
    version: "1.1.33",
    date: "07/09/2026",
    title: "Segurança de Licenças, Exclusão Administrativa e Base 100% Fictícia",
    highlights: [
      "🗑️ Ação de exclusão segura e definitiva de licenças médicas no Cloud Firestore com limpeza de vínculos e auditoria imutável.",
      "🚫 Remoção do botão de restauração da base no painel administrativo para proteger a integridade dos dados clínicos.",
      "🩺 Padronização rigorosa dos pacientes de demonstração do Dr. Marcelo Ramos para dados 100% indiscutivelmente fictícios e simulados."
    ]
  },
  {
    version: "1.1.32",
    date: "07/09/2026",
    title: "Harmonização Visual e Refinamento de Rótulos Clínicos",
    highlights: [
      "🎨 Harmonização visual: alinhamento ergonômico de seções no modal clínico e balanceamento estético do card de peso.",
      "✨ Limpeza de avisos redundantes e melhoria na densidade visual para acompanhamento ágil de pacientes."
    ]
  },
  {
    version: "1.1.31",
    date: "07/09/2026",
    title: "Estabilidade de Formulários e Resolução de Ícones",
    highlights: [
      "🔧 Correção e estabilização do modal de edição cadastral de pacientes e do formulário de pesagem pré/pós diálise.",
      "🛡️ Resolução de ícones e prevenção contra opções duplicadas em campos de seleção clínica."
    ]
  },
  {
    version: "1.1.30",
    date: "07/09/2026",
    title: "Transplante Renal, Controle de Peso (% PIDG) e Hemoculturas",
    highlights: [
      "🎗️ Módulo de transplante renal com badges clínicos coloridos, triagem e status em lista de espera.",
      "⚖️ Histórico e controle evolutivo de peso com percentual de ganho interdialítico (% PIDG) e alertas para > 4,5%.",
      "🧪 Catálogo dinâmico de alergias sincronizado em tempo real no Cloud Firestore.",
      "🩸 Módulo de hemoculturas e protocolo de Lock Terapia para vigilância de acessos vasculares e prevenção de bacteremia."
    ]
  },
  {
    version: "1.1.29",
    date: "02/09/2026",
    title: "Importador Inteligente Multi-formato (XLS, PDF, DOCX, Fotos)",
    highlights: [
      "📄 Importação inteligente de exames a partir de laudos laboratoriais em PDF, planilhas Excel (XLS), documentos e fotografias (OCR).",
      "🩺 Padronização de etiologias da DRC com seleção nefrológica padrão.",
      "📅 Ordenação cronológica decrescente automática no histórico laboratorial."
    ]
  },
  {
    version: "1.1.28",
    date: "02/09/2026",
    title: "Padronização de Acessos Vasculares e Ergonomia do Prontuário",
    highlights: [
      "💉 Conversão de campos de acesso vascular para seleção clínica rápida (FAV Braquiocefálica, Radiocefálica, CDL Permcath).",
      "📐 Harmonização dos layouts dos cards de diálise e parâmetros operacionais de fluxo sanguíneo e dialisato."
    ]
  },
  {
    version: "1.1.27",
    date: "01/09/2026",
    title: "Multi-Tenancy Rigoroso e Isolamento de Dados por Médico",
    highlights: [
      "🔒 Isolamento estrito de prontuários por doctorId no Cloud Firestore, garantindo privacidade e sigilo médico total.",
      "🚫 Bloqueio de acessos cruzados e listagem isolada para cada médico assinante ou residente."
    ]
  },
  {
    version: "1.1.26",
    date: "17/08/2026",
    title: "Landing Page de Alta Conversão & Checkout Self-Service",
    highlights: [
      "🌐 Lançamento da Landing Page institucional com apresentação moderna dos diferenciais da plataforma.",
      "💳 Checkout automatizado com integração de cobrança (Asaas / PIX), ativação imediata de 7 dias de Trial e onboarding instantâneo."
    ]
  },
  {
    version: "1.1.25",
    date: "16/08/2026",
    title: "Conformidade LGPD e Módulo Financeiro Interativo",
    highlights: [
      "🛡️ Adequação rigorosa às diretrizes da LGPD com auditoria imutável de acessos e impersonação no Cloud Firestore.",
      "💵 Módulo financeiro interativo para administração de planos, precificação e conectores de pagamento."
    ]
  },
  {
    version: "1.1.20",
    date: "15/08/2026",
    title: "Modernização do Prontuário Clínico com Abas Especializadas",
    highlights: [
      "📂 Reformulação completa do prontuário com abas dedicadas: Dados Clínicos, Histórico Laboratorial, Prescrições e Evoluções.",
      "🩺 Painel de adequação dialítica com cálculo de Kt/V e monitoramento de distúrbio mineral ósseo (PTH, Ca, P)."
    ]
  },
  {
    version: "1.1.14",
    date: "15/08/2026",
    title: "Gestão de Unidades e Multi-locais de Atuação Médica",
    highlights: [
      "🏢 Cadastro e gestão de múltiplas unidades de hemodiálise, hospitais de retaguarda e consultórios vinculados ao médico.",
      "👩‍⚕️ Indicação de Responsável Técnico (RT), turnos de diálise e telefones diretos da enfermagem."
    ]
  },
  {
    version: "1.1.12",
    date: "15/08/2026",
    title: "Painel Super Administrador SaaS & Gestão de Licenças",
    highlights: [
      "📊 Dashboard administrativo com métricas operacionais e financeiras SaaS: MRR, ARR, Churn Rate e contagem de assinantes.",
      "🔍 Trilha de auditoria em tempo real para rastreabilidade de todas as ações sensíveis no sistema."
    ]
  },
  {
    version: "1.1.10",
    date: "15/08/2026",
    title: "Arquitetura 100% Cloud (Firebase & Cloud Firestore)",
    highlights: [
      "☁️ Migração e conformidade plena com Cloud Firestore como fonte única da verdade (sem persistência local estática).",
      "⚡ Sincronização em tempo real via listeners nativos do Firestore para suporte multi-usuário."
    ]
  },
  {
    version: "1.1.6",
    date: "14/08/2026",
    title: "Catálogo de Medicamentos de Diálise & Alertas de Ciclos",
    highlights: [
      "💊 Catálogo especializado de medicamentos dialíticos (EPO, Noripurum, Sevelâmer, Paricalcitol, Sorcal).",
      "⏰ Alertas inteligentes de proximidade de término de ciclos de antimicrobianos e reposição férrica."
    ]
  },
  {
    version: "1.1.0",
    date: "13/08/2026",
    title: "Lançamento em Nuvem e Deploy Contínuo no Firebase Hosting",
    highlights: [
      "🚀 Entrada em produção oficial do NexAi-NEFRO no Firebase Hosting (https://nexai-nefro.web.app).",
      "🔄 Pipeline automatizado de releases com versionamento SemVer e sincronização remota com o GitHub."
    ]
  }
];
