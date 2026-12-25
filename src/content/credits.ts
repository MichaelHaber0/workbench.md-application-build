/** Everything shipped with the app that was not written for it, plus the tools that helped to build it. */
export interface Credit { name: string; version: string; license: string; use: string; url: string; shipped: boolean }
export const CREDITS: Credit[] = [
  { name: 'Electron', version: '45.8.2', license: 'MIT', use: 'Desktop shell. Includes Chromium and Node.js under their own licenses, listed in LICENSES.chromium.html beside the app.', url: 'https://www.electronjs.org', shipped: true },
  { name: 'React and React DOM', version: '19.3.1', license: 'MIT', use: 'Interface', url: 'https://react.dev', shipped: true },
  { name: 'Scheduler', version: '0.28.0', license: 'MIT', use: 'Used by React', url: 'https://react.dev', shipped: true },
  { name: 'three.js', version: '0.188.0', license: 'MIT', use: '3D drawing', url: 'https://threejs.org', shipped: true },
  { name: 'Manifold', version: '4.0.0', license: 'Apache-2.0', use: 'Exact solid shapes, cuts and collision volumes', url: 'https://github.com/elalish/manifold', shipped: true },
  { name: 'occt-import-js', version: '0.0.23', license: 'LGPL-2.1', use: 'Reads STEP files. Loaded only when you open one. Contains Open CASCADE Technology, LGPL-2.1 with exception. The files are separate and can be replaced.', url: 'https://github.com/kovacsv/occt-import-js', shipped: true },
  { name: 'PDF.js', version: '6.5.438', license: 'Apache-2.0', use: 'Reads text and tables from PDF files that you import', url: 'https://mozilla.github.io/pdf.js', shipped: true },
  { name: 'Tesseract.js and its English data', version: '7.0.0', license: 'Apache-2.0', use: 'Reads text from pictures on this computer. Contains Tesseract and Leptonica (BSD-2-Clause), and small helpers under MIT and Apache-2.0, all in the licenses folder.', url: 'https://github.com/naptha/tesseract.js', shipped: true },
  { name: 'ZXing', version: '0.23.0', license: 'Apache-2.0', use: 'Reads barcodes and QR codes', url: 'https://github.com/zxing-js/library', shipped: true },
  { name: 'Blender', version: '5.2', license: 'GPL-3.0 (tool only)', use: 'Used once to model the workbench. Blender is not included. The model is original work made for this app.', url: 'https://www.blender.org', shipped: false },
  { name: 'Vite', version: '8.4.5', license: 'MIT', use: 'Build tool', url: 'https://vite.dev', shipped: false }, { name: 'TypeScript', version: '7.1.2', license: 'Apache-2.0', use: 'Build tool', url: 'https://www.typescriptlang.org', shipped: false },
  { name: 'Vitest', version: '5.1.2', license: 'MIT', use: 'Tests', url: 'https://vitest.dev', shipped: false }, { name: 'Playwright', version: '1.63.0', license: 'Apache-2.0', use: 'Tests of the finished app', url: 'https://playwright.dev', shipped: false },
  { name: 'fflate', version: '0.8.4', license: 'MIT', use: 'Packs the ZIP file', url: 'https://github.com/101arrowz/fflate', shipped: false }, { name: 'resedit and pe-library', version: '3.1.1 and 2.0.3', license: 'MIT', use: 'Sets the icon and name of the program file', url: 'https://github.com/jet2jet/resedit-js', shipped: false },
  { name: 'ngspice', version: '41', license: 'BSD-3-Clause', use: 'Independent check of the circuit solver. Not included.', url: 'https://ngspice.sourceforge.io', shipped: false },
];
