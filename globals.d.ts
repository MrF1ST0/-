// This file provides TypeScript definitions for global variables
// loaded from CDN scripts in index.html.

interface Window {
  // from: https://unpkg.com/docx@8.5.0/build/index.js
  docx: any; 
  // from: https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js
  jspdf: any;
  // from: https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js
  pdfjsLib: any;
  // from: https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js
  mammoth: any;
}
