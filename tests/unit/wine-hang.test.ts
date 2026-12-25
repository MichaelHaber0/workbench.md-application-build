import { describe, expect, it } from 'vitest';
// @ts-expect-error plain script without types
import { isWineCopyWait } from '../gates/wine-hang.mjs';
const threads = '\t000002ac    1     CrBrowserMain\n\t00000458    1     Chrome_IOThread\n\t0000036c    0     libuv-worker\n';
const stack = (id: string, call: string) => `Backtracing for thread ${id} in process 0384 (Workbench.exe):\nBacktrace:\n=>0 0x006fffffc0f0c4 in ntdll (+0xf0c4)\n  1 0x006fffff3ea4a9 ${call} [process.c:747] in kernelbase\n  2 0x000001403ca91f in workbench (+0x3ca91f)\n`;
const copy = 'DuplicateHandle+0x31(source_process=<internal error>, access=0, inherit=0, options=0x3)', main = 'WaitForSingleObjectEx+0x41(alertable=0)';
describe('the one hang that is Wine’s own', () => {
  it('is recognized', () => expect(isWineCopyWait(threads, stack('02ac', main) + stack('0458', copy))).toBe(true));
  it('is not mixed up with any other hang', () => {
    expect(isWineCopyWait(threads, stack('02ac', main) + stack('0458', 'GetQueuedCompletionStatus+0x64(port=1)'))).toBe(false);
    expect(isWineCopyWait(threads, stack('02ac', 'ReadFile+0x10(file=1)') + stack('0458', copy))).toBe(false);
    expect(isWineCopyWait(threads, stack('02ac', main) + stack('036c', copy))).toBe(false);
    expect(isWineCopyWait(threads, stack('02ac', main) + stack('0458', copy.replace('options=0x3', 'options=0x2')))).toBe(false);
    expect(isWineCopyWait('', '')).toBe(false);
  });
});
