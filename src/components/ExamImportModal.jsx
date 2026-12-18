import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  FileText, 
  Image as ImageIcon, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Save, 
  Calendar, 
  RefreshCw,
  CheckSquare,
  Square,
  Sparkles,
  Trash2,
  Search
} from 'lucide-react';
import { parseExamFile, commitImportedExams } from '../services/examImportService';
import { HOMOLOGATED_LABS } from '../data/labProfiles';
import { getLabTemplates, saveLearnedLabTemplate } from '../services/labTemplateService';
import { useAuth } from '../context/AuthContext';

export default function ExamImportModal({ 
  isOpen, 
  onClose, 
  patients = [], 
  doctorId, 
  onImportComplete,
  preselectedPatientId = null 
}) {
  const { currentUser } = useAuth();
  const fileInputRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [error, setError] = useState('');
  const [showLabRegistryModal, setShowLabRegistryModal] = useState(false);
  const [labSearchTerm, setLabSearchTerm] = useState('');
  const [labsRegistry, setLabsRegistry] = useState(HOMOLOGATED_LABS);

  // Estado de aprendizado de novo laboratório no Cloud Firestore
  const [learnLabName, setLearnLabName] = useState('');
  const [learnLabSignature, setLearnLabSignature] = useState('');
  const [learningLab, setLearningLab] = useState(false);

  // Carrega templates aprendidos/homologados do Cloud Firestore ao abrir
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getLabTemplates()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setLabsRegistry(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Filtro de laboratórios homologados/aprendidos para o modal informativo
  const filteredLabs = useMemo(() => {
    if (!labSearchTerm.trim()) return labsRegistry;
    const term = labSearchTerm.toLowerCase();
    return labsRegistry.filter(lab => {
      const matchName = lab.nome?.toLowerCase().includes(term);
      const matchCity = lab.cidade?.toLowerCase().includes(term);
      const matchExam = lab.examesHomologados?.some(ex => ex.toLowerCase().includes(term));
      return matchName || matchCity || matchExam;
    });
  }, [labSearchTerm, labsRegistry]);

  // Dados pós-processamento
  const [parsedData, setParsedData] = useState(null);
  const [records, setRecords] = useState([]);
  const [globalDate, setGlobalDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = async (file) => {
    setSelectedFile(file);
    setError('');
    setSuccessMessage('');
    setLoading(true);
    setProgressPercent(10);
    setProgressText('Lendo estrutura do arquivo...');

    try {
      const result = await parseExamFile(file, patients, (percent, text) => {
        setProgressPercent(percent);
        setProgressText(text);
      });

      setParsedData(result);
      setGlobalDate(result.dataSugerida || new Date().toISOString().split('T')[0]);
      setLearnLabName('');
      setLearnLabSignature('');

      // Se foi aberto de dentro do prontuário com um paciente pré-selecionado
      if (preselectedPatientId) {
        const found = patients.find(p => p.id === preselectedPatientId);
        if (found) {
          if (result.registros.length === 1) {
            result.registros[0].pacienteId = found.id;
            result.registros[0].pacienteNome = found.nome;
            result.registros[0].statusMatch = 'EXACT_OR_HIGH';
            result.registros[0].confianca = 100;
            result.registros[0].confirmado = true;
          } else if (result.registros.length > 1 && patients.length === 1) {
            const cleanTargetCpf = String(found.cpf || '').replace(/\D/g, '');
            result.registros.forEach(reg => {
              const cleanRecCpf = String(reg.cpf || '').replace(/\D/g, '');
              if ((cleanTargetCpf && cleanRecCpf === cleanTargetCpf) || reg.confianca >= 55) {
                reg.pacienteId = found.id;
                reg.pacienteNome = found.nome;
                reg.statusMatch = 'EXACT_OR_HIGH';
                reg.confianca = 100;
                reg.confirmado = true;
              }
            });
          }
        }
      }

      setRecords(result.registros);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Erro ao processar o arquivo. Verifique o formato.');
      setSelectedFile(null);
      setParsedData(null);
    } finally {
      setLoading(false);
    }
  };

  // Alterar data de todos os registros
  const handleApplyGlobalDate = (newDate) => {
    setGlobalDate(newDate);
    setRecords(prev => prev.map(r => ({ ...r, dataExame: newDate })));
  };

  // Alternar confirmação individual
  const toggleConfirmRecord = (recordId) => {
    setRecords(prev => prev.map(r => {
      if (r.id === recordId) {
        return { ...r, confirmado: !r.confirmado };
      }
      return r;
    }));
  };

  // Alternar todos
  const toggleSelectAll = () => {
    const allChecked = records.every(r => r.confirmado);
    setRecords(prev => prev.map(r => ({ ...r, confirmado: !allChecked && !!r.pacienteId })));
  };

  // Alterar paciente vinculado manualmente
  const handleChangePatient = (recordId, newPatientId) => {
    const selectedPatient = patients.find(p => p.id === newPatientId);
    setRecords(prev => prev.map(r => {
      if (r.id === recordId) {
        return {
          ...r,
          pacienteId: newPatientId,
          pacienteNome: selectedPatient ? selectedPatient.nome : '',
          statusMatch: newPatientId ? 'EXACT_OR_HIGH' : 'NOT_FOUND',
          confianca: newPatientId ? 100 : 0,
          confirmado: !!newPatientId
        };
      }
      return r;
    }));
  };

  // Alterar data individual
  const handleChangeRecordDate = (recordId, newDate) => {
    setRecords(prev => prev.map(r => {
      if (r.id === recordId) return { ...r, dataExame: newDate };
      return r;
    }));
  };

  // Remover registro da lista
  const handleRemoveRecord = (recordId) => {
    setRecords(prev => prev.filter(r => r.id !== recordId));
  };

  // Gravar no Firestore
  const handleCommit = async () => {
    const toImport = records.filter(r => r.confirmado && r.pacienteId);
    if (toImport.length === 0) {
      setError('Selecione pelo menos um paciente com correspondência válida para importar.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      
      const res = await commitImportedExams(doctorId, toImport, currentUser?.displayName || currentUser?.email);
      
      setSuccessMessage(`Sucesso! ${res.count} registro(s) de exames foram gravados no Cloud Firestore.`);
      if (onImportComplete) {
        onImportComplete(res.count);
      }
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
      setError('Erro ao salvar no Firestore: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLearnedLab = async () => {
    if (!learnLabName.trim()) {
      setError('Informe o nome do laboratório para memorizar.');
      return;
    }
    try {
      setLearningLab(true);
      setError('');
      const sigs = learnLabSignature
        .split(/[;\n]/)
        .map(s => s.trim())
        .filter(Boolean);

      const saved = await saveLearnedLabTemplate({
        nome: learnLabName.trim(),
        assinaturas: sigs.length > 0 ? sigs : [learnLabName.trim().toUpperCase()],
        learnedBy: currentUser?.displayName || currentUser?.email || 'Médico'
      });

      const refreshed = await getLabTemplates(true);
      setLabsRegistry(refreshed);
      setSuccessMessage(`Laboratório "${saved.nome}" memorizado no Cloud Firestore!`);

      if (selectedFile) {
        await handleFileSelected(selectedFile);
      }
    } catch (err) {
      setError('Erro ao memorizar laboratório: ' + (err.message || err));
    } finally {
      setLearningLab(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedData(null);
    setRecords([]);
    setError('');
    setSuccessMessage('');
    setLearnLabName('');
    setLearnLabSignature('');
  };

  const confirmedCount = records.filter(r => r.confirmado && r.pacienteId).length;
  const matchHighCount = records.filter(r => r.statusMatch === 'EXACT_OR_HIGH').length;
  const matchSuggestionCount = records.filter(r => r.statusMatch === 'SUGGESTION').length;
  const matchNotFoundCount = records.filter(r => r.statusMatch === 'NOT_FOUND' || !r.pacienteId).length;

  return (
    <div 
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
        padding: '0.75rem',
        overflowY: 'auto'
      }}
      onClick={onClose}
    >
      <div 
        className="glass-panel animate-in" 
        style={{ 
          background: 'var(--surface-solid)', 
          width: '100%', 
          maxWidth: '1100px', 
          height: '92vh',
          maxHeight: '92vh', 
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden', 
          padding: '1.25rem 1.5rem',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          borderRadius: '20px',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex justify-between items-center pb-3 border-b mb-3" style={{ borderColor: 'var(--border)', flexShrink: 0 }}>
          <div className="flex items-center gap-2.5">
            <div style={{ background: 'rgba(37, 99, 235, 0.1)', padding: '8px', borderRadius: '12px' }}>
              <Sparkles size={22} color="var(--primary)" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Importador de Exames
              </h2>
              <p className="text-xs text-muted">
                Laudos em PDF, Excel, Word ou imagem com vínculo automático
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={() => setShowLabRegistryModal(true)} 
              className="btn btn-outline" 
              style={{ padding: '0.35rem 0.75rem', borderRadius: '10px', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '6px', background: '#ffffff' }}
              title="Ver laboratórios aprendidos e certificados"
            >
              <span>🧪</span>
              <span className="font-semibold text-slate-700 hidden sm:inline">Laboratórios</span>
              <span className="badge" style={{ background: '#dcfce7', color: '#15803d', fontSize: '0.68rem', padding: '1px 6px', fontWeight: 'bold' }}>
                {labsRegistry.length}
              </span>
            </button>

            <button 
              type="button" 
              onClick={onClose} 
              className="btn btn-outline" 
              style={{ padding: '0.4rem', borderRadius: '50%' }}
              title="Fechar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mensagens de Alerta & Sucesso */}
        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', padding: '0.65rem 0.9rem', borderRadius: '10px', marginBottom: '0.75rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <AlertCircle size={18} color="#dc2626" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.65rem 0.9rem', borderRadius: '10px', marginBottom: '0.75rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <CheckCircle2 size={18} color="#059669" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ================= ETAPA 1: UPLOAD DE ARQUIVO ================= */}
        {!parsedData && !loading && (
          <div className="flex flex-col gap-4 my-auto py-6">
            <div 
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed',
                borderColor: dragActive ? 'var(--primary)' : '#cbd5e1',
                borderRadius: '16px',
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragActive ? 'rgba(37, 99, 235, 0.05)' : '#f8fafc',
                transition: 'all 0.2s',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem'
              }}
            >
              <input 
                ref={fileInputRef}
                type="file" 
                accept=".xlsx,.xls,.csv,.docx,.doc,.pdf,image/*" 
                style={{ display: 'none' }}
                onChange={handleFileInputChange}
              />

              <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '50%', color: '#2563eb' }}>
                <UploadCloud size={36} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Arraste o arquivo ou <span className="text-blue-600 underline">clique para selecionar</span>
                </h3>
              </div>

              <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
                <span className="badge badge-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', padding: '2px 8px' }}>
                  <FileSpreadsheet size={12} color="#059669" /> Planilhas Excel
                </span>
                <span className="badge badge-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', padding: '2px 8px' }}>
                  <FileText size={12} color="#dc2626" /> Laudos em PDF
                </span>
                <span className="badge badge-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', padding: '2px 8px' }}>
                  <FileText size={12} color="#2563eb" /> Word (.docx)
                </span>
                <span className="badge badge-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', padding: '2px 8px' }}>
                  <ImageIcon size={12} color="#d97706" /> Fotos de Laudos
                </span>
              </div>
            </div>

            <div className="text-center">
              <span className="text-xs text-muted">
                Vínculo automático por nome e CPF com conferência antes de salvar.
              </span>
            </div>
          </div>
        )}

        {/* ================= ETAPA 2: PROCESSANDO ================= */}
        {loading && (
          <div className="flex flex-col items-center justify-center my-auto py-16 gap-4 animate-in">
            <Loader2 className="animate-spin" size={48} color="var(--primary)" />
            <div className="text-center">
              <h3 className="font-bold text-base text-slate-800">{progressText}</h3>
              <p className="text-xs text-muted mt-1">Lendo dados e calculando similaridade com seus pacientes...</p>
            </div>
            
            <div style={{ width: '280px', height: '6px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden', marginTop: '0.5rem' }}>
              <div style={{ width: `${progressPercent}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s' }}></div>
            </div>
          </div>
        )}

        {/* ================= ETAPA 3: RECONCILIAÇÃO & CONFERÊNCIA ================= */}
        {parsedData && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0%', minHeight: 0, overflow: 'hidden' }}>
            {/* Barra Resumo de Detecção */}
            <div className="flex justify-between items-center gap-3 flex-wrap p-2.5 mb-2.5 rounded-xl bg-slate-50 border" style={{ borderColor: 'var(--border)', flexShrink: 0 }}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1 text-xs">
                  <span className="font-bold text-slate-700">Arquivo:</span>
                  <span className="text-slate-900 font-medium">{selectedFile?.name}</span>
                  <span className="badge" style={{ background: '#e0e7ff', color: '#3730a3', fontSize: '0.7rem' }}>
                    {parsedData.tipoArquivo}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: '#ecfdf5', color: '#047857', fontWeight: 'bold' }}>
                    🟢 {matchHighCount} vinculados
                  </span>
                  {matchSuggestionCount > 0 && (
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: '#fef3c7', color: '#92400e', fontWeight: 'bold' }}>
                      🟡 {matchSuggestionCount} sugeridos
                    </span>
                  )}
                  {matchNotFoundCount > 0 && (
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: '#fee2e2', color: '#991b1b', fontWeight: 'bold' }}>
                      🔴 {matchNotFoundCount} sem vínculo
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <Calendar size={13} color="var(--primary)" />
                  <span>Data da Coleta:</span>
                </label>
                <input 
                  type="date" 
                  className="input-field" 
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', width: '135px' }}
                  value={globalDate}
                  onChange={(e) => handleApplyGlobalDate(e.target.value)}
                  title="Aplica esta data a todos os exames"
                />
              </div>
            </div>

            {/* Banner de Laboratório Homologado */}
            {parsedData?.laboratorioDetectado && (
              <div 
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.09) 0%, rgba(5, 150, 105, 0.04) 100%)',
                  border: '1px solid #10b981',
                  borderRadius: '12px',
                  padding: '0.65rem 1rem',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ background: '#10b981', color: 'white', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', fontWeight: 'bold' }}>
                    ✓
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: '700', fontSize: '0.86rem', color: '#065f46' }}>
                        Laboratório Homologado: {parsedData.laboratorioDetectado.nome}
                      </span>
                      <span style={{ background: '#d1fae5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 7px', borderRadius: '9999px', fontSize: '0.68rem', fontWeight: 'bold' }}>
                        100% Confiabilidade
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.73rem', color: '#047857' }}>
                      {parsedData.laboratorioDetectado.cidade || 'Contagem / MG'} · Layout e padrão de exames aprendidos e persistidos no Cloud Firestore.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Aviso + Aprendizado no Cloud Firestore quando o laboratório ainda não é conhecido */}
            {!parsedData?.laboratorioDetectado && selectedFile?.name?.toLowerCase().endsWith('.pdf') && (
              <div
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fcd34d',
                  borderRadius: '12px',
                  padding: '0.7rem 1rem',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  flexShrink: 0
                }}
              >
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ fontWeight: '700', fontSize: '0.82rem', color: '#92400e' }}>
                    {records.length === 0
                      ? 'Nenhum exame extraído automaticamente deste PDF'
                      : 'Laboratório ainda não catalogado na nuvem'}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: '#b45309' }}>
                    {parsedData?.diagnostico?.caracteresExtraidos < 30
                      ? 'Este PDF parece ser uma imagem escaneada com pouco texto selecionável.'
                      : 'Informe o nome do laboratório e uma palavra do cabeçalho para memorizá-lo no Firestore.'}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Nome do laboratório"
                    value={learnLabName}
                    onChange={(e) => setLearnLabName(e.target.value)}
                    style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem', width: '155px', background: '#ffffff' }}
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Texto identificador (opcional)"
                    value={learnLabSignature}
                    onChange={(e) => setLearnLabSignature(e.target.value)}
                    style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem', width: '185px', background: '#ffffff' }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSaveLearnedLab}
                    disabled={learningLab || !learnLabName.trim()}
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    {learningLab ? <Loader2 className="animate-spin" size={13} /> : <Save size={13} />}
                    <span>Memorizar</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tabela de Reconciliação com Scroll Independente e Cabeçalho Fixo */}
            <div 
              className="custom-scrollbar"
              style={{ 
                flex: '1 1 0%', 
                minHeight: 0, 
                overflowY: 'auto', 
                overflowX: 'auto', 
                border: '1px solid var(--border)', 
                borderRadius: '12px', 
                marginBottom: '0.75rem',
                background: '#ffffff',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '1.5px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.04)' }}>
                  <tr>
                    <th style={{ padding: '0.65rem 0.75rem', width: '40px', textAlign: 'center' }}>
                      <button 
                        type="button" 
                        onClick={toggleSelectAll} 
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Selecionar todos"
                      >
                        {records.every(r => r.confirmado) ? (
                          <CheckSquare size={16} color="var(--primary)" />
                        ) : (
                          <Square size={16} color="#94a3b8" />
                        )}
                      </button>
                    </th>
                    <th style={{ padding: '0.65rem 0.75rem', color: '#475569' }}>Nome no Arquivo</th>
                    <th style={{ padding: '0.65rem 0.75rem', color: '#475569', minWidth: '220px' }}>Paciente Vinculado (Nex-Ai.NEFRO)</th>
                    <th style={{ padding: '0.65rem 0.75rem', color: '#475569', width: '130px' }}>Data</th>
                    <th style={{ padding: '0.65rem 0.75rem', color: '#475569' }}>Exames Identificados</th>
                    <th style={{ padding: '0.65rem 0.75rem', width: '40px', textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => {
                    const examKeys = Object.keys(rec.exames || {});
                    const isMatched = !!rec.pacienteId;

                    return (
                      <tr 
                        key={rec.id} 
                        style={{ 
                          borderBottom: '1px solid var(--border)',
                          background: rec.confirmado ? '#ffffff' : '#f8fafc',
                          opacity: rec.confirmado ? 1 : 0.65
                        }}
                      >
                        <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                          <button 
                            type="button" 
                            onClick={() => toggleConfirmRecord(rec.id)}
                            disabled={!rec.pacienteId}
                            style={{ background: 'transparent', border: 'none', cursor: isMatched ? 'pointer' : 'not-allowed' }}
                          >
                            {rec.confirmado ? (
                              <CheckSquare size={16} color="var(--primary)" />
                            ) : (
                              <Square size={16} color="#cbd5e1" />
                            )}
                          </button>
                        </td>

                        <td style={{ padding: '0.65rem 0.75rem', fontWeight: '600', color: '#1e293b' }}>
                          <div className="flex flex-col">
                            <span>{rec.nomeArquivo}</span>
                            {rec.cpf && (
                              <span className="text-2xs text-muted font-normal">
                                CPF: {rec.cpf}
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.65rem 0.75rem' }}>
                          <select 
                            className="input-field" 
                            style={{ 
                              padding: '0.35rem 0.5rem', 
                              fontSize: '0.78rem',
                              borderColor: rec.statusMatch === 'EXACT_OR_HIGH' ? '#a7f3d0' : rec.statusMatch === 'SUGGESTION' ? '#fde68a' : '#fca5a5',
                              background: rec.statusMatch === 'EXACT_OR_HIGH' ? '#f0fdf4' : rec.statusMatch === 'SUGGESTION' ? '#fffbeb' : '#fef2f2'
                            }}
                            value={rec.pacienteId}
                            onChange={(e) => handleChangePatient(rec.id, e.target.value)}
                          >
                            <option value="">-- Não associado (ignorar) --</option>
                            {patients.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.nome} ({p.clinica || 'Sem clínica'})
                              </option>
                            ))}
                          </select>
                          {rec.confianca > 0 && rec.confianca < 100 && (
                            <span className="text-2xs text-amber-700 block mt-0.5 font-medium">
                              Similaridade fonética: {rec.confianca}%
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '0.65rem 0.75rem' }}>
                          <input 
                            type="date" 
                            className="input-field" 
                            style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem' }}
                            value={rec.dataExame}
                            onChange={(e) => handleChangeRecordDate(rec.id, e.target.value)}
                          />
                        </td>

                        <td style={{ padding: '0.65rem 0.75rem' }}>
                          <div className="flex items-center gap-1.5 flex-wrap" style={{ maxWidth: '420px' }}>
                            {examKeys.length === 0 ? (
                              <span className="text-xs text-muted">Nenhum exame numérico extraído</span>
                            ) : (
                              examKeys.map(key => {
                                const labels = {
                                  hb: 'Hb', ht: 'Ht', hemacias: 'Hemác.', ca: 'Cálcio', fosforo: 'Fósforo',
                                  glicemia: 'Glicemia', tgp: 'TGP', tgo: 'TGO',
                                  ureiaPre: 'Ureia Pré', ureiaPos: 'Ureia Pós',
                                  k: 'K⁺', na: 'Na⁺', hba1c: 'HbA1c',
                                  pth: 'PTH', ferritina: 'Ferritina', ist: 'IST',
                                  vitD: 'Vit D', fa: 'FA', ktv: 'Kt/V',
                                  creatinina: 'Creat.', albumina: 'Alb.', proteinasTotais: 'Prot. Tot.', pcr: 'PCR',
                                  ferro: 'Ferro', transferrina: 'Transf.', aluminio: 'Alumínio (Al)',
                                  colesterol: 'Colest.', hdl: 'HDL', ldl: 'LDL', triglicerides: 'Triglic.',
                                  tsh: 'TSH', t4: 'T4 Livre', acidoUrico: 'Ác. Úrico',
                                  leucocitos: 'Leucóc.', plaquetas: 'Plaquetas',
                                  grupoSanguineo: 'Grupo', fatorRh: 'Rh',
                                  hiv: 'HIV', hbsag: 'HBsAg', antiHcv: 'Anti-HCV', antiHbc: 'Anti-HBc', antiHbs: 'Anti-HBs'
                                };
                                const label = labels[key] || key.toUpperCase();

                                // Cores dinâmicas por categoria de exame
                                let bg = '#f1f5f9';
                                let border = '#e2e8f0';
                                let textCol = '#334155';

                                if (key === 'tgp' || key === 'tgo') {
                                  bg = '#f0fdfa'; border = '#99f6e4'; textCol = '#0f766e';
                                } else if (key === 'ist' || key === 'ktv') {
                                  bg = '#eef2ff'; border = '#c7d2fe'; textCol = '#4338ca';
                                } else if (key === 'grupoSanguineo' || key === 'fatorRh') {
                                  bg = '#fdf2f8'; border = '#fbcfe8'; textCol = '#9d174d';
                                } else if (key === 'hiv' || key === 'hbsag' || key === 'antiHcv' || key === 'antiHbc' || key === 'antiHbs') {
                                  bg = '#ecfdf5'; border = '#a7f3d0'; textCol = '#065f46';
                                } else if (key === 'ferro' || key === 'transferrina' || key === 'aluminio') {
                                  bg = '#fef3c7'; border = '#fde68a'; textCol = '#92400e';
                                }

                                return (
                                  <span 
                                    key={key} 
                                    style={{ 
                                      padding: '2px 7px', 
                                      borderRadius: '6px', 
                                      background: bg, 
                                      border: `1px solid ${border}`, 
                                      fontSize: '0.72rem',
                                      fontWeight: '500',
                                      color: textCol,
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    <strong>{label}:</strong> {String(rec.exames[key])}
                                  </span>
                                );
                              })
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveRecord(rec.id)}
                            className="btn btn-outline" 
                            style={{ padding: '0.25rem', borderRadius: '6px', border: 'none' }}
                            title="Remover este paciente da importação"
                          >
                            <Trash2 size={14} color="#94a3b8" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Rodapé de Ações - Sempre Visível e Ancorado */}
            <div 
              className="flex justify-between items-center gap-3 pt-3 border-t flex-wrap" 
              style={{ 
                borderColor: 'var(--border)', 
                flexShrink: 0,
                marginTop: 'auto',
                background: 'var(--surface-solid)',
                zIndex: 20
              }}
            >
              <button 
                type="button" 
                className="btn btn-outline" 
                onClick={handleReset}
                disabled={saving}
                style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '10px' }}
              >
                <RefreshCw size={14} />
                <span>Escolher Outro Arquivo</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button 
                  type="button" 
                  className="btn btn-outline" 
                  onClick={onClose} 
                  disabled={saving}
                  style={{ fontSize: '0.82rem', borderRadius: '10px' }}
                >
                  Cancelar
                </button>

                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={handleCommit}
                  disabled={saving || confirmedCount === 0}
                  style={{ 
                    fontSize: '0.88rem', 
                    fontWeight: '700',
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    padding: '0.6rem 1.4rem',
                    borderRadius: '12px',
                    boxShadow: confirmedCount > 0 ? '0 4px 12px rgba(37, 99, 235, 0.3)' : 'none',
                    cursor: saving || confirmedCount === 0 ? 'not-allowed' : 'pointer'
                  }}
                  title={confirmedCount === 0 ? 'Selecione pelo menos um paciente com vínculo para gravar' : 'Gravar todos os exames confirmados no Cloud Firestore'}
                >
                  {saving ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={18} />}
                  <span>{saving ? 'Gravando no Firestore...' : `Confirmar e Gravar (${confirmedCount})`}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL CENTRAL DE LABORATÓRIOS HOMOLOGADOS ================= */}
      {showLabRegistryModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '1rem'
          }}
          onClick={() => setShowLabRegistryModal(false)}
        >
          <div 
            className="glass-panel animate-in"
            style={{
              background: '#ffffff',
              width: '100%',
              maxWidth: '820px',
              height: '85vh',
              maxHeight: '740px',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              border: '1px solid #e2e8f0'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div 
              style={{ 
                padding: '1rem 1.25rem', 
                borderBottom: '1px solid #e2e8f0', 
                background: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: '#ecfdf5', color: '#059669', padding: '8px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={19} color="#059669" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '700', color: '#0f172a' }}>
                    Laboratórios Homologados
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.73rem', color: '#64748b' }}>
                    Formatos certificados e reconhecidos automaticamente na nuvem.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLabRegistryModal(false)}
                className="btn btn-outline"
                style={{ padding: '0.35rem', borderRadius: '50%' }}
                title="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            {/* Barra de Busca e Métricas */}
            <div 
              style={{ 
                padding: '0.65rem 1.25rem', 
                borderBottom: '1px solid #f1f5f9', 
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexShrink: 0
              }}
            >
              <div style={{ position: 'relative', flex: 1, maxWidth: '380px' }}>
                <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={labSearchTerm}
                  onChange={(e) => setLabSearchTerm(e.target.value)}
                  placeholder="Buscar por laboratório, cidade ou exame..."
                  style={{
                    width: '100%',
                    padding: '0.4rem 0.6rem 0.4rem 2rem',
                    fontSize: '0.78rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    outline: 'none'
                  }}
                />
              </div>

              <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: '500' }}>
                {filteredLabs.length} de {labsRegistry.length} laboratórios
              </span>
            </div>

            {/* Lista com Rolagem Fluida Garantida */}
            <div 
              style={{ 
                flex: '1 1 0%', 
                minHeight: 0, 
                overflowY: 'auto', 
                padding: '1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem'
              }}
            >
              {filteredLabs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8', fontSize: '0.82rem' }}>
                  Nenhum laboratório homologado encontrado para "{labSearchTerm}".
                </div>
              ) : (
                filteredLabs.map((lab) => (
                  <div 
                    key={lab.id} 
                    style={{ 
                      border: '1px solid #e2e8f0', 
                      borderRadius: '12px', 
                      padding: '0.75rem 0.95rem', 
                      background: '#ffffff',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                      transition: 'border-color 0.15s ease'
                    }}
                  >
                    {/* Linha Principal do Laboratório */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.86rem', color: '#0f172a' }}>
                          {lab.nome}
                        </strong>
                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          · {lab.cidade}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span 
                          style={{ 
                            background: '#ecfdf5', 
                            color: '#047857', 
                            border: '1px solid #a7f3d0', 
                            padding: '1px 7px', 
                            borderRadius: '9999px', 
                            fontSize: '0.66rem', 
                            fontWeight: '700' 
                          }}
                        >
                          ✓ {lab.confianca}
                        </span>
                        <span 
                          style={{ 
                            background: '#f1f5f9', 
                            color: '#475569', 
                            padding: '1px 7px', 
                            borderRadius: '9999px', 
                            fontSize: '0.66rem', 
                            fontWeight: '600' 
                          }}
                        >
                          {lab.examesHomologados.length} exames
                        </span>
                      </div>
                    </div>

                    {/* Siglas dos Exames Suportados */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {lab.examesHomologados.map((sigla, i) => (
                        <span 
                          key={i} 
                          style={{ 
                            background: '#f8fafc', 
                            border: '1px solid #e2e8f0', 
                            color: '#334155', 
                            fontSize: '0.67rem', 
                            padding: '1px 6px', 
                            borderRadius: '4px', 
                            fontWeight: '600',
                            letterSpacing: '0.01em'
                          }}
                        >
                          {sigla}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer com Regra de Poucas Palavras */}
            <div 
              style={{ 
                padding: '0.75rem 1.25rem', 
                borderTop: '1px solid #e2e8f0', 
                background: '#f8fafc', 
                display: 'flex', 
                justifyContent: 'flex-end',
                flexShrink: 0
              }}
            >
              <button
                type="button"
                onClick={() => setShowLabRegistryModal(false)}
                className="btn btn-primary"
                style={{ fontSize: '0.78rem', padding: '0.4rem 1.25rem', borderRadius: '8px' }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
