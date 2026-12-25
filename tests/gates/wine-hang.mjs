// Wine copies a handle out of another program by asking that program to do it, and waits without a limit (dlls/ntdll/unix/server.c, NtDuplicateObject with DUPLICATE_CLOSE_SOURCE).
// If Chromium's graphics process ends at that moment, nobody answers, and the main program hangs while it closes. Windows makes the copy itself and asks nobody.
// This looks inside a program that did not end. Only this one wait counts; anything else is a fault of ours and fails the test.
import { execFileSync } from 'node:child_process'; import { readFileSync, readdirSync } from 'node:fs';
import { wineCommand } from '../e2e/launch.mjs';
const debug = text => { const [wine, , env] = wineCommand(''); try { return execFileSync(wine, ['winedbg'], { env, input: `${text}\nquit\n`, encoding: 'utf8', timeout: 60000, stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch (e) { return String(e.stdout ?? ''); } };
/** Linux process numbers of the Windows program that listens on this port. */
export const pidsOf = port => readdirSync('/proc').filter(k => { try { return /^\d+$/.test(k) && new RegExp(`Workbench\\.exe.*--remote-debugging-port=${port}\\b`, 's').test(readFileSync(`/proc/${k}/cmdline`, 'utf8')) && !readFileSync(`/proc/${k}/cmdline`, 'utf8').includes('--type='); } catch { return false; } }).map(Number);
/** What the stack listings say: the connection thread waits in DuplicateHandle for another program, and the main thread waits for it. */
export function isWineCopyWait(threads, stacks) {
  const id = n => new RegExp(`^\\s+([0-9a-f]{8})\\s+-?\\d+\\s+${n}\\s*$`, 'm').exec(threads)?.[1].replace(/^0+/, ''), at = n => { const k = id(n); return k ? stacks.split(/^Backtracing for thread /m).find(b => b.startsWith(`${k.padStart(4, '0')} in process`)) ?? '' : ''; };
  const first = s => /^\s+1 .*?\b(\w+)\+0x[0-9a-f]+\((.*)/m.exec(s) ?? ['', '', ''], io = first(at('Chrome_IOThread')), main = first(at('CrBrowserMain'));
  return io[1] === 'DuplicateHandle' && /options=0x3\)/.test(io[2]) && main[1].startsWith('WaitForSingleObject');
}
export function stuckInWine(port) {
  const pids = pidsOf(port); if (pids.length !== 1) return null; const all = debug('info thread'), blocks = [...all.matchAll(/^([0-9a-f]{8}) Workbench\.exe\s*\n((?:\s+[0-9a-f]{8}.*\n)+)/gm)]; if (blocks.length !== 1) return null;
  return isWineCopyWait(blocks[0][2], debug(`attach 0x${blocks[0][1]}\nbt all\ndetach`)) ? pids[0] : null;
}
