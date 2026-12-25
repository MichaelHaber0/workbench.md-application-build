// Everything that ends up inside the program: package, its license file, what it is for. The packager copies the texts, the credits page lists them and gate G15 checks that each one is there.
export const SHIPPED = [
  ['electron', null, 'The window and file access. Contains Chromium and Node.js with their own notices'], ['react', 'LICENSE', 'The interface'], ['react-dom', 'LICENSE', 'The interface'], ['scheduler', 'LICENSE', 'Used by React'], ['three', 'LICENSE', '3D drawing'], ['manifold-3d', 'LICENSE', 'Solid shapes'],
  ['occt-import-js', 'dist/license.occt-import-js.txt', 'Reads STEP files. Contains Open CASCADE. Shipped as its own replaceable file. Source: github.com/kovacsv/occt-import-js'],
  ['pdfjs-dist', 'LICENSE', 'Reads text and tables from PDF files'], ['tesseract.js', 'LICENSE.md', 'Reads text from pictures, on this computer'], ['tesseract.js-core', 'LICENSE', 'Tesseract, which reads the text. Contains Leptonica'], ['@tesseract.js-data/eng', null, 'English letter shapes for reading text'], ['@zxing/library', 'LICENSE', 'Reads barcodes and QR codes'],
  ['ts-custom-error', 'LICENSE', 'Used by ZXing'], ['@zxing/text-encoding', 'LICENSE.md', 'Used by ZXing'], ['bmp-js', 'LICENSE', 'Used by tesseract.js'], ['idb-keyval', 'LICENCE', 'Used by tesseract.js'], ['is-url', 'LICENSE-MIT', 'Used by tesseract.js'], ['wasm-feature-detect', 'LICENSE', 'Used by tesseract.js'], ['zlibjs', 'LICENSE', 'Used by tesseract.js'], ['regenerator-runtime', 'LICENSE', 'Used by tesseract.js'],
];
/** File name of a license in the `licenses` folder. */
export const licName = n => n.replace(/^@/, '').replace('/', '-') + '.txt';
/** One component comes without a license file of their own. */
export const NOTES = {
  '@tesseract.js-data/eng': 'English letter shapes for Tesseract (eng.traineddata), from the npm package @tesseract.js-data/eng 1.0.0.\n\nThe package names the MIT license in its package.json and carries no separate license file. The data comes from the Tesseract project (github.com/tesseract-ocr/tessdata), which publishes it under the Apache License 2.0. The text of that license is in tesseract.js-core.txt.\n',
};
