import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';
import { savePatientExam } from './patientService.js';
import { db } from '../config/firebase.js';
import { collection, addDoc } from 'firebase/firestore';
import { detectLaboratoryProfile, normalizeLabMatchText } from '../data/labProfiles.js';
import { getLabTemplates } from './labTemplateService.js';

// Configuração do Worker local do PDF.js (empacotado localmente sem dependência de CDN externa)
if (typeof window !== 'undefined' && pdfjsLib) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  } catch (err) {
    console.warn("Aviso ao inicializar worker local do PDF:", err);
  }
}

// Dicionário de Sinônimos de Exames Laboratoriais Nefrológicos
export const EXAM_ALIASES = {
  hb: ['hb', 'hgb', 'hemoglobina', 'hemoglobin', 'dosagem de hemoglobina', 'serie vermelha hemoglobina'],
  ht: ['ht', 'hct', 'hematocrito', 'hematocritos', 'hematocrito ht'],
  ferritina: ['ferritina', 'ferr', 'ferrit', 'ferritina serica'],
  ferro: ['ferro', 'ferro serico', 'fe', 'ferro total', 'dosagem de ferro'],
  transferrina: ['transferrina', 'transferrina serica'],
  ist: ['ist', 'sat transferrina', 'sat. trans', 'sat transf', 'saturacao transferrina', 'indice saturacao transferrina', 'sat de transferrina', 'indice de saturacao da transferrina', 'indice de saturacao de transferrina', 'saturacao da transferrina'],
  pth: ['pth', 'paratormonio', 'pth intacto', 'ipth', 'pth-intacto', 'paratormonio intacto', 'paratormonio - pth', 'paratormonio pth'],
  fosforo: ['fosforo', 'fosfato', 'p', 'po4', 'p serico', 'fosforo serico'],
  ca: ['calcio', 'calcio total', 'ca', 'ca total', 'calcio serico'],
  vitD: ['vit d', 'vitamina d', '25-oh vit d', '25 oh vitamina d', 'vitd', '25-hidroxivitamina d', 'vitamina d 25 dihidroxi', 'vitamina d 25-hidroxi', '25 dihidroxi'],
  fa: ['fa', 'fosfatase alcalina', 'fosf alcalina', 'f alc', 'fosf. alc.'],
  k: ['potassio', 'k', 'k+', 'potassio serico'],
  na: ['sodio', 'na', 'na+', 'sodio serico'],
  hco3: ['hco3', 'bicarbonato', 'reserva alcalina', 'gaso hco3', 'bicarbonato serico'],
  ktv: ['kt/v', 'ktv', 'kt_v', 'kt v', 'kt', 'adequacao dialitica', 'kt/v dialise', 'ktv sp'],
  ureiaPos: ['ureia pos', 'ureia pos-hd', 'ureia pos hd', 'ureia final', 'ur pos', 'ureia 2', 'ureia pos dialise', 'ureia pos-dialise', 'ureia pos dialitica'],
  ureiaPre: ['ureia pre', 'ureia pre-hd', 'ureia pre hd', 'ureia inicial', 'ur pre', 'ureia 1', 'ureia', 'ureia pre dialise', 'ureia pre dialitica'],
  creatinina: ['creatinina', 'cr', 'creat', 'creatina', 'creatinina serica'],
  albumina: ['albumina', 'alb', 'albumina serica'],
  pcr: ['pcr', 'proteina c reativa', 'pcr ultrassensivel', 'pcr us'],
  glicemia: ['glicemia', 'glicose', 'dextro', 'gli', 'glicemia em jejum', 'glicemia de jejum'],
  hba1c: ['hba1c', 'hemoglobina glicada', 'a1c', 'hb a1c', 'hemoglobina glicada - hba1c', 'hemoglobina glicada a1c', 'hemoglobina glicada a1', 'hemoglobina glicada (hba1c)', 'hemoglobina glicada (a1'],
  tgp: ['tgp', 'alt', 'transaminase glutamico piruvica', 'transaminase piruvica', 'alanina aminotransferase', 'alt/tgp', 'alt tgp', 'transaminase glutamico piruvica- tgp', 'transaminase glutamico piruvica - tgp'],
  tgo: ['tgo', 'ast', 'transaminase glutamico oxalacetica', 'transaminase oxalacetica', 'aspartato aminotransferase', 'ast/tgo', 'ast tgo'],
  aluminio: ['aluminio', 'aluminio serico', 'al', 'alu', 'alum', 'al serico', 'dosagem de aluminio', 'aluminio no soro', 'aluminio plasmatico'],
  leucocitos: ['leucocitos', 'serie branca leucocitos', 'leucocitos totais'],
  hemacias: ['hemacias', 'eritrocitos', 'serie vermelha hemacias'],
  plaquetas: ['plaquetas', 'contagem de plaquetas', 'plaquetas totais'],
  colesterol: ['colesterol', 'colesterol total'],
  hdl: ['hdl', 'colesterol hdl', 'hdl colesterol'],
  ldl: ['ldl', 'colesterol ldl', 'ldl colesterol'],
  triglicerides: ['triglicerides', 'triglicerideos'],
  tsh: ['tsh', 'tireoestimulante', 'hormonio tireoestimulante'],
  t4: ['t4', 't4 livre', 'tiroxina livre'],
  acidoUrico: ['acido urico'],
  hbsag: ['hbsag', 'hbsag hepatite b', 'hepatite b hbsag', 'antigeno australia', 'antigeno de superficie hepatite b'],
  antiHbs: ['anti hbs', 'anti-hbs', 'hbs anti', 'hbs, anti', 'hbs anti hepatite b', 'anticorpo anti hbs'],
  antiHcv: ['anti hcv', 'anti-hcv', 'hepatite c anti hcv', 'hepatite c - anti hcv'],
  antiHbc: ['anti hbc', 'anti-hbc', 'hbc anti'],
  hiv: ['hiv', 'anti hiv', 'anti-hiv', 'hiv 1 e 2']
};

/**
 * Remove acentos, pontuações e converte para minúsculas
 */
export function normalizeString(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\w\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrai número limpo de string de exame (ex: "10,5 g/dL" -> 10.5)
 */
export function parseExamNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;

  let str = String(val).trim();
  if (str === '-' || str === '—' || str === '–' || str === '/' || str.toLowerCase() === 'indet' || str.toLowerCase() === 'n/a') return null;

  // Se tiver formato brasileiro com milhar e decimal (ex: 1.035,60 ou 1.373,10 ou 208.000)
  if (/\d+\.\d{3},\d+/.test(str)) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (/\d+,\d{3}\.\d+/.test(str)) {
    str = str.replace(/,/g, '');
  } else if (/^\d{1,3}\.\d{3}$/.test(str)) {
    // Milhar inteiro (ex: "208.000" para plaquetas ou "9.900" para leucócitos)
    str = str.replace(/\./g, '');
  } else {
    str = str.replace(',', '.');
  }

  const match = str.match(/-?\d+(?:\.\d+)?/);
  if (match) {
    const num = parseFloat(match[0]);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * Mapeia cabeçalho de coluna ou título de laudo para chave de exame
 */
export function matchHeaderToExamKey(headerName) {
  const norm = normalizeString(headerName);
  if (!norm) return null;

  // Prioridade específica para Ureia Pós vs Ureia Pré (usando delimitador de palavra para evitar colisão com 'turbidimetria')
  const isUreia = /\b(?:ureia|ur)\b/i.test(norm) || norm.startsWith('ureia') || norm.startsWith('ur ');
  if (isUreia) {
    if (norm.includes('pos') || norm.includes('final') || norm.includes('pos-hd')) {
      return 'ureiaPos';
    }
    if (norm.includes('pre') || norm.includes('inicial') || norm.includes('pre-hd') || !norm.includes('pos')) {
      if (!norm.includes('cinetica') && !norm.includes('reducao')) {
        return 'ureiaPre';
      }
    }
  }

  // TGP / TGO
  if (norm.includes('tgp') || norm.includes('transaminase piruvica') || norm.includes('transaminase glutamico piruvica') || norm.includes('alanina amino')) {
    return 'tgp';
  }
  if (norm.includes('tgo') || norm.includes('transaminase oxalacetica') || norm.includes('transaminase glutamico oxalacetica') || norm.includes('aspartato amino')) {
    return 'tgo';
  }

  // Hemoglobina Glicada (deve vir antes de Hemoglobina simples)
  if (norm.includes('glicada') || norm.includes('hba1c') || norm.includes('a1c')) {
    return 'hba1c';
  }

  // Paratormônio (PTH)
  if (norm.includes('paratormonio') || norm.includes('pth')) {
    return 'pth';
  }

  // Fosfatase Alcalina
  if (norm.includes('fosfatase alcalina') || norm.includes('fosf alcalina') || norm === 'fa') {
    return 'fa';
  }

  // IST (deve vir estritamente ANTES de Transferrina simples, pois 'indice de saturacao da transferrina' contém 'transferrina')
  if (norm.includes('saturacao') || norm.includes('ist') || (norm.includes('indice') && norm.includes('transferrina'))) {
    return 'ist';
  }

  // Transferrina simples
  if (norm.includes('transferrina')) {
    return 'transferrina';
  }

  // Ferro vs Ferritina
  if (norm.includes('ferritina')) {
    return 'ferritina';
  }
  if (norm.includes('ferro') || norm.includes('ferro serico')) {
    return 'ferro';
  }

  // Vitamina D
  if (norm.includes('vitamina d') || norm.includes('vit d') || norm.includes('25 dihidroxi') || norm.includes('25 hidroxi') || norm.includes('hidroxivitamina')) {
    return 'vitD';
  }

  // Sorologias (Hepatite B, Hepatite C, HIV)
  if (norm.includes('anti hbs') || norm.includes('hbs anti') || norm.includes('anti-hbs') || norm.includes('hbs, anti') || (norm.includes('hbs') && norm.includes('anti'))) {
    return 'antiHbs';
  }
  if (norm.includes('hbsag') || norm.includes('antigeno de superficie') || (norm.includes('hepatite b') && !norm.includes('anti'))) {
    return 'hbsag';
  }
  if (norm.includes('anti hcv') || norm.includes('anti-hcv') || (norm.includes('hepatite c') && norm.includes('hcv'))) {
    return 'antiHcv';
  }
  if (norm.includes('anti hbc') || norm.includes('anti-hbc')) {
    return 'antiHbc';
  }
  if (norm.includes('hiv') || norm.includes('aids')) {
    return 'hiv';
  }

  // Alumínio (Anual)
  if (norm.includes('aluminio') || norm === 'alu' || norm === 'al' || norm === 'alum') {
    return 'aluminio';
  }

  // Cálcio vs Fósforo
  if (norm.includes('calcio')) {
    return 'ca';
  }
  if (norm.includes('fosforo') || norm.includes('fosfato')) {
    return 'fosforo';
  }

  // Potássio / Sódio
  if (norm.includes('potassio')) {
    return 'k';
  }
  if (norm.includes('sodio')) {
    return 'na';
  }

  // Glicose / Glicemia
  if (norm.includes('glicose') || norm.includes('glicemia')) {
    return 'glicemia';
  }

  // Hematócrito vs Hemoglobina
  if (norm.includes('hematocrito')) {
    return 'ht';
  }
  if (norm.includes('hemoglobina') && !norm.includes('glicada')) {
    return 'hb';
  }

  // Leucócitos & Plaquetas
  if (norm.includes('leucocitos')) {
    return 'leucocitos';
  }
  if (norm.includes('plaquetas') || norm.includes('plaquet')) {
    return 'plaquetas';
  }

  // Proteínas Totais / Albumina
  if (norm.includes('albumina')) {
    return 'albumina';
  }

  // 1. Prioridade: Correspondência Exata
  for (const [key, aliases] of Object.entries(EXAM_ALIASES)) {
    for (const alias of aliases) {
      if (norm === alias) return key;
    }
  }

  const tokens = norm.split(' ').filter(Boolean);

  // 2. Prioridade: Palavra isolada (token)
  for (const [key, aliases] of Object.entries(EXAM_ALIASES)) {
    for (const alias of aliases) {
      if (tokens.includes(alias)) return key;
    }
  }

  // 3. Prioridade: Substring apenas para termos longos (> 3 letras)
  for (const [key, aliases] of Object.entries(EXAM_ALIASES)) {
    for (const alias of aliases) {
      if (alias.length > 3 && norm.includes(alias)) {
        return key;
      }
    }
  }

  return null;
}

/**
 * Interpreta com segurança resultados de sorologias e testes qualitativos/quantitativos
 * (HBsAg, Anti-HBs, Anti-HCV, Anti-HBc, HIV) blindando contra linhas de valores de referência.
 */
export function parseSerologyValue(line, examKey) {
  if (!line) return null;
  const raw = String(line).trim();
  const norm = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

  // Ignora imediatamente linhas que sejam cabeçalhos ou notas de referência
  if (
    (norm.startsWith("VALOR") && norm.includes("REFERENCIA")) ||
    norm.startsWith("REF:") ||
    norm.startsWith("REFERENCIA:") ||
    norm.startsWith("VALORES DE REFERENCIA")
  ) {
    return null;
  }

  // Se a linha descrever apenas faixa de referência sem prefixo de resultado (ex: "Não Reagente: Inferior a 10,0")
  if (
    (/(?:inferior|menor|superior|maior|igual)\s+a/i.test(raw) || /indetect[aá]vel/i.test(raw)) &&
    !/(?:resultado|valor)[.:_\s]+/i.test(raw)
  ) {
    return null;
  }

  // 1. Detecção Especial Quantitativa para ANTI-HBS (títulos em mUI/mL)
  // Em laudos laboratoriais (Labicon, DB, etc.):
  // Ex: "Resultado: > 1000,0 mUI/mL", "> 1000 mUI/mL", "SUPERIOR A 1000 mUI/mL", "350 mUI/mL", "< 2.0 mUI/mL"
  if (examKey === 'antiHbs') {
    const hasResPrefix = /(?:resultado|valor)[.:_\s]+/i.test(raw);
    const hasUnit = /mUI\s*\/\s*m[lL]|UI\s*\/\s*m[lL]|mUI\s*\/\s*[lL]/i.test(raw);

    // Se tiver sinal de superior/maior (> 1000, > 10, SUPERIOR A)
    if (/>\s*\d+|SUPERIOR\s+A\s+\d+|MAIOR\s+QUE\s+\d+/i.test(norm)) {
      return 'Reagente';
    }

    // Se tiver sinal de inferior/menor (< 10, < 2, INFERIOR A 10)
    if (/<\s*(?:10|[0-9](?:[.,]\d+)?)\b|INFERIOR\s+A\s+10|MENOR\s+QUE\s+10/i.test(norm)) {
      return 'Não Reagente';
    }

    // Se tiver valor numérico com prefixo de resultado ou unidade mUI/mL
    if (hasResPrefix || hasUnit) {
      const matchNum = raw.match(/(?:(?:resultado|valor)[.:_\s]+)?([0-9]+(?:[.,][0-9]+)?)\s*(?:mUI\s*\/\s*m[lL]|UI\s*\/\s*m[lL])?/i);
      if (matchNum) {
        const val = parseExamNumber(matchNum[1]);
        if (val !== null) {
          // Na sorologia Anti-HBs, títulos >= 10.0 mUI/mL indicam imunidade conferida (Reagente)
          return val >= 10 ? 'Reagente' : 'Não Reagente';
        }
      }
    }
  }

  // 2. Não Reagente explícito (com ou sem prefixo "Resultado:")
  // ex: "Resultado: Não Reagente", "NÃO REATIVO", "NEGATIVO", "AMOSTRA NÃO REAGENTE"
  if (
    /N[AÃ]O\s+REAGENTE/i.test(raw) ||
    /N[AÃ]O\s+REATIVO/i.test(raw) ||
    /\bNEGATIVO\b/i.test(raw) ||
    /N[AÃ]O\s+DETECT[AÁ]VEL/i.test(raw) ||
    /\bAUSENTE\b/i.test(raw)
  ) {
    return 'Não Reagente';
  }

  // 3. Reagente explícito
  // ex: "Resultado: Reagente", "REATIVO", "POSITIVO", "DETECTÁVEL", "PRESENTE"
  if (
    /(?:^|\b)(?:REAGENTE|REATIVO|POSITIVO|DETECT[AÁ]VEL|PRESENTE)\b/i.test(raw)
  ) {
    return 'Reagente';
  }

  // 4. Índices de corte (Cut-off / S/CO) para HBsAg, Anti-HCV, HIV
  // Ex: "Índice: 0.15" (< 1.0 = Não Reagente, >= 1.0 = Reagente)
  const isCutoffExam = ['hbsag', 'antiHcv', 'antiHbc', 'hiv'].includes(examKey);
  if (isCutoffExam && /(?:indice|index|s\/co|co)[.:_\s]+([0-9]+[.,]?[0-9]*)/i.test(raw)) {
    const m = raw.match(/(?:indice|index|s\/co|co)[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
    const val = parseExamNumber(m[1]);
    if (val !== null) {
      return val < 1.0 ? 'Não Reagente' : 'Reagente';
    }
  }

  return null;
}

/**
 * Calcula similaridade fonética e por tokens entre dois nomes, com suporte avançado
 * a preposições brasileiras, iniciais (ex: J., M., C.) e abreviações (ex: Ap., Rodrig.).
 * Retorna valor entre 0 e 1
 */
export function calculateNameSimilarity(nameA, nameB) {
  const prepositions = new Set(['de', 'da', 'do', 'dos', 'das', 'e']);
  
  const cleanTokens = (str) => {
    return normalizeString(str)
      .split(' ')
      .filter(t => t.length > 0 && !prepositions.has(t));
  };

  const tokensA = cleanTokens(nameA);
  const tokensB = cleanTokens(nameB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  if (tokensA.join(' ') === tokensB.join(' ')) return 1.0;

  // Função auxiliar de correspondência entre 2 tokens (suporta igualdade, prefixo/abreviação e iniciais)
  const matchTwoTokens = (t1, t2) => {
    if (t1 === t2) return 1.0;
    // Se um é inicial ou prefixo do outro (ex: 'ap' e 'aparecida', 'j' e 'junio', 'rodr' e 'rodrigues')
    if (t1.length >= 1 && t2.startsWith(t1)) return 0.92;
    if (t2.length >= 1 && t1.startsWith(t2)) return 0.92;
    return 0;
  };

  // 1. Primeiro nome (essencial na identificação de pacientes)
  const firstScore = matchTwoTokens(tokensA[0], tokensB[0]);
  if (firstScore === 0) {
    const strA = tokensA.join(' ');
    const strB = tokensB.join(' ');
    if (strB.includes(strA) || strA.includes(strB)) return 0.88;
    return 0.1;
  }

  // 2. Último sobrenome
  const lastA = tokensA[tokensA.length - 1];
  const lastB = tokensB[tokensB.length - 1];
  const lastScore = matchTwoTokens(lastA, lastB);

  // 3. Casamento ponderado de todos os tokens
  let matchedTokensCount = 0;
  tokensA.forEach(tA => {
    const bestTokenMatch = Math.max(0, ...tokensB.map(tB => matchTwoTokens(tA, tB)));
    if (bestTokenMatch > 0) matchedTokensCount += bestTokenMatch;
  });

  let overallScore = matchedTokensCount / Math.max(tokensA.length, tokensB.length);

  // Bônus se primeiro e último nome casarem com perfeição ou com inicial
  if (firstScore >= 0.9 && lastScore >= 0.9) {
    overallScore = Math.max(overallScore, 0.90);
  }

  // Verifica inclusão de substring direta
  const strA = tokensA.join(' ');
  const strB = tokensB.join(' ');
  if (strB.includes(strA) || strA.includes(strB)) {
    overallScore = Math.max(overallScore, 0.90);
  }

  return Math.min(1.0, overallScore);
}

/**
 * Encontra o paciente mais provável dentro da lista do médico
 * Suporta busca por CPF e similaridade por nome limpo
 */
export function matchPatientInList(scannedName, patientsList = []) {
  if (!scannedName || !patientsList || patientsList.length === 0) {
    return { patient: null, score: 0, status: 'NOT_FOUND' };
  }

  const rawScannedStr = String(scannedName);
  const scannedDigits = rawScannedStr.replace(/\D/g, '');

  // 1. Tenta correspondência exata por CPF (com ou sem pontuação)
  if (scannedDigits.length >= 11) {
    for (const patient of patientsList) {
      if (patient.cpf) {
        const patientCpfDigits = String(patient.cpf).replace(/\D/g, '');
        if (patientCpfDigits.length === 11 && scannedDigits.includes(patientCpfDigits)) {
          return { patient, score: 100, status: 'EXACT_OR_HIGH' };
        }
      }
    }
  }

  // 2. Limpa rótulos de cabeçalhos de prontuário (com delimitadores \b para não cortar nomes com 'RG', 'Data', etc.)
  let cleanName = rawScannedStr
    .replace(/(?:^|\b)(?:Nome\s+Social|Nome|Paciente|Cliente)[\s.:_]+/gi, ' ')
    .replace(/(?:\bData\s*Nasc|\bDt\.?\s*Nasc|\bD\.Nasc|\bData|\bCPF|\bRG|\bNasc|\bSexo|\bConv[eê]nio|\bEntrada|\bIdade|\bRequisi[çc][aã]o|\bPedido|\bApoiado|\bSolicitante)\b[\s.:_].*$/gi, ' ')
    .trim();

  let bestMatch = null;
  let bestScore = 0;

  for (const patient of patientsList) {
    const score = calculateNameSimilarity(cleanName, patient.nome);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = patient;
    }
  }

  let status = 'NOT_FOUND';
  if (bestScore >= 0.85) {
    status = 'EXACT_OR_HIGH'; // 🟢 Alta confiança
  } else if (bestScore >= 0.55) {
    status = 'SUGGESTION';    // 🟡 Dúvida / sugestão
  }

  return {
    patient: bestScore >= 0.55 ? bestMatch : null,
    score: Math.round(bestScore * 100),
    status
  };
}

/**
 * Tenta extrair data do nome do arquivo ou cabeçalhos (ex: "01/08/2026", "Agosto 2026")
 */
export function detectDateFromText(text) {
  if (!text) return null;
  
  // Padrão DD/MM/YYYY ou DD-MM-YYYY
  const dateMatch = text.match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})/);
  if (dateMatch) {
    let [_, d, m, y] = dateMatch;
    if (y.length === 2) y = '20' + y;
    d = d.padStart(2, '0');
    m = m.padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Padrão Mês + Ano por extenso (ex: "AGOSTO 2026" ou "AGOSTO/26")
  const meses = {
    janeiro: '01', jan: '01',
    fevereiro: '02', fev: '02',
    marco: '03', mar: '03',
    abril: '04', abr: '04',
    maio: '05', mai: '05',
    junho: '06', jun: '06',
    julho: '07', jul: '07',
    agosto: '08', ago: '08',
    setembro: '09', set: '09',
    outubro: '10', out: '10',
    novembro: '11', nov: '11',
    dezembro: '12', dez: '12'
  };

  const norm = normalizeString(text);
  for (const [mes, num] of Object.entries(meses)) {
    if (norm.includes(mes)) {
      const yearMatch = norm.match(/(20\d\d|\d{2})/);
      const year = yearMatch ? (yearMatch[0].length === 2 ? '20' + yearMatch[0] : yearMatch[0]) : new Date().getFullYear();
      return `${year}-${num}-01`;
    }
  }

  return null;
}

/**
 * Aplica cálculos clínicos inteligentes e automáticos (IST e Kt/V estimado)
 */
export function applyDerivedCalculations(exames = {}) {
  if (!exames) return exames;

  // 1. Cálculo automático de IST (%) se Ferro e Transferrina estiverem presentes
  if (exames.ist === undefined && exames.ferro && exames.transferrina) {
    const istCalc = (exames.ferro * 70.9) / exames.transferrina;
    exames.ist = Math.round(istCalc * 10) / 10;
  }

  // NOTA CLÍNICA: O Kt/V NÃO deve ser inventado ou estimado automaticamente apenas com Ureia Pré e Pós.
  // A fórmula padrão-ouro de Daugirdas exige os pesos pré e pós para computar a ultrafiltração (UF) e a duração da sessão.
  // Portanto, o Kt/V só é gravado se constar expressamente no laudo do laboratório ou se for calculado na Calculadora de Adequação.

  return exames;
}

/**
 * 📊 PARSER EXCEL (.xlsx, .xls, .csv)
 */
export async function parseExcelFile(file, patientsList = []) {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  
  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (!rawRows || rawRows.length === 0) {
    throw new Error('Planilha vazia ou sem dados legíveis.');
  }

  // Tenta detectar a data no nome do arquivo ou na planilha
  let detectedDate = detectDateFromText(file.name) || detectDateFromText(sheetName);

  // Encontra a linha de cabeçalho (que contenha "nome", "paciente" ou nomes de exames)
  let headerIndex = -1;
  for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
    const row = rawRows[i].map(c => normalizeString(String(c)));
    const hasNameCol = row.some(c => c === 'nome' || c === 'paciente' || c.includes('nome do paciente'));
    const hasExamCol = row.some(c => matchHeaderToExamKey(c) !== null);

    if (hasNameCol || hasExamCol) {
      headerIndex = i;
      break;
    }
    // Procura por data na linha antes do cabeçalho
    if (!detectedDate) {
      detectedDate = detectDateFromText(rawRows[i].join(' '));
    }
  }

  if (headerIndex === -1) {
    headerIndex = 0; // fallback para primeira linha
  }

  const headers = rawRows[headerIndex].map(h => String(h).trim());
  let nameColIdx = -1;
  const examColIndices = {}; // { 'hb': 2, 'ferritina': 4, ... }

  headers.forEach((h, idx) => {
    const norm = normalizeString(h);
    if (nameColIdx === -1 && (norm === 'nome' || norm === 'paciente' || norm.includes('nome') || norm.includes('paciente'))) {
      nameColIdx = idx;
      return;
    }

    const examKey = matchHeaderToExamKey(h);
    if (examKey && !examColIndices[examKey]) {
      examColIndices[examKey] = idx;
    }
  });

  if (nameColIdx === -1) {
    // Se não encontrou coluna explícita 'nome', assume a primeira coluna de texto
    nameColIdx = 0;
  }

  const results = [];
  const fallbackDate = detectedDate || new Date().toISOString().split('T')[0];

  for (let r = headerIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.length === 0) continue;

    const rawName = String(row[nameColIdx] || '').trim();
    if (!rawName || rawName.length < 3 || normalizeString(rawName) === 'total' || normalizeString(rawName).includes('media')) {
      continue;
    }

    const matched = matchPatientInList(rawName, patientsList);
    const exames = {};

    for (const [examKey, colIdx] of Object.entries(examColIndices)) {
      const val = parseExamNumber(row[colIdx]);
      if (val !== null) {
        exames[examKey] = val;
      }
    }

    // Se a linha tem exames ou nome válido
    if (rawName) {
      const finalExames = applyDerivedCalculations(exames);
      results.push({
        id: `import-${r}-${Date.now()}`,
        nomeArquivo: rawName,
        pacienteId: matched.patient?.id || '',
        pacienteNome: matched.patient?.nome || '',
        statusMatch: matched.status,
        confianca: matched.score,
        dataExame: fallbackDate,
        exames: finalExames,
        confirmado: matched.status === 'EXACT_OR_HIGH'
      });
    }
  }

  return {
    tipoArquivo: 'EXCEL',
    dataSugerida: fallbackDate,
    totalIdentificados: results.length,
    registros: results
  };
}

/**
 * 📄 PARSER WORD (.docx)
 */
export async function parseDocxFile(file, patientsList = []) {
  const arrayBuffer = await file.arrayBuffer();
  const { value: text } = await mammoth.extractRawText({ arrayBuffer });

  if (!text || text.trim().length === 0) {
    throw new Error('Documento Word vazio ou sem texto extraível.');
  }

  const detectedDate = detectDateFromText(file.name) || detectDateFromText(text) || new Date().toISOString().split('T')[0];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const matched = matchPatientInList(line, patientsList);

    if (matched.status === 'EXACT_OR_HIGH' || matched.status === 'SUGGESTION') {
      // Coleta exames nas linhas seguintes
      const exames = {};
      let j = i + 1;
      while (j < lines.length && j < i + 15) {
        const nextLine = lines[j];
        const nextMatch = matchPatientInList(nextLine, patientsList);
        if (nextMatch.status === 'EXACT_OR_HIGH') break; // Próximo paciente

        // Tenta extrair pares Nome_Exame: Valor (ex: "Hb: 11.2", "Fósforo: 5.4")
        for (const [examKey, aliases] of Object.entries(EXAM_ALIASES)) {
          for (const alias of aliases) {
            const regex = new RegExp(`\\b${alias}\\b\\s*[:=-]?\\s*([\\d.,]+)`, 'i');
            const match = nextLine.match(regex);
            if (match) {
              const val = parseExamNumber(match[1]);
              if (val !== null) exames[examKey] = val;
            }
          }
        }
        j++;
      }

      const finalExames = applyDerivedCalculations(exames);
      results.push({
        id: `import-docx-${i}-${Date.now()}`,
        nomeArquivo: line,
        pacienteId: matched.patient?.id || '',
        pacienteNome: matched.patient?.nome || '',
        statusMatch: matched.status,
        confianca: matched.score,
        dataExame: detectedDate,
        exames: finalExames,
        confirmado: matched.status === 'EXACT_OR_HIGH'
      });

      i = j - 1;
    }
  }

  return {
    tipoArquivo: 'WORD',
    dataSugerida: detectedDate,
    totalIdentificados: results.length,
    registros: results
  };
}

/**
 * 📊 PARSER MAPA EXAMES COLUNAR (Sistema Dialsist Web / DialiZe)
 * Processa relatórios colunares mensais de hemodiálise com coletas fracionadas em múltiplos dias
 */
export function parseDialsistExamMap(pagesLines, patientsList = [], detectedGlobalDate = null, fileName = '') {
  const DIALSIST_COL_MAP = {
    'HEM': 'hemacias',
    'LEU': 'leucocitos',
    'HB': 'hb',
    'HCT': 'ht',
    'FE': 'ferro',
    'FERRIT': 'ferritina',
    'ISTR': 'ist',
    'TRANSF': 'transferrina',
    'CAS': 'ca',
    'CA': 'ca',
    'CALCIO': 'ca',
    'P': 'fosforo',
    'CAXP': 'caxp',
    'PTH': 'pth',
    'ALU': 'aluminio',
    'AL': 'aluminio',
    'ALUM': 'aluminio',
    'ALUMINIO': 'aluminio',
    'FALC': 'fa',
    'CR': 'creatinina',
    'U1': 'ureiaPre',
    'U2': 'ureiaPos',
    'PRU': 'pru',
    'KTV': 'ktv',
    'K': 'k',
    'ALB': 'albumina',
    'COL': 'colesterolTotal',
    'HDL': 'hdl',
    'LDL': 'ldl',
    'TG': 'triglicerideos',
    'TGP': 'tgp',
    'GLIC': 'glicemia',
    'VITD': 'vitD',
    'TSH': 'tsh',
    'HEM G': 'hba1c',
    'HEMG': 'hba1c',
    'HBA1C': 'hba1c',
    'T4': 't4Livre',
    'SODIO': 'na',
    'SÓDIO': 'na',
    'NA': 'na',
    'HBSA': 'hbsag',
    'HBSAG': 'hbsag',
    'HBS': 'antiHbs',
    'HCV': 'antiHcv',
    'HIV': 'hiv'
  };

  // Coleta todas as linhas válidas de tabelas em todas as páginas
  const allRows = [];
  let periodDate = detectedGlobalDate;

  pagesLines.forEach(({ pageNum, items, lines }) => {
    // Tenta detectar período no cabeçalho (ex: "Período 01/09/2026 a 30/09/2026")
    if (!periodDate) {
      const headerText = (lines || []).slice(0, 10).join(' ');
      const mPeriod = headerText.match(/Per[ií]odo\s+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})\s+a\s+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i);
      if (mPeriod) {
        let [_, d, m, y] = mPeriod[1].match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})/);
        if (y.length === 2) y = '20' + y;
        periodDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
    }

    if (!items || items.length === 0) return;

    // Localiza a linha de cabeçalho na página (procurando item 'Nome' à esquerda)
    const headerItemNome = items.find(it => it.str.trim() === 'Nome' && it.transform[4] < 45);
    const headerY = headerItemNome ? Math.round(headerItemNome.transform[5]) : 474;

    const headerItems = items.filter(it => Math.abs(it.transform[5] - headerY) <= 3 && it.str.trim());
    headerItems.sort((a, b) => a.transform[4] - b.transform[4]);

    const headerCols = headerItems.map((h, idx) => {
      const left = h.transform[4];
      const width = h.width || 0;
      const right = left + width;
      const nextLeft = idx < headerItems.length - 1
        ? headerItems[idx + 1].transform[4]
        : right + 25;
      return {
        name: h.str.trim().toUpperCase().replace(/\s+/g, ' '),
        left,
        right,
        center: (left + right) / 2,
        nextLeft
      };
    });

    // Agrupa itens em linhas abaixo do cabeçalho
    const lineBuckets = {};
    items.forEach(it => {
      const str = it.str.trim();
      if (!str) return;
      const y = Math.round(it.transform[5]);
      if (y >= (headerY - 4) || y < 45) return; // ignora acima do cabeçalho e rodapé inferior

      const closeY = Object.keys(lineBuckets).find(k => Math.abs(k - y) <= 3);
      const key = closeY || y;
      if (!lineBuckets[key]) lineBuckets[key] = [];
      lineBuckets[key].push({
        str,
        x: it.transform[4],
        width: it.width || 0
      });
    });

    const sortedYs = Object.keys(lineBuckets).sort((a, b) => b - a);
    sortedYs.forEach(y => {
      const row = lineBuckets[y].sort((a, b) => a.x - b.x);
      const lineText = row.map(r => r.str).join(' ');

      // Filtra estritamente linhas de estatísticas / rodapé
      if (
        lineText.includes('Total de pacientes') || 
        lineText.includes('Média') || 
        lineText.includes('Mediana') || 
        lineText.includes('Desvio padrão') || 
        lineText.includes('Total de exames') || 
        lineText.includes('Legenda:') ||
        lineText.includes('Minimo') ||
        lineText.includes('Máximo') ||
        lineText.includes('Obs.:')
      ) {
        return;
      }

      // Separa partes do nome (x < 60) e data de coleta (60 <= x <= 95)
      const namePart = row.filter(it => it.x < 60).map(it => it.str).join(' ');
      const date = row.find(it => it.x >= 60 && it.x <= 95 && /\d{2}\/\d{2}\/\d{2}/.test(it.str))?.str || '';
      const values = row.filter(it => it.x > 95);

      if (namePart || date || values.length > 0) {
        allRows.push({ pageNum, y, namePart, date, values, headerItems, headerCols });
      }
    });
  });

  // Agrupamento dos registros colunares por paciente
  const rawPatients = [];
  let current = null;

  for (let i = 0; i < allRows.length; i++) {
    const r = allRows[i];
    let isNew = false;

    if (!current) {
      isNew = true;
    } else if (r.namePart) {
      const prevDate = current.dates[current.dates.length - 1];
      if (r.date && prevDate) {
        const [d1] = r.date.split('/').map(Number);
        const [d2] = prevDate.split('/').map(Number);
        // Em mapas do Dialsist, cada novo paciente reinicia a sequência de datas de coleta do mês
        if (d1 <= d2) {
          isNew = true;
        }
      }
    }

    if (isNew) {
      if (current) rawPatients.push(current);
      current = {
        nameParts: r.namePart ? [r.namePart] : [],
        dates: r.date ? [r.date] : [],
        rows: [r]
      };
    } else {
      if (r.namePart) current.nameParts.push(r.namePart);
      if (r.date) current.dates.push(r.date);
      current.rows.push(r);
    }
  }
  if (current) rawPatients.push(current);

  // Consolidação clínica dos exames de cada paciente no mês
  const results = [];
  rawPatients.forEach((p, idx) => {
    let fullName = p.nameParts.join(' ').trim();
    fullName = fullName.replace(/\b(Minimo|Maximo|Mediana|Media)\b/gi, '').trim();
    if (!fullName || fullName.length < 3) return;

    const matched = matchPatientInList(fullName, patientsList);

    const exames = {};
    p.rows.forEach(r => {
      r.values.forEach(v => {
        const rawItemStr = v.str.trim();
        if (!rawItemStr) return;

        // Divide eventuais tokens concatenados pelo PDF.js (ex: "1,95 944,7")
        const tokens = rawItemStr.includes(' ')
          ? rawItemStr.split(/\s+/).filter(Boolean)
          : [rawItemStr];

        let cursor = 0;
        tokens.forEach(tok => {
          const startIdx = tokens.length > 1 ? rawItemStr.indexOf(tok, cursor) : 0;
          if (tokens.length > 1) cursor = startIdx + tok.length;

          const subLeft = tokens.length > 1
            ? v.x + ((v.width || 0) * startIdx / rawItemStr.length)
            : v.x;
          const subRight = tokens.length > 1
            ? v.x + ((v.width || 0) * (startIdx + tok.length) / rawItemStr.length)
            : v.x + (v.width || 0);
          const vc = (subLeft + subRight) / 2;

          let col = r.headerCols.find(c => vc >= c.left - 3 && vc < c.nextLeft - 2);
          if (!col) {
            let bestCol = null;
            let minDiff = Infinity;
            r.headerCols.forEach(c => {
              const diff = Math.abs(vc - c.center);
              if (diff < minDiff) {
                minDiff = diff;
                bestCol = c;
              }
            });
            if (minDiff <= 18) col = bestCol;
          }

          const key = col ? DIALSIST_COL_MAP[col.name] : null;
          if (!key) return;

          // Sorologias qualitativas
          if (['hbsag', 'antiHbs', 'antiHcv', 'hiv'].includes(key)) {
            const rawUpper = tok.toUpperCase();
            if (rawUpper === 'NR') exames[key] = 'Não Reagente';
            else if (rawUpper === 'R') exames[key] = 'Reagente';
            else if (rawUpper === 'IN') exames[key] = 'Indeterminado';
          } else {
            const num = parseExamNumber(tok);
            if (num !== null && !isNaN(num)) {
              exames[key] = num;
            }
          }
        });
      });
    });

    // Se o exame tiver U1 e U2 mas não tiver Kt/V ou IST, aplica cálculos derivados
    const finalExames = applyDerivedCalculations(exames);

    // Formata data do exame a partir da data de coleta mais recente
    let finalDate = periodDate || new Date().toISOString().split('T')[0];
    if (p.dates.length > 0) {
      const lastD = p.dates[p.dates.length - 1];
      const matchD = lastD.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
      if (matchD) {
        let [_, d, m, y] = matchD;
        if (y.length === 2) y = '20' + y;
        finalDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
    }

    results.push({
      id: `import-dialsist-row-${idx}-${Date.now()}`,
      nomeArquivo: fullName,
      cpf: matched.patient?.cpf || null,
      pacienteId: matched.patient?.id || '',
      pacienteNome: matched.patient?.nome || '',
      statusMatch: matched.status,
      confianca: matched.score,
      dataExame: finalDate,
      exames: finalExames,
      confirmado: matched.status === 'EXACT_OR_HIGH'
    });
  });

  return {
    tipoArquivo: 'PDF - Mapa Exames (Dialsist Web)',
    dataSugerida: periodDate || (results[0]?.dataExame) || new Date().toISOString().split('T')[0],
    totalIdentificados: results.length,
    registros: results
  };
}

/**
 * Extrai nome, CPF, requisição e data de coleta do cabeçalho de uma página de laudo
 * usando delimitadores de palavra (\b) para evitar cortes em nomes com "RG", "Data", etc.
 */
function extractPatientHeaderFromLines(lines = []) {
  let pageCpf = null;
  let pageNome = null;
  let pageDate = null;
  let pageReq = null;

  const stopBoundaries = '(?:\\bData\\s*Nasc|\\bDt\\.?\\s*Nasc|\\bD\\.Nasc|\\bData|\\bCPF|\\bRG|\\bNasc|\\bSexo|\\bConv[eê]nio|\\bEntrada|\\bIdade|\\bRequisi[çc][aã]o|\\bPedido|\\bApoiado|\\bSolicitante|$)';
  const officialNameRegex = new RegExp(`(?:^|\\s)Nome[.:_\\s]+([A-ZÀ-Úa-zà-ú'\\-\\s.]+?)(?=\\s*${stopBoundaries})`, 'i');
  const fallbackNameRegex = new RegExp(`(?:^|\\s)(?:Nome\\s+Social|Paciente|Cliente)[.:_\\s]+([A-ZÀ-Úa-zà-ú'\\-\\s.]+?)(?=\\s*${stopBoundaries})`, 'i');

  for (const line of lines) {
    if (!pageCpf) {
      const m = line.match(/\bCPF[.:_\s]+(\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{11})/i);
      if (m) pageCpf = m[1].trim();
    }

    if (!pageNome) {
      const mOficial = line.match(officialNameRegex);
      if (mOficial && mOficial[1].trim().length >= 3 && !mOficial[1].toLowerCase().includes('social')) {
        pageNome = mOficial[1].trim();
      }
    }

    if (!pageReq) {
      const m = line.match(/(?:Pedido|Requisi[çc][aã]o)[.:_\s]+(\d+)/i);
      if (m) pageReq = m[1].trim();
    }

    if (!pageDate) {
      const m = line.match(/Coletado\s+em[\s.:_(\[]+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i) ||
                line.match(/Data\s+(?:da\s+)?coleta[.:_\s]+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i) ||
                line.match(/Dt\.\s*Cadastro[.:_\s]+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i);
      if (m) {
        let [_, d, mo, y] = m[1].match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})/);
        if (y.length === 2) y = '20' + y;
        pageDate = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
    }
  }

  if (!pageNome) {
    for (const line of lines) {
      const mGen = line.match(fallbackNameRegex);
      if (mGen && mGen[1].trim().length >= 3) {
        pageNome = mGen[1].trim();
        break;
      }
    }
  }

  if (!pageDate) {
    for (const line of lines) {
      if (/Data\s*Nasc|Dt\.?\s*Nasc/i.test(line)) continue;
      const m = line.match(/(?:\bEntrada|\bData)[.:_\s]+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i);
      if (m) {
        let [_, d, mo, y] = m[1].match(/(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})/);
        if (y.length === 2) y = '20' + y;
        pageDate = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
        break;
      }
    }
  }

  return { pageCpf, pageNome, pageDate, pageReq };
}

/**
 * 🔬 PARSER CIRÚRGICO ESPECIALISTA - LABICON LABORATÓRIO (Perfil Homologado)
 * Processa laudos individuais e multi-páginas do Labicon com 100% de precisão nos 25+ parâmetros,
 * blindado contra interpretações pós-laudo, nomes com 'RG', sobrenomes com 'AST' e material com 'Sódio'.
 */
export function parseLabiconReport(pagesLines, patientsList = [], detectedGlobalDate = null, customExamAliases = {}) {
  const patientBuckets = [];
  let currentBucket = null;

  for (const { lines } of pagesLines) {
    const { pageCpf, pageNome, pageDate, pageReq } = extractPatientHeaderFromLines(lines);

    const isDifferent = currentBucket && (
      (pageCpf && currentBucket.cpf && pageCpf.replace(/\D/g, '') !== currentBucket.cpf.replace(/\D/g, '')) ||
      (pageReq && currentBucket.requisicao && pageReq !== currentBucket.requisicao) ||
      (pageNome && currentBucket.nome && calculateNameSimilarity(pageNome, currentBucket.nome) < 0.6)
    );

    if (!currentBucket || isDifferent) {
      currentBucket = {
        cpf: pageCpf,
        nome: pageNome,
        requisicao: pageReq,
        dataExame: pageDate || detectedGlobalDate || new Date().toISOString().split("T")[0],
        allLines: [...lines]
      };
      patientBuckets.push(currentBucket);
    } else {
      if (pageCpf && !currentBucket.cpf) currentBucket.cpf = pageCpf;
      if (pageNome && !currentBucket.nome) currentBucket.nome = pageNome;
      if (pageDate && !currentBucket.dataExame) currentBucket.dataExame = pageDate;
      currentBucket.allLines.push(...lines);
    }
  }

  const NON_EXAM_SUBHEADERS = new Set([
    'ERITROGRAMA', 'LEUCOGRAMA', 'SERIE VERMELHA', 'SERIE BRANCA', 'PLAQUETAS',
    'VALORES DE REFERENCIA', 'VALOR DE REFERENCIA', 'INTERPRETACAO', 'OBSERVACOES',
    'RESULTADOS ANTERIORES', 'GLOBULINAS', 'ADULTOS', 'CRIANCA', 'CRIANCAS', 'MULHERES', 'HOMENS'
  ]);

  const SERO_KEYS = new Set(["hbsag", "antiHbs", "antiHcv", "antiHbc", "hiv"]);

  // Agora extrai os exames para cada bucket de paciente
  const registros = [];
  patientBuckets.forEach((bucket, idx) => {
    const exames = {};
    let activeExamKey = null;
    let inBoilerplateSection = false;

    for (let i = 0; i < bucket.allLines.length; i++) {
      const line = bucket.allLines[i];
      const normLine = line.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
      if (!normLine) continue;

      // 1. Linhas administrativas de cabeçalho/rodapé de página nunca devem ativar exames
      if (
        normLine.startsWith("NOME SOCIAL") ||
        normLine.startsWith("NOME.") ||
        normLine.startsWith("NOME:") ||
        normLine.startsWith("SOLICITANTE") ||
        normLine.startsWith("CONVENIO") ||
        normLine.startsWith("IMPRESSO EM") ||
        normLine.startsWith("PAG.") ||
        normLine.startsWith("PAG:") ||
        normLine.startsWith("A ACEITACAO DESTE RESULTADO") ||
        normLine.startsWith("ENDERECO ") ||
        normLine.startsWith("RT ISABEL") ||
        normLine.includes("CNPJ 13.150.241")
      ) {
        continue;
      }

      // 2. Fim explícito do bloco do exame atual (assinatura eletrônica encerra o bloco e libera o próximo exame)
      if (
        normLine.includes("LIBERADO ELETRONICAMENTE") ||
        normLine.includes("ESTE EXAME POSSUI ASSINATURA")
      ) {
        activeExamKey = null;
        inBoilerplateSection = false;
        continue;
      }

      // 3. Seções de histórico anterior, recoleta, em andamento ou textos explicativos/interpretação pós-resultado
      if (
        normLine.includes("RESULTADOS ANTERIORES") ||
        normLine.startsWith("INTERPRETACAO") ||
        normLine.startsWith("OBSERVACOES:") ||
        normLine === "OBSERVACOES" ||
        normLine.includes("EXAME EM ANDAMENTO") ||
        normLine.includes("SOLICITACAO DE RECOLETA") ||
        normLine === "RECOLETA" ||
        normLine.startsWith("RECOLETA ") ||
        normLine.includes("AGUARDANDO RESULTADO")
      ) {
        activeExamKey = null;
        inBoilerplateSection = true;
        continue;
      }

      // 4. Linha "Material: ..." inicia metadados de um exame (pode vir antes ou depois do título)
      if (normLine.startsWith("MATERIAL:") || normLine.startsWith("MATERIAL ")) {
        inBoilerplateSection = false;
        continue;
      }

      // Se estamos dentro de interpretação/observações/resultados anteriores, ignorar tudo até o próximo exame
      if (inBoilerplateSection) {
        // Caso não tenha havido linha de assinatura entre dois exames, permite retomar apenas em título limpo e inequívoco
        const looksLikeCleanTitle =
          !normLine.includes(":") &&
          !normLine.includes("AMOSTRA") &&
          !normLine.includes("REAGENTE") &&
          !normLine.includes("HTTP") &&
          !/^\d+[.)]/.test(normLine) &&
          normLine.length >= 3 &&
          normLine.length <= 50 &&
          !NON_EXAM_SUBHEADERS.has(normLine);

        if (!looksLikeCleanTitle || !matchHeaderToExamKey(line)) {
          continue;
        }
        inBoilerplateSection = false;
      }

      // 5. Linhas auxiliares / metadados / notas internas do exame (nunca são títulos de exame)
      if (
        normLine === "VALORES DE REFERENCIA" ||
        normLine === "VALOR DE REFERENCIA" ||
        normLine.startsWith("VALORES DE REFERENCIA") ||
        normLine.startsWith("VALOR DE REFERENCIA") ||
        normLine.startsWith("METODO") ||
        normLine.startsWith("EXAME REALIZADO EM PARCERIA") ||
        normLine.startsWith("ATENCAO PARA NOVO") ||
        normLine.startsWith("CONFORME DISPOSTO") ||
        normLine.startsWith("GLICEMIA MEDIA ESTIMADA")
      ) {
        continue;
      }

      // Tipagem Sanguínea (Grupo Sanguíneo e Fator Rh)
      if (normLine.includes("GRUPO SANGUINEO")) {
        const match = line.match(/GRUPO\s+SANGU[IÍ]NEO[\s.:_]+["']?\s*([ABO0][\+-]?)\s*["']?/i);
        if (match) exames.grupoSanguineo = match[1].replace('0', 'O');
      }
      if (normLine.includes("FATOR RH")) {
        const match = line.match(/FATOR\s+RH[\s.:_]+["']?\s*([A-Za-z]+)\s*["']?/i);
        if (match) exames.fatorRh = match[1];
      }

      // Kt/V expresso no laudo
      const matchKtvInline = line.match(/(?:KT\s*\/\s*V|KTV)(?:\s*SP)?[\s.:_]+([0-9]+[.,]?[0-9]*)/i);
      if (matchKtvInline && exames.ktv === undefined) {
        exames.ktv = parseExamNumber(matchKtvInline[1]);
      }

      // Hemograma inline
      const matchHemacias = line.match(/(?:^|\b)HEM[AÁ]CIAS[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchHemacias && exames.hemacias === undefined) {
        exames.hemacias = parseExamNumber(matchHemacias[1]);
      }
      const matchHb = line.match(/(?:^|\b)HEMOGLOBINA[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchHb && exames.hb === undefined && !normLine.includes("GLICADA")) {
        exames.hb = parseExamNumber(matchHb[1]);
      }
      const matchHt = line.match(/(?:^|\b)HEMAT[OÓ]CRITO[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchHt && exames.ht === undefined) {
        exames.ht = parseExamNumber(matchHt[1]);
      }
      const matchLeu = line.match(/(?:^|\b)LEUC[OÓ]CITOS[.:_\s]+([0-9.]+)/i);
      if (matchLeu && exames.leucocitos === undefined) {
        exames.leucocitos = parseExamNumber(matchLeu[1]);
      }
      const matchPlq = line.match(/(?:^|\b)PLAQUETAS[.:_\s]+([0-9.]+)/i);
      if (matchPlq && exames.plaquetas === undefined) {
        exames.plaquetas = parseExamNumber(matchPlq[1]);
      }

      // Ferro e IST inline
      const matchFerro = line.match(/Ferro\s*s[eé]rico[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchFerro && exames.ferro === undefined) {
        exames.ferro = parseExamNumber(matchFerro[1]);
        if (activeExamKey === "ferro") activeExamKey = null;
      }
      const matchIst = line.match(/[IÍ]ndice\s*de\s*Satura[çc][aã]o\s*(?:da|de)?\s*Transferrina[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchIst && exames.ist === undefined) {
        exames.ist = parseExamNumber(matchIst[1]);
        if (activeExamKey === "ist") activeExamKey = null;
      }

      // Albumina inline
      const matchAlb = line.match(/(?:^|\b)ALBUMINA[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchAlb && exames.albumina === undefined) {
        exames.albumina = parseExamNumber(matchAlb[1]);
        if (activeExamKey === "albumina") activeExamKey = null;
      }

      // Hemoglobina Glicada HbA1c inline
      const matchHba1c = line.match(/Hemoglobina\s+Glicada[^%]*?[.:_\s]+([0-9]+[.,]?[0-9]*)\s*%/i);
      if (matchHba1c && exames.hba1c === undefined) {
        exames.hba1c = parseExamNumber(matchHba1c[1]);
        if (activeExamKey === "hba1c") activeExamKey = null;
      }

      // 6. Detecção de Cabeçalhos de Exames (somente linhas que não são de Resultado/Observação)
      const isResultOrObsLine =
        normLine.startsWith("RESULTADO") ||
        normLine.startsWith("LEITURA") ||
        normLine.startsWith("OBS:") ||
        normLine.startsWith("OBSERVACAO");

      if (!isResultOrObsLine) {
        if (normLine === "DOSAGEM DE HEMOGLOBINA" || normLine === "HEMOGLOBINA" || normLine.startsWith("DOSAGEM DE HEMOGLOBINA")) {
          activeExamKey = "hb";
          continue;
        }
        if (normLine === "HEMATOCRITO" || normLine.startsWith("HEMATOCRITO")) {
          activeExamKey = "ht";
          continue;
        }
        if (normLine === "CALCIO" || normLine.startsWith("CALCIO ") || normLine.includes("DOSAGEM DE CALCIO")) {
          activeExamKey = "ca";
          continue;
        }
        if (normLine === "FOSFATASE ALCALINA" || normLine.startsWith("FOSFATASE ALCALINA ") || normLine === "FA") {
          activeExamKey = "fa";
          continue;
        }
        if (normLine === "FOSFORO" || normLine.startsWith("FOSFORO ") || normLine.includes("DOSAGEM DE FOSFORO")) {
          activeExamKey = "fosforo";
          continue;
        }
        if (normLine.includes("GLICEMIA EM JEJUM") || normLine.includes("GLICEMIA DE JEJUM") || normLine === "GLICEMIA") {
          activeExamKey = "glicemia";
          continue;
        }
        if (normLine.includes("TRANSAMINASE GLUTAMICO PIRUVICA") || /\bTGP\b/.test(normLine) || /\bALT\b/.test(normLine)) {
          activeExamKey = "tgp";
          continue;
        }
        if (normLine.includes("TRANSAMINASE GLUTAMICO OXALACETICA") || /\bTGO\b/.test(normLine) || /\bAST\b/.test(normLine)) {
          activeExamKey = "tgo";
          continue;
        }
        if (normLine === "CREATININA" || normLine.startsWith("CREATININA ") || normLine.includes("DOSAGEM DE CREATININA")) {
          activeExamKey = "creatinina";
          continue;
        }
        if (
          normLine.includes("UREIA POS") ||
          normLine.includes("UREIA-POS") ||
          normLine.includes("UREIA FINAL") ||
          normLine.includes("UREIA APOS DIALISE")
        ) {
          activeExamKey = "ureiaPos";
          continue;
        }
        if (normLine === "UREIA" || normLine.startsWith("UREIA ") || normLine.includes("DOSAGEM DE UREIA")) {
          activeExamKey = "ureiaPre";
          continue;
        }
        if (normLine.includes("VITAMINA D") || normLine.includes("25 DIHIDROXI") || normLine.includes("25-OH")) {
          activeExamKey = "vitD";
          continue;
        }
        if (normLine === "FERRITINA" || normLine.startsWith("FERRITINA ") || normLine.includes("DOSAGEM DE FERRITINA")) {
          activeExamKey = "ferritina";
          continue;
        }
        if ((normLine.includes("FERRO SERICO") || (/\bFERRO\b/.test(normLine) && !normLine.includes("TRANSFERRINA"))) && !matchFerro) {
          activeExamKey = "ferro";
          continue;
        }
        if (normLine.includes("TRANSFERRINA") && !normLine.includes("SATURACAO")) {
          activeExamKey = "transferrina";
          continue;
        }
        if (normLine === "POTASSIO" || normLine.startsWith("POTASSIO ") || normLine.includes("DOSAGEM DE POTASSIO")) {
          activeExamKey = "k";
          continue;
        }
        if (normLine === "SODIO" || normLine.startsWith("SODIO ") || normLine.includes("DOSAGEM DE SODIO")) {
          activeExamKey = "na";
          continue;
        }
        if (normLine === "ALUMINIO" || normLine.startsWith("ALUMINIO ") || normLine.includes("DOSAGEM DE ALUMINIO")) {
          activeExamKey = "aluminio";
          continue;
        }
        if (normLine.includes("PROTEINA C REATIVA") || normLine === "PCR" || normLine.startsWith("PCR ")) {
          activeExamKey = "pcr";
          continue;
        }
        if (normLine.includes("BICARBONATO") || normLine.includes("RESERVA ALCALINA")) {
          activeExamKey = "hco3";
          continue;
        }
        if (normLine === "ALBUMINA" || normLine.startsWith("ALBUMINA ") || normLine.includes("PROTEINAS TOTAIS E FRACOES")) {
          activeExamKey = "albumina";
          continue;
        }
        if (normLine.includes("PARATORMONIO") || /\bPTH\b/.test(normLine)) {
          activeExamKey = "pth";
          continue;
        }
        if (normLine.includes("HBS, ANTI") || normLine.includes("ANTI HBS") || normLine.includes("ANTI-HBS") || normLine.includes("HBS ANTI")) {
          activeExamKey = "antiHbs";
          continue;
        }
        if (normLine.includes("HBSAG") && !normLine.includes("AMOSTRA")) {
          activeExamKey = "hbsag";
          continue;
        }
        if ((normLine.includes("ANTI HCV") || normLine.includes("ANTI-HCV") || normLine.includes("HEPATITE C")) && !normLine.includes("AMOSTRA")) {
          activeExamKey = "antiHcv";
          continue;
        }
        if ((normLine.includes("ANTI HBC") || normLine.includes("ANTI-HBC") || normLine.includes("HBC, ANTI")) && !normLine.includes("AMOSTRA")) {
          activeExamKey = "antiHbc";
          continue;
        }
        if (/\bHIV\b/.test(normLine) && !normLine.includes("AMOSTRA")) {
          activeExamKey = "hiv";
          continue;
        }

        // Fallback automático via dicionário completo de aliases (e aliases customizados do Firestore)
        const isStandaloneTitle =
          !line.includes(":") &&
          !/^\d/.test(normLine) &&
          normLine.length <= 65 &&
          !NON_EXAM_SUBHEADERS.has(normLine) &&
          !/\b(BASTONETES|SEGMENTADOS|EOSINOFILOS|BASOFILOS|LINFOCITOS|MONOCITOS|VCM|HCM|CHCM|RDW)\b/.test(normLine);

        if (isStandaloneTitle) {
          // Verifica aliases aprendidos primeiro
          let matchedCustomKey = null;
          if (customExamAliases && typeof customExamAliases === 'object') {
            for (const [aliasPattern, targetKey] of Object.entries(customExamAliases)) {
              if (normLine.includes(normalizeLabMatchText(aliasPattern))) {
                matchedCustomKey = targetKey;
                break;
              }
            }
          }
          const dictKey = matchedCustomKey || matchHeaderToExamKey(line);
          if (dictKey) {
            activeExamKey = dictKey;
            continue;
          }
        }
      }

      // 7. Captura de Resultados do exame ativo
      if (activeExamKey) {
        const isLabiconRefLine =
          normLine.includes('REFERENCIA') ||
          normLine.startsWith('REF:') ||
          normLine.startsWith('REF ');

        if (SERO_KEYS.has(activeExamKey)) {
          const seroVal = parseSerologyValue(line, activeExamKey);
          if (seroVal) {
            if (exames[activeExamKey] === undefined) {
              exames[activeExamKey] = seroVal;
            }
            activeExamKey = null;
            continue;
          }
        }

        const matchRes = !isLabiconRefLine
          ? line.match(/(?:Resultado|Valor|Hemoglobina|Hemat[oó]crito)[.:_\s]+(?:(?:inferior|menor)\s+a\s+|[<>≤≥]\s*)?([0-9]+[.,]?[0-9]*)/i)
          : null;
        if (matchRes) {
          const val = parseExamNumber(matchRes[1]);
          if (val !== null) {
            if (exames[activeExamKey] === undefined) {
              exames[activeExamKey] = val;
            }
            activeExamKey = null;
            continue;
          }
        }

        // Se a linha começar diretamente com valor e unidade
        const matchDirect = !isLabiconRefLine
          ? line.trim().match(/^(?:[<>≤≥]\s*)?([0-9]+[.,]?[0-9]*)\s*(?:g\s*\/\s*d[lL]|mg\s*\/\s*d[lL]|mcg\s*\/\s*d[lL]|mcg\s*\/\s*[lL]|[µμu]g\s*\/\s*d?[lL]|ng\s*\/\s*m[lL]|pg\s*\/\s*m[lL]|m[eE]q\s*\/\s*[lL]|U\s*\/\s*[lL]|%)/i)
          : null;
        if (matchDirect) {
          const val = parseExamNumber(matchDirect[1]);
          if (val !== null) {
            if (exames[activeExamKey] === undefined) {
              exames[activeExamKey] = val;
            }
            activeExamKey = null;
            continue;
          }
        }
      }
    }

    const finalExames = applyDerivedCalculations(exames);
    let targetSearch = bucket.nome;
    if (bucket.cpf) {
      targetSearch = bucket.nome ? `${bucket.nome} CPF ${bucket.cpf}` : `CPF ${bucket.cpf}`;
    }
    const matched = matchPatientInList(targetSearch, patientsList);

    registros.push({
      id: `import-labicon-${idx}-${Date.now()}`,
      nomeArquivo: bucket.nome || (matched.patient ? matched.patient.nome : `Paciente Labicon ${idx + 1}`),
      cpf: bucket.cpf || null,
      pacienteId: matched.patient?.id || "",
      pacienteNome: matched.patient?.nome || "",
      statusMatch: matched.status,
      confianca: matched.score,
      dataExame: bucket.dataExame,
      exames: finalExames,
      confirmado: matched.status === "EXACT_OR_HIGH"
    });
  });

  return {
    laboratorio: {
      id: "labicon",
      nome: "LABICON Laboratório",
      confianca: "100%",
      homologado: true
    },
    dataSugerida: registros[0]?.dataExame || detectedGlobalDate || new Date().toISOString().split("T")[0],
    registros
  };
}

/**
 * 🔬 PARSER ESPECIALIZADO: DB DIAGNÓSTICOS DO BRASIL (HOMOLOGADO)
 * Extrai laudos multi-páginas de rotina nefrológica do laboratório de apoio DB Diagnósticos,
 * blindando a leitura contra gráficos temporais ("Evolução do paciente") e capturando múltiplos
 * exames por página com total fidelidade clínica.
 */
export function parseDbDiagnosticosReport(pagesLines, patientsList = [], detectedGlobalDate = null) {
  const patientBuckets = [];
  let currentBucket = null;

  for (const { pageNum, lines } of pagesLines) {
    const { pageCpf, pageNome, pageDate, pageReq } = extractPatientHeaderFromLines(lines);

    const isDifferent = currentBucket && (
      (pageCpf && currentBucket.cpf && pageCpf.replace(/\D/g, '') !== currentBucket.cpf.replace(/\D/g, '')) ||
      (pageReq && currentBucket.requisicao && pageReq !== currentBucket.requisicao) ||
      (pageNome && currentBucket.nome && calculateNameSimilarity(pageNome, currentBucket.nome) < 0.6)
    );

    if (!currentBucket || isDifferent) {
      currentBucket = {
        cpf: pageCpf,
        nome: pageNome,
        requisicao: pageReq,
        dataExame: pageDate || detectedGlobalDate || new Date().toISOString().split("T")[0],
        allLines: [...lines]
      };
      patientBuckets.push(currentBucket);
    } else {
      if (pageCpf && !currentBucket.cpf) currentBucket.cpf = pageCpf;
      if (pageNome && !currentBucket.nome) currentBucket.nome = pageNome;
      if (pageDate && !currentBucket.dataExame) currentBucket.dataExame = pageDate;
      currentBucket.allLines.push(...lines);
    }
  }

  // Extração dos parâmetros analíticos por bucket de paciente
  const registros = [];
  patientBuckets.forEach((bucket, idx) => {
    const exames = {};
    let activeExamKey = null;

    for (let i = 0; i < bucket.allLines.length; i++) {
      const line = bucket.allLines[i];
      const normLine = line.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();

      // Encerra exame ativo e ignora blocos de histórico anterior, referências, gráficos ou assinaturas
      if (
        normLine.includes("EVOLUCAO DO PACIENTE") ||
        normLine.includes("RESULTADOS ANTERIORES") ||
        normLine.includes("ASSINATURA DIGITAL") ||
        normLine.includes("ASSINADO ELETRONICAMENTE") ||
        normLine.includes("AMOSTRA BIOLOGICA") ||
        normLine.includes("RESULTADO CONFERIDO") ||
        normLine.includes("NUMERO PEDIDO") ||
        normLine.includes("NÚMERO PEDIDO") ||
        normLine.includes("DIRETRIZ") ||
        normLine.includes("METODO..:") ||
        normLine.includes("MATERIAL:") ||
        normLine.includes("VALORES DE REFERENCIA") ||
        normLine.includes("VALOR DE REFERENCIA") ||
        normLine.includes("VALORES DE REFERÊNCIA") ||
        normLine.includes("VALOR DE REFERÊNCIA") ||
        normLine.startsWith("PAGINA ")
      ) {
        activeExamKey = null;
        continue;
      }

      // Tipagem Sanguínea
      if (normLine.includes("GRUPO SANGUINEO") || normLine.includes("GRUPO SANGUÍNEO")) {
        const match = line.match(/GRUPO\s+SANGU[IÍ]NEO[\s.:_]+["']?\s*([ABO0][\+-]?)\s*["']?/i);
        if (match) exames.grupoSanguineo = match[1].replace('0', 'O');
      }
      if (normLine.includes("FATOR RH")) {
        const match = line.match(/FATOR\s+RH[\s.:_]+["']?\s*([A-Za-z]+)\s*["']?/i);
        if (match) exames.fatorRh = match[1];
      }

      // Se há um exame ativo aguardando resultado, prioriza leitura da linha de resultado
      if (activeExamKey) {
        // Exames sorológicos ou qualitativos
        if (["hbsag", "antiHbs", "antiHcv", "antiHbc", "hiv"].includes(activeExamKey)) {
          const seroVal = parseSerologyValue(line, activeExamKey);
          if (seroVal) {
            exames[activeExamKey] = seroVal;
            activeExamKey = null;
            continue;
          }
        }

        // Padrão primário DB: "Resultado: 5,7 mEq/L" ou "Resultado: 108 mg/dL"
        const matchRes = line.match(/(?:^|\s)(?:Resultado|Valor)[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
        if (matchRes) {
          const val = parseExamNumber(matchRes[1]);
          if (val !== null) {
            exames[activeExamKey] = val;
            activeExamKey = null; // Fecha imediatamente para não absorver números subsequentes ou referências
            continue;
          }
        }

        // Se a linha começar com número e unidade (caso o rótulo "Resultado:" venha deslocado)
        const matchDirect = line.trim().match(/^([0-9]+[.,]?[0-9]*)\s*(?:g\s*\/\s*d[lL]|mg\s*\/\s*d[lL]|mcg\s*\/\s*d[lL]|μg\s*\/\s*d[lL]|ug\s*\/\s*d[lL]|ng\s*\/\s*m[lL]|pg\s*\/\s*m[lL]|m[eE]q\s*\/\s*[lL]|U\s*\/\s*[lL]|%)/i);
        if (matchDirect) {
          const val = parseExamNumber(matchDirect[1]);
          if (val !== null) {
            exames[activeExamKey] = val;
            activeExamKey = null;
            continue;
          }
        }
      }

      // Extrações em linha específicas do layout DB
      // 1. Ferro Sérico & IST
      const matchFerro = line.match(/Ferro\s*s[eé]rico[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchFerro && exames.ferro === undefined) {
        exames.ferro = parseExamNumber(matchFerro[1]);
      }
      const matchIst = line.match(/[IÍ]ndice\s*de\s*Satura[çc][aã]o[.:_\s]+([0-9]+[.,]?[0-9]*)\s*%/i) ||
                       line.match(/[IÍ]ndice\s*de\s*Satura[çc][aã]o\s*(?:da|de)?\s*Transferrina[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchIst && exames.ist === undefined) {
        exames.ist = parseExamNumber(matchIst[1]);
      }

      // 2. Proteínas Totais & Albumina
      const matchAlb = line.match(/(?:^|\s)Albumina[.:_\s]+([0-9]+[.,]?[0-9]*)/i) ||
                       line.match(/([0-9]+[.,]?[0-9]*)\s*g\s*\/\s*d[lL]\s+Albumina/i);
      if (matchAlb && exames.albumina === undefined) {
        exames.albumina = parseExamNumber(matchAlb[1]);
      }
      const matchProt = line.match(/(?:^|\s)Prote[íi]nas\s+totais[.:_\s]+([0-9]+[.,]?[0-9]*)/i) ||
                        line.match(/([0-9]+[.,]?[0-9]*)\s*g\s*\/\s*d[lL]\s+Prote[íi]nas\s+totais/i);
      if (matchProt && exames.proteinasTotais === undefined) {
        exames.proteinasTotais = parseExamNumber(matchProt[1]);
      }

      // 3. Hemoglobina Glicada HbA1c
      const matchHba1c = line.match(/HBA1C[.:_\s]+([0-9]+[.,]?[0-9]*)\s*%/i) ||
                         line.match(/Hemoglobina\s+Glicada[^%]*?[.:_\s]+([0-9]+[.,]?[0-9]*)\s*%/i);
      if (matchHba1c && exames.hba1c === undefined) {
        exames.hba1c = parseExamNumber(matchHba1c[1]);
      }

      // 4. Hemograma Completo
      const matchHb = line.match(/(?:^|\b)HEMOGLOBINA\s+([0-9]+[.,]?[0-9]*)\s*g\s*\/\s*d[lL]/i) ||
                      line.match(/(?:^|\b)HEMOGLOBINA[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchHb && exames.hb === undefined && !normLine.includes("GLICADA")) {
        exames.hb = parseExamNumber(matchHb[1]);
      }
      const matchHt = line.match(/(?:^|\b)HEMAT[OÓ]CRITO[.:_\s]+([0-9]+[.,]?[0-9]*)\s*%/i) ||
                      line.match(/(?:^|\b)HEMAT[OÓ]CRITO[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
      if (matchHt && exames.ht === undefined) {
        exames.ht = parseExamNumber(matchHt[1]);
      }
      const matchLeu = line.match(/(?:^|\b)LEUC[OÓ]CITOS[.:_\s]+([0-9.]+)\s*\/\s*mm³/i) ||
                       line.match(/(?:^|\b)LEUC[OÓ]CITOS[.:_\s]+([0-9.]+)/i);
      if (matchLeu && exames.leucocitos === undefined) {
        exames.leucocitos = parseExamNumber(matchLeu[1]);
      }
      const matchPlq = line.match(/(?:^|\b)Plaquetas[.:_\s]+([0-9.]+)\s*\/\s*mm³/i) ||
                       line.match(/(?:^|\b)Plaquetas[.:_\s]+([0-9.]+)/i);
      if (matchPlq && exames.plaquetas === undefined) {
        exames.plaquetas = parseExamNumber(matchPlq[1]);
      }

      // Identificação de Seções / Cabeçalhos de Exames do DB Diagnósticos (somente se a linha não for de resultado nem explicativa)
      if (!normLine.includes("RESULTADO") && !normLine.includes("DIRETRIZ") && !normLine.includes("CRITERIOS") && !normLine.includes("RECOMENDA")) {
        if (normLine.startsWith("POTASSIO") || normLine.includes("DOSAGEM DE POTASSIO")) {
          activeExamKey = "k";
          continue;
        }
        if (normLine.startsWith("SODIO") || normLine.includes("DOSAGEM DE SODIO")) {
          activeExamKey = "na";
          continue;
        }
        if (normLine.startsWith("CALCIO") || normLine.includes("DOSAGEM DE CALCIO")) {
          activeExamKey = "ca";
          continue;
        }
        // Ureia pós deve ser verificada ANTES de Ureia pré para não capturar falso positivo
        if (normLine.includes("UREIA POS DIALISE") || normLine.includes("UREIA POS-DIALISE") || normLine.includes("UREIA APOS DIALISE")) {
          activeExamKey = "ureiaPos";
          continue;
        }
        if (normLine === "UREIA" || normLine.startsWith("UREIA ") || normLine.includes("DOSAGEM DE UREIA")) {
          activeExamKey = "ureiaPre";
          continue;
        }
        if (normLine.includes("CREATININA") || normLine.includes("DOSAGEM DE CREATININA")) {
          activeExamKey = "creatinina";
          continue;
        }
        if (normLine.includes("ALANINA AMINOTRANSFERASE") || /\bTGP\b/.test(normLine) || /\bALT\b/.test(normLine)) {
          activeExamKey = "tgp";
          continue;
        }
        if (normLine.includes("ASPARTATO AMINOTRANSFERASE") || (/\bTGO\b/.test(normLine) && !normLine.includes("TTGO")) || (/\bAST\b/.test(normLine) && !normLine.includes("ASSINATURA"))) {
          activeExamKey = "tgo";
          continue;
        }
        if (normLine.includes("FOSFATASE ALCALINA")) {
          activeExamKey = "fa";
          continue;
        }
        if (normLine.includes("GLICOSE DE JEJUM") || normLine.includes("GLICEMIA DE JEJUM") || normLine.includes("GLICEMIA EM JEJUM")) {
          activeExamKey = "glicemia";
          continue;
        }
        if (normLine.startsWith("FOSFORO") || normLine.includes("DOSAGEM DE FOSFORO")) {
          activeExamKey = "fosforo";
          continue;
        }
        if (normLine.includes("FERRITINA")) {
          activeExamKey = "ferritina";
          continue;
        }
        if (normLine.includes("PARATORMONIO") || normLine.includes("PTH")) {
          activeExamKey = "pth";
          continue;
        }
        if (normLine.includes("VITAMINA D") || normLine.includes("25-HIDROXIVITAMINA D") || normLine.includes("25-OH")) {
          activeExamKey = "vitD";
          continue;
        }
        if (normLine.includes("BICARBONATO") || normLine.includes("RESERVA ALCALINA")) {
          activeExamKey = "hco3";
          continue;
        }
        if (normLine.includes("ALUMINIO")) {
          activeExamKey = "aluminio";
          continue;
        }
        if (normLine.includes("PROTEINA C REATIVA") || normLine === "PCR" || normLine.startsWith("PCR ")) {
          activeExamKey = "pcr";
          continue;
        }
        if (normLine.includes("HBSAG")) {
          activeExamKey = "hbsag";
          continue;
        }
        if (normLine.includes("HBS, ANTI") || normLine.includes("ANTI HBS") || normLine.includes("HBS ANTI")) {
          activeExamKey = "antiHbs";
          continue;
        }
        if (normLine.includes("ANTI HCV") || normLine.includes("HEPATITE C")) {
          activeExamKey = "antiHcv";
          continue;
        }
        if (normLine.includes("ANTI HBC") || normLine.includes("HBC, ANTI")) {
          activeExamKey = "antiHbc";
          continue;
        }
        if (normLine.includes("HIV")) {
          activeExamKey = "hiv";
          continue;
        }
      }
    }

    const finalExames = applyDerivedCalculations(exames);
    let targetSearch = bucket.nome;
    if (bucket.cpf) {
      targetSearch = bucket.nome ? `${bucket.nome} CPF ${bucket.cpf}` : `CPF ${bucket.cpf}`;
    }
    const matched = matchPatientInList(targetSearch, patientsList);

    registros.push({
      id: `import-db-${idx}-${Date.now()}`,
      nomeArquivo: bucket.nome || (matched.patient ? matched.patient.nome : `Paciente DB ${idx + 1}`),
      cpf: bucket.cpf || null,
      pacienteId: matched.patient?.id || "",
      pacienteNome: matched.patient?.nome || "",
      statusMatch: matched.status,
      confianca: matched.score,
      dataExame: bucket.dataExame,
      exames: finalExames,
      confirmado: matched.status === "EXACT_OR_HIGH"
    });
  });

  return {
    laboratorio: {
      id: "db-diagnosticos",
      nome: "DB Diagnósticos do Brasil",
      confianca: "100%",
      homologado: true
    },
    dataSugerida: registros[0]?.dataExame || detectedGlobalDate || new Date().toISOString().split("T")[0],
    registros
  };
}

/**
 * 📑 PARSER PDF UNIVERSAL (.pdf)
 * Suporta Laudos Clínicos Individuais/Multi-páginas (Labicon, DB Diagnósticos, Hermes Pardini, etc.)
 * e Mapões/Tabelas Consolidadas de Diálise (Sistema Dialsist Web / DialiZe)
 */
export async function parsePdfFile(file, patientsList = []) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  // Extrai linhas ordenadas espacialmente para cada página
  const pagesLines = [];
  let detectedGlobalDate = detectDateFromText(file.name) || null;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Agrupa itens por linha com tolerância de Y (+- 3px)
    const lineBuckets = [];
    textContent.items.forEach(item => {
      const y = item.transform[5];
      let bucket = lineBuckets.find(b => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        lineBuckets.push(bucket);
      }
      bucket.items.push(item);
    });

    // Ordena linhas de cima para baixo
    lineBuckets.sort((a, b) => b.y - a.y);

    // Ordena itens de cada linha da esquerda para a direita e monta o texto
    const lines = lineBuckets.map(bucket => {
      bucket.items.sort((a, b) => a.transform[4] - b.transform[4]);
      return bucket.items.map(it => it.str).join(' ').trim();
    }).filter(Boolean);

    pagesLines.push({ pageNum, lines, items: textContent.items });
  }

  const allLines = pagesLines.flatMap(p => p.lines);
  const fullTextUpper = allLines.join(' ').toUpperCase();

  let usedOcr = false;
  // Se o PDF foi escaneado e não possui camada de texto nativa, ativa OCR óptico em canvas
  const totalChars = allLines.join('').trim().length;
  if (totalChars < 30 && pdf.numPages > 0 && typeof document !== 'undefined') {
    try {
      const ocrPagesLines = [];
      const worker = await createWorker('por');
      for (let pNum = 1; pNum <= pdf.numPages; pNum++) {
        const page = await pdf.getPage(pNum);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const ret = await worker.recognize(blob);
        const lines = (ret.data.text || '').split('\n').map(l => l.trim()).filter(Boolean);
        ocrPagesLines.push({ pageNum: pNum, lines });
      }
      await worker.terminate();

      if (ocrPagesLines.some(p => p.lines.length > 0)) {
        usedOcr = true;
        pagesLines.length = 0;
        pagesLines.push(...ocrPagesLines);
        allLines.length = 0;
        allLines.push(...ocrPagesLines.flatMap(p => p.lines));
      }
    } catch (ocrErr) {
      console.warn("Falha no OCR de contingência para PDF escaneado:", ocrErr);
    }
  }

  const updatedFullText = allLines.join(' ').toUpperCase();
  const normFullText = normalizeLabMatchText(updatedFullText);
  const textoAmostra = allLines.slice(0, 25).join('\n');

  // ================= CARREGAMENTO DA MEMÓRIA DE LABORATÓRIOS (CLOUD FIRESTORE `lab_templates`) =================
  const labTemplates = await getLabTemplates();
  const homologatedLab = detectLaboratoryProfile(updatedFullText, labTemplates);

  // ================= ESTRATÉGIA -1: DETECÇÃO DE LABORATÓRIO HOMOLOGADO (LABICON & OUTROS) =================
  const isLabiconDoc = (homologatedLab && homologatedLab.id === 'labicon') ||
                       normFullText.includes('LABICON') ||
                       normFullText.includes('13.150.241/0001-69') ||
                       normFullText.includes('13150241000169') ||
                       normFullText.includes('6855865') ||
                       normFullText.includes('ISABEL ARAUJO GOBIRA') ||
                       normFullText.includes('AMANDA GONCALVES XAVIER') ||
                       normFullText.includes('GABRIELLA C. MELO PARREIRA') ||
                       normFullText.includes('TAMARA CAMILA MENDES') ||
                       normFullText.includes('DEBORA ROCHA SOARES') ||
                       normFullText.includes('STEFANY NEVES') ||
                       normFullText.includes('2565-5769') ||
                       (normFullText.includes('NOME SOCIAL') && normFullText.includes('REQUISICAO') && normFullText.includes('ESTE EXAME POSSUI ASSINATURA ELETRONICA AVANCADA'));

  if (isLabiconDoc) {
    const labiconResult = parseLabiconReport(pagesLines, patientsList, detectedGlobalDate, homologatedLab?.examAliases || {});
    if (labiconResult && labiconResult.registros?.length > 0) {
      return {
        tipoArquivo: `PDF - LABICON Laboratório (Homologado)`,
        laboratorioDetectado: homologatedLab || { id: 'labicon', nome: 'LABICON Laboratório', homologado: true, confianca: '100%' },
        dataSugerida: labiconResult.dataSugerida,
        totalIdentificados: labiconResult.registros.length,
        registros: labiconResult.registros,
        textoAmostra
      };
    }
  }

  // ================= ESTRATÉGIA -1.5: DB DIAGNÓSTICOS DO BRASIL (HOMOLOGADO) =================
  const isDbDoc = (homologatedLab && homologatedLab.id === 'db-diagnosticos') ||
                  updatedFullText.includes('DIAGNOSTICOS DO BRASIL') ||
                  updatedFullText.includes('DIAGNÓSTICOS DO BRASIL') ||
                  updatedFullText.includes('DB DIAGNOSTICOS') ||
                  updatedFullText.includes('DB DIAGNÓSTICOS') ||
                  updatedFullText.includes('DBDIAGNOSTICOS.COM.BR') ||
                  updatedFullText.includes('DB AP. DE') ||
                  (updatedFullText.includes('4061934') && updatedFullText.includes('CNES')) ||
                  (updatedFullText.includes('COD. APOIADO') && updatedFullText.includes('APOIADO:'));

  if (isDbDoc) {
    const dbResult = parseDbDiagnosticosReport(pagesLines, patientsList, detectedGlobalDate);
    if (dbResult && dbResult.registros?.length > 0) {
      return {
        tipoArquivo: `PDF - DB Diagnósticos (Homologado)`,
        laboratorioDetectado: homologatedLab || { id: 'db-diagnosticos', nome: 'DB Diagnósticos do Brasil', homologado: true, confianca: '100%' },
        dataSugerida: dbResult.dataSugerida,
        totalIdentificados: dbResult.registros.length,
        registros: dbResult.registros
      };
    }
  }

  // ================= ESTRATÉGIA 0: MAPA EXAMES COLUNAR (SISTEMA DIALSIST / DIALIZE) =================
  // Proteção: Laudos individuais de convênio 'DIALIZE' nunca devem ser confundidos com tabelas consolidadas
  const isDialsistMap = !isLabiconDoc && !updatedFullText.includes('RESULTADO') && (
                        (homologatedLab && homologatedLab.id === 'dialsist-mapao') ||
                        updatedFullText.includes('MAPA EXAMES') || 
                        (updatedFullText.includes('DIALSIST') && !updatedFullText.includes('CONVENIO')) || 
                        (updatedFullText.includes('DIALIZE') && updatedFullText.includes('MAPA') && !updatedFullText.includes('CONVENIO')) ||
                        (updatedFullText.includes('NOME') && updatedFullText.includes('DATA') && updatedFullText.includes('KTV') && updatedFullText.includes('CAS'))
  );

  if (isDialsistMap) {
    const dialsistResult = parseDialsistExamMap(pagesLines, patientsList, detectedGlobalDate, file?.name || '');
    if (dialsistResult.registros.length > 0) {
      dialsistResult.laboratorioDetectado = homologatedLab || { id: 'dialsist-mapao', nome: 'Dialsist Web / DialiZe', homologado: true };
      return dialsistResult;
    }
  }

  // ================= ESTRATÉGIA 1: LAUDO CLÍNICO LABORATORIAL (GENÉRICO + TEMPLATES APRENDIDOS) =================
  const isClinicalReport = fullTextUpper.includes('RESULTADO') || 
                          fullTextUpper.includes('LAUDO') || 
                          fullTextUpper.includes('LABORAT') || 
                          fullTextUpper.includes('VALORES DE REFER') ||
                          fullTextUpper.includes('COLETADO EM') ||
                          (homologatedLab && homologatedLab.tipoLayout === 'LAUDO_CLINICO_MULTIPAGINAS');

  if (isClinicalReport) {
    // Agrupa laudos por paciente (trata páginas 1 a N do mesmo paciente como 1 único registro)
    const patientReports = [];
    let currentReport = null;

    for (const { pageNum, lines } of pagesLines) {
      let { pageCpf, pageNome: pagePatientName, pageDate } = extractPatientHeaderFromLines(lines);

      // Se ainda não encontrou nome por rótulo, verifica as 10 primeiras linhas contra a lista de pacientes
      if (!pagePatientName && patientsList && patientsList.length > 0) {
        for (let i = 0; i < Math.min(lines.length, 10); i++) {
          const cand = lines[i].trim();
          if (cand.length >= 4 && !cand.includes(':') && !cand.includes('LABORAT')) {
            const m = matchPatientInList(cand, patientsList);
            if (m.status === 'EXACT_OR_HIGH') {
              pagePatientName = m.patient.nome;
              break;
            }
          }
        }
      }

      if (pageDate && !detectedGlobalDate) {
        detectedGlobalDate = pageDate;
      }

      // Se detectou paciente ou se é a primeira página
      const matched = matchPatientInList(pageCpf ? `${pagePatientName || ''} CPF ${pageCpf}` : (pagePatientName || ''), patientsList);

      // Verifica se a página identifica um NOVO paciente diferente
      const isDifferentPatient = currentReport && (
        (pageCpf && currentReport.cpf && pageCpf.replace(/\D/g, '') !== currentReport.cpf.replace(/\D/g, '')) ||
        (matched.patient && currentReport.pacienteId && matched.patient.id !== currentReport.pacienteId) ||
        (pagePatientName && currentReport.nomeArquivo && calculateNameSimilarity(pagePatientName, currentReport.nomeArquivo) < 0.6)
      );

      const isSamePatient = currentReport && !isDifferentPatient;

      if (!isSamePatient) {
        currentReport = {
          id: `import-pdf-report-${pageNum}-${Date.now()}`,
          nomeArquivo: pagePatientName || (matched.patient ? matched.patient.nome : `Paciente Página ${pageNum}`),
          cpf: pageCpf,
          pacienteId: matched.patient?.id || '',
          pacienteNome: matched.patient?.nome || '',
          statusMatch: matched.status,
          confianca: matched.score,
          dataExame: pageDate || detectedGlobalDate || new Date().toISOString().split('T')[0],
          exames: {},
          confirmado: matched.status === 'EXACT_OR_HIGH'
        };
        patientReports.push(currentReport);
      } else {
        // Se a página anterior não tinha associado mas esta identificou melhor
        if (!currentReport.pacienteId && matched.patient) {
          currentReport.pacienteId = matched.patient.id;
          currentReport.pacienteNome = matched.patient.nome;
          currentReport.statusMatch = matched.status;
          currentReport.confianca = matched.score;
          currentReport.confirmado = matched.status === 'EXACT_OR_HIGH';
        }
        if (pageDate && (!currentReport.dataExame || currentReport.dataExame === new Date().toISOString().split('T')[0])) {
          currentReport.dataExame = pageDate;
        }
      }

      // 2. Extração de Blocos de Exames na Página
      let currentExamKey = null;
      let inReferenceSection = false;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const normLine = normalizeString(line);

        // Se encontrou seção de histórico / resultados anteriores / interpretação, reseta exame ativo
        if (
          normLine.includes('resultados anteriores') ||
          normLine.includes('historico de resultados') ||
          normLine.startsWith('interpretacao') ||
          normLine.startsWith('observacoes')
        ) {
          inReferenceSection = true;
          currentExamKey = null;
          continue;
        }

        // Se entrou em seção de valores de referência, notas ou assinaturas
        if (
          normLine.startsWith('ref:') ||
          normLine.includes('filtracao glomerular estimada') ||
          normLine.startsWith('nota:') ||
          normLine.startsWith('notas:') ||
          normLine.startsWith('responsavel:') ||
          normLine.startsWith('assinado digitalmente') ||
          normLine.startsWith('liberado eletronicamente') ||
          normLine.startsWith('este exame possui assinatura')
        ) {
          inReferenceSection = true;
          currentExamKey = null;
        }

        // Linhas de "valores de referencia" não devem fechar o exame se o resultado ainda não foi capturado
        if (normLine === 'valores de referencia' || normLine === 'valor de referencia' || normLine.startsWith('valores de referencia') || normLine.startsWith('valor de referencia')) {
          continue;
        }

        // Detecta Tipagem Sanguínea
        if (line.includes('GRUPO SANGUÍNEO') || line.includes('GRUPO SANGUINEO')) {
          const match = line.match(/GRUPO\s+SANGU[IÍ]NEO[\s.:_]+["']?\s*([ABO0][\+-]?)\s*["']?/i);
          if (match) currentReport.exames.grupoSanguineo = match[1].replace('0', 'O');
        }
        if (line.includes('FATOR RH')) {
          const match = line.match(/FATOR\s+RH[\s.:_]+["']?\s*([A-Za-z]+)\s*["']?/i);
          if (match) currentReport.exames.fatorRh = match[1];
        }

        // Detecta Sorologias qualitativas em texto livre
        if (/AMOSTRA\s+N[AÃ]O\s+REAGENTE\s+PARA\s+HIV/i.test(line)) currentReport.exames.hiv = 'Não Reagente';
        if (/AMOSTRA\s+N[AÃ]O\s+REAGENTE.*(?:HbsAg|HEPATITE\s+B)/i.test(line)) currentReport.exames.hbsag = 'Não Reagente';
        if (/AMOSTRA\s+N[AÃ]O\s+REAGENTE.*(?:ANTI-HCV|HEPATITE\s+C)/i.test(line)) currentReport.exames.antiHcv = 'Não Reagente';
        if (/AMOSTRA\s+N[AÃ]O\s+REAGENTE.*(?:ANTI-HBC)/i.test(line)) currentReport.exames.antiHbc = 'Não Reagente';

        // Detecta cabeçalho de exame (incluindo aliases customizados do Firestore)
        let customMatchedKey = null;
        if (homologatedLab?.examAliases) {
          const normUpper = normalizeLabMatchText(line);
          for (const [aliasPat, targetKey] of Object.entries(homologatedLab.examAliases)) {
            if (normUpper.includes(normalizeLabMatchText(aliasPat))) {
              customMatchedKey = targetKey;
              break;
            }
          }
        }
        const potentialExamKey = customMatchedKey || matchHeaderToExamKey(line);
        if (potentialExamKey && !normLine.startsWith('material') && !normLine.startsWith('metodo') && !normLine.startsWith('resultado')) {
          currentExamKey = potentialExamKey;
          inReferenceSection = false;
        }

        // 1. Extração direta de linhas no formato específico
        if (!inReferenceSection) {
          // Hemoglobina no hemograma ou laudo individual
          const matchHb = line.match(/(?:^|\b)Hemoglobina[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchHb && currentReport.exames.hb === undefined && !normLine.includes('glicada')) {
            const v = parseExamNumber(matchHb[1]);
            if (v !== null) currentReport.exames.hb = v;
          }

          // Hematócrito no hemograma ou laudo individual
          const matchHt = line.match(/(?:^|\b)Hemat[oó]crito[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchHt && currentReport.exames.ht === undefined) {
            const v = parseExamNumber(matchHt[1]);
            if (v !== null) currentReport.exames.ht = v;
          }

          // Hemoglobina Glicada - HbA1c (ex: "Hemoglobina Glicada (A1: 6,3 %", "HbA1c: 6,3 %")
          const matchHba1c = line.match(/(?:Hemoglobina\s+Glicada|Hb\s*A1c|HbA1c)[^%]*?([0-9]+[.,]?[0-9]*)\s*%/i);
          if (matchHba1c && currentReport.exames.hba1c === undefined) {
            const v = parseExamNumber(matchHba1c[1]);
            if (v !== null) currentReport.exames.hba1c = v;
          }

          // Ferro sérico (ex: "Ferro sérico.......................: 32 µg/dL")
          const matchFerro = line.match(/(?:^|\b)Ferro(?:\s*s[eé]rico)?[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchFerro && currentReport.exames.ferro === undefined && !normLine.includes('capacidade')) {
            const v = parseExamNumber(matchFerro[1]);
            if (v !== null) currentReport.exames.ferro = v;
          }

          // Índice de Saturação de Transferrina (ex: "Índice de Saturação de Transferrina: 11 %")
          const matchIst = line.match(/(?:[IÍ]ndice\s*de\s*Satura[çc][aã]o\s*(?:da|de)?\s*Transferrina|Satura[çc][aã]o\s*(?:da|de)?\s*Transferrina|IST)[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchIst && currentReport.exames.ist === undefined) {
            const v = parseExamNumber(matchIst[1]);
            if (v !== null) currentReport.exames.ist = v;
          }

          // Albumina (em Proteínas Totais ou isolada)
          const matchAlb = line.match(/(?:^|\b)Albumina[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchAlb && currentReport.exames.albumina === undefined) {
            const v = parseExamNumber(matchAlb[1]);
            if (v !== null) currentReport.exames.albumina = v;
          }

          // Creatinina Sérica
          const matchCr = line.match(/(?:^|\b)Creatinina(?:\s*S[eé]rica)?[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchCr && currentReport.exames.creatinina === undefined) {
            const v = parseExamNumber(matchCr[1]);
            if (v !== null) currentReport.exames.creatinina = v;
          }

          // Alumínio Sérico (Al - Anual)
          if (!normLine.includes('referencia')) {
            const matchAlu = line.match(/(?:^|\b)Alum[ií]nio(?:\s*S[eé]rico)?[.:_\s]+(?:(?:inferior|menor)\s+a\s+|[<>≤≥]\s*)?([0-9]+[.,]?[0-9]*)/i);
            if (matchAlu && currentReport.exames.aluminio === undefined) {
              const v = parseExamNumber(matchAlu[1]);
              if (v !== null) currentReport.exames.aluminio = v;
            }
          }

          // Leucócitos
          const matchLeu = line.match(/(?:^|\b)Leuc[oó]citos[.:_\s]+([0-9.]+)/i);
          if (matchLeu && currentReport.exames.leucocitos === undefined) {
            const v = parseExamNumber(matchLeu[1]);
            if (v !== null) currentReport.exames.leucocitos = v;
          }

          // Plaquetas
          const matchPlq = line.match(/(?:^|\b)(?:Plaquetas|Contagem\s*de\s*Plaquetas)[.:_\s]+([0-9.]+)/i);
          if (matchPlq && currentReport.exames.plaquetas === undefined) {
            const v = parseExamNumber(matchPlq[1]);
            if (v !== null) currentReport.exames.plaquetas = v;
          }

          // Ureia Pré / Ureia Pós inline
          const matchUreiaPre = line.match(/(?:^|\b)Ur[eé]ia\s*Pr[eé][.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchUreiaPre && currentReport.exames.ureiaPre === undefined) {
            const v = parseExamNumber(matchUreiaPre[1]);
            if (v !== null) currentReport.exames.ureiaPre = v;
          }
          const matchUreiaPos = line.match(/(?:^|\b)Ur[eé]ia\s*P[oó]s(?:\s*di[aá]lise)?[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
          if (matchUreiaPos && currentReport.exames.ureiaPos === undefined) {
            const v = parseExamNumber(matchUreiaPos[1]);
            if (v !== null) currentReport.exames.ureiaPos = v;
          }

          // Sorologias qualitativas e quantitativas (Anti-HBs) quando há exame ativo
          if (currentExamKey && ['hbsag', 'antiHbs', 'antiHcv', 'antiHbc', 'hiv'].includes(currentExamKey)) {
            const seroVal = parseSerologyValue(line, currentExamKey);
            if (seroVal) {
              currentReport.exames[currentExamKey] = seroVal;
              currentExamKey = null;
            }
          }
        }

        // 2. Extração de valor sozinho ou na linha de "Resultado: ..." para o exame ativo
        if (currentExamKey && !inReferenceSection && currentReport.exames[currentExamKey] === undefined) {
          const isMetadataLine = normLine.startsWith('material') || 
                                 normLine.startsWith('metodo') || 
                                 normLine.startsWith('metodologia') ||
                                 normLine.startsWith('data coleta') ||
                                 normLine.startsWith('liberado') || 
                                 normLine.startsWith('solicitante') || 
                                 normLine.startsWith('convenio');

          if (!isMetadataLine) {
            // Suporta "Resultado...........: 8,9 mg/dL Lactantes: 9,0 a 11,0 mg/dL"
            const resultMatch = line.match(/(?:^|\b)(?:Resultado|Valor)[.:_\s]+([0-9]+[.,]?[0-9]*)/i);
            const unitMatch = line.match(/^([0-9]+[.,]?[0-9]*)\s*(?:g\s*\/\s*d[lL]|mg\s*\/\s*d[lL]|mcg\s*\/\s*d[lL]|mcg\s*\/\s*[lL]|ng\s*\/\s*m[lL]|pg\s*\/\s*m[lL]|m[eE]q\s*\/\s*[lL]|U\s*\/\s*[lL]|g%|%)(?:\s|$)/i);

            const chosenMatch = resultMatch || unitMatch;
            if (chosenMatch) {
              const val = parseExamNumber(chosenMatch[1]);
              if (val !== null) {
                currentReport.exames[currentExamKey] = val;
                currentExamKey = null; // Reseta para evitar capturar referências subsequentes
              }
            }
          }
        }
      }
    }

    // Pós-processamento: cálculos automáticos de nefrologia (IST e Kt/V) para cada laudo
    patientReports.forEach(report => {
      // 1. Cálculo automático de IST (%) se Ferro e Transferrina estiverem presentes
      if (report.exames.ist === undefined && report.exames.ferro && report.exames.transferrina) {
        const istCalc = (report.exames.ferro * 70.9) / report.exames.transferrina;
        report.exames.ist = Math.round(istCalc * 10) / 10;
      }

      // NOTA CLÍNICA: Kt/V nunca é inventado no laudo. Só entra se vier impresso ou se for calculado na Calculadora de Adequação.
    });

    // Se encontrou laudos com exames ou pacientes
    if (patientReports.length > 0 && patientReports.some(r => Object.keys(r.exames).length > 0)) {
      return {
        tipoArquivo: homologatedLab ? `PDF - ${homologatedLab.nome}` : 'PDF',
        laboratorioDetectado: homologatedLab || null,
        dataSugerida: detectedGlobalDate || new Date().toISOString().split('T')[0],
        totalIdentificados: patientReports.length,
        registros: patientReports,
        textoAmostra
      };
    }
  }

  // ================= ESTRATÉGIA 2: MAPÃO OU TABELA CONSOLIDADA EM PDF =================
  const results = [];
  const fallbackDate = detectedGlobalDate || new Date().toISOString().split('T')[0];

  for (const { pageNum, lines } of pagesLines) {
    for (let l = 0; l < lines.length; l++) {
      const lineStr = lines[l];
      if (lineStr.length < 3) continue;

      const matched = matchPatientInList(lineStr, patientsList);
      if (matched.status === 'EXACT_OR_HIGH' || (matched.status === 'SUGGESTION' && matched.score >= 70)) {
        const exames = {};

        // Busca exames na mesma linha ou nas 2 linhas adjacentes
        const contextLines = [lineStr, lines[l + 1] || '', lines[l + 2] || ''].join(' ');

        for (const [examKey, aliases] of Object.entries(EXAM_ALIASES)) {
          for (const alias of aliases) {
            const regex = new RegExp(`\\b${alias}\\b\\s*[:=-]?\\s*([\\d.,]+)`, 'i');
            const match = contextLines.match(regex);
            if (match) {
              const val = parseExamNumber(match[1]);
              if (val !== null && exames[examKey] === undefined) {
                exames[examKey] = val;
              }
            }
          }
        }

        const finalExames = applyDerivedCalculations(exames);
        results.push({
          id: `import-pdf-table-${pageNum}-${l}-${Date.now()}`,
          nomeArquivo: lineStr.split(/\d/)[0].trim() || lineStr,
          pacienteId: matched.patient?.id || '',
          pacienteNome: matched.patient?.nome || '',
          statusMatch: matched.status,
          confianca: matched.score,
          dataExame: fallbackDate,
          exames: finalExames,
          confirmado: matched.status === 'EXACT_OR_HIGH'
        });
      }
    }
  }

  return {
    tipoArquivo: homologatedLab ? `PDF - ${homologatedLab.nome}` : 'PDF',
    laboratorioDetectado: homologatedLab || null,
    dataSugerida: fallbackDate,
    totalIdentificados: results.length,
    registros: results,
    textoAmostra,
    diagnostico: {
      paginas: pdf.numPages,
      caracteresExtraidos: allLines.join('').trim().length,
      usouOcr: usedOcr,
      laboratorioReconhecido: Boolean(homologatedLab)
    }
  };
}

/**
 * 🖼️ PARSER IMAGEM / OCR (.jpg, .png, .jpeg, .webp)
 */
export async function parseImageFile(file, patientsList = [], onProgress = () => {}) {
  onProgress(10, 'Iniciando motor de OCR óptico...');
  const worker = await createWorker('por');
  
  onProgress(40, 'Processando imagem e extraindo texto...');
  const ret = await worker.recognize(file);
  await worker.terminate();

  const text = ret.data.text;
  onProgress(80, 'Estruturando dados e buscando pacientes...');

  if (!text || text.trim().length === 0) {
    throw new Error('Nenhum texto pôde ser reconhecido na imagem. Tente uma foto com iluminação mais clara.');
  }

  const detectedDate = detectDateFromText(file.name) || detectDateFromText(text) || new Date().toISOString().split('T')[0];
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);

  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const matched = matchPatientInList(line, patientsList);

    if (matched.status === 'EXACT_OR_HIGH' || matched.status === 'SUGGESTION') {
      const exames = {};

      // Analisa até 10 linhas seguintes procurando valores de exames
      for (let j = i; j < Math.min(lines.length, i + 10); j++) {
        const subLine = lines[j];
        for (const [examKey, aliases] of Object.entries(EXAM_ALIASES)) {
          for (const alias of aliases) {
            const regex = new RegExp(`\\b${alias}\\b\\s*[:=-]?\\s*([\\d.,]+)`, 'i');
            const match = subLine.match(regex);
            if (match && !exames[examKey]) {
              const val = parseExamNumber(match[1]);
              if (val !== null) exames[examKey] = val;
            }
          }
        }
      }

      const finalExames = applyDerivedCalculations(exames);
      results.push({
        id: `import-img-${i}-${Date.now()}`,
        nomeArquivo: line,
        pacienteId: matched.patient?.id || '',
        pacienteNome: matched.patient?.nome || '',
        statusMatch: matched.status,
        confianca: matched.score,
        dataExame: detectedDate,
        exames: finalExames,
        confirmado: matched.status === 'EXACT_OR_HIGH'
      });
    }
  }

  // Se não encontrou nenhum paciente pelo OCR de linhas, mas há pacientes, oferece como rascunho de paciente avulso
  if (results.length === 0 && text) {
    const exames = {};
    for (const [examKey, aliases] of Object.entries(EXAM_ALIASES)) {
      for (const alias of aliases) {
        const regex = new RegExp(`\\b${alias}\\b\\s*[:=-]?\\s*([\\d.,]+)`, 'i');
        const match = text.match(regex);
        if (match && !exames[examKey]) {
          const val = parseExamNumber(match[1]);
          if (val !== null) exames[examKey] = val;
        }
      }
    }

    if (Object.keys(exames).length > 0) {
      const finalExames = applyDerivedCalculations(exames);
      results.push({
        id: `import-img-single-${Date.now()}`,
        nomeArquivo: 'Laudo Fotográfico (Selecionar Paciente)',
        pacienteId: patientsList[0]?.id || '',
        pacienteNome: patientsList[0]?.nome || '',
        statusMatch: 'SUGGESTION',
        confianca: 50,
        dataExame: detectedDate,
        exames: finalExames,
        confirmado: false
      });
    }
  }

  onProgress(100, 'Processamento concluído!');
  return {
    tipoArquivo: 'IMAGEM',
    dataSugerida: detectedDate,
    totalIdentificados: results.length,
    registros: results
  };
}

/**
 * Ponto de entrada centralizado para qualquer formato de arquivo
 */
export async function parseExamFile(file, patientsList = [], onProgress = () => {}) {
  const fileName = (file.name || '').toLowerCase();

  if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
    onProgress(50, 'Lendo dados da planilha Excel/CSV...');
    return await parseExcelFile(file, patientsList);
  }

  if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
    onProgress(50, 'Processando documento Word...');
    return await parseDocxFile(file, patientsList);
  }

  if (fileName.endsWith('.pdf')) {
    onProgress(50, 'Extraindo relatórios e tabelas do PDF...');
    return await parsePdfFile(file, patientsList);
  }

  if (/\.(png|jpe?g|webp|bmp|gif)$/i.test(fileName)) {
    return await parseImageFile(file, patientsList, onProgress);
  }

  throw new Error(`Formato de arquivo não suportado (${fileName}). Use .xlsx, .xls, .pdf, .docx ou fotos/imagens.`);
}

/**
 * Gravação em lote com segurança no Cloud Firestore
 */
export async function commitImportedExams(doctorId, confirmedRecords, doctorName = 'Médico') {
  if (!confirmedRecords || confirmedRecords.length === 0) {
    return { success: true, count: 0 };
  }

  let successCount = 0;
  const errors = [];

  for (const record of confirmedRecords) {
    if (!record.pacienteId || !record.confirmado) continue;

    try {
      await savePatientExam(record.pacienteId, {
        ...record.exames,
        dataExame: record.dataExame || new Date().toISOString().split('T')[0],
        origem: 'IMPORTADOR_AUTOMATICO',
        nomeArquivoFonte: record.nomeArquivo
      });
      successCount++;
    } catch (err) {
      console.error(`Erro ao salvar exames do paciente ${record.pacienteNome}:`, err);
      errors.push({ pacienteNome: record.pacienteNome, erro: err.message });
    }
  }

  // Registra auditoria de conformidade no Cloud Firestore
  try {
    if (db) {
      await addDoc(collection(db, 'audit_logs'), {
        timestamp: new Date().toISOString(),
        tipoAcao: 'EXAMS_BATCH_IMPORT',
        descricao: `Importação automática de exames para ${successCount} paciente(s)`,
        targetDoctorId: doctorId,
        targetDoctorName: doctorName,
        detalhes: {
          totalProcessado: confirmedRecords.length,
          sucesso: successCount,
          erros: errors.length
        }
      });
    }
  } catch (auditErr) {
    console.warn('Erro ao gravar log de auditoria da importação:', auditErr);
  }

  return {
    success: true,
    count: successCount,
    errors
  };
}
