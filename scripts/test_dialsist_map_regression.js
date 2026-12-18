import assert from 'assert';
import fs from 'fs';
import { parsePdfFile } from '../src/services/examImportService.js';

function makeFileObj(filePath, fileName) {
  const buf = fs.readFileSync(filePath);
  return {
    name: fileName,
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

function getByName(registros, target) {
  const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  return registros.find(r => norm(r.nomeArquivo) === norm(target));
}

function checkFields(record, label, expected) {
  assert(record, `Paciente não encontrado no resultado: ${label}`);
  for (const [k, v] of Object.entries(expected)) {
    if (k === 'dataExame') {
      assert.strictEqual(record.dataExame, v, `${label}.dataExame esperado ${v}, recebido ${record.dataExame}`);
    } else {
      assert.strictEqual(record.exames[k], v, `${label}.exames.${k} esperado ${JSON.stringify(v)}, recebido ${JSON.stringify(record.exames[k])}`);
    }
  }
}

async function run() {
  const camilaPath = 'C:/Users/Usuario/.gemini/antigravity/brain/d03c4705-1ede-4225-b6be-549f2ac6c3f4/.user_uploaded/media_1797619860818_d557409a.pdf';
  console.log('1) Testando PDF da Dra. Camila:', camilaPath);
  const camilaParsed = await parsePdfFile(makeFileObj(camilaPath, 'mapa-dra-camila.pdf'), []);

  assert.strictEqual(camilaParsed.tipoArquivo, 'PDF - Mapa Exames (Dialsist Web)');
  assert.strictEqual(camilaParsed.totalIdentificados, 32, `Esperado 32 pacientes, recebido ${camilaParsed.totalIdentificados}`);

  const regs = camilaParsed.registros;

  // Todos os 32 pacientes devem ter Cálcio numérico
  const withCa = regs.filter(r => typeof r.exames.ca === 'number' && !isNaN(r.exames.ca));
  assert.strictEqual(withCa.length, 32, `Esperado 32 pacientes com ca numérico, recebido ${withCa.length}`);

  // Contagens exatas por campo afetado
  const countNum = (k) => regs.filter(r => typeof r.exames[k] === 'number' && !isNaN(r.exames[k])).length;
  const countStr = (k, val) => regs.filter(r => val === undefined ? !!r.exames[k] : r.exames[k] === val).length;

  assert.strictEqual(countNum('creatinina'), 11, `Creatinina esperado 11, recebido ${countNum('creatinina')}`);
  assert.strictEqual(countNum('glicemia'), 12, `Glicemia esperado 12, recebido ${countNum('glicemia')}`);
  assert.strictEqual(countNum('hba1c'), 12, `HbA1c esperado 12, recebido ${countNum('hba1c')}`);
  assert.strictEqual(countStr('hbsag'), 22, `HBsAg esperado 22, recebido ${countStr('hbsag')}`);
  assert.strictEqual(countStr('hbsag', 'Indeterminado'), 3, `HBsAg Indeterminado esperado 3, recebido ${countStr('hbsag', 'Indeterminado')}`);
  assert.strictEqual(countStr('hbsag', 'Não Reagente'), 19, `HBsAg Não Reagente esperado 19, recebido ${countStr('hbsag', 'Não Reagente')}`);
  assert.strictEqual(countStr('antiHbs'), 22, `Anti-HBs esperado 22, recebido ${countStr('antiHbs')}`);
  assert.strictEqual(countStr('antiHbs', 'Reagente'), 17, `Anti-HBs Reagente esperado 17, recebido ${countStr('antiHbs', 'Reagente')}`);
  assert.strictEqual(countStr('antiHbs', 'Não Reagente'), 5, `Anti-HBs Não Reagente esperado 5, recebido ${countStr('antiHbs', 'Não Reagente')}`);
  assert.strictEqual(countStr('antiHbs', 'Indeterminado'), 0, `Anti-HBs Indeterminado esperado 0, recebido ${countStr('antiHbs', 'Indeterminado')}`);

  // Conferência pontual dos pacientes críticos
  checkFields(getByName(regs, 'ADRIANA PINHEIRO DE FREITAS'), 'ADRIANA', {
    ca: 7.4, fosforo: 6.9, hb: 8.8, ht: 27.2, ureiaPre: 229, ureiaPos: 61, ktv: 1.57, k: 5.2, na: 139, tgp: 12,
    hbsag: 'Não Reagente', antiHbs: 'Reagente', antiHcv: 'Não Reagente', hiv: 'Não Reagente'
  });
  checkFields(getByName(regs, 'ALAN ALVES TEIXEIRA'), 'ALAN', {
    ca: 8.4, glicemia: 453, hba1c: 10.8, hbsag: 'Não Reagente', antiHbs: 'Reagente', antiHcv: 'Não Reagente'
  });
  checkFields(getByName(regs, 'ALVARO RODRIGUES CRUZ'), 'ALVARO', {
    ca: 10.3, hbsag: 'Não Reagente', antiHbs: 'Reagente', antiHcv: 'Não Reagente', hiv: 'Não Reagente'
  });
  checkFields(getByName(regs, 'ARI GONCALVES DE MATOS'), 'ARI', {
    ca: 9.3, hbsag: 'Indeterminado', antiHbs: 'Reagente', antiHcv: 'Não Reagente', hiv: 'Não Reagente'
  });
  checkFields(getByName(regs, 'CICERA EIDE PEREIRA'), 'CICERA', {
    ca: 9.2, hbsag: 'Indeterminado', antiHbs: 'Reagente'
  });
  checkFields(getByName(regs, 'NILSON JESUS MACHADO'), 'NILSON', {
    ca: 9.3, hbsag: 'Indeterminado', antiHbs: 'Reagente'
  });
  checkFields(getByName(regs, 'CARLOS ROBERTO VIEIRA DOS SANTOS'), 'CARLOS ROBERTO', {
    ca: 8.2, creatinina: 7.01, glicemia: 183, hba1c: 7.3
  });
  checkFields(getByName(regs, 'JOSE DOS REIS ROSA'), 'JOSE DOS REIS', {
    ca: 8.1, creatinina: 6.89, glicemia: 100, hba1c: 5.3, hbsag: 'Não Reagente', antiHbs: 'Não Reagente', antiHcv: 'Não Reagente'
  });
  checkFields(getByName(regs, 'LAUDICEIA VIEGA REIS'), 'LAUDICEIA', {
    ca: 8.7, creatinina: 8.52, k: 7, na: 149, dataExame: '2026-12-16'
  });
  checkFields(getByName(regs, 'WANDERSON COSTA AREDES'), 'WANDERSON', {
    ca: 8.2, fosforo: 6, hbsag: 'Não Reagente', antiHbs: 'Reagente', antiHcv: 'Não Reagente', hiv: 'Não Reagente'
  });

  // Garante que nenhum campo numérico virou NaN
  for (const r of regs) {
    for (const [k, v] of Object.entries(r.exames)) {
      if (typeof v === 'number') {
        assert(!isNaN(v), `NaN encontrado em ${r.nomeArquivo}.${k}`);
      }
    }
  }
  console.log('   OK! 32/32 pacientes com Cálcio, 11 Cr, 12 Glic, 12 HbA1c, 22 HBsAg (3 IN, 19 NR), 22 Anti-HBs (17 R, 5 NR, 0 IN).');

  // 2) PDFs Dialsist anteriores (Dra. Maria Tereza)
  const olderFiles = [
    ['maria_doc6', 'C:/Users/Usuario/.gemini/antigravity/brain/d03c4705-1ede-4225-b6be-549f2ac6c3f4/.user_uploaded/media_1794666974309_974ec659.pdf'],
    ['maria_doc3', 'C:/Users/Usuario/.gemini/antigravity/brain/d03c4705-1ede-4225-b6be-549f2ac6c3f4/.user_uploaded/media_1794663747152_37e7f0f6.pdf']
  ];

  for (const [label, fp] of olderFiles) {
    if (!fs.existsSync(fp)) {
      console.log(`2) Pulando ${label} (arquivo ausente)`);
      continue;
    }
    console.log(`2) Testando Dialsist anterior: ${label}`);
    const parsed = await parsePdfFile(makeFileObj(fp, `${label}.pdf`), []);
    assert(parsed.totalIdentificados > 0, `${label}: nenhum paciente identificado`);

    for (const r of parsed.registros) {
      for (const [k, v] of Object.entries(r.exames)) {
        if (typeof v === 'number') {
          assert(!isNaN(v), `${label} NaN em ${r.nomeArquivo}.${k}`);
        }
      }
      if (typeof r.exames.leucocitos === 'number') {
        assert(r.exames.leucocitos > 0 && !isNaN(r.exames.leucocitos), `${label} leucocitos inválido em ${r.nomeArquivo}: ${r.exames.leucocitos}`);
      }
    }

    const stats = ['ca', 'ferritina', 'ist', 'fa', 'albumina', 'leucocitos', 'creatinina', 'hbsag', 'antiHbs']
      .map(k => `${k}=${parsed.registros.filter(r => r.exames[k] !== undefined && r.exames[k] !== null).length}`)
      .join(', ');
    console.log(`   OK! ${parsed.totalIdentificados} pacientes (${stats})`);

    if (label === 'maria_doc6') {
      const has7540 = parsed.registros.some(r => r.exames.leucocitos === 7540);
      assert(has7540, 'Esperava encontrar leucocitos === 7540 (milhar brasileiro 7.540,0) em maria_doc6');
      console.log('   OK! Milhar brasileiro 7.540,0 -> 7540 confirmado em maria_doc6.');
    }
  }

  console.log('\nPASS: Todos os testes de regressão Dialsist passaram 100%!');
}

run().catch(err => {
  console.error('\nFAIL:', err);
  process.exit(1);
});
