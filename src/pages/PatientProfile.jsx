import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Activity, 
  Droplet, 
  Pill, 
  AlertTriangle, 
  Plus, 
  Edit, 
  Calendar, 
  Building2, 
  User, 
  UserX,
  UserMinus,
  Clock, 
  Loader2, 
  FileText, 
  CheckCircle2,
  Trash2,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  HeartPulse,
  Scale,
  Phone,
  AlertCircle,
  FlaskConical,
  ChevronRight,
  ChevronDown,
  UploadCloud,
  HeartHandshake,
  Bug,
  Printer, 
  FileDown, 
  TrendingUp, 
  List,
  CheckSquare, 
  Sparkles, 
  Save, 
  X,
  FileCheck,
  Eye,
  Copy,
  Check,
  Trophy,
  Syringe,
  ClipboardList,
  Calculator
} from 'lucide-react';
import { 
  subscribeToPatientById, 
  deletePatientExam,
  deletePatientMedication,
  toggleMedicationStatus,
  deletePatientEvolution,
  deletePatientPrescription,
  addPatientWeightRecord,
  deletePatientWeightRecord,
  deletePatientBloodCulture,
  STATUS_TRANSPLANTE_OPTIONS,
  getAnticoagulacaoInfo,
  consolidatePatientExams,
  savePatientKtvCalculation
} from '../services/patientService';
import { subscribeDoctorProfile } from '../services/doctorService';
import { normalizeMedicamentosList, getMedicationStatus } from '../data/dialysisMedications';
import { useAuth } from '../context/AuthContext';
import PatientFormModal from '../components/PatientFormModal';
import ExamFormModal from '../components/ExamFormModal';
import MedicationModal from '../components/MedicationModal';
import EvolutionModal from '../components/EvolutionModal';
import EvolutionPrintDocument from '../components/EvolutionPrintDocument';
import ExamImportModal from '../components/ExamImportModal';
import PrescriptionModal from '../components/PrescriptionModal';
import PrescriptionPrintModal from '../components/PrescriptionPrintModal';
import PatientBulletinModal from '../components/patientBulletin/PatientBulletinModal';
import ConfirmDeceasedModal from '../components/ConfirmDeceasedModal';
import PatientDischargeModal from '../components/PatientDischargeModal';
import LmeModal from '../components/lme/LmeModal';
import LmePatientSection from '../components/lme/LmePatientSection';
import ExamHistorySection from '../components/patient/ExamHistorySection';
import VascularAccessTab from '../components/patient/VascularAccessTab';
import KtvCalculatorModal from '../components/patient/KtvCalculatorModal';
import TransplantReportPdf from '../components/pdf/TransplantReportPdf';
import { downloadPdfDocument } from '../services/pdfService';
import { printElement } from '../utils/printUtils';
import { safeFormatDate, getExamTime, normalizeDateToString, formatShortColetaDate } from '../utils/dateUtils';
import { evaluateExam, parseExamNumber, calculateCorrectedCalcium, calculateURR } from '../utils/examRanges';

/**
 * Componente de Badge Clínico em formato de quadradinho compacto
 * Exibe resultado de exames laboratoriais com cores de meta:
 * 🟢 Verde (Bom/Meta) | 🟡 Amarelo (Médio/Atenção) | 🔴 Vermelho (Crítico/Alterado)
 */
function ExamBadge({ examKey, value, suffix = '', title = '' }) {
  if (value === null || value === undefined || value === '' || value === '-') {
    return <span style={{ color: '#94a3b8' }}>-</span>;
  }
  const evalResult = evaluateExam(examKey, value);
  const formattedText = `${value}${suffix}`;

  if (evalResult.status === 'neutro') {
    return <span style={{ color: '#475569' }}>{formattedText}</span>;
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2px 6px',
        borderRadius: '6px',
        fontSize: '0.80rem',
        fontWeight: 'bold',
        background: evalResult.bg,
        border: `1px solid ${evalResult.border}`,
        color: evalResult.color,
        lineHeight: '1.2',
        whiteSpace: 'nowrap'
      }}
      title={title || `${evalResult.label}: ${formattedText}`}
    >
      {formattedText}
    </span>
  );
}

export default function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeDoctorId, userRole } = useAuth();
  
  const [patient, setPatient] = useState(null);
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'exams' | 'medications' | 'evolutions'
  
  // Modais
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [isDischargeModalOpen, setIsDischargeModalOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [examToEdit, setExamToEdit] = useState(null);
  const [examIndexToEdit, setExamIndexToEdit] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [isMedicationModalOpen, setIsMedicationModalOpen] = useState(false);
  const [medicationToEdit, setMedicationToEdit] = useState(null);
  const [medFilter, setMedFilter] = useState('todos'); // 'todos' | 'continuo' | 'temporario' | 'alerta' | 'inativos'

  const [isEvolutionModalOpen, setIsEvolutionModalOpen] = useState(false);
  const [evolutionToEdit, setEvolutionToEdit] = useState(null);
  const [evolutionToPrint, setEvolutionToPrint] = useState(null);
  const [copiedEvoId, setCopiedEvoId] = useState(null);

  // Modais de Receituário / Emissão de Receitas
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [prescriptionToEdit, setPrescriptionToEdit] = useState(null);
  const [prescriptionInitialTipo, setPrescriptionInitialTipo] = useState('simples');
  const [isPrescriptionPrintModalOpen, setIsPrescriptionPrintModalOpen] = useState(false);
  const [prescriptionToPrint, setPrescriptionToPrint] = useState(null);
  const [isPrescriptionMenuOpen, setIsPrescriptionMenuOpen] = useState(false);
  const prescriptionMenuRef = useRef(null);
  const [isTransplantMenuOpen, setIsTransplantMenuOpen] = useState(false);
  const transplantMenuRef = useRef(null);

  // Modais de LME (Alto Custo SUS)
  const [isLmeModalOpen, setIsLmeModalOpen] = useState(false);
  const [lmeToEdit, setLmeToEdit] = useState(null);
  const [isRenovacaoLme, setIsRenovacaoLme] = useState(false);

  // Fecha os menus de prescrição e transplante ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (prescriptionMenuRef.current && !prescriptionMenuRef.current.contains(event.target)) {
        setIsPrescriptionMenuOpen(false);
      }
      if (transplantMenuRef.current && !transplantMenuRef.current.contains(event.target)) {
        setIsTransplantMenuOpen(false);
      }
    }
    if (isPrescriptionMenuOpen || isTransplantMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPrescriptionMenuOpen, isTransplantMenuOpen]);

  // Novos Modais para Peso, Transplante e Lock Therapy
  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false);
  const [ponderalTab, setPonderalTab] = useState('grafico'); // 'grafico' | 'lista'
  const [weightFormData, setWeightFormData] = useState({
    data: new Date().toISOString().slice(0, 16),
    peso: '',
    tipo: 'Pré-HD',
    observacoes: ''
  });
  const [savingWeight, setSavingWeight] = useState(false);
  const [isTransplantReportOpen, setIsTransplantReportOpen] = useState(false);
  const [isLockTherapyModalOpen, setIsLockTherapyModalOpen] = useState(false);
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [isBulletinModalOpen, setIsBulletinModalOpen] = useState(false);
  const [isKtvModalOpen, setIsKtvModalOpen] = useState(false);
  const [isDownloadingTransplantPdf, setIsDownloadingTransplantPdf] = useState(false);

  const handleDownloadTransplantPdf = async () => {
    try {
      setIsDownloadingTransplantPdf(true);
      const safeName = (patient?.nome || 'Paciente').replace(/\s+/g, '_');
      const fileName = `Laudo_Transplante_${safeName}.pdf`;
      await downloadPdfDocument(
        <TransplantReportPdf
          patient={patient}
          doctorInfo={doctorInfo}
          statusTransplante={statusTransplante}
          acessoVascular={acessoVascular}
          exames={exames}
          hemoculturas={hemoculturas}
          medicamentosList={medicamentosList}
          ultimoPeso={ultimoPeso}
        />,
        fileName
      );
    } catch (err) {
      console.error('Falha ao baixar PDF do transplante:', err);
      printElement('printable-transplant-report-doc');
    } finally {
      setIsDownloadingTransplantPdf(false);
    }
  };

  const handlePrintTransplant = () => {
    printElement('printable-transplant-report-doc', `Laudo Transplante - ${patient?.nome || ''}`);
  };

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToPatientById(id, (data) => {
      if (data) {
        // Validação de isolamento: se for médico, apenas acessa seus próprios pacientes
        if (userRole !== 'admin' && activeDoctorId && data.doctorId && data.doctorId !== activeDoctorId) {
          console.warn("Acesso bloqueado: o paciente pertence a outro médico.");
          setPatient(null);
          setLoading(false);
          navigate('/doctor');
          return;
        }
        setPatient(data);
      } else {
        setPatient(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [id, activeDoctorId, userRole, navigate]);

  useEffect(() => {
    if (!activeDoctorId) return;
    const unsubDoc = subscribeDoctorProfile(activeDoctorId, (data) => {
      if (data) setDoctorInfo(data);
    });
    return () => unsubDoc();
  }, [activeDoctorId]);

  // Ações de Exames
  const handleOpenNewExam = () => {
    setExamToEdit(null);
    setExamIndexToEdit(null);
    setIsExamModalOpen(true);
  };

  const handleEditExam = (exam, index) => {
    setExamToEdit(exam);
    setExamIndexToEdit(index);
    setIsExamModalOpen(true);
  };

  const handleDeleteExam = async (index) => {
    if (window.confirm("Deseja realmente remover este registro de exame?")) {
      await deletePatientExam(patient.id, index);
    }
  };

  const handleSaveKtv = async (ktvData) => {
    if (!patient?.id) return;
    try {
      const updated = await savePatientKtvCalculation(patient.id, ktvData);
      if (updated) {
        setPatient(prev => ({ ...prev, ...updated }));
      }
    } catch (err) {
      console.error("Erro ao salvar cálculo de Kt/V:", err);
      alert("Não foi possível salvar o cálculo de Kt/V. Tente novamente.");
      throw err;
    }
  };

  // Ações de Medicamentos
  const handleOpenNewMedication = () => {
    setMedicationToEdit(null);
    setIsMedicationModalOpen(true);
  };

  const handleEditMedication = (med) => {
    setMedicationToEdit(med);
    setIsMedicationModalOpen(true);
  };

  const handleDeleteMedication = async (medId) => {
    if (window.confirm("Deseja realmente excluir esta prescrição?")) {
      await deletePatientMedication(patient.id, medId);
    }
  };

  const handleToggleMedicationActive = async (med) => {
    const nextActive = !med.ativo;
    const msg = nextActive ? "Reativar esta prescrição?" : "Suspender/finalizar esta prescrição?";
    if (window.confirm(msg)) {
      await toggleMedicationStatus(patient.id, med.id, nextActive);
    }
  };

  // Ações de Evolução
  const handleOpenNewEvolution = () => {
    setEvolutionToEdit(null);
    setIsEvolutionModalOpen(true);
  };

  const handleEditEvolution = (evo) => {
    setEvolutionToEdit(evo);
    setIsEvolutionModalOpen(true);
  };

  const handleDeleteEvolution = async (evoId) => {
    if (window.confirm("Deseja realmente excluir este registro de evolução médica?")) {
      await deletePatientEvolution(patient.id, evoId);
    }
  };

  const handlePrintSingleEvolution = async (evo) => {
    setEvolutionToPrint(evo);
    setTimeout(async () => {
      await printElement('printable-single-evolution-area', `NexAi-NEFRO - Evolucao - ${patient?.nome || 'Paciente'}`);
    }, 150);
  };

  const handleCopyEvolutionText = async (evo) => {
    const textToCopy = evo?.condutaClinica || '';
    if (!textToCopy.trim()) return;

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedEvoId(evo.id);
      setTimeout(() => setCopiedEvoId(null), 3000);
    } catch (err) {
      console.warn("Falha ao copiar evolução:", err);
      try {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopiedEvoId(evo.id);
        setTimeout(() => setCopiedEvoId(null), 3000);
      } catch (fallbackErr) {
        console.error("Falha fatal no fallback de cópia:", fallbackErr);
      }
    }
  };

  // Ações de LME (Alto Custo SUS)
  const handleOpenNewLme = () => {
    setLmeToEdit(null);
    setIsRenovacaoLme(false);
    setIsLmeModalOpen(true);
  };

  const handleEditLme = (lme) => {
    setLmeToEdit(lme);
    setIsRenovacaoLme(false);
    setIsLmeModalOpen(true);
  };

  const handleRenewLme = (lme) => {
    setLmeToEdit(lme);
    setIsRenovacaoLme(true);
    setIsLmeModalOpen(true);
  };

  // Ações de Peso & Evolução Ponderal
  const handleSaveWeight = async (e) => {
    e.preventDefault();
    if (!weightFormData.peso) return;
    try {
      setSavingWeight(true);
      await addPatientWeightRecord(patient.id, weightFormData);
      setIsWeightModalOpen(false);
      setWeightFormData({
        data: new Date().toISOString().slice(0, 16),
        peso: '',
        tipo: 'Pré-HD',
        observacoes: ''
      });
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar aferição de peso no Firestore.');
    } finally {
      setSavingWeight(false);
    }
  };

  const handleDeleteWeight = async (weightId) => {
    if (window.confirm("Deseja realmente excluir esta aferição de peso do histórico?")) {
      await deletePatientWeightRecord(patient.id, weightId);
    }
  };

  const handleDeleteBloodCulture = async (cultureId) => {
    if (window.confirm("Deseja realmente excluir este laudo de hemocultura?")) {
      await deletePatientBloodCulture(patient.id, cultureId);
    }
  };

  // Handlers de Receituário Médico
  const handleOpenNewPrescription = (tipo = 'simples') => {
    setPrescriptionToEdit(null);
    setPrescriptionInitialTipo(tipo);
    setIsPrescriptionModalOpen(true);
  };

  const handleEditPrescription = (rec) => {
    setPrescriptionToEdit(rec);
    setPrescriptionInitialTipo(rec.tipoReceita || 'simples');
    setIsPrescriptionModalOpen(true);
  };

  const handleViewPrescription = (rec) => {
    setPrescriptionToPrint(rec);
    setIsPrescriptionPrintModalOpen(true);
  };

  const handleDuplicatePrescription = (rec) => {
    setPrescriptionToEdit({
      ...rec,
      id: null,
      numeroReceita: null,
      dataEmissao: new Date().toISOString().split('T')[0]
    });
    setPrescriptionInitialTipo(rec.tipoReceita || 'simples');
    setIsPrescriptionModalOpen(true);
  };

  const handleSavedPrescription = (savedDoc, openPrint = false) => {
    if (openPrint && savedDoc) {
      setPrescriptionToPrint(savedDoc);
      setIsPrescriptionPrintModalOpen(true);
    }
  };

  const handleDeletePrescription = async (prescriptionId) => {
    if (window.confirm("Deseja realmente excluir esta receita médica do histórico do paciente?")) {
      try {
        await deletePatientPrescription(patient.id, prescriptionId);
      } catch (err) {
        console.error("Erro ao excluir receita:", err);
        alert("Erro ao excluir receita médica.");
      }
    }
  };

  // Ordena histórico cronológico: coletas mais recentes no topo, preservando o índice original para edições e exclusões
  const sortedHistoricoExames = useMemo(() => {
    const list = Array.isArray(patient?.historicoExames) ? patient.historicoExames : [];
    return [...list]
      .filter(item => item && typeof item === 'object')
      .map((item, originalIndex) => ({ ...item, _originalIndex: originalIndex }))
      .sort((a, b) => getExamTime(b.dataExame) - getExamTime(a.dataExame));
  }, [patient?.historicoExames]);

  // Consolidação de exames: exibe sempre o último resultado de cada exame coletado (mensal, trimestral, semestral e anual)
  const { consolidados: ultimosExames = {}, datas: ultimosExamesDatas = {} } = useMemo(() => {
    if (!patient) return { consolidados: {}, datas: {} };
    try {
      return consolidatePatientExams(sortedHistoricoExames, patient.exames || {}) || { consolidados: {}, datas: {} };
    } catch (err) {
      console.error("Erro ao consolidar exames do paciente:", err);
      return { consolidados: patient.exames || {}, datas: {} };
    }
  }, [sortedHistoricoExames, patient]);

  if (loading) {
    return (
      <div className="container flex items-center justify-center h-screen flex-col gap-4">
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
        <p className="text-muted text-sm">Carregando prontuário eletrônico...</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="container flex items-center justify-center h-screen flex-col gap-4">
        <h2>Paciente não encontrado</h2>
        <button className="btn btn-outline" onClick={() => navigate('/doctor')}>Voltar ao Painel</button>
      </div>
    );
  }

  const acessoVascular = patient.acessoVascular || {};
  const historicoAcesso = Array.isArray(patient.historicoAcesso) ? patient.historicoAcesso : [];
  const medicamentosList = normalizeMedicamentosList(patient.medicamentos);
  const historicoExames = Array.isArray(patient.historicoExames) ? patient.historicoExames : [];
  const exames = ultimosExames || patient.exames || {};
  const dataUltimaColetaGeral = sortedHistoricoExames[0]?.dataExame || null;

  // Helper para renderizar tag sutil da data caso o exame venha de uma coleta anterior à mais recente
  const renderColetaBadge = (examKey) => {
    if (!ultimosExamesDatas) return null;
    const dataColeta = ultimosExamesDatas[examKey];
    if (!dataColeta) return null;
    const normDataColeta = normalizeDateToString(dataColeta);
    const normDataGeral = normalizeDateToString(dataUltimaColetaGeral);
    if (normDataGeral && normDataColeta && normDataColeta !== normDataGeral) {
      const shortDate = formatShortColetaDate(normDataColeta);
      return (
        <span 
          style={{ 
            fontSize: '0.62rem', 
            color: '#64748b', 
            backgroundColor: '#f1f5f9', 
            padding: '1px 5px', 
            borderRadius: '4px', 
            marginLeft: '5px',
            fontWeight: 'normal',
            border: '1px solid #e2e8f0',
            verticalAlign: 'middle'
          }} 
          title={`Coleta anterior deste exame: ${safeFormatDate(dataColeta)}`}
        >
          {shortDate}
        </span>
      );
    }
    return null;
  };

  const evolucoes = Array.isArray(patient.evolucoes) ? patient.evolucoes : [];
  const receitas = Array.isArray(patient.receitas) ? patient.receitas : [];
  const historicoPesos = Array.isArray(patient.historicoPesos) ? patient.historicoPesos : [];
  const hemoculturas = Array.isArray(patient.hemoculturas) ? patient.hemoculturas : [];

  // Status de Transplante Renal
  const statusTransplante = patient.statusTransplante || patient.status || 'Não Avaliado';
  const transplantOpt = STATUS_TRANSPLANTE_OPTIONS.find(o => o.value === statusTransplante) || {
    value: statusTransplante,
    label: statusTransplante,
    badgeBg: '#f1f5f9',
    color: '#475569',
    border: '#cbd5e1'
  };

  // Cálculos de Ganho Interdialítico & Evolução de Peso (Melhoria 1)
  const ultimoPeso = historicoPesos.length > 0 ? historicoPesos[0].peso : (patient.ultimoPesoAferido || null);
  const pesoSecoNum = patient.pesoSeco ? parseFloat(String(patient.pesoSeco).replace(',', '.')) : null;
  const ganhoKg = (ultimoPeso && pesoSecoNum) ? parseFloat((ultimoPeso - pesoSecoNum).toFixed(2)) : null;
  const pidgPct = (ganhoKg !== null && pesoSecoNum && pesoSecoNum > 0) ? parseFloat(((ganhoKg / pesoSecoNum) * 100).toFixed(1)) : null;
  const isHipervolemia = pidgPct !== null && pidgPct > 4.5;
  const isHipotensaoRisco = ganhoKg !== null && ganhoKg < 0;

  // Hemocultura Crítica / Positiva Recente
  const hasPositiveCulture = hemoculturas.some(h => h.resultado === 'Positiva');

  // Alertas Laboratoriais
  const hbBaixa = exames.hb !== null && exames.hb !== undefined && exames.hb < 10;
  const pthAlto = exames.pth !== null && exames.pth !== undefined && exames.pth > 600;
  const fosforoAlto = exames.fosforo !== null && exames.fosforo !== undefined && exames.fosforo > 5.5;
  const kAlto = exames.k !== null && exames.k !== undefined && exames.k > 5.5;
  const albuminaBaixa = exames.albumina !== null && exames.albumina !== undefined && exames.albumina < 3.8;
  const hco3Baixo = exames.hco3 !== null && exames.hco3 !== undefined && exames.hco3 < 22;
  const hasLabAlerts = hbBaixa || pthAlto || fosforoAlto || kAlto || albuminaBaixa || hco3Baixo;

  // Alertas de Medicamentos
  const medAlerts = medicamentosList.filter(m => {
    if (!m.ativo) return false;
    const st = getMedicationStatus(m);
    return st.status === 'expirando' || st.status === 'expirado';
  });

  // Anticoagulação na Hemodiálise
  const anticoagulacaoInfo = getAnticoagulacaoInfo(patient);

  // Filtragem de Medicamentos
  const filteredMedicamentos = medicamentosList.filter(med => {
    if (medFilter === 'todos') return true;
    if (medFilter === 'continuo') return med.tipo === 'continuo' && med.ativo !== false;
    if (medFilter === 'temporario') return med.tipo === 'temporario' && med.ativo !== false;
    if (medFilter === 'alerta') {
      const st = getMedicationStatus(med);
      return st.status === 'expirando' || st.status === 'expirado';
    }
    if (medFilter === 'inativos') return med.ativo === false;
    return true;
  });

  return (
    <div className="container" style={{ paddingBottom: '5rem', maxWidth: '1100px' }}>
      
      {/* ================= CABEÇALHO CLÍNICO DO PACIENTE ================= */}
      <header className="glass-panel mt-3 mb-6" style={{ borderRadius: '20px', background: 'rgba(255, 255, 255, 0.95)', padding: '1.5rem 1.75rem', boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.05)', marginBottom: '1.5rem' }}>
        <div className="flex justify-between items-start flex-wrap gap-4">
          
          <div className="flex items-start gap-4">
            <button 
              type="button"
              className="btn btn-outline" 
              onClick={() => {
                navigate('/doctor');
              }} 
              style={{ 
                padding: '0.65rem', 
                borderRadius: '12px', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                marginTop: '2px',
                border: '1px solid #e2e8f0',
                background: '#ffffff'
              }}
              title="Voltar para a lista de pacientes"
            >
              <ArrowLeft size={18} color="var(--primary)" />
            </button>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-slate-800 tracking-tight" style={{ lineHeight: '1.25' }}>
                  {patient.nome}
                </h1>
                
                <span 
                  style={{ 
                    fontSize: '0.75rem', 
                    padding: '3px 12px', 
                    borderRadius: '20px', 
                    background: transplantOpt.badgeBg, 
                    color: transplantOpt.color, 
                    border: `1px solid ${transplantOpt.border}`, 
                    fontWeight: '700', 
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                  title="Status no Transplante Renal"
                >
                  <HeartHandshake size={14} />
                  <span>Tx: {transplantOpt.label}</span>
                </span>

                <span style={{ fontSize: '0.75rem', padding: '3px 11px', borderRadius: '20px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: '600', whiteSpace: 'nowrap' }}>
                  {patient.turno || '3º Turno'}
                </span>

                {patient.convenio && (
                  <span 
                    style={{ 
                      fontSize: '0.75rem', 
                      padding: '3px 11px', 
                      borderRadius: '20px', 
                      background: '#f0fdf4', 
                      color: '#15803d', 
                      border: '1px solid #bbf7d0', 
                      fontWeight: '700', 
                      whiteSpace: 'nowrap' 
                    }}
                    title={`Convênio Pagador: ${patient.convenio}`}
                  >
                    🏥 {patient.convenio}
                  </span>
                )}

                {patient.modalidade && (
                  <span 
                    style={{ 
                      fontSize: '0.75rem', 
                      padding: '3px 11px', 
                      borderRadius: '20px', 
                      background: patient.modalidade === 'APD' || patient.modalidade === 'CAPD' ? '#fdf4ff' : '#f8fafc', 
                      color: patient.modalidade === 'APD' || patient.modalidade === 'CAPD' ? '#86198f' : '#334155', 
                      border: `1px solid ${patient.modalidade === 'APD' || patient.modalidade === 'CAPD' ? '#f5d0fe' : '#cbd5e1'}`, 
                      fontWeight: '700', 
                      whiteSpace: 'nowrap' 
                    }}
                    title={`Modalidade Dialítica: ${patient.modalidade}`}
                  >
                    ⚡ {patient.modalidade}
                  </span>
                )}

                {/* Pill de Anticoagulação alinhado ao padrão dos pills de status */}
                <span 
                  className="cursor-pointer transition-all hover:scale-105"
                  onClick={() => setIsPatientModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.75rem',
                    fontWeight: anticoagulacaoInfo.isSemHeparina ? '700' : '600',
                    padding: '3px 11px',
                    borderRadius: '20px',
                    background: anticoagulacaoInfo.bg,
                    color: anticoagulacaoInfo.color,
                    border: `1px solid ${anticoagulacaoInfo.border}`,
                    boxShadow: anticoagulacaoInfo.isSemHeparina ? '0 0 0 2px rgba(239, 68, 68, 0.3)' : 'none',
                    whiteSpace: 'nowrap'
                  }}
                  title={`Anticoagulação na Diálise: ${anticoagulacaoInfo.textoCompleto} (Clique para alterar)`}
                >
                  {anticoagulacaoInfo.isSemHeparina ? (
                    <AlertTriangle size={13} color="#dc2626" />
                  ) : (
                    <Syringe size={13} color="#2563eb" />
                  )}
                  <span>{anticoagulacaoInfo.labelCurto}</span>
                </span>
              </div>

              <div className="flex items-center gap-3.5 mt-2.5 flex-wrap text-sm text-slate-600 font-medium">
                <span className="flex items-center gap-1.5" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Building2 size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                  <strong className="text-slate-800">{patient.clinica || 'Dialize Betim'}</strong>
                </span>
                
                {patient.cpf && (
                  <span className="text-slate-600 font-semibold" style={{ background: '#f1f5f9', padding: '1px 7px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    CPF: {patient.cpf}
                  </span>
                )}

                {patient.idade && (
                  <span className="text-slate-500">• {patient.idade} anos {patient.sexo ? `(${patient.sexo})` : ''}</span>
                )}
                
                {patient.dataNascimento && (
                  <span className="text-slate-500">• Nasc: {safeFormatDate(patient.dataNascimento)}</span>
                )}

                {patient.etiologiaDRC ? (
                  <span 
                    className="text-slate-500 cursor-pointer hover:text-blue-600 transition-colors" 
                    onClick={() => setIsPatientModalOpen(true)}
                    title="Clique para editar a etiologia da DRC"
                  >
                    • Etiologia: <strong className="text-slate-700 hover:text-blue-700">{patient.etiologiaDRC}</strong>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPatientModalOpen(true)}
                    className="text-xs text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md hover:bg-blue-100 transition-colors"
                    title="Definir etiologia da DRC"
                  >
                    + Definir Etiologia
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ações Rápidas no Cabeçalho */}
          <div className="flex items-center gap-1.5 flex-wrap mobile-scroll-row" style={{ gap: '0.35rem' }}>
            <button 
              className="btn btn-outline" 
              onClick={() => setIsPatientModalOpen(true)}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#cbd5e1', background: '#f8fafc', color: '#334155' }}
              title="Editar cadastro do paciente"
            >
              <Edit size={14} color="#475569" />
              <span>Editar</span>
            </button>

            <button 
              type="button"
              className="btn btn-outline" 
              onClick={() => setIsDischargeModalOpen(true)}
              style={{ 
                padding: '0.42rem 0.72rem', 
                fontSize: '0.80rem', 
                fontWeight: '600', 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '5px', 
                whiteSpace: 'nowrap', 
                borderRadius: '10px', 
                borderColor: '#fecaca', 
                background: '#fff1f2', 
                color: '#be123c',
                transition: 'all 0.15s ease'
              }}
              title="Desligar paciente do cadastro"
            >
              <UserMinus size={14} color="#e11d48" />
              <span>Desligar</span>
            </button>

            <button 
              type="button"
              className="btn btn-outline" 
              onClick={handleOpenNewLme}
              style={{ 
                padding: '0.42rem 0.72rem', 
                fontSize: '0.80rem', 
                fontWeight: '600', 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '5px', 
                whiteSpace: 'nowrap', 
                borderRadius: '10px', 
                borderColor: '#bfdbfe', 
                background: '#eff6ff', 
                color: '#1d4ed8' 
              }}
              title="Emitir ou renovar LME"
            >
              <ClipboardList size={14} color="#2563eb" />
              <span>LME</span>
            </button>

            <button 
              className="btn btn-outline" 
              onClick={() => setIsWeightModalOpen(true)}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#a7f3d0', background: '#ecfdf5', color: '#065f46' }}
              title="Registrar pesagem"
            >
              <Scale size={14} color="#059669" />
              <span>Peso</span>
            </button>

            {/* Menu Unificado: Módulo de Transplante Renal */}
            <div style={{ position: 'relative' }} ref={transplantMenuRef}>
              <button 
                type="button"
                className="btn btn-outline" 
                onClick={() => setIsTransplantMenuOpen(!isTransplantMenuOpen)}
                style={{ 
                  padding: '0.42rem 0.72rem', 
                  fontSize: '0.80rem', 
                  fontWeight: '600', 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '5px', 
                  whiteSpace: 'nowrap', 
                  borderRadius: '10px', 
                  borderColor: isTransplantMenuOpen ? '#7c3aed' : '#ddd6fe', 
                  background: isTransplantMenuOpen ? '#ede9fe' : '#f5f3ff', 
                  color: isTransplantMenuOpen ? '#5b21b6' : '#6d28d9',
                  boxShadow: isTransplantMenuOpen ? '0 0 0 2px rgba(124, 58, 237, 0.2)' : 'none',
                  transition: 'all 0.15s ease'
                }}
                title="Módulo de Transplante Renal"
              >
                <CheckSquare size={14} color={isTransplantMenuOpen ? "#5b21b6" : "#7c3aed"} />
                <span>Transplante</span>
                <ChevronDown 
                  size={13} 
                  color={isTransplantMenuOpen ? "#5b21b6" : "#6d28d9"}
                  style={{ 
                    transform: isTransplantMenuOpen ? 'rotate(180deg)' : 'none', 
                    transition: 'transform 0.2s ease' 
                  }} 
                />
              </button>

              {isTransplantMenuOpen && (
                <div 
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    zIndex: 60,
                    minWidth: '280px',
                    maxWidth: 'calc(100vw - 2rem)',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                    padding: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsTransplantMenuOpen(false);
                      setIsChecklistModalOpen(true);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ padding: '6px', borderRadius: '8px', background: '#f5f3ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckSquare size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b' }}>
                        Checklist SNT
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                        Sorologias e exames da fila
                      </div>
                    </div>
                  </button>

                  <div style={{ height: '1px', background: '#f1f5f9', margin: '3px 6px' }} />

                  <button
                    type="button"
                    onClick={() => {
                      setIsTransplantMenuOpen(false);
                      setIsTransplantReportOpen(true);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ padding: '6px', borderRadius: '8px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Printer size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b' }}>
                        Encaminhamento
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                        Laudo timbrado em PDF
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button 
              className="btn btn-outline" 
              onClick={() => setIsBulletinModalOpen(true)}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#fde68a', background: '#fffbeb', color: '#b45309' }}
              title="Gerar Boletim do paciente"
            >
              <Trophy size={14} color="#d97706" />
              <span>Boletim</span>
            </button>

            <button 
              className="btn btn-outline" 
              onClick={handleOpenNewExam}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#86efac', background: '#f0fdf4', color: '#15803d' }}
              title="Lançar novos exames"
            >
              <FlaskConical size={14} color="#16a34a" />
              <span>Exames</span>
            </button>

            <button 
              className="btn btn-outline" 
              onClick={() => setIsImportModalOpen(true)}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#bae6fd', background: '#f0f9ff', color: '#0369a1' }}
              title="Importar laudo ou foto de exames"
            >
              <UploadCloud size={14} color="#0284c7" />
              <span>Importar</span>
            </button>

            {/* Menu Unificado: Prescrição */}
            <div style={{ position: 'relative' }} ref={prescriptionMenuRef}>
              <button 
                type="button"
                className="btn btn-outline" 
                onClick={() => setIsPrescriptionMenuOpen(!isPrescriptionMenuOpen)}
                style={{ 
                  padding: '0.42rem 0.72rem', 
                  fontSize: '0.80rem', 
                  fontWeight: '600', 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '5px', 
                  whiteSpace: 'nowrap', 
                  borderRadius: '10px', 
                  borderColor: isPrescriptionMenuOpen ? '#818cf8' : '#fed7aa', 
                  background: isPrescriptionMenuOpen ? '#eef2ff' : '#fff7ed', 
                  color: isPrescriptionMenuOpen ? '#4338ca' : '#c2410c',
                  boxShadow: isPrescriptionMenuOpen ? '0 0 0 2px rgba(99, 102, 241, 0.2)' : 'none',
                  transition: 'all 0.15s ease'
                }}
                title="Prescrever medicamentos ou emitir receita"
              >
                <Pill size={14} color={isPrescriptionMenuOpen ? "#4f46e5" : "#ea580c"} />
                <span>Prescrever</span>
                <ChevronDown 
                  size={13} 
                  color={isPrescriptionMenuOpen ? "#4f46e5" : "#c2410c"}
                  style={{ 
                    transform: isPrescriptionMenuOpen ? 'rotate(180deg)' : 'none', 
                    transition: 'transform 0.2s ease' 
                  }} 
                />
              </button>

              {isPrescriptionMenuOpen && (
                <div 
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    zIndex: 60,
                    minWidth: '275px',
                    maxWidth: 'calc(100vw - 2rem)',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                    padding: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsPrescriptionMenuOpen(false);
                      handleOpenNewPrescription('simples');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ padding: '6px', borderRadius: '8px', background: '#eef2ff', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileCheck size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b' }}>
                        Receita Simples
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                        Receita timbrada PDF
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPrescriptionMenuOpen(false);
                      handleOpenNewPrescription('controle_especial');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ padding: '6px', borderRadius: '8px', background: '#fdf4ff', color: '#c026d3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileCheck size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b' }}>
                        Controle Especial
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                        Duas vias especiais
                      </div>
                    </div>
                  </button>

                  <div style={{ height: '1px', background: '#f1f5f9', margin: '3px 6px' }} />

                  <button
                    type="button"
                    onClick={() => {
                      setIsPrescriptionMenuOpen(false);
                      handleOpenNewMedication();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ padding: '6px', borderRadius: '8px', background: '#fff7ed', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Pill size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b' }}>
                        Nova Medicação
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                        Uso contínuo
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button 
              className="btn btn-outline" 
              onClick={handleOpenNewEvolution}
              style={{ padding: '0.42rem 0.72rem', fontSize: '0.80rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', borderRadius: '10px', borderColor: '#93c5fd', background: '#eff6ff', color: '#1d4ed8' }}
              title="Nova evolução médica"
            >
              <Plus size={14} color="#1d4ed8" />
              <span>Evolução</span>
            </button>
          </div>
        </div>

        {/* Alertas Críticos Globais do Paciente - Visual Discreto e Compacto */}
        {(hasLabAlerts || medAlerts.length > 0 || hasPositiveCulture || isHipervolemia || anticoagulacaoInfo.isSemHeparina) && (
          <div className="mt-3 pt-3 border-t flex flex-col gap-1.5" style={{ borderColor: 'rgba(226, 232, 240, 0.7)' }}>
            
            {/* Alerta de Segurança: Sem Heparina */}
            {anticoagulacaoInfo.isSemHeparina && (
              <div 
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  border: '1px solid #fca5a5',
                  color: '#991b1b',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem'
                }}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} color="#dc2626" style={{ flexShrink: 0 }} />
                  <span style={{ lineHeight: '1.3' }}>
                    <strong style={{ color: '#b91c1c' }}>Sem Heparina:</strong> {anticoagulacaoInfo.motivo ? `Motivo: ${anticoagulacaoInfo.motivo}. ` : 'Risco hemorrágico elevado. '}Lavagens com SF 0,9% a cada 30 min.
                  </span>
                </div>
                <button 
                  onClick={() => setIsPatientModalOpen(true)}
                  className="btn"
                  style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #f87171', fontSize: '0.72rem', padding: '2px 8px', borderRadius: '6px', fontWeight: '600' }}
                >
                  Ajustar →
                </button>
              </div>
            )}
            {hasPositiveCulture && (
              <div 
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  border: '1px solid #fca5a5',
                  color: '#991b1b',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem'
                }}
              >
                <div className="flex items-center gap-2">
                  <Bug size={14} color="#dc2626" style={{ flexShrink: 0 }} />
                  <span style={{ lineHeight: '1.3' }}>
                    <strong style={{ color: '#b91c1c' }}>Infecção do Acesso:</strong> Hemocultura positiva ({hemoculturas.find(h => h.resultado === 'Positiva')?.microrganismo || 'Patógeno isolado'}).
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button 
                    onClick={() => setIsLockTherapyModalOpen(true)}
                    className="btn"
                    style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #f87171', fontSize: '0.72rem', padding: '2px 8px', borderRadius: '6px', fontWeight: '600' }}
                  >
                    Protocolo →
                  </button>
                  <button 
                    onClick={() => setActiveTab('exams')}
                    style={{ background: 'transparent', border: 'none', color: '#991b1b', fontSize: '0.72rem', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Culturas
                  </button>
                </div>
              </div>
            )}

            {isHipervolemia && (
              <div 
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '10px',
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  color: '#c2410c',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <AlertTriangle size={14} color="#ea580c" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Atenção Volêmica:</strong> Ganho interdialítico de <strong>+{ganhoKg} kg ({pidgPct}%)</strong>.
                </span>
              </div>
            )}
            {hasLabAlerts && (
              <div 
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem'
                }}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} color="#dc2626" style={{ flexShrink: 0 }} />
                  <span style={{ lineHeight: '1.3' }}>
                    <strong style={{ color: '#b91c1c' }}>Atenção Laboratorial:</strong> {hbBaixa ? 'Hb < 10,0 • ' : ''}{pthAlto ? 'PTH > 600 • ' : ''}{fosforoAlto ? 'Fósforo > 5,5 • ' : ''}{kAlto ? 'Potássio > 5,5 • ' : ''}{albuminaBaixa ? 'Albumina < 3,8 • ' : ''}{hco3Baixo ? 'Acidose (HCO₃ < 22)' : ''}
                  </span>
                </div>
                <button 
                  onClick={() => setActiveTab('exams')}
                  className="hover:underline"
                  style={{ 
                    background: 'rgba(220, 38, 38, 0.08)', 
                    color: '#991b1b', 
                    border: '1px solid rgba(220, 38, 38, 0.2)', 
                    cursor: 'pointer', 
                    fontSize: '0.72rem',
                    fontWeight: '600',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Exames →
                </button>
              </div>
            )}

            {medAlerts.length > 0 && (
              <div 
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '10px',
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem'
                }}
              >
                <div className="flex items-center gap-2">
                  <Clock size={14} color="#d97706" style={{ flexShrink: 0 }} />
                  <span style={{ lineHeight: '1.3' }}>
                    <strong style={{ color: '#b45309' }}>Alertas de Prescrição:</strong> {medAlerts.length} medicamento(s) com ciclo encerrado ou a vencer.
                  </span>
                </div>
                <button 
                  onClick={() => setActiveTab('medications')}
                  className="hover:underline"
                  style={{ 
                    background: 'rgba(217, 119, 6, 0.08)', 
                    color: '#92400e', 
                    border: '1px solid rgba(217, 119, 6, 0.2)', 
                    cursor: 'pointer', 
                    fontSize: '0.72rem',
                    fontWeight: '600',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Prescrições →
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* ================= BARRA DE ABAS CLÍNICAS (SEGMENTED PILL BAR) ================= */}
      <nav 
        className="mobile-tabs-scroll"
        style={{ 
          display: 'flex', 
          alignItems: 'center',
          gap: '6px', 
          padding: '6px 8px', 
          borderRadius: '16px', 
          background: 'rgba(241, 245, 249, 0.90)', 
          border: '1px solid rgba(203, 213, 225, 0.7)',
          marginTop: '0.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)'
        }}
      >
        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('overview')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'overview' ? '700' : '500',
            background: activeTab === 'overview' ? '#2563eb' : 'transparent',
            color: activeTab === 'overview' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'overview' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
        >
          <Activity size={16} />
          <span>Resumo</span>
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('acesso')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'acesso' ? '700' : '500',
            background: activeTab === 'acesso' ? '#2563eb' : 'transparent',
            color: activeTab === 'acesso' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'acesso' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
          title="Histórico e vigilância do acesso vascular"
        >
          <Syringe size={16} />
          <span>Acesso</span>
          {historicoAcesso.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'acesso' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'acesso' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {historicoAcesso.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('exams')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'exams' ? '700' : '500',
            background: activeTab === 'exams' ? '#2563eb' : 'transparent',
            color: activeTab === 'exams' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'exams' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
        >
          <FlaskConical size={16} />
          <span>Exames</span>
          {historicoExames.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'exams' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'exams' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {historicoExames.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('medications')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'medications' ? '700' : '500',
            background: activeTab === 'medications' ? '#2563eb' : 'transparent',
            color: activeTab === 'medications' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'medications' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
        >
          <Pill size={16} />
          <span>Prescrições</span>
          {medicamentosList.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'medications' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'medications' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {medicamentosList.filter(m => m.ativo !== false).length}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('evolucoes')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'evolucoes' ? '700' : '500',
            background: activeTab === 'evolucoes' ? '#2563eb' : 'transparent',
            color: activeTab === 'evolucoes' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'evolucoes' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
        >
          <FileText size={16} />
          <span>Evoluções</span>
          {evolucoes.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'evolucoes' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'evolucoes' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {evolucoes.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('receitas')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'receitas' ? '700' : '500',
            background: activeTab === 'receitas' ? '#2563eb' : 'transparent',
            color: activeTab === 'receitas' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'receitas' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
          title="Receituários emitidos"
        >
          <FileCheck size={16} />
          <span>Receituário</span>
          {receitas.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'receitas' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'receitas' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {receitas.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveTab('lme')}
          style={{ 
            padding: '0.5rem 1.15rem', 
            fontSize: '0.85rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '12px',
            fontWeight: activeTab === 'lme' ? '700' : '500',
            background: activeTab === 'lme' ? '#2563eb' : 'transparent',
            color: activeTab === 'lme' ? '#ffffff' : '#475569',
            boxShadow: activeTab === 'lme' ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
            border: 'none',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
          title="Gestão de LME"
        >
          <ClipboardList size={16} />
          <span>LME</span>
          {Array.isArray(patient?.lmes) && patient.lmes.length > 0 && (
            <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: activeTab === 'lme' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'lme' ? '#ffffff' : '#475569', fontWeight: 'bold' }}>
              {patient.lmes.length}
            </span>
          )}
        </button>
      </nav>

      {/* ================= ABA 1: VISÃO GERAL ================= */}
      {/* ================= ABA 1: VISÃO GERAL (3 COLUNAS BALANCEADAS) ================= */}
      {activeTab === 'overview' && (
        <div className="patient-overview-grid">
          
          {/* ================= COLUNA 1: ACESSO & DADOS CLÍNICOS ================= */}
          <div className="flex flex-col gap-4">
            
            {/* Card Acesso Vascular */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Activity size={16} color="var(--primary)" />
                  <span>Acesso Vascular</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('acesso')}
                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold hover:underline flex items-center gap-0.5 mr-1"
                    title="Ver histórico de intervenções"
                  >
                    <span>Histórico</span>
                    <ChevronRight size={12} />
                  </button>
                  <span style={{ fontSize: '0.72rem', background: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: '8px', fontWeight: '600' }}>
                    {acessoVascular.tipo || 'FAV'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Acesso:</span>
                  <strong className="text-slate-800 font-semibold text-right">{acessoVascular.tipo || 'Não informado'}</strong>
                </div>
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Local:</span>
                  <strong className="text-slate-800 font-semibold text-right">{acessoVascular.ladoMembro || '-'}</strong>
                </div>
                {acessoVascular.ultimaIntervencao && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Último Evento:</span>
                    <span 
                      className="text-blue-700 font-semibold text-right cursor-pointer hover:underline truncate max-w-[65%]" 
                      onClick={() => setActiveTab('acesso')}
                      title={acessoVascular.ultimaIntervencao.descricao || ''}
                    >
                      {safeFormatDate(acessoVascular.ultimaIntervencao.data)}: {acessoVascular.ultimaIntervencao.tipoEvento}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Qb (Sangue):</span>
                  <strong className="text-slate-800 font-semibold text-right">{acessoVascular.fluxoSangue ? `${acessoVascular.fluxoSangue} ml/min` : '-'}</strong>
                </div>
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Qd (Dialisato):</span>
                  <strong className="text-slate-800 font-semibold text-right">{acessoVascular.fluxoDialisato ? `${acessoVascular.fluxoDialisato} ml/min` : '-'}</strong>
                </div>
                {/permcath|cateter|cdl|shaldon|duplo/i.test(acessoVascular.tipo || patient.tipoAcesso || '') ? (
                  <>
                    <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                      <span className="text-muted shrink-0">Calibre:</span>
                      <strong className="text-slate-800 font-semibold text-right">
                        {acessoVascular.calibre || (acessoVascular.agulha && acessoVascular.agulha.includes('Fr') ? acessoVascular.agulha : '14.5 Fr')}
                      </strong>
                    </div>
                    <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                      <span className="text-muted shrink-0">Conexão:</span>
                      <strong className="text-slate-800 font-semibold text-right">Luer-Lock</strong>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Agulha:</span>
                    <strong className="text-slate-800 font-semibold text-right">{acessoVascular.agulha || '-'}</strong>
                  </div>
                )}
                {(patient.duracaoSessao || patient.prescricaoDialise?.tempoSessao || acessoVascular.duracaoSessao) && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Duração:</span>
                    <strong className="text-slate-800 font-semibold text-right">
                      {patient.duracaoSessao || patient.prescricaoDialise?.tempoSessao || acessoVascular.duracaoSessao}
                    </strong>
                  </div>
                )}
                {(patient.prescricaoDialise?.composicaoBanho || patient.composicaoBanho || acessoVascular.banho) && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Banho:</span>
                    <strong className="text-slate-800 font-semibold text-right" style={{ color: (patient.prescricaoDialise?.composicaoBanho || patient.composicaoBanho || acessoVascular.banho || '').includes('K 1') ? '#d97706' : 'inherit' }}>
                      {patient.prescricaoDialise?.composicaoBanho || patient.composicaoBanho || acessoVascular.banho}
                    </strong>
                  </div>
                )}
                <div className="flex justify-between items-start gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Anticoagulação:</span>
                  <strong className="text-slate-800 font-semibold text-right" style={{ color: anticoagulacaoInfo.isSemHeparina ? '#dc2626' : 'inherit' }}>
                    {anticoagulacaoInfo.textoCompleto}
                  </strong>
                </div>
                {anticoagulacaoInfo.observacoes && (
                  <div className="flex justify-between items-start gap-3">
                    <span className="text-muted shrink-0">Conduta:</span>
                    <span className="text-slate-700 font-medium text-right text-xs">
                      {anticoagulacaoInfo.observacoes}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Card Dados Clínicos */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <User size={16} color="var(--primary)" />
                  <span>Dados Clínicos</span>
                </h2>
                <button 
                  type="button"
                  onClick={() => setIsPatientModalOpen(true)}
                  className="btn btn-outline"
                  style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '8px' }}
                  title="Editar dados clínicos"
                >
                  <Edit size={12} color="var(--primary)" />
                  <span>Editar</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 text-xs">
                {patient.cpf && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">CPF:</span>
                    <strong className="text-slate-800 font-mono font-semibold text-right">{patient.cpf}</strong>
                  </div>
                )}
                {patient.convenio && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Convênio:</span>
                    <span style={{ fontSize: '0.72rem', padding: '1px 7px', borderRadius: '6px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: '700' }}>
                      {patient.convenio}
                    </span>
                  </div>
                )}
                {patient.modalidade && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Modalidade:</span>
                    <strong className="text-slate-800 font-semibold text-right">{patient.modalidade} {patient.tipoPaciente ? `(${patient.tipoPaciente})` : ''}</strong>
                  </div>
                )}
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Transplante:</span>
                  <span style={{ fontSize: '0.72rem', padding: '1px 8px', borderRadius: '8px', background: transplantOpt.badgeBg, color: transplantOpt.color, border: `1px solid ${transplantOpt.border}`, fontWeight: 'bold' }}>
                    {transplantOpt.label}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Etiologia:</span>
                  <strong className="text-slate-800 font-semibold text-right">{patient.etiologiaDRC || 'Não informada'}</strong>
                </div>
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Peso Seco:</span>
                  <strong className="text-slate-800 font-semibold text-right">{patient.pesoSeco ? `${patient.pesoSeco} kg` : '-'}</strong>
                </div>
                {patient.dataInicioClinica && (
                  <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-muted shrink-0">Nesta Clínica:</span>
                    <strong className="text-slate-800 font-semibold text-right">
                      {safeFormatDate(patient.dataInicioClinica)} {patient.tempoNaClinica ? `(${patient.tempoNaClinica})` : ''}
                    </strong>
                  </div>
                )}
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Início TRS:</span>
                  <strong className="text-slate-800 font-semibold text-right">
                    {patient.dataInicioDialise ? safeFormatDate(patient.dataInicioDialise) : '-'} {patient.tempoTotalTratamento ? `(${patient.tempoTotalTratamento})` : ''}
                  </strong>
                </div>
                <div className="flex justify-between items-center gap-3 border-b pb-1.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-muted shrink-0">Hospital:</span>
                  <strong className="text-slate-800 font-semibold text-right">{patient.hospital || 'Hospital Geral'}</strong>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-muted shrink-0">Alergias:</span>
                  <div className="text-right flex flex-wrap justify-end gap-1 max-w-[65%]">
                    {Array.isArray(patient.alergias) && patient.alergias.length > 0 ? (
                      patient.alergias.map((al, idx) => (
                        <span key={idx} style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '6px', background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', fontWeight: 'bold' }}>
                          {al}
                        </span>
                      ))
                    ) : (
                      <span className="text-emerald-700 font-semibold">🟢 Nega alergias</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ================= COLUNA 2: PRESCRIÇÕES E TRANSPLANTE ================= */}
          <div className="flex flex-col gap-4">
            
            {/* Prescrições em Uso */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Pill size={16} color="#d97706" />
                  <span>Prescrições ({medicamentosList.filter(m => m.ativo !== false).length})</span>
                </h2>
                <button 
                  onClick={handleOpenNewMedication} 
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                >
                  + Prescrever
                </button>
              </div>

              {medicamentosList.filter(m => m.ativo !== false).length === 0 ? (
                <div className="text-center py-6 text-muted text-xs">
                  Nenhuma medicação ativa no momento.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {medicamentosList.filter(m => m.ativo !== false).slice(0, 4).map((med, idx) => {
                    const st = getMedicationStatus(med);
                    return (
                      <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-slate-800 block">{med.nome}</strong>
                          <span className="text-muted">{med.dosagem} {med.via ? `• ${med.via}` : ''}</span>
                        </div>
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '6px', background: st.badgeBg, color: st.color, fontWeight: 'bold' }}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                  {medicamentosList.filter(m => m.ativo !== false).length > 4 && (
                    <button 
                      onClick={() => setActiveTab('medications')}
                      className="text-xs text-center text-blue-600 hover:underline pt-1 font-semibold"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                    >
                      Ver todas ({medicamentosList.filter(m => m.ativo !== false).length}) →
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Card Transplante Renal (Posicionado estrategicamente na Coluna 2) */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <HeartHandshake size={16} color="#7c3aed" />
                  <span>Transplante</span>
                </h2>
                <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '8px', background: transplantOpt.badgeBg, color: transplantOpt.color, border: `1px solid ${transplantOpt.border}`, fontWeight: 'bold' }}>
                  {transplantOpt.label}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl border" style={{ background: transplantOpt.badgeBg, borderColor: transplantOpt.border }}>
                  <span className="font-semibold block mb-0.5" style={{ color: transplantOpt.color }}>
                    Situação SNT: {transplantOpt.label}
                  </span>
                  <p className="text-slate-600" style={{ fontSize: '0.70rem', lineHeight: '1.3' }}>
                    {patient.statusTransplante === 'Contraindicação Provisória'
                      ? 'Paciente com contraindicação clínica temporária/provisória para inscrição ativa no SNT.'
                      : (patient.statusTransplante === 'Contraindicação Definitiva' || patient.statusTransplante === 'Contraindicado Clínico')
                      ? 'Paciente com contraindicação clínica definitiva para transplante renal.'
                      : patient.statusTransplante === 'Inscrito / Ativo'
                      ? 'Inscrito na lista única do SNT. Manter sorologias e exames semestrais vigentes.'
                      : patient.statusTransplante === 'Em Preparo / Avaliação'
                      ? 'Em fase de exames e pareceres com equipe de transplante renal.'
                      : patient.statusTransplante === 'Transplantado'
                      ? 'Transplante renal realizado. Acompanhamento ambulatorial.'
                      : 'Avaliação pré-transplante pendente de protocolo inicial.'}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsChecklistModalOpen(true)}
                    className="btn btn-outline w-full"
                    style={{ 
                      padding: '0.45rem 0.75rem', 
                      fontSize: '0.75rem', 
                      fontWeight: '600', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      borderRadius: '10px',
                      borderColor: '#ddd6fe',
                      background: '#f5f3ff',
                      color: '#6d28d9'
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <CheckSquare size={14} color="#7c3aed" />
                      <span>Checklist SNT</span>
                    </span>
                    <ChevronRight size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTransplantReportOpen(true)}
                    className="btn btn-outline w-full"
                    style={{ 
                      padding: '0.45rem 0.75rem', 
                      fontSize: '0.75rem', 
                      fontWeight: '600', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      borderRadius: '10px',
                      borderColor: '#bfdbfe',
                      background: '#eff6ff',
                      color: '#1d4ed8'
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <Printer size={14} color="#2563eb" />
                      <span>Encaminhamento</span>
                    </span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* ================= COLUNA 3: LABORATÓRIO E CONTROLE PONDERAL ================= */}
          <div className="flex flex-col gap-4">
            
            {/* Card Laboratório */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <FlaskConical size={16} color="#059669" />
                  <span>Laboratório</span>
                </h2>
                <button 
                  onClick={() => setActiveTab('exams')}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                >
                  Ver Exames →
                </button>
              </div>

              {(() => {
                const hbEval = evaluateExam('hb', exames.hb);
                const pthEval = evaluateExam('pth', exames.pth);
                const fosforoEval = evaluateExam('fosforo', exames.fosforo);
                const kEval = evaluateExam('k', exames.k);
                const ktvEval = evaluateExam('ktv', exames.ktv);
                const albEval = evaluateExam('albumina', exames.albumina);

                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: hbEval.bg, 
                        border: `1px solid ${hbEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        Hemoglobina
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: hbEval.color, lineHeight: 1.2 }}>
                        {exames.hb || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: hbEval.status === 'neutro' ? '#94a3b8' : hbEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {hbEval.status !== 'neutro' ? hbEval.label : 'g/dL'}
                      </span>
                    </div>

                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: pthEval.bg, 
                        border: `1px solid ${pthEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        PTH
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: pthEval.color, lineHeight: 1.2 }}>
                        {exames.pth || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: pthEval.status === 'neutro' ? '#94a3b8' : pthEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {pthEval.status !== 'neutro' ? pthEval.label : 'pg/mL'}
                      </span>
                    </div>

                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: fosforoEval.bg, 
                        border: `1px solid ${fosforoEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        Fósforo
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: fosforoEval.color, lineHeight: 1.2 }}>
                        {exames.fosforo || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: fosforoEval.status === 'neutro' ? '#94a3b8' : fosforoEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {fosforoEval.status !== 'neutro' ? fosforoEval.label : 'mg/dL'}
                      </span>
                    </div>

                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: kEval.bg, 
                        border: `1px solid ${kEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        Potássio
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: kEval.color, lineHeight: 1.2 }}>
                        {exames.k || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: kEval.status === 'neutro' ? '#94a3b8' : kEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {kEval.status !== 'neutro' ? kEval.label : 'mEq/L'}
                      </span>
                    </div>

                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: ktvEval.bg, 
                        border: `1px solid ${ktvEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        Kt/V
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: ktvEval.color, lineHeight: 1.2 }}>
                        {exames.ktv || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: ktvEval.status === 'neutro' ? '#94a3b8' : ktvEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {ktvEval.status !== 'neutro' ? ktvEval.label : '≥ 1.2'}
                      </span>
                    </div>

                    <div 
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '0.65rem 0.4rem', 
                        borderRadius: '12px', 
                        background: albEval.bg, 
                        border: `1px solid ${albEval.border}`,
                        textAlign: 'center',
                        minHeight: '74px'
                      }}
                    >
                      <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: '600', marginBottom: '2px' }}>
                        Albumina
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: '700', color: albEval.color, lineHeight: 1.2 }}>
                        {exames.albumina || '-'}
                      </span>
                      <span style={{ fontSize: '0.62rem', color: albEval.status === 'neutro' ? '#94a3b8' : albEval.color, marginTop: '2px', fontWeight: '600' }}>
                        {albEval.status !== 'neutro' ? albEval.label : 'g/dL'}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </section>

            {/* Card Controle Ponderal (Posicionado perfeitamente na Coluna 3 com alternância Gráfico / Lista) */}
            <section className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Scale size={16} color="#059669" />
                  <span>Controle Ponderal ({historicoPesos.length})</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  {/* Seletor Segmentado: Gráfico | Lista (Regra de 1 palavra) */}
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    background: '#f1f5f9',
                    padding: '2px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0'
                  }}>
                    <button 
                      type="button"
                      onClick={() => setPonderalTab('grafico')}
                      style={{
                        padding: '2px 7px',
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        background: ponderalTab === 'grafico' ? '#ffffff' : 'transparent',
                        color: ponderalTab === 'grafico' ? '#059669' : '#64748b',
                        boxShadow: ponderalTab === 'grafico' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                      title="Exibir tendência ponderal em gráfico"
                    >
                      <TrendingUp size={11} color={ponderalTab === 'grafico' ? '#059669' : '#94a3b8'} />
                      <span>Gráfico</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => setPonderalTab('lista')}
                      style={{
                        padding: '2px 7px',
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        background: ponderalTab === 'lista' ? '#ffffff' : 'transparent',
                        color: ponderalTab === 'lista' ? '#059669' : '#64748b',
                        boxShadow: ponderalTab === 'lista' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                      title="Exibir histórico de pesagens em lista"
                    >
                      <List size={11} color={ponderalTab === 'lista' ? '#059669' : '#94a3b8'} />
                      <span>Lista</span>
                    </button>
                  </div>

                  <button 
                    type="button"
                    onClick={() => setIsWeightModalOpen(true)}
                    className="btn btn-outline"
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '8px', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5' }}
                    title="Lançar novo peso"
                  >
                    <Plus size={12} />
                    <span>Peso</span>
                  </button>
                </div>
              </div>

              {/* Destaque Atual: Último Peso vs Peso Seco */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div 
                  className="p-2 rounded-xl text-center flex flex-col justify-center items-center"
                  style={{ background: '#f8fafc', border: '1px solid #e2e8f0', minHeight: '68px', minWidth: 0 }}
                >
                  <span className="text-muted block mb-0.5 font-medium truncate" style={{ fontSize: '0.70rem', lineHeight: '1.2', width: '100%' }}>Último Peso</span>
                  <strong className="font-bold text-slate-800 truncate" style={{ fontSize: '0.90rem', lineHeight: '1.2', width: '100%' }}>
                    {ultimoPeso ? `${ultimoPeso} kg` : '-'}
                  </strong>
                  <span className="text-slate-400 mt-0.5 truncate" style={{ fontSize: '0.65rem', lineHeight: '1.2', width: '100%' }}>
                    {ultimoPeso ? 'Aferido' : 'Sem registro'}
                  </span>
                </div>

                <div 
                  className="p-2 rounded-xl text-center flex flex-col justify-center items-center"
                  style={{ background: '#f8fafc', border: '1px solid #e2e8f0', minHeight: '68px', minWidth: 0 }}
                >
                  <span className="text-muted block mb-0.5 font-medium truncate" style={{ fontSize: '0.70rem', lineHeight: '1.2', width: '100%' }}>Peso Seco</span>
                  <strong className="font-bold text-slate-700 truncate" style={{ fontSize: '0.90rem', lineHeight: '1.2', width: '100%' }}>
                    {patient.pesoSeco ? `${patient.pesoSeco} kg` : '-'}
                  </strong>
                  <span className="text-slate-400 mt-0.5 truncate" style={{ fontSize: '0.65rem', lineHeight: '1.2', width: '100%' }}>Meta</span>
                </div>

                <div 
                  className="p-2 rounded-xl text-center flex flex-col justify-center items-center"
                  style={{ 
                    background: ganhoKg !== null && isHipervolemia ? '#fef2f2' : (ganhoKg !== null && isHipotensaoRisco ? '#eff6ff' : '#f8fafc'), 
                    border: `1px solid ${ganhoKg !== null && isHipervolemia ? '#fecaca' : (ganhoKg !== null && isHipotensaoRisco ? '#bfdbfe' : '#e2e8f0')}`,
                    minHeight: '68px',
                    minWidth: 0
                  }}
                >
                  <span className="text-muted block mb-0.5 font-medium truncate" style={{ fontSize: '0.70rem', lineHeight: '1.2', width: '100%' }}>Ganho (PIDG)</span>
                  {ganhoKg !== null ? (
                    <strong className="font-bold truncate" style={{ fontSize: '0.90rem', lineHeight: '1.2', width: '100%', color: isHipervolemia ? '#dc2626' : (isHipotensaoRisco ? '#2563eb' : '#059669') }}>
                      {ganhoKg > 0 ? `+${ganhoKg}` : ganhoKg} kg
                    </strong>
                  ) : (
                    <strong className="font-bold text-slate-400" style={{ fontSize: '0.90rem', lineHeight: '1.2' }}>-</strong>
                  )}
                  <span className="mt-0.5 truncate" style={{ fontSize: '0.65rem', lineHeight: '1.2', width: '100%', color: ganhoKg !== null ? (isHipervolemia ? '#dc2626' : '#64748b') : '#94a3b8' }}>
                    {ganhoKg !== null ? `${pidgPct}%` : 'Pendente'}
                  </span>
                </div>
              </div>

              {/* Conteúdo Alternável: Gráfico OU Lista (Sem empurrar o card de LME) */}
              {ponderalTab === 'grafico' ? (
                historicoPesos.length > 1 ? (() => {
                  const recentWeights = historicoPesos.slice(0, 6).reverse();
                  const allPValues = [
                    ...recentWeights.map(r => Number(r.peso) || 0),
                    ...(pesoSecoNum ? [pesoSecoNum] : [])
                  ].filter(v => v > 0);

                  const minP = allPValues.length > 0 ? Math.min(...allPValues) - 1.2 : 50;
                  const maxP = allPValues.length > 0 ? Math.max(...allPValues) + 1.2 : 75;
                  const range = Math.max(1, maxP - minP);
                  const targetLineBottomPct = pesoSecoNum 
                    ? Math.max(8, Math.min(92, ((pesoSecoNum - minP) / range) * 100))
                    : null;

                  return (
                    <div className="p-3 bg-slate-50/90 rounded-2xl border border-slate-200 shadow-xs">
                      {/* Header do Gráfico com Título e Meta */}
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5" style={{ fontSize: '0.72rem' }}>
                          <TrendingUp size={13} color="var(--primary, #2563eb)" /> Tendência Ponderal
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span 
                            style={{ 
                              fontSize: '0.65rem', 
                              padding: '1px 6px', 
                              borderRadius: '6px', 
                              background: '#e0f2fe', 
                              color: '#0369a1',
                              fontWeight: '600'
                            }}
                          >
                            Meta: {patient.pesoSeco ? `${patient.pesoSeco} kg` : '-'}
                          </span>
                        </div>
                      </div>

                      {/* Legenda compacta e informativa */}
                      <div className="flex items-center justify-between text-muted mb-2 px-1" style={{ fontSize: '0.60rem' }}>
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }} />
                            Pré-HD
                          </span>
                          <span className="flex items-center gap-1">
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                            Pós-HD
                          </span>
                          <span className="flex items-center gap-1">
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                            Alerta
                          </span>
                        </div>
                        {targetLineBottomPct !== null && (
                          <span className="text-slate-400 font-medium">--- Meta Seco</span>
                        )}
                      </div>

                      {/* Área Gráfica com Altura Confortável e Linha de Meta */}
                      <div 
                        className="relative flex items-end justify-between gap-1.5 pt-1 px-1" 
                        style={{ 
                          width: '100%', 
                          minHeight: '115px', 
                          boxSizing: 'border-box'
                        }}
                      >
                        {/* Linha Tracejada de Referência da Meta (Peso Seco) */}
                        {targetLineBottomPct !== null && (
                          <div 
                            style={{
                              position: 'absolute',
                              left: '4px',
                              right: '4px',
                              bottom: `calc(30px + (70px * ${targetLineBottomPct / 100}))`,
                              borderTop: '1.5px dashed #94a3b8',
                              zIndex: 1,
                              pointerEvents: 'none',
                              opacity: 0.65
                            }}
                          />
                        )}

                        {recentWeights.map((rec, i) => {
                          const pNum = Number(rec.peso) || 0;
                          const heightPct = Math.max(12, Math.min(100, ((pNum - minP) / range) * 100));
                          const isPre = (rec.tipo || '').toLowerCase().includes('pré');
                          const isPos = (rec.tipo || '').toLowerCase().includes('pós');
                          const deltaMeta = pesoSecoNum ? Number((pNum - pesoSecoNum).toFixed(1)) : null;
                          const isOverPre = isPre && deltaMeta !== null && deltaMeta > 2.5;
                          const isUnderPos = isPos && deltaMeta !== null && deltaMeta < -0.6;
                          const isGoodPos = isPos && deltaMeta !== null && Math.abs(deltaMeta) <= 0.6;

                          // Cor da Barra com gradiente harmonioso
                          let barBg = '#3b82f6';
                          if (isOverPre) {
                            barBg = 'linear-gradient(180deg, #f87171 0%, #ef4444 100%)';
                          } else if (isGoodPos) {
                            barBg = 'linear-gradient(180deg, #34d399 0%, #059669 100%)';
                          } else if (isUnderPos) {
                            barBg = 'linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%)';
                          } else if (isPos) {
                            barBg = 'linear-gradient(180deg, #6ee7b7 0%, #10b981 100%)';
                          } else {
                            barBg = 'linear-gradient(180deg, #60a5fa 0%, #2563eb 100%)';
                          }

                          // Cor do texto superior
                          let valColor = '#1e293b';
                          if (isOverPre) valColor = '#dc2626';
                          else if (isGoodPos) valColor = '#059669';
                          else if (isUnderPos) valColor = '#7c3aed';

                          const formattedDate = safeFormatDate(rec.data, { day: '2-digit', month: '2-digit' });
                          const tooltipText = `${safeFormatDate(rec.data)} • ${rec.tipo}: ${rec.peso}kg${deltaMeta !== null ? ` (${deltaMeta > 0 ? `+${deltaMeta}` : deltaMeta}kg vs meta)` : ''}`;

                          return (
                            <div 
                              key={i} 
                              className="flex-1 flex flex-col items-center justify-end" 
                              style={{ minWidth: 0, position: 'relative', zIndex: 2 }}
                              title={tooltipText}
                            >
                              {/* Valor numérico do peso */}
                              <span 
                                className="font-bold truncate mb-1" 
                                style={{ 
                                  fontSize: '0.70rem', 
                                  width: '100%', 
                                  textAlign: 'center', 
                                  lineHeight: '1.2',
                                  color: valColor
                                }}
                              >
                                {rec.peso}
                              </span>

                              {/* Pista e Barra de Altura */}
                              <div 
                                style={{ 
                                  width: '100%', 
                                  maxWidth: '22px', 
                                  height: '70px', 
                                  background: 'rgba(226, 232, 240, 0.45)',
                                  borderRadius: '6px',
                                  display: 'flex',
                                  alignItems: 'flex-end',
                                  padding: '1px'
                                }}
                              >
                                <div 
                                  style={{ 
                                    width: '100%', 
                                    height: `${heightPct}%`, 
                                    background: barBg, 
                                    borderRadius: '5px',
                                    transition: 'height 0.35s ease',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                                  }} 
                                />
                              </div>

                              {/* Data e Badge de Tipo */}
                              <div className="flex flex-col items-center mt-1 w-full" style={{ gap: '2px' }}>
                                <span 
                                  className="text-slate-600 font-semibold truncate" 
                                  style={{ fontSize: '0.62rem', width: '100%', textAlign: 'center', lineHeight: 1.1 }}
                                >
                                  {formattedDate}
                                </span>
                                <span 
                                  style={{ 
                                    fontSize: '0.55rem', 
                                    fontWeight: '700',
                                    padding: '0.5px 4px', 
                                    borderRadius: '4px',
                                    lineHeight: 1.1,
                                    background: isPre ? '#dbeafe' : (isGoodPos ? '#d1fae5' : '#f1f5f9'),
                                    color: isPre ? '#1d4ed8' : (isGoodPos ? '#047857' : '#475569')
                                  }}
                                >
                                  {isPre ? 'Pré' : (isPos ? 'Pós' : rec.tipo?.slice(0, 3))}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })() : (
                  <div className="text-center py-6 text-xs text-muted bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                    {historicoPesos.length === 0 ? 'Nenhuma pesagem registrada.' : 'Lance ao menos 2 pesagens para ver a curva gráfica.'}
                  </div>
                )
              ) : (
                /* Aba Lista: Histórico Cronológico de Pesagens com Ações */
                historicoPesos.length === 0 ? (
                  <div className="text-center py-6 text-xs text-muted bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                    Nenhuma pesagem registrada.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {historicoPesos.map((rec) => (
                      <div 
                        key={rec.id} 
                        className="p-1.5 px-2 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs"
                        style={{ minWidth: 0 }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-800">{rec.peso} kg</strong>
                            <span style={{ fontSize: '0.65rem', padding: '1px 5px', borderRadius: '4px', background: '#e2e8f0', color: '#334155' }}>
                              {rec.tipo}
                            </span>
                          </div>
                          <span className="text-muted" style={{ fontSize: '0.65rem' }}>
                            {safeFormatDate(rec.data)} {rec.pa ? `• PA: ${rec.pa}` : ''} {rec.observacoes ? `• ${rec.observacoes}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                          {rec.ganhoInterdialitico !== null && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: rec.ganhoInterdialitico > 2.5 ? '#dc2626' : '#059669' }}>
                              {rec.ganhoInterdialitico > 0 ? `+${rec.ganhoInterdialitico}` : rec.ganhoInterdialitico} kg
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteWeight(rec.id)}
                            className="text-slate-400 hover:text-red-600 transition"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                            title="Excluir pesagem"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </section>
          </div>

          {/* Seção de LMEs no Overview */}
          <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem' }}>
            <LmePatientSection
              patient={patient}
              doctorInfo={doctorInfo}
              onOpenNewLme={handleOpenNewLme}
              onEditLme={handleEditLme}
              onRenewLme={handleRenewLme}
              isFullTab={false}
            />
          </div>
        </div>
      )}

      {/* ================= ABA: ACESSO VASCULAR ================= */}
      {activeTab === 'acesso' && (
        <div className="flex flex-col gap-4 animate-in">
          <VascularAccessTab
            patient={patient}
            currentUser={doctorInfo}
            anticoagulacaoInfo={anticoagulacaoInfo}
            onOpenLockTherapy={() => setIsLockTherapyModalOpen(true)}
          />
        </div>
      )}

      {/* ================= ABA 2: EXAMES & LABORATÓRIO (PAINÉIS BALANCEADOS + HISTÓRICO) ================= */}
      {activeTab === 'exams' && (
        <div className="flex flex-col gap-5 animate-in">
          
          {/* Cabeçalho da Aba */}
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <FlaskConical size={18} color="var(--primary)" />
                <span>Painel Laboratorial</span>
              </h2>
              <p className="text-xs text-muted">Metas KDIGO/SBN • Últimos resultados consolidados</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                className="btn btn-outline" 
                onClick={() => setIsBulletinModalOpen(true)}
                style={{ 
                  padding: '0.45rem 0.95rem', 
                  fontSize: '0.8rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px',
                  borderColor: '#fde68a',
                  background: '#fffbeb',
                  color: '#b45309',
                  fontWeight: '600'
                }}
                title="Boletim de Saúde"
              >
                <Trophy size={14} color="#d97706" />
                <span>Boletim</span>
              </button>

              <button 
                className="btn btn-outline" 
                onClick={() => setIsKtvModalOpen(true)}
                style={{ 
                  padding: '0.45rem 0.95rem', 
                  fontSize: '0.8rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px',
                  borderColor: '#c7d2fe',
                  background: '#eef2ff',
                  color: '#4338ca',
                  fontWeight: '600'
                }}
                title="Calcular adequação dialítica (spKt/V de Daugirdas e PRU)"
              >
                <Calculator size={14} color="#4f46e5" />
                <span>Adequação</span>
              </button>

              <button 
                className="btn btn-outline" 
                onClick={() => setIsImportModalOpen(true)}
                style={{ 
                  padding: '0.45rem 0.95rem', 
                  fontSize: '0.8rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '5px',
                  borderColor: '#bfdbfe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontWeight: '600'
                }}
                title="Importar laudo em PDF, foto ou planilha para este paciente"
              >
                <UploadCloud size={14} color="#2563eb" />
                <span>Importar</span>
              </button>

              <button className="btn btn-primary" onClick={handleOpenNewExam} style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Plus size={14} />
                <span>Exame</span>
              </button>
            </div>
          </div>

          {/* 4 Painéis Temáticos Perfeitamente Balanceados (Sem vazios) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            
            {/* 1. Anemia & Perfil de Ferro */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-rose-800 mb-2.5" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Droplet size={15} color="#e11d48" style={{ flexShrink: 0 }} />
                <span>Perfil de Anemia</span>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.hb ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.hb)}` : undefined}
                >
                  <span className="text-muted">Hemoglobina:</span>
                  <strong style={{ color: evaluateExam('hb', exames.hb).color, fontWeight: 'bold' }}>
                    {exames.hb ? `${exames.hb} g/dL` : '-'} <span className="text-muted font-normal text-2xs">(10-12)</span>
                    {renderColetaBadge('hb')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ht ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ht)}` : undefined}
                >
                  <span className="text-muted">Hematócrito:</span>
                  <strong style={{ color: evaluateExam('ht', exames.ht).color, fontWeight: 'bold' }}>
                    {exames.ht ? `${exames.ht}%` : '-'} <span className="text-muted font-normal text-2xs">(30-36%)</span>
                    {renderColetaBadge('ht')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ist ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ist)}` : undefined}
                >
                  <span className="text-muted">IST:</span>
                  <strong style={{ color: evaluateExam('ist', exames.ist).color, fontWeight: 'bold' }}>
                    {exames.ist ? `${exames.ist}%` : '-'} <span className="text-muted font-normal text-2xs">(&gt;20%)</span>
                    {renderColetaBadge('ist')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ferritina ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ferritina)}` : undefined}
                >
                  <span className="text-muted">Ferritina:</span>
                  <strong style={{ color: evaluateExam('ferritina', exames.ferritina).color, fontWeight: 'bold' }}>
                    {exames.ferritina ? `${exames.ferritina} ng/mL` : '-'}
                    {renderColetaBadge('ferritina')}
                  </strong>
                </div>
              </div>
            </div>

            {/* 2. Metabolismo Mineral & Ósseo (DMO) */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-amber-800 mb-2.5" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Activity size={15} color="#d97706" style={{ flexShrink: 0 }} />
                <span>Distúrbio Mineral Ósseo</span>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.pth ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.pth)}` : undefined}
                >
                  <span className="text-muted">PTH Intacto:</span>
                  <strong style={{ color: evaluateExam('pth', exames.pth).color, fontWeight: 'bold' }}>
                    {exames.pth ? `${exames.pth} pg/mL` : '-'} <span className="text-muted font-normal text-2xs">(150-600)</span>
                    {renderColetaBadge('pth')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.fosforo ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.fosforo)}` : undefined}
                >
                  <span className="text-muted">Fósforo:</span>
                  <strong style={{ color: evaluateExam('fosforo', exames.fosforo).color, fontWeight: 'bold' }}>
                    {exames.fosforo ? `${exames.fosforo} mg/dL` : '-'} <span className="text-muted font-normal text-2xs">(3.5-5.5)</span>
                    {renderColetaBadge('fosforo')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ca ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ca)}` : undefined}
                >
                  <span className="text-muted">Cálcio Total:</span>
                  <strong style={{ color: evaluateExam('ca', exames.ca).color, fontWeight: 'bold' }}>
                    {exames.ca ? `${exames.ca} mg/dL` : '-'} <span className="text-muted font-normal text-2xs">(8.5-10.2)</span>
                    {renderColetaBadge('ca')}
                  </strong>
                </div>
                {(() => {
                  const caCorr = calculateCorrectedCalcium(exames.ca, exames.albumina);
                  if (caCorr === null) return null;
                  return (
                    <div className="flex justify-between items-center p-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60" title="Cálcio Corrigido pela Albumina: Ca + 0.8 * (4.0 - Alb)">
                      <span className="text-amber-900 font-medium" style={{ fontSize: '0.72rem' }}>Ca Corrigido (Alb):</span>
                      <strong style={{ color: evaluateExam('ca', caCorr).color, fontWeight: 'bold' }}>
                        {caCorr} mg/dL <span className="text-muted font-normal text-2xs">(8.5-10.2)</span>
                      </strong>
                    </div>
                  );
                })()}
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.fa ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.fa)}` : undefined}
                >
                  <span className="text-muted">Fosf. Alcalina:</span>
                  <strong style={{ color: evaluateExam('fa', exames.fa).color, fontWeight: 'bold' }}>
                    {exames.fa ? `${exames.fa} U/L` : '-'} <span className="text-muted font-normal text-2xs">(40-130)</span>
                    {renderColetaBadge('fa')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.vitD ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.vitD)}` : undefined}
                >
                  <span className="text-muted">Vitamina D:</span>
                  <strong className="text-slate-800">
                    {exames.vitD ? `${exames.vitD} ng/mL` : '-'}
                    {renderColetaBadge('vitD')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.aluminio ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.aluminio)} (Anual)` : 'Exame Anual — Meta: < 30 µg/L'}
                >
                  <span className="text-muted">Alumínio (Al):</span>
                  <strong style={{ color: evaluateExam('aluminio', exames.aluminio).color, fontWeight: 'bold' }}>
                    {exames.aluminio !== undefined && exames.aluminio !== null && exames.aluminio !== '' ? `${exames.aluminio} µg/L` : '-'} <span className="text-muted font-normal text-2xs">(&lt;30 • Anual)</span>
                    {renderColetaBadge('aluminio')}
                  </strong>
                </div>
              </div>
            </div>

            {/* 3. Adequação Dialítica & Cinética de Ureia */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center justify-between font-bold text-xs uppercase tracking-wider text-emerald-800 mb-2.5">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={15} color="#059669" style={{ flexShrink: 0 }} />
                  <span>Adequação Dialítica</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsKtvModalOpen(true)}
                  className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  title="Calcular spKt/V de Daugirdas e PRU da diálise"
                >
                  <Calculator size={13} />
                  <span>Calcular</span>
                </button>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ktv ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ktv)}` : undefined}
                >
                  <span className="text-muted">Kt/V Dialítico:</span>
                  <strong style={{ color: evaluateExam('ktv', exames.ktv).color, fontWeight: 'bold' }}>
                    {exames.ktv || '-'} <span className="text-muted font-normal text-2xs">(&ge;1.2)</span>
                    {renderColetaBadge('ktv')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ureiaPre ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ureiaPre)}` : undefined}
                >
                  <span className="text-muted">Ureia Pré-HD:</span>
                  <strong style={{ color: evaluateExam('ureiapre', exames.ureiaPre).color, fontWeight: 'bold' }}>
                    {exames.ureiaPre ? `${exames.ureiaPre} mg/dL` : '-'}
                    {renderColetaBadge('ureiaPre')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.ureiaPos ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.ureiaPos)}` : undefined}
                >
                  <span className="text-muted">Ureia Pós-HD:</span>
                  <strong style={{ color: evaluateExam('ureiapos', exames.ureiaPos).color, fontWeight: 'bold' }}>
                    {exames.ureiaPos ? `${exames.ureiaPos} mg/dL` : '-'}
                    {renderColetaBadge('ureiaPos')}
                  </strong>
                </div>
                {(() => {
                  const urr = calculateURR(exames.ureiaPre, exames.ureiaPos) || (exames.ur ? parseExamNumber(exames.ur) : null);
                  const urrEval = evaluateExam('ur', urr);
                  return (
                    <div className="flex justify-between items-center p-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/60" title="Taxa de Redução de Ureia (UR% / PRU): ((Pré - Pós) / Pré) * 100">
                      <span className="text-emerald-900 font-medium" style={{ fontSize: '0.72rem' }}>Redução Ureia (UR%):</span>
                      <strong style={{ color: urrEval.color, fontWeight: 'bold' }}>
                        {urr !== null ? `${urr}%` : '-'} <span className="text-muted font-normal text-2xs">(&ge;65%)</span>
                        {renderColetaBadge('ur') || renderColetaBadge('ureiaPos')}
                      </strong>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* 4. Eletrólitos & Gasometria */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-blue-800 mb-2.5" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <HeartPulse size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                <span>Eletrólitos & Gasometria</span>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.k ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.k)}` : undefined}
                >
                  <span className="text-muted">Potássio (K⁺):</span>
                  <strong style={{ color: evaluateExam('k', exames.k).color, fontWeight: 'bold' }}>
                    {exames.k ? `${exames.k} mEq/L` : '-'} <span className="text-muted font-normal text-2xs">(3.5-5.5)</span>
                    {renderColetaBadge('k')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.na ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.na)}` : undefined}
                >
                  <span className="text-muted">Sódio (Na⁺):</span>
                  <strong className="text-slate-800">
                    {exames.na ? `${exames.na} mEq/L` : '-'} <span className="text-muted font-normal text-2xs">(135-145)</span>
                    {renderColetaBadge('na')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.hco3 ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.hco3)}` : undefined}
                >
                  <span className="text-muted">Bicarbonato (HCO₃⁻):</span>
                  <strong style={{ color: evaluateExam('hco3', exames.hco3).color, fontWeight: 'bold' }}>
                    {exames.hco3 ? `${exames.hco3} mEq/L` : '-'} <span className="text-muted font-normal text-2xs">(22-26)</span>
                    {renderColetaBadge('hco3')}
                  </strong>
                </div>
              </div>
            </div>

            {/* 5. Nutrição & Marcadores Inflamatórios (Síndrome MIA) */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-purple-800 mb-2.5" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Sparkles size={15} color="#7c3aed" style={{ flexShrink: 0 }} />
                <span>Nutrição & Inflamação</span>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.albumina ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.albumina)}` : undefined}
                >
                  <span className="text-muted">Albumina Sérica:</span>
                  <strong style={{ color: evaluateExam('albumina', exames.albumina).color, fontWeight: 'bold' }}>
                    {exames.albumina ? `${exames.albumina} g/dL` : '-'} <span className="text-muted font-normal text-2xs">(&ge;3.8)</span>
                    {renderColetaBadge('albumina')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.pcr ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.pcr)}` : undefined}
                >
                  <span className="text-muted">PCR (Prot. C Reativa):</span>
                  <strong style={{ color: evaluateExam('pcr', exames.pcr).color, fontWeight: 'bold' }}>
                    {exames.pcr ? `${exames.pcr} mg/L` : '-'} <span className="text-muted font-normal text-2xs">(&lt;5.0)</span>
                    {renderColetaBadge('pcr')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.creatinina ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.creatinina)}` : undefined}
                >
                  <span className="text-muted">Creatinina (Massa):</span>
                  <strong className="text-slate-800">
                    {exames.creatinina ? `${exames.creatinina} mg/dL` : '-'}
                    {renderColetaBadge('creatinina')}
                  </strong>
                </div>
              </div>
            </div>

            {/* 6. Glicemia & Função Hepática (TGP / TGO) */}
            <div className="glass-panel" style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.95)' }}>
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-teal-800 mb-2.5" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Activity size={15} color="#0d9488" style={{ flexShrink: 0 }} />
                <span>Glicemia e Fígado</span>
              </div>
              
              <div className="flex flex-col gap-1.5 text-xs">
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.glicemia ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.glicemia)}` : undefined}
                >
                  <span className="text-muted">Glicemia Jejum:</span>
                  <strong style={{ color: evaluateExam('glicemia', exames.glicemia).color, fontWeight: 'bold' }}>
                    {exames.glicemia ? `${exames.glicemia} mg/dL` : '-'} <span className="text-muted font-normal text-2xs">(70-130)</span>
                    {renderColetaBadge('glicemia')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-teal-50/70 border border-teal-200/60"
                  title={ultimosExamesDatas?.hba1c ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.hba1c)}` : undefined}
                >
                  <span className="text-teal-900 font-medium" style={{ fontSize: '0.72rem' }}>HbA1c Glicada (%):</span>
                  <strong style={{ color: evaluateExam('hba1c', exames.hba1c).color, fontWeight: 'bold' }}>
                    {exames.hba1c ? `${exames.hba1c}%` : '-'} <span className="text-muted font-normal text-2xs">(&lt;7.0%)</span>
                    {renderColetaBadge('hba1c')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.tgp ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.tgp)}` : undefined}
                >
                  <span className="text-muted">TGP (ALT):</span>
                  <strong style={{ color: evaluateExam('tgp', exames.tgp).color, fontWeight: 'bold' }}>
                    {exames.tgp ? `${exames.tgp} U/L` : '-'} <span className="text-muted font-normal text-2xs">(&lt;45)</span>
                    {renderColetaBadge('tgp')}
                  </strong>
                </div>
                <div 
                  className="flex justify-between items-center p-1.5 rounded-lg bg-slate-50"
                  title={ultimosExamesDatas?.tgo ? `Última coleta: ${safeFormatDate(ultimosExamesDatas.tgo)}` : undefined}
                >
                  <span className="text-muted">TGO (AST):</span>
                  <strong className="text-slate-800">
                    {exames.tgo ? `${exames.tgo} U/L` : '-'} <span className="text-muted font-normal text-2xs">(&lt;35)</span>
                    {renderColetaBadge('tgo')}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Histórico Cronológico de Coletas (Multi-Visualização: Tabela Padrão, Tendência, Cards e Metas) */}
          <ExamHistorySection
            historicoExames={historicoExames}
            sortedHistoricoExames={sortedHistoricoExames}
            doctorInfo={doctorInfo}
            activeDoctorId={activeDoctorId}
            onEditExam={(item, originalIndex) => handleEditExam(item, originalIndex)}
            onDeleteExam={(originalIndex) => handleDeleteExam(originalIndex)}
          />

          {/* Módulo de Vigilância Microbiológica & Hemoculturas do Acesso (Requisito 6 + Melhoria 4) */}
          <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: '16px', background: '#fffbeb', border: '1px solid #fde68a' }}>
            <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Bug size={18} color="#b45309" />
                <h3 className="font-bold text-sm text-slate-800">
                  Hemoculturas do Acesso ({hemoculturas.length})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsLockTherapyModalOpen(true)}
                  className="btn btn-outline"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderColor: '#f59e0b', color: '#b45309', background: '#fef3c7' }}
                  title="Calculadora e Protocolo de Selo de Cateter"
                >
                  <Sparkles size={13} />
                  <span>Protocolo Lock Therapy</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenNewExam}
                  className="btn btn-primary"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                >
                  + Lançar Cultura
                </button>
              </div>
            </div>

            {hemoculturas.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted">
                Nenhum laudo de hemocultura lançado para este paciente. Ao registrar exames, preencha o bloco de Microbiologia.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {hemoculturas.map((cult) => {
                  const isPos = cult.resultado === 'Positiva';
                  const isAguardando = cult.resultado === 'Aguardando Resultado';

                  return (
                    <div 
                      key={cult.id} 
                      className="p-3 rounded-xl border flex flex-col gap-2 text-xs"
                      style={{ 
                        background: isPos ? '#fef2f2' : (isAguardando ? '#fffbeb' : '#f0fdf4'),
                        borderColor: isPos ? '#fecaca' : (isAguardando ? '#fde68a' : '#bbf7d0')
                      }}
                    >
                      <div className="flex justify-between items-start flex-wrap gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span 
                            style={{ 
                              fontSize: '0.7rem', 
                              padding: '2px 8px', 
                              borderRadius: '8px', 
                              fontWeight: 'bold',
                              background: isPos ? '#fee2e2' : (isAguardando ? '#fef3c7' : '#dcfce7'),
                              color: isPos ? '#991b1b' : (isAguardando ? '#92400e' : '#15803d')
                            }}
                          >
                            {cult.resultado}
                          </span>
                          <strong className="text-slate-800">
                            Coleta: {safeFormatDate(cult.dataColeta)}
                          </strong>
                          <span className="text-slate-500">• Sítio: <strong>{cult.sitioColeta}</strong></span>
                          {cult.dtpHoras !== null && cult.dtpHoras !== undefined && (
                            <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#fee2e2', color: '#991b1b', fontWeight: 'bold' }}>
                              DTP: {cult.dtpHoras}h {cult.dtpHoras > 2 ? '(Critério: Foco em Cateter)' : ''}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteBloodCulture(cult.id)}
                          className="text-slate-400 hover:text-red-600 transition"
                          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                          title="Excluir este laudo de hemocultura"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {cult.microrganismo && (
                        <div className="flex items-center gap-2 text-slate-800">
                          <Bug size={14} color="#dc2626" />
                          <span>Patógeno Isolado: <strong className="text-red-700 font-bold">{cult.microrganismo}</strong></span>
                        </div>
                      )}

                      {(cult.sensibilidade || cult.resistencia) && (
                        <div className="p-2 rounded-lg bg-white/70 border border-slate-200 flex flex-col gap-1">
                          {cult.sensibilidade && (
                            <span className="text-emerald-800">
                              <strong>Sensível a:</strong> {cult.sensibilidade}
                            </span>
                          )}
                          {cult.resistencia && (
                            <span className="text-rose-800">
                              <strong>Resistente a:</strong> {cult.resistencia}
                            </span>
                          )}
                        </div>
                      )}

                      {cult.conduta && (
                        <div className="text-slate-700 bg-white/60 p-2 rounded-lg border border-slate-200">
                          <strong>Conduta Clínica:</strong> {cult.conduta}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= ABA 3: PRESCRIÇÕES & MEDICAMENTOS ================= */}
      {activeTab === 'medications' && (
        <div className="flex flex-col gap-4 animate-in">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Pill size={18} color="#d97706" />
                <span>Medicamentos</span>
              </h2>
              <p className="text-xs text-muted">Uso contínuo e ciclos temporários</p>
            </div>
            
            <button className="btn btn-primary" onClick={handleOpenNewMedication} style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Plus size={14} />
              <span>Prescrever</span>
            </button>
          </div>

          {/* Filtros da Lista de Medicamentos */}
          <div className="flex gap-2 flex-wrap text-xs mobile-scroll-row">
            <button
              onClick={() => setMedFilter('todos')}
              className={`btn ${medFilter === 'todos' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}
            >
              Todos ({medicamentosList.length})
            </button>
            <button
              onClick={() => setMedFilter('continuo')}
              className={`btn ${medFilter === 'continuo' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}
            >
              Contínuos ({medicamentosList.filter(m => m.tipo === 'continuo' && m.ativo !== false).length})
            </button>
            <button
              onClick={() => setMedFilter('temporario')}
              className={`btn ${medFilter === 'temporario' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}
            >
              Ciclos com Prazo ({medicamentosList.filter(m => m.tipo === 'temporario' && m.ativo !== false).length})
            </button>
            {medAlerts.length > 0 && (
              <button
                onClick={() => setMedFilter('alerta')}
                style={{
                  padding: '0.35rem 0.8rem',
                  fontSize: '0.75rem',
                  borderRadius: '12px',
                  border: '1px solid #f87171',
                  background: medFilter === 'alerta' ? '#dc2626' : '#fee2e2',
                  color: medFilter === 'alerta' ? '#ffffff' : '#991b1b',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                ⚠️ Alertas ({medAlerts.length})
              </button>
            )}
            <button
              onClick={() => setMedFilter('inativos')}
              className={`btn ${medFilter === 'inativos' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}
            >
              Suspensos ({medicamentosList.filter(m => m.ativo === false).length})
            </button>
          </div>

          {/* Grade de Cartões de Medicamentos */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
            {filteredMedicamentos.length === 0 ? (
              <div className="glass-panel" style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p className="text-sm">Nenhum medicamento encontrado neste filtro.</p>
              </div>
            ) : (
              filteredMedicamentos.map((med, idx) => {
                const st = getMedicationStatus(med);
                return (
                  <div 
                    key={med.id || idx}
                    className="glass-panel"
                    style={{
                      padding: '1.1rem',
                      borderRadius: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      opacity: med.ativo === false ? 0.65 : 1
                    }}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <div>
                          <strong className="text-sm text-slate-800 block">
                            {med.nome}
                          </strong>
                          {med.categoria && (
                            <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '6px', background: '#f1f5f9', color: '#475569' }}>
                              {med.categoria}
                            </span>
                          )}
                        </div>

                        <span 
                          style={{ 
                            fontSize: '0.7rem', 
                            padding: '2px 8px', 
                            borderRadius: '6px', 
                            background: st.badgeBg, 
                            color: st.color, 
                            fontWeight: 'bold',
                            border: `1px solid ${st.borderColor}`,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {st.label}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-amber-900 mt-1">
                        {med.dosagem} {med.via ? `• ${med.via}` : ''} {med.frequencia ? `• ${med.frequencia}` : ''}
                      </div>

                      <div className="text-xs text-muted mt-2">
                        {med.tipo === 'temporario' && med.dataFim ? (
                          <span>Vigência: <strong>{safeFormatDate(med.dataInicio)}</strong> até <strong>{safeFormatDate(med.dataFim)}</strong></span>
                        ) : (
                          <span>Início: {med.dataInicio ? safeFormatDate(med.dataInicio) : 'Uso contínuo'}</span>
                        )}
                        {med.observacao && (
                          <div className="italic text-slate-500 mt-1">
                            Obs: {med.observacao}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end items-center gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleToggleMedicationActive(med)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title={med.ativo ? "Suspender prescrição" : "Reativar prescrição"}
                      >
                        <RotateCcw size={12} />
                        <span>{med.ativo ? 'Suspender' : 'Reativar'}</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleEditMedication(med)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title="Editar prescrição"
                      >
                        <Edit size={12} color="var(--primary)" />
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleDeleteMedication(med.id)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title="Excluir prescrição"
                      >
                        <Trash2 size={12} color="var(--danger)" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= ABA 4: EVOLUÇÕES CLÍNICAS ================= */}
      {activeTab === 'evolucoes' && (
        <div className="flex flex-col gap-4 animate-in">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <FileText size={18} color="var(--primary)" />
                <span>Evoluções Clínicas</span>
              </h2>
              <p className="text-xs text-muted">Evoluções e intercorrências</p>
            </div>

            <button className="btn btn-primary" onClick={handleOpenNewEvolution} style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Plus size={14} />
              <span>Evoluir</span>
            </button>
          </div>

          {evolucoes.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', borderRadius: '16px' }}>
              <FileText size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
              <p className="text-sm">Nenhuma evolução registrada para este paciente.</p>
              <button className="btn btn-outline mt-3" onClick={handleOpenNewEvolution} style={{ fontSize: '0.8rem' }}>
                Evoluir
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {evolucoes.map((evo) => (
                <div 
                  key={evo.id} 
                  className="glass-panel" 
                  style={{ padding: '1.25rem', borderRadius: '16px', borderLeft: '4px solid var(--primary)' }}
                >
                  <div className="flex justify-between items-start flex-wrap gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Clock size={15} color="var(--primary)" />
                      <strong className="text-sm text-slate-800">
                        {safeFormatDate(evo.dataHora)}
                      </strong>
                      <span 
                        style={{ 
                          fontSize: '0.72rem', 
                          padding: '2px 8px', 
                          borderRadius: '8px', 
                          background: evo.tipoAtendimento === 'Internação' ? '#f3e8ff' : '#eff6ff', 
                          color: evo.tipoAtendimento === 'Internação' ? '#7e22ce' : '#1e40af', 
                          border: evo.tipoAtendimento === 'Internação' ? '1px solid #e9d5ff' : 'none',
                          fontWeight: '600' 
                        }}
                      >
                        {evo.tipoAtendimento === 'Internação' ? '🛏️ Internação' : (evo.tipoAtendimento === 'Ronda de Hemodiálise' ? 'Hemodiálise' : (evo.tipoAtendimento || 'Hemodiálise'))}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button 
                        type="button"
                        className="btn btn-outline" 
                        onClick={() => handleCopyEvolutionText(evo)}
                        style={{ 
                          padding: '0.25rem 0.55rem', 
                          fontSize: '0.72rem',
                          color: copiedEvoId === evo.id ? '#15803d' : '#334155',
                          borderColor: copiedEvoId === evo.id ? '#86efac' : '#cbd5e1',
                          background: copiedEvoId === evo.id ? '#f0fdf4' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: '600'
                        }}
                        title="Copiar texto da evolução para o prontuário da clínica"
                      >
                        {copiedEvoId === evo.id ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                        <span>{copiedEvoId === evo.id ? 'Copiado' : 'Copiar'}</span>
                      </button>
                      <button 
                        type="button"
                        className="btn btn-outline" 
                        onClick={() => handlePrintSingleEvolution(evo)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title="Imprimir evolução"
                      >
                        <Printer size={12} color="var(--primary)" />
                      </button>
                      <button 
                        type="button"
                        className="btn btn-outline" 
                        onClick={() => handleEditEvolution(evo)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title="Editar evolução"
                      >
                        <Edit size={12} color="var(--primary)" />
                      </button>
                      <button 
                        type="button"
                        className="btn btn-outline" 
                        onClick={() => handleDeleteEvolution(evo.id)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                        title="Excluir evolução"
                      >
                        <Trash2 size={12} color="var(--danger)" />
                      </button>
                    </div>
                  </div>

                  {/* Parâmetros Vitais da Sessão */}
                  <div className="flex items-center gap-3 text-xs text-muted mb-2 flex-wrap font-medium p-2 bg-slate-50 rounded-xl">
                    {evo.paPre && <span>PA Pré: <strong>{evo.paPre}</strong></span>}
                    {evo.paPos && <span>• PA Pós: <strong>{evo.paPos}</strong></span>}
                    {evo.pesoPre && <span>• Peso Pré: <strong>{evo.pesoPre} kg</strong></span>}
                    {evo.ufRetirada && <span>• UF: <strong>{evo.ufRetirada} ml</strong></span>}
                    {evo.qbEfetivo && <span>• Qb: <strong>{evo.qbEfetivo} ml/min</strong></span>}
                    {evo.intercorrencias && evo.intercorrencias !== 'Nenhuma' && (
                      <span className="text-red-700 font-bold">
                        • ⚠️ Intercorrência: {evo.intercorrencias}
                      </span>
                    )}
                  </div>

                  {/* Texto da Conduta */}
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {evo.condutaClinica}
                  </p>

                  <div className="text-xs text-muted mt-3 pt-2 border-t flex justify-between items-center" style={{ borderColor: 'var(--border)' }}>
                    <span>Responsável: <strong>{evo.medicoNome || 'Médico Nefrologista'}</strong> ({evo.medicoCrm || 'CRM/SP'})</span>
                    <span style={{ fontSize: '0.68rem' }}>Gravado no Cloud Firestore</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= ABA 5: RECEITUÁRIO MÉDICO ================= */}
      {activeTab === 'receitas' && (
        <div className="flex flex-col gap-4 animate-in">
          {/* Cabeçalho da Aba - Padrão alinhado à direita idêntico às outras abas */}
          <div className="flex justify-between items-center gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <FileCheck size={18} color="var(--primary)" />
                <span>Receituário Médico</span>
              </h2>
              <p className="text-xs text-muted">Receituários emitidos</p>
            </div>

            <button 
              className="btn btn-primary shrink-0" 
              onClick={() => handleOpenNewPrescription('simples')}
              style={{ padding: '0.5rem 1rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <Plus size={14} />
              <span>Receita</span>
            </button>
          </div>

          {/* Histórico de Receitas Emitidas (Tela limpa para visualização de receitas futuras) */}
          {receitas.length === 0 ? (
            <div className="glass-panel text-center py-12 px-4 rounded-2xl border border-slate-200 text-slate-500">
              <FileCheck size={32} className="opacity-40 mx-auto mb-2" />
              <p className="text-sm text-muted mb-3">Nenhum receituário registrado para este paciente.</p>
              <button 
                className="btn btn-outline" 
                onClick={() => handleOpenNewPrescription('simples')}
                style={{ fontSize: '0.8rem', padding: '0.4rem 1rem' }}
              >
                Receita
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider flex justify-between items-center px-1">
                <span>Histórico de Receituários Emitidos ({receitas.length})</span>
                <span className="text-xxs font-normal text-slate-400">Gravado no Cloud Firestore</span>
              </div>

              {receitas.map((rec) => {
                const itensCount = Array.isArray(rec.itens) ? rec.itens.length : 0;
                const isEspecial = rec.tipoReceita === 'controle_especial';
                const isAnti = rec.tipoReceita === 'antimicrobiano';
                const isAltoCusto = rec.tipoReceita === 'alto_custo';

                const borderLeftColor = isEspecial ? '#9333ea' : (isAnti ? '#d97706' : (isAltoCusto ? '#059669' : 'var(--primary)'));
                const badgeBg = isEspecial ? '#f3e8ff' : (isAnti ? '#fffbeb' : (isAltoCusto ? '#ecfdf5' : '#eff6ff'));
                const badgeColor = isEspecial ? '#7e22ce' : (isAnti ? '#b45309' : (isAltoCusto ? '#047857' : '#1e40af'));
                const badgeBorder = isEspecial ? '1px solid #e9d5ff' : (isAnti ? '1px solid #fde68a' : (isAltoCusto ? '1px solid #a7f3d0' : 'none'));

                const tipoLabel = isEspecial 
                  ? 'Controle Especial' 
                  : (isAnti 
                      ? 'Antimicrobianos' 
                      : (isAltoCusto 
                          ? 'LME' 
                          : 'Receituário Simples'));

                return (
                  <div 
                    key={rec.id} 
                    className="glass-panel" 
                    style={{ padding: '1.25rem', borderRadius: '16px', borderLeft: `4px solid ${borderLeftColor}` }}
                  >
                    {/* Linha Superior: Data, Badge e Botões de Ação Padronizados */}
                    <div className="flex justify-between items-start flex-wrap gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <FileCheck size={15} color="var(--primary)" />
                        <strong className="text-sm text-slate-800">
                          {safeFormatDate(rec.dataEmissao)}
                        </strong>
                        <span 
                          style={{ 
                            fontSize: '0.72rem', 
                            padding: '2px 8px', 
                            borderRadius: '8px', 
                            background: badgeBg, 
                            color: badgeColor, 
                            border: badgeBorder,
                            fontWeight: '600' 
                          }}
                        >
                          {tipoLabel}
                        </span>
                      </div>

                      {/* Botões de Ação Padronizados ao estilo Evoluções */}
                      <div className="flex items-center gap-1.5">
                        <button 
                          type="button"
                          onClick={() => handleViewPrescription(rec)}
                          className="btn btn-primary"
                          style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Imprimir ou salvar em PDF"
                        >
                          <Printer size={12} />
                          <span>Imprimir</span>
                        </button>

                        <button 
                          type="button"
                          onClick={() => handleViewPrescription(rec)}
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                          title="Visualizar documento em folha A4"
                        >
                          <Eye size={12} color="var(--primary)" />
                        </button>

                        <button 
                          type="button"
                          onClick={() => handleDuplicatePrescription(rec)}
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                          title="Duplicar receita"
                        >
                          <Copy size={12} color="var(--primary)" />
                        </button>

                        <button 
                          type="button"
                          onClick={() => handleEditPrescription(rec)}
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                          title="Editar receita"
                        >
                          <Edit size={12} color="var(--primary)" />
                        </button>

                        <button 
                          type="button"
                          onClick={() => handleDeletePrescription(rec.id)}
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                          title="Excluir receita do histórico"
                        >
                          <Trash2 size={12} color="var(--danger)" />
                        </button>
                      </div>
                    </div>

                    {/* Resumo dos medicamentos prescritos - Padrão idêntico aos parâmetros de Evoluções */}
                    <div className="flex items-center gap-2 text-xs text-muted mb-2 flex-wrap font-medium p-2 bg-slate-50 rounded-xl">
                      <span>{itensCount} {itensCount === 1 ? 'medicamento prescrito' : 'medicamentos prescritos'}:</span>
                      {Array.isArray(rec.itens) && rec.itens.map((item, idx) => {
                        const rawName = item.medicamento || item.nome || '';
                        const parts = rawName.trim().split(/\s+/);
                        const cleanName = (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) ? parts[0] : rawName;
                        return (
                          <span key={idx} className="bg-white text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 text-xxs font-semibold">
                            {cleanName}{item.quantidade ? ` • ${item.quantidade}` : ''}
                          </span>
                        );
                      })}
                    </div>

                    {/* Orientações (se houver) */}
                    {rec.observacoesGerais && (
                      <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed mb-2 px-1 italic">
                        {rec.observacoesGerais}
                      </p>
                    )}

                    {/* Rodapé Padronizado idêntico a Evoluções */}
                    <div className="text-xs text-muted mt-3 pt-2 border-t flex justify-between items-center" style={{ borderColor: 'var(--border)' }}>
                      <span>Responsável: <strong>{rec.medico?.nome || doctorInfo?.nome || 'Dr(a). Médico(a) Responsável'}</strong> (CRM-{rec.medico?.ufCrm || doctorInfo?.ufCrm || 'MG'} {rec.medico?.crm || doctorInfo?.crm || '------'}) • Validade: {rec.validadeDias || 180} dias</span>
                      <span style={{ fontSize: '0.68rem' }}>Gravado no Cloud Firestore</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= ABA 6: LME & MEDICAMENTOS DE ALTO CUSTO ================= */}
      {activeTab === 'lme' && (
        <div className="flex flex-col gap-4 animate-in">
          {/* Cabeçalho Padronizado da Aba LME */}
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <ClipboardList size={18} color="var(--primary)" />
                <span>Gestão de LME</span>
              </h2>
              <p className="text-xs text-muted">Medicamentos de alto custo SUS • Vigência e renovações</p>
            </div>

            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={handleOpenNewLme} 
              style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <Plus size={14} />
              <span>LME</span>
            </button>
          </div>

          <LmePatientSection
            patient={patient}
            doctorInfo={doctorInfo}
            onOpenNewLme={handleOpenNewLme}
            onEditLme={handleEditLme}
            onRenewLme={handleRenewLme}
            isFullTab={true}
          />
        </div>
      )}

      {/* ================= MODAIS (RENDERIZADOS APENAS SOB DEMANDA PARA BLINDAGEM E ALTA PERFORMANCE) ================= */}
      {isPrescriptionModalOpen && (
        <PrescriptionModal 
          isOpen={isPrescriptionModalOpen}
          onClose={() => setIsPrescriptionModalOpen(false)}
          patient={patient}
          doctorInfo={doctorInfo}
          prescriptionToEdit={prescriptionToEdit}
          initialTipo={prescriptionInitialTipo}
          onSaved={handleSavedPrescription}
        />
      )}

      {isPrescriptionPrintModalOpen && (
        <PrescriptionPrintModal
          isOpen={isPrescriptionPrintModalOpen}
          onClose={() => setIsPrescriptionPrintModalOpen(false)}
          prescription={prescriptionToPrint}
          patient={patient}
          doctorInfo={doctorInfo}
        />
      )}

      {isPatientModalOpen && (
        <PatientFormModal 
          isOpen={isPatientModalOpen}
          onClose={() => setIsPatientModalOpen(false)}
          patientToEdit={patient}
        />
      )}

      {isExamModalOpen && (
        <ExamFormModal 
          isOpen={isExamModalOpen}
          onClose={() => setIsExamModalOpen(false)}
          patientId={patient.id}
          examToEdit={examToEdit}
          examIndex={examIndexToEdit}
        />
      )}

      {isMedicationModalOpen && (
        <MedicationModal 
          isOpen={isMedicationModalOpen}
          onClose={() => setIsMedicationModalOpen(false)}
          patientId={patient.id}
          medicationToEdit={medicationToEdit}
        />
      )}

      {isEvolutionModalOpen && (
        <EvolutionModal 
          isOpen={isEvolutionModalOpen}
          onClose={() => setIsEvolutionModalOpen(false)}
          patient={patient}
          patientId={patient.id}
          evolutionToEdit={evolutionToEdit}
          doctorInfo={doctorInfo}
        />
      )}

      {/* Área Oculta para Impressão Isolada de Evolução Individual */}
      {evolutionToPrint && (
        <div style={{ display: 'none' }}>
          <div id="printable-single-evolution-area">
            <EvolutionPrintDocument 
              evolution={evolutionToPrint}
              patient={patient}
              doctorInfo={doctorInfo}
            />
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <ExamImportModal 
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          patients={[patient]}
          doctorId={patient.doctorId || activeDoctorId}
          preselectedPatientId={patient.id}
        />
      )}

      {isBulletinModalOpen && (
        <PatientBulletinModal 
          isOpen={isBulletinModalOpen}
          onClose={() => setIsBulletinModalOpen(false)}
          patient={patient}
          doctorInfo={doctorInfo}
        />
      )}
      {/* ================= MODAL: REGISTRAR PESO & EVOLUÇÃO PONDERAL (Requisito 2) ================= */}
      {isWeightModalOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(15, 23, 42, 0.65)', 
            backdropFilter: 'blur(6px)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setIsWeightModalOpen(false)}
        >
          <div 
            className="glass-panel animate-in" 
            style={{ 
              background: 'var(--surface-solid)', 
              width: '100%', 
              maxWidth: '480px', 
              padding: '1.75rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
              borderRadius: '20px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <Scale size={20} color="#059669" />
                <h2 className="text-base font-bold">Registrar Peso</h2>
              </div>
              <button 
                type="button" 
                onClick={() => setIsWeightModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: '0.35rem', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveWeight} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold mb-1 block text-slate-700">Data e Hora da Pesagem *</label>
                <input 
                  type="datetime-local" 
                  className="input-field text-xs" 
                  value={weightFormData.data}
                  onChange={(e) => setWeightFormData(prev => ({ ...prev, data: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="text-xs font-semibold mb-1 block text-slate-700">Peso Aferido (kg) *</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    className="input-field text-sm font-bold" 
                    placeholder="Ex: 68.5"
                    value={weightFormData.peso}
                    onChange={(e) => setWeightFormData(prev => ({ ...prev, peso: e.target.value }))}
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold mb-1 block text-slate-700">Momento da Aferição</label>
                  <select 
                    className="input-field text-xs"
                    value={weightFormData.tipo}
                    onChange={(e) => setWeightFormData(prev => ({ ...prev, tipo: e.target.value }))}
                  >
                    <option value="Pré-HD">Pré-Hemodiálise</option>
                    <option value="Pós-HD">Pós-Hemodiálise</option>
                    <option value="Consulta">Consulta Ambulatorial</option>
                    <option value="Internação">Durante Internação</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>

              {/* Cálculo em tempo real de Ganho Interdialítico */}
              {weightFormData.peso && pesoSecoNum && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center">
                  <div>
                    <span className="text-muted block">Meta Peso Seco:</span>
                    <strong>{pesoSecoNum} kg</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-muted block">Ganho de Peso:</span>
                    <strong style={{ 
                      color: (parseFloat(weightFormData.peso) - pesoSecoNum) > 3.0 ? '#dc2626' : '#059669' 
                    }}>
                      {(parseFloat(weightFormData.peso) - pesoSecoNum) > 0 ? '+' : ''}
                      {(parseFloat(weightFormData.peso) - pesoSecoNum).toFixed(2)} kg 
                      ({(((parseFloat(weightFormData.peso) - pesoSecoNum) / pesoSecoNum) * 100).toFixed(1)}%)
                    </strong>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold mb-1 block text-slate-700">Observações Clínicas (Opcional)</label>
                <input 
                  type="text" 
                  className="input-field text-xs" 
                  placeholder="Ex: Paciente com edema MMII (+/4+), eupneico..."
                  value={weightFormData.observacoes}
                  onChange={(e) => setWeightFormData(prev => ({ ...prev, observacoes: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-2 mt-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsWeightModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingWeight}>
                  {savingWeight ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  <span>{savingWeight ? 'Gravando...' : 'Salvar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: LAUDO DE ENCAMINHAMENTO PARA TRANSPLANTE EM PDF (Melhoria 3) ================= */}
      {isTransplantReportOpen && (
        <div 
          className="transplant-modal-overlay"
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(15, 23, 42, 0.75)', 
            backdropFilter: 'blur(6px)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setIsTransplantReportOpen(false)}
        >
          <div 
            className="glass-panel animate-in transplant-modal-container" 
            style={{ 
              background: '#ffffff', 
              color: '#0f172a',
              width: '100%', 
              maxWidth: '820px', 
              maxHeight: '92vh', 
              overflowY: 'auto', 
              padding: '2.5rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              borderRadius: '20px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Barra superior de ações do relatório */}
            <div className="flex justify-between items-center mb-6 pb-4 border-b no-print" style={{ borderColor: '#e2e8f0' }}>
              <div className="flex items-center gap-2">
                <Printer size={20} color="#2563eb" />
                <strong className="text-base">Laudo de Encaminhamento ao Transplante</strong>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  type="button"
                  onClick={handleDownloadTransplantPdf}
                  disabled={isDownloadingTransplantPdf}
                  className="btn btn-outline"
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  title="Baixar arquivo PDF nativo com alta fidelidade"
                >
                  {isDownloadingTransplantPdf ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} color="#2563eb" />}
                  <span>{isDownloadingTransplantPdf ? 'Gerando...' : 'Baixar PDF'}</span>
                </button>
                <button 
                  type="button"
                  onClick={handlePrintTransplant}
                  className="btn btn-primary"
                  style={{ padding: '0.45rem 1rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  title="Imprimir folha A4 ou salvar via navegador"
                >
                  <Printer size={15} />
                  <span>Imprimir</span>
                </button>
                <button 
                  type="button"
                  onClick={() => setIsTransplantReportOpen(false)}
                  className="btn btn-outline"
                  style={{ padding: '0.45rem', borderRadius: '50%' }}
                  title="Fechar"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Documento Timbrado */}
            <div id="printable-transplant-report-doc" className="printable-transplant-area transplant-a4-sheet p-6 bg-white border border-slate-200 rounded-xl flex flex-col gap-5 text-sm" style={{ fontFamily: 'system-ui, sans-serif' }}>
              <div className="border-b pb-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  {doctorInfo?.logoUrl && (
                    <img 
                      src={doctorInfo.logoUrl} 
                      alt="Logomarca Médica" 
                      style={{ maxHeight: '48px', maxWidth: '120px', objectFit: 'contain' }} 
                    />
                  )}
                  <div>
                    <h1 className="text-xl font-black text-blue-900 tracking-tight">Nex-Ai.NEFRO</h1>
                    <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block">
                      Sistema de Prontuário Eletrônico em Nuvem
                    </span>
                    <span className="text-xs text-slate-600">Unidade: {patient.clinica || 'Centro Nefrológico'} • Hospital: {patient.hospital || 'Hospital do Rim'}</span>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <span>Data de Emissão: <strong>{new Date().toLocaleDateString('pt-BR')}</strong></span>
                  <span className="block mt-1">Status: <strong>{statusTransplante}</strong></span>
                </div>
              </div>

              {/* 1. Identificação do Paciente */}
              <div>
                <h3 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-2 border-b pb-1">
                  1. Identificação do Paciente Candidato
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <div>Nome: <strong className="text-slate-900">{patient.nome}</strong></div>
                  <div>Nascimento: <strong>{safeFormatDate(patient.dataNascimento)}</strong></div>
                  <div>Idade: <strong>{patient.idade ? `${patient.idade} anos` : '-'}</strong></div>
                  <div>Etiologia DRC: <strong>{patient.etiologiaDRC || 'Não informada'}</strong></div>
                  <div>Início Diálise: <strong>{safeFormatDate(patient.dataInicioDialise)}</strong></div>
                  <div>Turno Atual: <strong>{patient.turno || '3º Turno'}</strong></div>
                </div>
              </div>

              {/* 2. Parâmetros do Acesso Vascular */}
              <div>
                <h3 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-2 border-b pb-1">
                  2. Acesso Vascular
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <div>Tipo de Acesso: <strong>{acessoVascular.tipo || 'FAV'}</strong></div>
                  <div>Membro/Local: <strong>{acessoVascular.ladoMembro || '-'}</strong></div>
                  <div>Fluxo Sangue (Qb): <strong>{acessoVascular.fluxoSangue ? `${acessoVascular.fluxoSangue} ml/min` : '-'}</strong></div>
                  <div>Peso Seco Alvo: <strong>{patient.pesoSeco ? `${patient.pesoSeco} kg` : '-'}</strong></div>
                  <div>Último Peso Aferido: <strong>{ultimoPeso ? `${ultimoPeso} kg` : '-'}</strong></div>
                  <div>Alergias: <strong>{Array.isArray(patient.alergias) && patient.alergias.length > 0 ? patient.alergias.join(', ') : 'Nega alergias'}</strong></div>
                </div>
              </div>

              {/* 3. Perfil Laboratorial e Microbiologia Recente */}
              <div>
                <h3 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-2 border-b pb-1">
                  3. Perfil Laboratorial
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', fontSize: '0.78rem' }} className="mb-2">
                  <div>Hb: <strong>{exames.hb ? `${exames.hb} g/dL` : '-'}</strong></div>
                  <div>Ht: <strong>{exames.ht ? `${exames.ht}%` : '-'}</strong></div>
                  <div>Ferritina: <strong>{exames.ferritina ? `${exames.ferritina} ng/mL` : '-'}</strong></div>
                  <div>IST: <strong>{exames.ist ? `${exames.ist}%` : '-'}</strong></div>
                  <div>PTH: <strong>{exames.pth ? `${exames.pth} pg/mL` : '-'}</strong></div>
                  <div>Fósforo: <strong>{exames.fosforo ? `${exames.fosforo} mg/dL` : '-'}</strong></div>
                  <div>Cálcio: <strong>{exames.ca ? `${exames.ca} mg/dL` : '-'}</strong></div>
                  <div>Potássio: <strong>{exames.k ? `${exames.k} mEq/L` : '-'}</strong></div>
                  <div>Kt/V: <strong>{exames.ktv || '-'}</strong></div>
                  <div>Albumina: <strong>{exames.albumina ? `${exames.albumina} g/dL` : '-'}</strong></div>
                  <div>Creatinina: <strong>{exames.creatinina ? `${exames.creatinina} mg/dL` : '-'}</strong></div>
                  <div>PCR: <strong>{exames.pcr ? `${exames.pcr} mg/L` : '-'}</strong></div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <strong>Histórico de Hemoculturas:</strong>{' '}
                  {hemoculturas.length === 0 ? (
                    'Sem hemoculturas positivas recentes.'
                  ) : (
                    hemoculturas.map(h => `${safeFormatDate(h.dataColeta)}: ${h.resultado} (${h.microrganismo || h.sitioColeta})`).join(' • ')
                  )}
                </div>
              </div>

              {/* 4. Prescrições em Uso */}
              <div>
                <h3 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-2 border-b pb-1">
                  4. Prescrições Ativas
                </h3>
                <div className="flex flex-col gap-1 text-xs">
                  {medicamentosList.filter(m => m.ativo !== false).length === 0 ? (
                    <span className="text-muted">Nenhuma medicação ativa.</span>
                  ) : (
                    medicamentosList.filter(m => m.ativo !== false).map((med, i) => (
                      <div key={i} className="flex justify-between border-b pb-1">
                        <span>• <strong>{med.nome}</strong> - {med.dosagem} ({med.via || 'Via padrão'})</span>
                        <span className="text-slate-500">{med.frequencia}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Assinatura Médica */}
              <div className="mt-8 pt-8 border-t flex justify-between items-end text-center">
                <div className="text-xs text-slate-400 text-left">
                  Prontuário autêntico emitido via Cloud Firestore<br />
                  Nex-Ai.NEFRO Software Médico
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-56 border-b border-slate-400 mb-1" />
                  <strong className="text-sm text-slate-800">{doctorInfo?.nome || 'Médico(a) Nefrologista Responsável'}</strong>
                  <span className="text-xs text-slate-500">CRM {doctorInfo?.crm || ''}/{doctorInfo?.ufCrm || 'SP'} • RQE {doctorInfo?.rqe || 'Nefrologia'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: CHECKLIST & PRONTIDÃO DE TRANSPLANTE (Melhoria 2) ================= */}
      {isChecklistModalOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(15, 23, 42, 0.65)', 
            backdropFilter: 'blur(6px)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setIsChecklistModalOpen(false)}
        >
          <div 
            className="glass-panel animate-in" 
            style={{ 
              background: 'var(--surface-solid)', 
              width: '100%', 
              maxWidth: '600px', 
              maxHeight: '90vh', 
              overflowY: 'auto', 
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
              borderRadius: '20px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <CheckSquare size={22} color="#7c3aed" />
                <div>
                  <h2 className="text-base font-bold">Checklist de Prontidão Pré-Transplante Renal</h2>
                  <span className="text-xs text-muted">Exames obrigatórios preconizados pelo Sistema Nacional de Transplantes</span>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setIsChecklistModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: '0.35rem', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 flex justify-between items-center">
                <span>Status Atual do Paciente:</span>
                <span className="font-bold px-2 py-1 bg-white rounded-lg border border-purple-300">
                  {statusTransplante}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {[
                  { label: "Sorologia HIV 1 e 2", validade: "Semestral" },
                  { label: "Sorologias Hepatite B (HBsAg, Anti-HBs, Anti-HBc)", validade: "Semestral" },
                  { label: "Sorologia Hepatite C (Anti-HCV)", validade: "Semestral" },
                  { label: "Sorologia Chagas e HTLV", validade: "Anual" },
                  { label: "Sorologia Citomegalovírus (CMV)", validade: "Anual" },
                  { label: "Tipagem Sanguínea ABO e Fator Rh (Duas amostras independentes)", validade: "Definitiva" },
                  { label: "Painel Imunológico de Anticorpos Citotóxicos (PRA Classe I e II)", validade: "Trimestral" },
                  { label: "Eletrocardiograma (ECG) + Ecocardiograma Transtorácico (ECO)", validade: "Anual" },
                  { label: "Radiografia de Tórax em PA e Perfil", validade: "Anual" },
                  { label: "Ultrassonografia de Rins e Vias Urinárias", validade: "Anual" },
                  { label: "Parecer de Higiene Odontológica (Ausência de focos sépticos)", validade: "Anual" },
                  { label: "Avaliação da Equipe Psicossocial e Termo de Consentimento", validade: "Definitiva" },
                ].map((item, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={16} color="#059669" />
                      <span className="font-medium text-slate-800">{item.label}</span>
                    </div>
                    <span className="text-2xs text-muted">{item.validade}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex justify-end">
                <button 
                  className="btn btn-primary"
                  onClick={() => setIsChecklistModalOpen(false)}
                >
                  Concluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: PROTOCOLO LOCK THERAPY (Melhoria 4) ================= */}
      {isLockTherapyModalOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(15, 23, 42, 0.65)', 
            backdropFilter: 'blur(6px)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setIsLockTherapyModalOpen(false)}
        >
          <div 
            className="glass-panel animate-in" 
            style={{ 
              background: 'var(--surface-solid)', 
              width: '100%', 
              maxWidth: '560px', 
              maxHeight: '90vh', 
              overflowY: 'auto', 
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
              borderRadius: '20px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <Bug size={20} color="#b45309" />
                <div>
                  <h2 className="text-base font-bold">Selo de Cateter (Lock Therapy)</h2>
                  <span className="text-xs text-muted">Protocolos intraluminais</span>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setIsLockTherapyModalOpen(false)} 
                className="btn btn-outline" 
                style={{ padding: '0.35rem', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                <strong>Protocolo:</strong> Infundir o volume de priming do cateter ao final da sessão. <strong>Aspirar e descartar</strong> antes da próxima diálise.
              </div>

              <div className="flex flex-col gap-2">
                <div className="p-3 rounded-xl border bg-slate-50 flex flex-col gap-1">
                  <strong className="text-slate-800 text-sm">Opção 1: Vancomicina e Heparina (Gram-positivos)</strong>
                  <span className="text-slate-600">• Vancomicina: Concentração final 5 mg/ml</span>
                  <span className="text-slate-600">• Heparina: 5.000 UI/ml (relação 1:1)</span>
                  <span className="text-muted text-xxs">Preparo: 0,5 ml de Vancomicina (50 mg/ml) + 0,5 ml de Heparina (5.000 UI/ml) + 4 ml de SF 0,9%.</span>
                </div>

                <div className="p-3 rounded-xl border bg-slate-50 flex flex-col gap-1">
                  <strong className="text-slate-800 text-sm">Opção 2: Cefazolina e Heparina (MSSA sensível)</strong>
                  <span className="text-slate-600">• Cefazolina: Concentração final 10 mg/ml</span>
                  <span className="text-slate-600">• Heparina: 5.000 UI/ml</span>
                </div>

                <div className="p-3 rounded-xl border bg-slate-50 flex flex-col gap-1">
                  <strong className="text-slate-800 text-sm">Opção 3: Gentamicina e Heparina (Gram-negativos)</strong>
                  <span className="text-slate-600">• Gentamicina: Concentração final 1 mg/ml</span>
                  <span className="text-slate-600">• Heparina: 2.500 a 5.000 UI/ml</span>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button 
                  className="btn btn-primary"
                  onClick={() => setIsLockTherapyModalOpen(false)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Desligamento do Paciente */}
      {isDischargeModalOpen && (
        <PatientDischargeModal
          isOpen={isDischargeModalOpen}
          onClose={() => setIsDischargeModalOpen(false)}
          patient={patient}
          onSuccess={() => {
            navigate('/doctor');
          }}
        />
      )}

      {/* Modal de Emissão e Renovação de LME (Alto Custo SUS) */}
      {isLmeModalOpen && (
        <LmeModal
          isOpen={isLmeModalOpen}
          onClose={() => setIsLmeModalOpen(false)}
          patient={patient}
          doctorInfo={doctorInfo}
          lmeToEdit={lmeToEdit}
          isRenovacao={isRenovacaoLme}
        />
      )}

      {/* Modal de Adequação Dialítica (spKt/V de Daugirdas & PRU) */}
      {isKtvModalOpen && (
        <KtvCalculatorModal
          isOpen={isKtvModalOpen}
          onClose={() => setIsKtvModalOpen(false)}
          onSave={handleSaveKtv}
          patient={patient}
        />
      )}
    </div>
  );
}
