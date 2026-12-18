# Registro de Mudanças (Changelog) - Nex-Ai.NEFRO

Todas as alterações, melhorias e correções deste projeto são documentadas neste arquivo de forma cronológica e versionada.

## [1.1.138] - 2026-12-18
### Alterações
- Move o exame anual de Alumínio (Al) do card de Distúrbio Mineral Ósseo para o card de Adequação Dialítica no prontuário, no formulário manual de exames e na ordem padrão do histórico

## [1.1.137] - 2026-12-18
### Alterações
- Adiciona suporte completo ao exame anual de Alumínio Sérico (Al / Alu em µg/L) no formulário manual (Metabolismo Ósseo), prontuário, histórico, gráfico de tendência, evolução mensal, relatórios e exportação XLSX
- Define metas nefrológicas do Alumínio (Al < 30 µg/L na meta, 30–60 atenção, > 60 crítico) e consolidação cumulativa no Firestore
- Amplia reconhecimento de siglas e formatos (< 10,0 µg/L, mcg/L, Al, Alu) nos importadores Labicon, Dialsist, Pardini, PDF e planilhas

## [1.1.136] - 2026-12-18
### Alterações
- Corrige mapeamento case-insensitive de todas as 33 colunas no parser Mapa Exames Dialsist (incluindo CaS, Cr, Glic, Hem G, Ferrit, Istr, Falc, Alb, VitD, Alu e HBsAg)
- Corrige alinhamento geométrico horizontal por intervalo de coluna no Dialsist, resolvendo troca HBsAg/Anti-HBs e perda de Anti-HBs Reagente
- Aplica parseExamNumber para suportar separador de milhar brasileiro (ex: 7.540,0) no parser Dialsist

## [1.1.135] - 2026-12-05
### Alterações
- Memoria persistente de laboratorios no Firestore, blindagem definitiva do parser Labicon e mesclagem inteligente por data

## [1.1.134] - 2026-11-14
### Alterações
- Enriquecimento de dados cadastrais, TRS e desfechos de 33 pacientes do Salao 1 da Dra Maria Tereza

## [1.1.133] - 2026-11-14
### Alterações
- Atualizacao cadastral, TRS e situacao clinica de 33 pacientes da Dra Maria Tereza

## [1.1.132] - 2026-11-14
### Alterações
- Importacao de 30 pacientes e 197 exames da Dra. Maria Tereza (Salao 3 2o Turno Seg Qua Sex DialiZe Betim)

## [1.1.131] - 2026-11-09
### Alterações
- Integracao de sessoes de hemodialise duracao banho e controle ponderal da folha de sala DialiZe Betim

## [1.1.130] - 2026-11-09
### Alterações
- Atualizacao cadastral dos 30 pacientes da Dra. Maria Tereza com historico dialitico e tempos de TRS

## [1.1.129] - 2026-11-09
### Alterações
- Importacao de 37 pacientes e 513 exames laboratoriais do Dialsist para Dra. Maria Tereza

## [1.1.128] - 2026-11-09
### Alterações
- Criacao de acesso e licenca para Dra. Maria Tereza (Dialize Betim)

## [1.1.127] - 2026-11-07
### Alterações
- Correção cirúrgica no parser do Labicon: leitura de cálcio, fósforo, ureia, sódio, potássio e glicemia

## [1.1.126] - 2026-10-24
### Alterações
- Correcao no salvamento do calculo de Kt/V e eliminacao de estimativa automatica no laudo

## [1.1.125] - 2026-10-24
### Alterações
- Seletor com 3 niveis de fonte no Boletim de Saude e alternancia compacta Grafico e Lista no Controle Ponderal
- Homologacao do layout LABICON para laudos de rotina e apoio DB com testes de cobertura

## [1.1.124] - 2026-10-21
### Alterações
- Padronizacao da aba Acesso sem indicadores extras, alertas de topo discretos e compactos no prontuario e eliminacao de simbolos duplos de mais nos botoes

## [1.1.123] - 2026-10-17
### Alterações
- \ feat: modulo consultorio completo com gerador de documentos e gestao financeira\

## [1.1.122] - 2026-10-17
### Alterações
- Atualizacao da landing page com modulos de evolucao mensal simplificada, LME padrao SUS, novo boletim com letramento visual, calculadora Kt/V Daugirdas e portabilidade total

## [1.1.121] - 2026-10-16
### Alterações
- Homologacao avancada do layout LABICON com suporte a laudos multi-paginas e apoio DB

## [1.1.120] - 2026-10-14
### Alterações
- Correcao de importacao de Sparkles no DoctorDashboard

## [1.1.119] - 2026-10-14
### Alterações
- Remocao de rotulos desnecessarios e portabilidade como ultima opcao no perfil

## [1.1.118] - 2026-10-14
### Alterações
- Correcao no leitor de Anti-HBs e Ureia Pos Labicon; Calculadora clinica de Kt/V sp Daugirdas 2a geracao com pesos; Diferenciacao de Permcath sem agulha com conexao Luer-Lock

## [1.1.117] - 2026-10-14
### Alterações
- Busca automática da clínica no cadastro do paciente em receitas, boletins e documentos

## [1.1.116] - 2026-10-10
### Alterações
- Logomarca oficial do Dr. Marcelo, cenarios clinicos com casos fora da meta para evolucao e redesign do grafico de peso

## [1.1.115] - 2026-10-10
### Alterações
- Automação no disparo de novidades por e-mail e novo visual com categorias de melhorias

## [1.1.114] - 2026-10-10
### Alterações
- feat: atualizacao dos ranges laboratoriais de PTH, Ferritina e IST

## [1.1.113] - 2026-10-10
### Alterações
- feat: consolidacao automatica e exibicao do ultimo resultado de cada exame na evolucao mensal

## [1.1.112] - 2026-10-09
### Alterações
- Correcao da geracao de evolucao medica e botao de copia rapida para prontuario

## [1.1.111] - 2026-10-09
### Alterações
- Personalização modular de evolução médica por médico e cockpit universal de auditoria

## [1.1.110] - 2026-10-09
### Alterações
- Evolução médica mensal inteligente com checklist de conformidade e impressão formal A4

## [1.1.109] - 2026-10-09
### Alterações
- feat: logomarca medica no perfil com emissao em relatorios PDF e planilhas Excel exceto LME

## [1.1.108] - 2026-10-08
### Alterações
- feat: modulo consultorio saas fase 1 com agenda medica e controle no painel admin

## [1.1.107] - 2026-10-08
### Alterações
- feat: remover informacao duplicada na importacao e otimizar modal de laboratorios homologados com siglas e busca

## [1.1.106] - 2026-10-08
### Alterações
- fix: importar useMemo em LmePatientSection resolvendo ReferenceError em producao

## [1.1.105] - 2026-10-08
### Alterações
- feat: padronizacao de design nas abas Acesso e LME e ordenacao personalizada de exames no Firestore

## [1.1.104] - 2026-10-08
### Alterações
- Ajuste de micro espaçamento em alertas de ciclo encerrado, correção de overflow no card de controle ponderal e reposicionamento estratégico dos cards de transplante e controle ponderal no prontuário

## [1.1.103] - 2026-10-07
### Alterações
- Homologação e importação automática de laudos laboratoriais do DB Diagnósticos

## [1.1.102] - 2026-10-07
### Alterações
- Adiciona exibicao e rastreio de TGP e TGO no historico cronologico de exames com badges de metas clinicas, graficos e exportacao

## [1.1.101] - 2026-10-05
### Alterações
- Adiciona recurso completo de Portabilidade e Backup Clínico no Perfil: exportação integral e personalizada de prontuários em planilhas Excel (.xlsx) multi-abas e dossiês PDF vetoriais em alta resolução

## [1.1.100] - 2026-10-04
### Alterações
- Correção de espaçamento entre rótulos e valores com dois pontos nos cards de acesso vascular e vigilância clínica

## [1.1.99] - 2026-10-04
### Alterações
- Base de demonstração do Dr. Marcelo 100% preenchida com consistência clínica em todos os módulos (LME, acessos, receitas, pesos, transplante e anticoagulação)

## [1.1.98] - 2026-10-04
### Alterações
- Nova aba Acesso com histórico completo de intervenções cirúrgicas e manutenções vasculares no prontuário

## [1.1.97] - 2026-09-30
### Alterações
- Correcao do erro ReferenceError useMemo e ordenacao de hooks no prontuario

## [1.1.96] - 2026-09-29
### Alterações
- Correcao critica no prontuario: renderizacao condicional de modais e blindagem total de datas e hooks

## [1.1.95] - 2026-09-29
### Alterações
- Correcao critica de blindagem no prontuario: normalizacao de datas de exames laboratoriais e prevencao de falhas em dados Firestore

## [1.1.94] - 2026-09-29
### Alterações
- Blindagem do importador de laudos Labicon e correcao do worker local do PDF

## [1.1.93] - 2026-09-29
### Alterações
- Painel laboratorial consolidando ultimo resultado valido de cada exame coletado

## [1.1.92] - 2026-09-29
### Alterações
- Boletim Visual: frases e dicas condicionadas estritamente a opcao Exibir com ajuste compacto de altura do card

## [1.1.91] - 2026-09-29
### Alterações
- Icones ludicos precisos no Boletim Visual: substituicao de escudos por osso, prato com comida, copo de agua, termometro, maca, bateria e folha

## [1.1.90] - 2026-09-29
### Alterações
- Implementação do Boletim Visual Lúdico para pacientes com baixa instrução

## [1.1.89] - 2026-09-28
### Alterações
- feat: inclusao e edicao de prescricoes no Boletim de Saude com gravacao de historico

## [1.1.88] - 2026-09-28
### Alterações
- Melhorias no Boletim: titulo com nome do exame, layout compacto e dicas pontuais por exame

## [1.1.87] - 2026-09-28
### Alterações
- Novo Dossie Completo de LME padrao Farmacia de Minas (SES-MG) com 9 folhas oficiais

## [1.1.86] - 2026-09-27
### Alterações
- Seguranca Multi-Tenant: isolamento absoluto por medico na Central de Relatorios e historico de desligamentos

## [1.1.85] - 2026-09-27
### Alterações
- Central de Relatorios: simplificacao radical de microcopy, expansao para 26 relatorios com LME Alto Custo, Anticoagulacao, Gasometria e Acido-Basico, Desligamentos, Sorologias e Convenios, alem de Calcio Corrigido e UR%

## [1.1.84] - 2026-09-26
### Alterações
- Boletim de Saude Personalizado: expansao do catalogo nefrologico completo, dicas customizadas por exame, orientacao medica em branco por padrao com textos rapidos e visualizacao dinamica em tempo real

## [1.1.83] - 2026-09-26
### Alterações
- Alinhamento e correcao do Boletim de Saude: eliminacao de sobreposicao de texto no PDF, correcao de glifo de trofeu com SVGs vetoriais nativos, remocao de Meta: Meta: duplicado e padronizacao visual identica entre tela, impresso, PDF e WhatsApp

## [1.1.82] - 2026-09-25
### Alterações
- Reorganização clínica dos exames laboratoriais: DMO com Fosfatase Alcalina e cálculo de Cálcio Corrigido pela Albumina, Gasometria/Equilíbrio Ácido-Básico, Adequação Dialítica com Kt/V, Ureia Pré/Pós e UR%, Nutrição & Inflamação com Albumina e PCR, e destaque à Hemoglobina Glicada (HbA1c).

## [1.1.81] - 2026-09-24
### Alterações
- \ Telemetria SaaS com exclusao de dr-marcelo resolucao do double-login no admin parcelamento flexivel e notificacoes de release por email com periodicidade configuravel\

## [1.1.80] - 2026-09-24
### Alterações
- Implementado seletor multi-visualização no Histórico de Coletas: Tabela padrão, Tendência gráfica, Cards em timeline e Matriz de Metas

## [1.1.79] - 2026-09-24
### Alterações
- Adicionado campo CNS ao cadastro médico e LME; atualização dos status de transplante para Contraindicação Provisória e Definitiva

## [1.1.78] - 2026-09-23
### Alterações
- Adiciona link de checkout Asaas para o Plano Mensal

## [1.1.77] - 2026-09-23
### Alterações
- Otimização mobile da landing page sem overflow; Ajuste do teste grátis com ambiente limpo; Adição de canal WhatsApp para Conta Demonstração

## [1.1.76] - 2026-09-23
### Alterações
- Suporte a PWA para instalacao no celular e tablet com icone oficial; Atualizacao do plano anual para R$ 590 com link direto do Asaas

## [1.1.75] - 2026-09-23
### Alterações
- \ Substituicao da opcao obito pelo modulo de Desligamento de Paciente com catalogo de motivos de saida\

## [1.1.74] - 2026-09-23
### Alterações
- \ Refinamento de microcopy nos modais e secao de LME sem barras ou caracteres compostos\

## [1.1.73] - 2026-09-23
### Alterações
- \ Design refinado: espacamento do paciente grid 3 colunas preenchido e regra de poucas palavras em todo o sistema\

## [1.1.72] - 2026-09-23
### Alterações
- Implementacao do Smart Lab Registry permanente no Firestore, homologacao completa do LABICON Laboratorio e catalogo transparente de laboratorios

## [1.1.71] - 2026-09-22
### Alterações
- Implementacao completa do modulo de LME e medicamentos de alto custo SUS/CEAF com auditor PCDT e gerador de PDF oficial

## [1.1.70] - 2026-09-22
### Alterações
- Correcao da rolagem na tela de conferencia de importacao de exames e fixacao do rodape com botao confirmar

## [1.1.69] - 2026-09-22
### Alterações
- Retirada de paciente por obito e suporte ao Mapa Exames Dialsist com reconhecimento de nomes abreviados

## [1.1.68] - 2026-09-21
### Alterações
- importacao de 30 pacientes Dialsist para Dr. Danrley e suporte a CPF e Convenio

## [1.1.67] - 2026-09-21
### Alterações
- Suporte aprimorado para importação de laudos laboratoriais do Labicon com aprendizado inteligente de layout e exames nefrológicos

## [1.1.66] - 2026-09-20
### Alterações
- Atualizacao da Landing Page com novas funcionalidades de Heparina, Receituario em 2 Vias, Boletim e Transplante

## [1.1.65] - 2026-09-20
### Alterações
- Fix: ancoragem do rodape e bloco final da receita na base da folha A4 ao imprimir

## [1.1.64] - 2026-09-20
### Alterações
- Padronizacao da barra de acoes e cabecalho em todas as contas de clientes e demonstracao

## [1.1.63] - 2026-09-20
### Alterações
- Correcao da exibicao do medicamento no PDF e padronizacao do formato da receita entre Baixar PDF e Imprimir

## [1.1.62] - 2026-09-20
### Alterações
- Melhoria de design, espacamento e correcao de selecao de 40mg/20mg na anticoagulacao

## [1.1.61] - 2026-09-20
### Alterações
- Implementacao do controle de heparina e anticoagulacao na hemodialise nos cards, tabela, modal e perfil do paciente

## [1.1.60] - 2026-09-20
### Alterações
- Unificacao dos botoes de Transplante (Prontidao Tx e Laudo Tx) em menu inteligente no prontuario

## [1.1.59] - 2026-09-20
### Alterações
- Unificacao dos botoes Prescrever e + Receita em um menu suspenso inteligente de Prescricao

## [1.1.58] - 2026-09-20
### Alterações
- Melhorias no Boletim Educativo do Paciente: selecao interativa de exames, live preview A4 e conduta medica com presets

## [1.1.57] - 2026-09-14
### Alterações
- Base de demonstracao hiper-realista: 60 pacientes completos em 3 clinicas, perfil atualizado do Dr. Marcelo e sincronizacao automatica no Cloud Firestore

## [1.1.56] - 2026-09-12
### Alterações
- Suporte e aprendizado ao modelo de laudos do Laboratório Paula Castro

## [1.1.55] - 2026-09-12
### Alterações
- Correcao da centralizacao do simbolo de nefrologia no cubo 3D e eliminacao do glitch quadrado no hover do Ai

## [1.1.54] - 2026-09-12
### Alterações
- Centralizacao do nome no login e inclusao do simbolo de nefrologia no centro da logomarca 3D

## [1.1.53] - 2026-09-12
### Alterações
- Nova identidade visual e logomarca 3D interativa com efeito hover e padronizacao global do nome Nex-Ai.NEFRO

## [1.1.52] - 2026-09-12
### Alterações
- Indicadores laboratoriais tricolores e badges compactos no historico de coletas

## [1.1.51] - 2026-09-12
### Alterações
- Auto-gestao de credenciais, temas pasteis e responsividade mobile/tablet

## [1.1.50] - 2026-09-12
### Alterações
- Correcao da tela branca em receitas e simplificacao visual de termos duplos

## [1.1.49] - 2026-09-12
### Alterações
- Motor de Impressao Isolada e Exportacao de PDFs Vetoriais em Alta Resolucao (@react-pdf/renderer) e Automacao de Notas de Versao

## [1.1.48] - 2026-09-11
### Alterações
- Otimizacao e reducao de textos explicativos em todo o sistema para design medico limpo e objetivo

## [1.1.47] - 2026-09-11
### Alterações
- Padronizacao visual dos botoes de acao no perfil do paciente e ajuste na tipografia do card de controle ponderal

## [1.1.46] - 2026-09-11
### Alterações
- Boletim Educativo e Conquistas do Paciente com impressao A4 colorida, frases de incentivo e dicas praticas para todas as idades

## [1.1.45] - 2026-09-11
### Alterações
- Universalizacao do importador de laudos em PDF com maquina de estados de blocos e cadastro dos exames hepaticos TGP e TGO

## [1.1.44] - 2026-09-08
### Alterações
- Central de 20 relatórios clínicos e gerenciais com filtros avançados e exportação XLS/PDF e correção da capitalização do paciente

## [1.1.43] - 2026-09-08
### Alterações
- Garante impressão em 1 única folha A4 e padroniza tipografia e layout do histórico ao padrão de Evoluções Clínicas

## [1.1.42] - 2026-09-08
### Alterações
- Isolamento estrito de impressão A4 em folha única, padrão CFM limpo sem scrollbars, alinhamento do botão Nova Receita à direita e remoção dos cards de opções

## [1.1.41] - 2026-09-07
### Alterações
- Padroniza modal de receita com o layout do sistema e calibra impressao estritamente para 1 folha A4

## [1.1.40] - 2026-09-07
### Alterações
- Adiciona modulo de emissao de receituario medico ao lado de Evolucoes com suporte a controle especial 2 vias e impressao A4

## [1.1.39] - 2026-09-07
### Alterações
- Correção do botão do plano anual e implementação do benefício de migração inicial VIP (PDF/XLS)

## [1.1.38] - 2026-09-07
### Alterações
- Ajuste de texto no FAQ de segurança para Tecnologia Google e validação visual de preços

## [1.1.37] - 2026-09-07
### Alterações
- Correção visual definitiva dos cards de preços, espaçamento e FAQ na Landing Page

## [1.1.36] - 2026-09-07
### Alterações
- Ajusta layout do FAQ, alinhamento e espaçamento nos cards de preço e substitui menções ao Firebase por Tecnologia Google

## [1.1.35] - 2026-09-07
### Alterações
- Atualiza a landing page com importador de exames, valores dinâmicos dos planos, botão do WhatsApp e link da versão funcional

## [1.1.34] - 2026-09-07
### Alterações
- Sincronizacao dinamica de planos da aba financeiro, modulo de desconto comercial e atualizacao completa das notas de versao v1.1.34

## [1.1.33] - 2026-09-07
### Alterações
- Remocao do medico de teste Dr. Rodrigo Castro, adicao de exclusao de licencas no Admin, remocao do botao Restaurar Base e padronizacao dos 6 pacientes de demonstracao para dados 100% ficticios no Firestore

## [1.1.32] - 2026-09-07
### Alterações
- Harmonizacao visual: alinhamento de rotulos e secoes no modal, remocao de aviso tecnico de alergia e balanceamento do card de peso

## [1.1.31] - 2026-09-07
### Alterações
- Correção do modal de edição e do modal de pesagem: resolução de ícone não importado e remoção de opções duplicadas com crash no formulário

## [1.1.30] - 2026-09-07
### Alterações
- Adiciona status de transplante com badges clínicos, histórico e controle evolutivo de peso (% PIDG), catálogo dinâmico de alergias no Firestore, edição integral de dados clínicos, evolução com internação e módulo de hemoculturas e lock terapia

## [1.1.29] - 2026-09-02
### Alterações
- Etiologia da DRC com selecao nefrologica padrao, ordenacao cronologica decrescente de exames e importador inteligente multi-formato (XLS, PDF, DOCX, Fotos)

## [1.1.28] - 2026-09-02
### Alterações
- Conversão de campos de acesso vascular para seleção e harmonização de layout

## [1.1.27] - 2026-09-01
### Alterações
- Correção de segurança e multi-tenancy: isolamento estrito de pacientes por doctorId no Cloud Firestore, listagem vazia para novas contas médicas e bloqueio de acesso não autorizado

## [1.1.26] - 2026-08-17
### Alterações
- Lançamento da Landing Page de Vendas de Alta Conversão, Checkout Self-Service com Asaas/PIX, Trial 7 Dias e Onboarding Instantâneo

## [1.1.25] - 2026-08-16
### Alterações
- Adequação LGPD no painel admin, simplificação de textos para 1 palavra e módulo financeiro interativo com Firestore

## [1.1.24] - 2026-08-16
### Alterações
- Eliminação de loop de renderização em modais de pacientes e restauração completa da navegação do botão voltar

## [1.1.23] - 2026-08-16
### Alterações
- Correção do botão voltar ao painel de pacientes, remoção do termo Ronda de Hemodiálise e correção da abertura da edição de evolução clínica

## [1.1.22] - 2026-08-16
### Alterações
- Adiciona auto organizacao clicavel nas colunas da tabela e simplifica abas e cabecalhos para palavra unica

## [1.1.21] - 2026-08-16
### Alterações
- Ajuste de espacamento dos icones e simplificacao dos botoes superiores para palavra unica

## [1.1.20] - 2026-08-15
### Alterações
- Reformulacao completa do Prontuario com abas clinicas, exames balanceados e registro de evolucoes

## [1.1.19] - 2026-08-15
### Alterações
- Adiciona 3 modos de visualizacao, migra pacientes para Dialize Betim e simplifica rotulos do sistema

## [1.1.18] - 2026-08-15
### Alterações
- Corrige persistencia do currentUser no login e compatibilidade de senhas

## [1.1.17] - 2026-08-15
### Alterações
- Forca redirecionamento para login quando sem sessao e remove fallbacks visuais

## [1.1.16] - 2026-08-15
### Alterações
- Corrige tela de carregamento infinito do Auth

## [1.1.15] - 2026-08-15
### Alterações
- Corrige vazamento de sessao F5 e redesign locais de atuacao

## [1.1.14] - 2026-08-15
### Alterações
- Implementa edicao de locais de atuacao, pausa/desativacao sem perda de dados, registro de RT e contato de enfermagem no Firestore

## [1.1.13] - 2026-08-15
### Alterações
- Implementa gestao de multi-locais de atuacao medica (clinicas/hospitais), vinculo dinamico no cadastro de pacientes e filtro por unidade no dashboard

## [1.1.12] - 2026-08-15
### Alterações
- Implementa modernizacao completa do Painel Super Administrador: Modelo de licencas com CRM/CPF/Vigencia, metricas SaaS (MRR/ARR/Churn), auditoria de impersonacao no Firestore e seguranca sem senhas em tela

## [1.1.11] - 2026-08-15
### Alterações
- Corrige autenticacao na nuvem para suportar contas administrativas, medicas e Firestore com resiliencia total

## [1.1.10] - 2026-08-15
### Alterações
- Adequacao estrita para arquitetura 100% Cloud: integracao com Firebase Auth e Firebase Storage, remocao total de localStorage e eliminacao de persistencia JSON local

## [1.1.9] - 2026-08-15
### Alterações
- Ajusta subtítulo para Gestão Nefrológica e remove bloco de acessos rápidos da tela de login

## [1.1.8] - 2026-08-14
### Alterações
- Adiciona conta de demonstracao completa do Dr. Marcelo Ramos, gestao de medicos no Admin e pacientes clinicos de teste no Firestore

## [1.1.7] - 2026-08-14
### Alterações
- Remove campos redundantes de medicamentos do modal de exames e adiciona painel laboratorial nefrologico completo

## [1.1.6] - 2026-08-14
### Alterações
- Adiciona gestao dinamica de medicamentos com catalogo de dialise e alertas visuais de termino de ciclo

## [1.1.5] - 2026-08-14
### Alterações
- Adequacao terminologica para Notas de Versao e posicionamento centralizado no cabecalho

## [1.1.4] - 2026-08-14
### Alterações
- Melhoria de ergonomia visual no botao voltar, paleta de tons pasteis para quadros clinicos e modal interativo de evolucoes do sistema

## [1.1.3] - 2026-08-14
### Alterações
- Cadastro completo do médico, gestão de pacientes com dados clínicos e lançamento/edição de histórico de exames laboratoriais

## [1.1.2] - 2026-08-14
### Alterações
- Atualizacao de identidade visual: NexAi-NEFRO - Gestao Nefrologica, novo icone renal e versao 1.1.2 no login

## [0.1.2] - 2026-08-14
### Alterações
- Ajuste e validacao do pipeline de entrega continua

## [0.1.1] - 2026-08-14
### Alterações
- Implementação de regras de arquitetura, versionamento automático, changelog e sincronização com GitHub

## [0.1.0] - 2026-08-13
### Adicionado
- Integração completa com o **Firebase** e **Cloud Firestore** no projeto `nexai-nefro`.
- Carga de dados inicial de 53 pacientes com acessos vasculares, exames laboratoriais e medicamentos para a nuvem.
- Dashboard médico conectado em tempo real ao Firestore.
- Perfil detalhado de paciente com alertas de exames fora da meta (Hb < 10, PTH > 600).
- Publicação online no **Firebase Hosting** (`https://nexai-nefro.web.app`).
- Sistema de versionamento automático integrado ao ciclo de deploy e GitHub.
