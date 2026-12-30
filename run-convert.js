import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AdmZip from 'adm-zip';
import { DOMParser as XmlDomParser } from '@xmldom/xmldom';
import { JSDOM } from 'jsdom';
import mammoth from 'mammoth';
import TurndownService from 'turndown';
import turndownPluginGfm from 'turndown-plugin-gfm';

import { parseOdtXml } from './src/domain/odt/odt-parser.js';
import { parseDocx } from './src/domain/docx/docx-parser.js';
import { parsePdf } from './src/domain/pdf/pdf-parser.js';
import { NotionService } from './src/services/notion.service.js';
import { sanitizeFileName } from './src/utils/dom.util.js';

const PROJECT_DIR = path.dirname(fileURLToPath(import.meta.url));

function convertDocx(buffer) {
  return parseDocx(buffer, {
    mammoth,
    parserInstance: new (new JSDOM().window.DOMParser)(),
    turndownClass: TurndownService,
    gfmPlugin: turndownPluginGfm.gfm
  });
}

function convertOdt(buffer) {
  const zip = new AdmZip(buffer);
  const contentXml = zip.getEntry('content.xml');
  if (!contentXml) throw new Error('無效的 ODT 檔案，找不到 content.xml');

  const { markdown, imageMap } = parseOdtXml(contentXml.getData().toString('utf8'), new XmlDomParser());
  const images = Object.entries(imageMap)
    .map(([zipPath, fileName]) => ({ fileName, entry: zip.getEntry(zipPath) }))
    .filter(({ entry }) => entry)
    .map(({ fileName, entry }) => ({ fileName, blob: new Blob([entry.getData()]) }));
  return { markdown, images };
}

async function convertPdf(buffer) {
  const pdfjsModule = await import('pdfjs-dist/legacy/build/pdf.js');
  return parsePdf(buffer, { pdfjsLib: pdfjsModule.default || pdfjsModule });
}

const FILE_CONVERTERS = { '.docx': convertDocx, '.odt': convertOdt, '.pdf': convertPdf };

async function convertFile(input) {
  const filePath = path.resolve(PROJECT_DIR, input);
  if (!fs.existsSync(filePath)) throw new Error(`找不到輸入檔案 ${filePath}`);

  const { name, ext, dir } = path.parse(filePath);
  const convert = FILE_CONVERTERS[ext.toLowerCase()];
  if (!convert) throw new Error('僅支援 .docx、.odt、.pdf 檔案與 Notion 網址');

  const { markdown, images } = await convert(fs.readFileSync(filePath));
  return { markdown, images, baseName: sanitizeFileName(name), targetDir: dir };
}

async function convertNotion(url) {
  const result = await new NotionService(process.env.NOTION_TOKEN).convert(url);
  return { ...result, targetDir: process.cwd() };
}

async function saveResult({ markdown, images = [], baseName, targetDir }) {
  if (images.length > 0) {
    const picturesDir = path.join(targetDir, 'Pictures');
    fs.mkdirSync(picturesDir, { recursive: true });
    for (const { fileName, blob } of images) {
      fs.writeFileSync(path.join(picturesDir, fileName), Buffer.from(await blob.arrayBuffer()));
    }
  }

  const markdownPath = path.join(targetDir, `${baseName}.md`);
  fs.writeFileSync(markdownPath, markdown, 'utf8');
  return markdownPath;
}

async function main() {
  const input = process.argv[2] || 'test.docx';
  console.log(`開始轉換：${input}`);

  const result = await (/^https?:\/\//i.test(input) ? convertNotion(input) : convertFile(input));
  const markdownPath = await saveResult(result);

  console.log('\n轉換完成！');
  console.log(`Markdown 檔案：${markdownPath}`);
  console.log(`擷取圖片數：${result.images?.length || 0} 張`);
}

main().catch(error => {
  console.error('轉換失敗：', error.message, error.cause?.cause?.code || '');
  process.exitCode = 1;
});
