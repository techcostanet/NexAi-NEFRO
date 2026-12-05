import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase.js';
import { HOMOLOGATED_LABS, mergeLabProfiles } from '../data/labProfiles.js';

const LAB_TEMPLATES_COLLECTION = 'lab_templates';

let cachedTemplates = null;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

/**
 * Invalida o cache local em memória (sem uso de storage local do navegador)
 */
export function invalidateLabTemplatesCache() {
  cachedTemplates = null;
  cacheLoadedAt = 0;
}

/**
 * Carrega todos os templates de laboratórios persistidos no Cloud Firestore (`lab_templates`),
 * mesclando com os perfis homologados nativos do sistema.
 */
export async function getLabTemplates(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedTemplates && now - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedTemplates;
  }

  if (!db) {
    return [...HOMOLOGATED_LABS];
  }

  try {
    const snap = await getDocs(collection(db, LAB_TEMPLATES_COLLECTION));
    const firestoreTemplates = [];
    snap.forEach((docSnap) => {
      firestoreTemplates.push({ id: docSnap.id, ...docSnap.data() });
    });

    cachedTemplates = mergeLabProfiles(firestoreTemplates);
    cacheLoadedAt = now;
    return cachedTemplates;
  } catch (err) {
    console.warn('Aviso ao carregar lab_templates do Firestore (usando perfis nativos):', err?.message || err);
    return [...HOMOLOGATED_LABS];
  }
}

/**
 * Gera ID amigável para um novo laboratório aprendido
 */
function slugifyLabId(name = '') {
  const clean = String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `lab-${Date.now()}`;
}

/**
 * Persiste no Cloud Firestore (`lab_templates`) um novo laboratório ou novas assinaturas
 * aprendidas a partir de um laudo em PDF, garantindo que todos os médicos passem a reconhecê-lo.
 */
export async function saveLearnedLabTemplate({
  id = null,
  nome,
  cidade = 'Brasil',
  tipoLayout = 'LAUDO_CLINICO_MULTIPAGINAS',
  assinaturas = [],
  examesHomologados = [],
  examAliases = {},
  learnedBy = 'Médico'
}) {
  if (!db) throw new Error('Cloud Firestore não inicializado.');
  if (!nome || !nome.trim()) throw new Error('Informe o nome do laboratório.');

  const labId = id || slugifyLabId(nome);
  const currentList = await getLabTemplates(true);
  const existing = currentList.find((l) => l.id === labId);

  const cleanSigs = Array.from(
    new Set(
      [
        ...(existing?.assinaturas || []),
        ...(Array.isArray(assinaturas) ? assinaturas : [assinaturas]),
        nome.trim().toUpperCase()
      ]
        .map((s) => String(s || '').trim())
        .filter((s) => s.length >= 3)
    )
  );

  const cleanExams = Array.from(
    new Set([...(existing?.examesHomologados || []), ...(examesHomologados || [])])
  );

  const nowIso = new Date().toISOString();
  const payload = {
    id: labId,
    nome: existing?.nome || nome.trim(),
    cidade: existing?.cidade || cidade,
    status: existing?.status === 'HOMOLOGADO' ? 'HOMOLOGADO' : 'APRENDIDO',
    confianca: '100%',
    tipoLayout: existing?.tipoLayout || tipoLayout,
    assinaturas: cleanSigs,
    examesHomologados: cleanExams,
    totalExames: cleanExams.length,
    examAliases: {
      ...(existing?.examAliases || {}),
      ...(examAliases || {})
    },
    aprendidoPor: existing?.aprendidoPor || learnedBy,
    atualizadoEm: nowIso,
    ...(existing ? {} : { criadoEm: nowIso, dataHomologacao: nowIso.split('T')[0] })
  };

  await setDoc(doc(db, LAB_TEMPLATES_COLLECTION, labId), payload, { merge: true });
  invalidateLabTemplatesCache();
  return payload;
}

/**
 * Garante que todos os perfis homologados nativos estejam sincronizados no Firestore
 */
export async function syncNativeLabsToFirestore() {
  if (!db) return [];
  const synced = [];
  for (const lab of HOMOLOGATED_LABS) {
    const docRef = doc(db, LAB_TEMPLATES_COLLECTION, lab.id);
    await setDoc(
      docRef,
      {
        ...lab,
        atualizadoEm: new Date().toISOString()
      },
      { merge: true }
    );
    synced.push(lab.id);
  }
  invalidateLabTemplatesCache();
  return synced;
}
