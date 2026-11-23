// Gerador simples de .xlsx (sem bibliotecas): uma planilha, cabeçalho em
// negrito, colunas com largura, filtro, cabeçalho congelado e impressão em
// A4 deitado. Tudo que é texto fica como texto (o Excel não transforma
// "7 - 31" em data).

const enc = new TextEncoder();

const TABELA_CRC = (() => {
  const tabela = new Uint32Array(256);

  for (let n = 0; n < 256; n++) {
    let c = n;

    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }

    tabela[n] = c >>> 0;
  }

  return tabela;
})();

function crc32(bytes) {
  let c = 0xffffffff;

  for (let i = 0; i < bytes.length; i++) {
    c = TABELA_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }

  return (c ^ 0xffffffff) >>> 0;
}

// ZIP sem compressão (método 0), suficiente para o Excel abrir.
function criarZip(arquivos) {
  const agora = new Date();
  const hora =
    (agora.getHours() << 11) |
    (agora.getMinutes() << 5) |
    Math.floor(agora.getSeconds() / 2);
  const data =
    ((agora.getFullYear() - 1980) << 9) |
    ((agora.getMonth() + 1) << 5) |
    agora.getDate();

  const partes = [];
  const central = [];
  let deslocamento = 0;

  for (const { nome, conteudo } of arquivos) {
    const nomeBytes = enc.encode(nome);
    const dados = enc.encode(conteudo);
    const crc = crc32(dados);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, hora, true);
    local.setUint16(12, data, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dados.length, true);
    local.setUint32(22, dados.length, true);
    local.setUint16(26, nomeBytes.length, true);
    local.setUint16(28, 0, true);

    partes.push(new Uint8Array(local.buffer), nomeBytes, dados);

    const entrada = new DataView(new ArrayBuffer(46));
    entrada.setUint32(0, 0x02014b50, true);
    entrada.setUint16(4, 20, true);
    entrada.setUint16(6, 20, true);
    entrada.setUint16(8, 0x0800, true);
    entrada.setUint16(10, 0, true);
    entrada.setUint16(12, hora, true);
    entrada.setUint16(14, data, true);
    entrada.setUint32(16, crc, true);
    entrada.setUint32(20, dados.length, true);
    entrada.setUint32(24, dados.length, true);
    entrada.setUint16(28, nomeBytes.length, true);
    entrada.setUint32(42, deslocamento, true);

    central.push(new Uint8Array(entrada.buffer), nomeBytes);

    deslocamento += 30 + nomeBytes.length + dados.length;
  }

  const tamanhoCentral = central.reduce((t, p) => t + p.length, 0);

  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamanhoCentral, true);
  fim.setUint32(16, deslocamento, true);

  const todos = [...partes, ...central, new Uint8Array(fim.buffer)];
  const total = todos.reduce((t, p) => t + p.length, 0);
  const saida = new Uint8Array(total);

  let posicao = 0;

  for (const parte of todos) {
    saida.set(parte, posicao);
    posicao += parte.length;
  }

  return saida;
}

function xml(texto) {
  return String(texto)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function letraColuna(indice) {
  let n = indice + 1;
  let letra = "";

  while (n > 0) {
    const resto = (n - 1) % 26;

    letra = String.fromCharCode(65 + resto) + letra;
    n = Math.floor((n - 1) / 26);
  }

  return letra;
}

const ESTILO_CABECALHO = 1;
const ESTILO_TEXTO = 2;
const ESTILO_NUMERO = 3;

// colunas: [{ titulo, largura, tipo: "texto" | "numero" }]
// linhas: arrays com o valor de cada coluna (null/"" = célula vazia)
export function gerarXlsx({ nomeAba = "Relatório", colunas, linhas }) {
  const ultimaColuna = letraColuna(colunas.length - 1);
  const ultimaLinha = linhas.length + 1;

  const celulaTexto = (ref, texto, estilo) =>
    `<c r="${ref}" t="inlineStr" s="${estilo}"><is><t xml:space="preserve">${xml(
      texto
    )}</t></is></c>`;

  const cabecalho = colunas
    .map((c, i) => celulaTexto(`${letraColuna(i)}1`, c.titulo, ESTILO_CABECALHO))
    .join("");

  const corpo = linhas
    .map((linha, indice) => {
      const numero = indice + 2;

      const celulas = colunas
        .map((coluna, i) => {
          const ref = `${letraColuna(i)}${numero}`;
          const valor = linha[i];
          const vazio = valor === null || valor === undefined || valor === "";

          if (coluna.tipo === "numero" && !vazio && !Number.isNaN(Number(valor))) {
            return `<c r="${ref}" s="${ESTILO_NUMERO}"><v>${Number(valor)}</v></c>`;
          }

          return vazio
            ? `<c r="${ref}" s="${ESTILO_TEXTO}"/>`
            : celulaTexto(ref, valor, ESTILO_TEXTO);
        })
        .join("");

      return `<row r="${numero}">${celulas}</row>`;
    })
    .join("");

  const larguras = colunas
    .map(
      (c, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${c.largura ?? 16}" customWidth="1"/>`
    )
    .join("");

  const planilha = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView workbookViewId="0" showGridLines="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${larguras}</cols>
<sheetData><row r="1" ht="30" customHeight="1">${cabecalho}</row>${corpo}</sheetData>
<autoFilter ref="A1:${ultimaColuna}${ultimaLinha}"/>
<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

  const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9CA3AF"/></left><right style="thin"><color rgb="FF9CA3AF"/></right><top style="thin"><color rgb="FF9CA3AF"/></top><bottom style="thin"><color rgb="FF9CA3AF"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  const aba = xml(nomeAba).slice(0, 31);

  const arquivos = [
    {
      nome: "[Content_Types].xml",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      nome: "_rels/.rels",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      nome: "xl/workbook.xml",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${aba}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${aba}'!$A$1:$${ultimaColuna}$${ultimaLinha}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${aba}'!$1:$1</definedName></definedNames></workbook>`,
    },
    {
      nome: "xl/_rels/workbook.xml.rels",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { nome: "xl/styles.xml", conteudo: estilos },
    { nome: "xl/worksheets/sheet1.xml", conteudo: planilha },
  ];

  return criarZip(arquivos);
}

export function baixarXlsx({ nomeArquivo, ...opcoes }) {
  const bytes = gerarXlsx(opcoes);

  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = nomeArquivo;

  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
