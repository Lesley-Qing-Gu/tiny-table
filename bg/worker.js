// 抠图 worker：ISNet（quint8）+ onnxruntime-web，全部在本机运行
import * as ort from './ort.js';

const base = new URL('./', import.meta.url);
ort.env.wasm.wasmPaths = { mjs: new URL('ort-glue.js', base).href };
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;

// 模型（ISNet quint8）和运行时都切成小块，下载一次后存在浏览器缓存里
const list = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${String(i + 1).padStart(2, '0')}.bin`);
const MODEL = 44342436, WASM = 12666427, TOTAL = MODEL + WASM;
const PARTS = [...list('isnet', 12), ...list('ort-wasm', 4)];
let sessionP = null;

async function fetchAll() {
  const out = new Uint8Array(TOTAL);
  const store = await self.caches?.open('tiny-table-model-v1').catch(() => null);
  let off = 0;
  for (const p of PARTS) {
    const url = new URL(p, base).href;
    let r = await store?.match(url);
    if (!r) {
      r = await fetch(url);
      if (!r.ok) throw new Error('模型下载失败 ' + r.status);
      store?.put(url, r.clone()).catch(() => {});
    }
    const rd = r.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      out.set(value, off);
      off += value.length;
      postMessage({ type: 'progress', loaded: off, total: TOTAL });
    }
  }
  if (off !== TOTAL) throw new Error('模型文件不完整');
  return out;
}

function load() {
  if (!sessionP) {
    sessionP = (async () => {
      const all = await fetchAll();
      ort.env.wasm.wasmBinary = all.slice(MODEL).buffer;
      const buf = all.subarray(0, MODEL);
      postMessage({ type: 'progress', stage: 'init' });
      return ort.InferenceSession.create(buf, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    })();
    sessionP.catch(() => { sessionP = null; });
  }
  return sessionP;
}

onmessage = async (e) => {
  const { type, id } = e.data;
  try {
    if (type === 'load') { await load(); postMessage({ type: 'ready' }); return; }
    if (type === 'run') {
      const s = await load();
      postMessage({ type: 'progress', stage: 'run' });
      const px = new Uint8ClampedArray(e.data.buf);
      const N = 1024 * 1024;
      const f = new Float32Array(3 * N);
      for (let i = 0; i < N; i++) {
        f[i] = (px[i * 4] - 128) / 256;
        f[N + i] = (px[i * 4 + 1] - 128) / 256;
        f[2 * N + i] = (px[i * 4 + 2] - 128) / 256;
      }
      const t = new ort.Tensor('float32', f, [1, 3, 1024, 1024]);
      const outName = s.outputNames[0];
      const out = await s.run({ [s.inputNames[0]]: t }, [outName]);
      const m = new Float32Array(out[outName].data);
      postMessage({ type: 'mask', id, mask: m.buffer }, [m.buffer]);
    }
  } catch (err) {
    postMessage({ type: 'error', id, msg: String((err && err.message) || err) });
  }
};
