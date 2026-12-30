/**
 * en.js - English Locale Dictionary
 */
export const en = {
  meta: {
    title: 'word2md - Multi-Format Document to Markdown Converter'
  },
  header: {
    language: 'Language',
    outputFormat: 'Output Format'
  },
  uploader: {
    title: 'Upload Document',
    dropTitle: 'Drag & drop file here',
    dropDesc: 'Supports .docx, .odt, .pdf, .html, .zip',
    privacyNote: '100% client-side parsing, files never leave your device',
    startConvert: 'Convert Now'
  },
  notion: {
    title: 'Notion URL',
    tokenPlaceholder: 'Notion API token',
    hint: 'The token is sent only to the official Notion API and is never stored.',
    getToken: 'Get a token'
  },
  history: {
    title: 'Conversion History',
    clearBtn: 'Clear',
    clearTitle: 'Clear conversion history',
    empty: 'No conversion history yet',
    confirmClear: 'Are you sure you want to clear all conversion history?',
    clearedToast: 'Conversion history cleared',
    loadedToast: 'Loaded "{name}" from history',
    imageCountMeta: '{count} image(s)'
  },
  preview: {
    tabRendered: 'Rendered Preview',
    tabRaw: 'Markdown Source',
    btnCopy: 'Copy',
    btnDownloadZip: 'Download ZIP',
    btnDownloadMd: 'Download .md',
    loadingTitle: 'Converting document...',
    loadingDesc: 'Processing, please wait',
    welcomeTitle: 'No Document Selected',
    welcomeDesc: 'Upload a DOCX, ODT, PDF, HTML, or ZIP file from the left panel to preview and export Markdown here',
    errorTitleDefault: 'Conversion Failed',
    errorTitleFile: 'Failed to convert "{name}"',
    errorDescDefault: 'An error occurred during conversion. Please verify the file format.',
    statCurrentFile: 'Current File',
    statImageCount: 'Extracted Images',
    statImageUnit: '{count}',
    rawPlaceholder: 'Markdown source code will appear here...',
    missingImageBadge: '🖼️ Missing Image: {name}',
    imageBadge: '🖼️ Image: {name}'
  },
  toast: {
    convertSuccess: 'Converted successfully! Extracted {count} image(s)',
    convertError: 'Conversion failed: {message}',
    copySuccess: 'Copied Markdown to clipboard!',
    copyError: 'Copy failed, please select and copy manually',
    zipPackaging: 'Packaging ZIP archive...',
    zipSuccess: 'ZIP archive downloaded!',
    zipError: 'ZIP download failed: {message}',
    mdEmbeddedSuccess: 'Markdown file (with {count} Base64 image(s) embedded) downloaded!',
    mdSuccess: 'Markdown file downloaded!',
    mdError: 'Download failed: {message}'
  },
  errors: {
    noFile: 'No file provided',
    unsupportedFormat: 'Unsupported file format! Supported: {formats}',
    fileTooLarge: 'File size exceeds the limit (Max 50MB)',
    noHtmlInZip: 'No .html document found inside the ZIP archive!',
    jszipNotLoaded: 'JSZip library is not loaded. Please check your network or CDN settings.',
    zipEntryNotFound: 'Path not found in ZIP archive: {path}',
    pdfEmpty: 'The file is empty or too short to be a valid PDF document.',
    pdfCloudBusyXml: 'This file is not a valid PDF, but an XML error response from a cloud service (e.g., Office 365 / SharePoint / OneDrive server busy). Please download the file again.',
    pdfInvalidXml: 'The file content is XML data, not a standard PDF document.',
    pdfInvalidHtml: 'The file content is an HTML webpage (possibly a cloud login or error page), not a standard PDF document.',
    pdfCorrupted: 'Missing standard %PDF header. The file may be corrupted or incompletely downloaded.',
    pdfPassword: 'This PDF file is password-protected. Encrypted PDF conversion is not currently supported.',
    pdfStructureCorrupted: 'The PDF structure is corrupted or invalid and cannot be parsed.',
    notionInvalidUrl: 'Unrecognized Notion page URL.',
    notionTokenRequired: 'A Notion API token is required.',
    notionUnauthorized: 'The Notion token is invalid or expired.',
    notionForbidden: 'This token lacks permission to read content.',
    notionNotFound: 'Page not found, or the token has no access. Add your connection from the page menu: "•••" → "Connections".',
    notionNetwork: 'Cannot reach the Notion API. Check your network or proxy settings.',
    notionApi: 'Notion API error ({status}): {message}'
  },
  parser: {
    missingImage: '🖼️ Missing Image: {name}',
    tocDefaultTitle: 'Table of Contents',
    untitled: 'Untitled',
    unsupportedNotionBlock: 'Unsupported Notion block: {type}'
  }
};
