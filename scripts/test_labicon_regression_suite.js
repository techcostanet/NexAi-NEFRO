import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  parseLabiconReport,
  parsePdfFile,
  matchPatientInList
} from '../src/services/examImportService.js';
import { detectLaboratoryProfile } from '../src/data/labProfiles.js';

let passed = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}\n  -> ${err.message}`);
    process.exitCode = 1;
  }
}

async function checkAsync(name, fn) {
  try {
    await fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}\n  -> ${err.message}`);
    process.exitCode = 1;
  }
}

async function runSuite() {
  console.log('===============================================================');
  console.log('🧪 SUÍTE DE REGRESSÃO - DETECÇÃO & PARSER LABICON');
  console.log('===============================================================');

  // 1. Testar todos os 11 PDFs reais em docs/exames (quando presentes localmente)
  const docsDir = 'C:/Nexa/NexAi-NEFRO/docs/exames';
  const files = fs.existsSync(docsDir)
    ? fs.readdirSync(docsDir).filter(f => f.toLowerCase().endsWith('.pdf'))
    : [];

  for (const fileName of files) {
    const filePath = path.join(docsDir, fileName);
    const data = new Uint8Array(fs.readFileSync(filePath));
    const fakeFile = {
      name: fileName,
      arrayBuffer: async () => data.buffer.slice(0)
    };

    await checkAsync(`PDF real ${fileName} detectado como Labicon e extraído sem regressão`, async () => {
      const res = await parsePdfFile(fakeFile, []);
      assert.equal(res.laboratorioDetectado?.id, 'labicon', 'Deveria detectar labicon');
      assert.equal(res.registros.length, 1, 'Deveria extrair 1 paciente');
      const reg = res.registros[0];
      assert.ok(Object.keys(reg.exames).length >= 10, `Esperado >= 10 exames, obteve ${Object.keys(reg.exames).length}`);

      // Verificação clínica crítica: nos PDFs com HBsAg de julho, todos os 3 são Não reagente
      if (['1F8F8786F592F1EEF0B1D74A65DAD2D4.pdf', '675C04F6C8049CEDA586F9AADDE3545E.pdf', '6EB6BAF92554E53698DB3D5E24F81023.pdf', 'BB8A0EF8C86988D38AD50ED25EF9A3AA.pdf'].includes(fileName)) {
        assert.equal(reg.exames.hbsag, 'Não Reagente', `HBsAg deveria ser Não Reagente em ${fileName}, mas veio ${reg.exames.hbsag}`);
        assert.equal(reg.exames.antiHcv, 'Não Reagente', `Anti-HCV deveria ser Não Reagente em ${fileName}`);
        assert.equal(reg.exames.antiHbs, 'Reagente', `Anti-HBs deveria ser Reagente em ${fileName}`);
      }
    });
  }

  // 2. Testar detecção estrutural sem logo, sem convênio Dialize, com bioquímico inédito + nota DB CNES 4057619
  check('Detecção estrutural Labicon sem logo/120-DIALIZE e com novo bioquímico + nota DB CNES 4057619', () => {
    const simulatedText = `
      Nome Social.: JORGE SALVIANO   CPF.........: 953.158.886-49
      Nome........: JORGE SALVIANO FILHO   Data Nasc...: 01/08/1969
      Solicitante.: Dr. Teste   Requisição..: 1999999
      Convênio....: SUS   Entrada.....: 01/12/2026
      A aceitação deste resultado está condicionada à verificação de sua autenticidade com o laudo original ou através da internet no endereço:
      POTÁSSIO
      Material: Soro Coletado em: 02/12/2026 08:00 Método: Eletrodo seletivo
      Resultado...........: 4,9 mEq/L   3,5 a 5,1 mEq/L
      Exame realizado em parceria com laboratório de apoio DB - CNES: 4057619
      Liberado eletronicamente em:03/12/2026 10:00 por NOVO BIOQUIMICO CRBM-MG 99999
      Este exame possui assinatura eletrônica avançada: abc123456
    `;
    const lab = detectLaboratoryProfile(simulatedText);
    assert.equal(lab?.id, 'labicon', `Esperado labicon mesmo com CNES 4057619, obteve ${lab?.id}`);
  });

  // 3. Testar nomes contendo RG, AST, ALT e sobrenome BASTOS
  check('Extração de nomes com RG/AST sem truncamento (JORGE, SERGIO, BORGES, EXPEDITO BASTOS)', () => {
    const names = [
      'JORGE SALVIANO FILHO',
      'SERGIO ADEMIR DOS PASSOS',
      'IZENILCE BATISTA BORGES',
      'EXPEDITO BASTOS'
    ];
    names.forEach(expectedName => {
      const pages = [{
        pageNum: 1,
        lines: [
          `Nome Social.: ${expectedName.split(' ')[0]}   CPF.........: 111.222.333-44`,
          `Nome........: ${expectedName}   Data Nasc...: 10/05/1970`,
          'Solicitante.: Dr. Teste   Requisição..: 1888888',
          'Convênio....: SUS   Entrada.....: 02/12/2026',
          'Material: Soro Coletado em: 02/12/2026 08:00 Método: UV',
          'CALCIO',
          'Valores de Referência',
          'Resultado...........: 9,4 mg/dL',
          'Liberado eletronicamente em:03/12/2026 10:00 por STEFANY NEVES CRBM-30321',
          'Este exame possui assinatura eletrônica avançada: xyz'
        ]
      }];
      const mockPatients = [{ id: 'p-test', nome: expectedName, cpf: '' }];
      const res = parseLabiconReport(pages, mockPatients);
      assert.equal(res.registros[0].nomeArquivo, expectedName, `Nome truncado para ${expectedName}`);
      assert.equal(res.registros[0].statusMatch, 'EXACT_OR_HIGH', `Deveria vincular ${expectedName} mesmo sem CPF`);
      assert.equal(res.registros[0].exames.ca, 9.4, 'Deveria extrair cálcio');
      assert.equal(res.registros[0].exames.tgo, undefined, 'Sobrenome BASTOS não deve disparar TGO');
    });

    const matchJorge = matchPatientInList('Nome........: JORGE SALVIANO FILHO Data Nasc...: 01/08/1969', [{ id: 'j1', nome: 'JORGE SALVIANO FILHO' }]);
    assert.equal(matchJorge.status, 'EXACT_OR_HIGH');
  });

  // 4. Testar Glicemia com Material Fluoreto de Sódio + Hemograma BASTONETES + HBsAg com INTERPRETAÇÃO + Colesterol via fallback
  check('Imunidade contra Fluoreto de Sódio na Glicemia, BASTONETES no Hemograma, INTERPRETAÇÃO no HBsAg e fallback de Colesterol', () => {
    const pages = [{
      pageNum: 1,
      lines: [
        'Nome........: MARIA TESTE DA SILVA   Data Nasc...: 01/01/1960',
        'Solicitante.: Dra. Maria Tereza   Requisição..: 1900001',
        'Material: Sangue total EDTA Coletado em: 04/12/2026 07:30 Método: Citometria',
        'HEMOGRAMA COMPLETO',
        'HEMOGLOBINA.........: 11,2 g/dL',
        'HEMATÓCRITO.........: 34,1 %',
        'BASTONETES..........: 1,0 %',
        'PLAQUETAS...........: 210.000 /mm³',
        'Liberado eletronicamente em:04/12/2026 11:00 por STEFANY NEVES CRBM-30321',
        'Este exame possui assinatura eletrônica avançada: h1',
        'GLICEMIA EM JEJUM',
        'Material: Plasma com Fluoreto de Sódio Coletado em: 04/12/2026 07:30 Método: Enzimático',
        'Valores de Referência',
        'Resultado...........: 108 mg/dL',
        'Liberado eletronicamente em:04/12/2026 11:05 por STEFANY NEVES CRBM-30321',
        'Este exame possui assinatura eletrônica avançada: h2',
        'HBSAG (HEPATITE B)',
        'Material: Soro Coletado em: 04/12/2026 07:30 Método: Quimioluminescência',
        'Leitura.............: 0,18   Não Reagente.: Inferior a 0,90',
        'Reagente.....: Superior ou igual a 1,00',
        'Resultado...........: Não reagente',
        'INTERPRETAÇÃO:',
        'AMOSTRA REAGENTE PARA O ANTÍGENO DE SUPERFÍCIE DO VÍRUS DA HEPATITE B (HBsAg):',
        'Somente será considerado resultado definitivamente reagente quando...',
        'Liberado eletronicamente em:04/12/2026 11:10 por STEFANY NEVES CRBM-30321',
        'Este exame possui assinatura eletrônica avançada: h3',
        'COLESTEROL TOTAL',
        'Material: Soro Coletado em: 04/12/2026 07:30 Método: Colorimétrico',
        'Resultado...........: 178 mg/dL',
        'Liberado eletronicamente em:04/12/2026 11:15 por STEFANY NEVES CRBM-30321',
        'Este exame possui assinatura eletrônica avançada: h4'
      ]
    }];

    const res = parseLabiconReport(pages, []);
    const ex = res.registros[0].exames;
    assert.equal(ex.hb, 11.2);
    assert.equal(ex.ht, 34.1);
    assert.equal(ex.tgo, undefined, 'BASTONETES não deve virar TGO');
    assert.equal(ex.glicemia, 108, 'Glicemia com Fluoreto de Sódio deve ser 108');
    assert.equal(ex.na, undefined, 'Fluoreto de Sódio não deve sequestrar para Sódio');
    assert.equal(ex.hbsag, 'Não Reagente', 'INTERPRETAÇÃO não deve sobrescrever HBsAg');
    assert.equal(ex.colesterol, 178, 'Colesterol Total deve ser extraído via dicionário');
  });

  console.log(`\n🎉 Total de verificações aprovadas: ${passed}`);
}

runSuite().then(() => process.exit(process.exitCode || 0)).catch(err => {
  console.error(err);
  process.exit(1);
});
