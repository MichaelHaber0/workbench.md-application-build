import wasm from 'manifold-3d/manifold.wasm?url';
import type { Goal, Project, TestCase } from '../core/types';
import { initGeom, buildPart, type PartGeo } from '../core/geom';
import { flatten } from '../core/flat';
import { clashes, metrics, compare, suggest, wireIssues, gap } from '../core/checks';
import { wirePath, smooth, pathLen } from '../core/wire';
import { diagnose, testMenu, type Obs } from '../sim/diag';
import { runChecks } from '../content/learn';
import { readSTL, readOBJ, readGLB, split, type RawMesh } from '../io/mesh3d';
export type Job = { k: 'geo'; p: Project; q: number; have: string[] } | { k: 'clash'; p: Project } | { k: 'metrics'; p: Project; t: number } | { k: 'compare'; a: Project; b: Project; t: number } | { k: 'suggest'; p: Project; g: Goal } | { k: 'diag'; p: Project; obs: Obs[]; t: number } | { k: 'tests'; p: Project; tests: TestCase[] } | { k: 'mesh'; name: string; data: ArrayBuffer } | { k: 'split'; m: RawMesh } | { k: 'gap'; p: Project; a: string; b: string };
export type GeoOut = Omit<PartGeo, 'solids'> & { part: string };
const post = (m: unknown, tr: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, tr);
onmessage = async (e: MessageEvent<{ id: number; job: Job }>) => {
  const { id, job } = e.data; try {
    await initGeom(wasm); let r: unknown; const prog = (f: number, text: string) => post({ id, prog: f, text }), tr: Transferable[] = [];
    switch (job.k) {
      case 'geo': { const f = flatten(job.p), done = new Set(job.have), L = f.parts, o: GeoOut[] = []; L.forEach((x, i) => { const g = buildPart(x.def, x.p, job.p.assets, job.q); if (done.has(g.key)) return; done.add(g.key); const { solids: _, ...rest } = g; void _; const m = rest.meshes.map(q => ({ ...q, pos: q.pos.slice(), nor: q.nor.slice() })); m.forEach(q => tr.push(q.pos.buffer, q.nor.buffer)); o.push({ ...rest, meshes: m, part: x.id }); if (i % 5 === 0) prog(i / L.length, x.def.name); }); r = o; break; }
      case 'clash': { const f = flatten(job.p); r = { clashes: clashes(job.p), wires: wireIssues(job.p, k => { const w = wirePath(job.p, job.p.connections[k], f); return w ? pathLen(smooth(w)) : null; }) }; break; }
      case 'metrics': r = metrics(job.p, { t: job.t }); break; case 'compare': r = compare(job.a, job.b, job.t); break; case 'suggest': r = suggest(job.p, job.g); break; case 'gap': r = gap(job.p, job.a, job.b); break;
      case 'diag': r = diagnose(job.p, job.obs, testMenu(job.p), job.t); break; case 'tests': r = runChecks(job.p, job.tests); break; case 'split': r = split(job.m); break;
      case 'mesh': { const x = job.name.toLowerCase(); if (x.endsWith('.stl')) r = { meshes: readSTL(job.data, job.name.replace(/\.[^.]+$/, '')), notes: ['STL files do not say their units. Check the size below.'], unit: 'mm' }; else if (x.endsWith('.glb')) r = { ...readGLB(job.data), unit: 'm', up: 'y' }; else if (x.endsWith('.obj')) r = { meshes: readOBJ(job.data, job.name.replace(/\.[^.]+$/, '')), notes: ['OBJ files do not say their units. Check the size below.'], unit: 'mm' }; else if (/\.(step|stp|iges|igs)$/.test(x)) { prog(0.1, 'Starting the CAD reader'); const { readSTEP } = await import('../io/step'); r = await readSTEP(job.data, t => prog(0.5, t), undefined, /\.ige?s$/.test(x)); } else throw new Error('Choose a GLB, STL, OBJ, STEP or IGES file.'); break; }
    }
    post({ id, r }, tr);
  } catch (x) { post({ id, err: (x as Error).message }); }
};
