import { createRoot } from 'react-dom/client';
import '../content/presets';
import './app.css';
import { App } from './App';
import { app } from './store';
import { initGeom } from '../core/geom';
import manifoldWasm from 'manifold-3d/manifold.wasm?url';
const root = document.getElementById('root')!;
void initGeom(manifoldWasm).then(() => { createRoot(root).render(<App />); return app.start(); }).catch((e: Error) => { root.textContent = `Workbench could not start: ${e.message}`; console.error(e); });
if (new URLSearchParams(location.search).has('test')) { (window as unknown as { wb: unknown }).wb = app; void import('./study').then(m => { (window as unknown as { study: unknown }).study = m; }); }
