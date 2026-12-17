(() => {
  const parts = [{"raw":"game.wasm.0","gzip":"game.wasm.0.gz","rawBytes":25165824,"gzipBytes":4757722,"revision":"666d1a7c7fbeeba5"},{"raw":"game.wasm.1","gzip":"game.wasm.1.gz","rawBytes":25165824,"gzipBytes":4216548,"revision":"e6341c80575b1b1c"},{"raw":"game.wasm.2","gzip":"game.wasm.2.gz","rawBytes":25165824,"gzipBytes":4152558,"revision":"2114b032521d003b"},{"raw":"game.wasm.3","gzip":"game.wasm.3.gz","rawBytes":25165824,"gzipBytes":4205661,"revision":"007b184cf10c3d35"},{"raw":"game.wasm.4","gzip":"game.wasm.4.gz","rawBytes":25165824,"gzipBytes":4129392,"revision":"337ddf344e9c4e49"},{"raw":"game.wasm.5","gzip":"game.wasm.5.gz","rawBytes":25165824,"gzipBytes":4202957,"revision":"8800751ebd52e048"},{"raw":"game.wasm.6","gzip":"game.wasm.6.gz","rawBytes":25165824,"gzipBytes":4225183,"revision":"e1354e29a2202ce7"},{"raw":"game.wasm.7","gzip":"game.wasm.7.gz","rawBytes":25165824,"gzipBytes":4269250,"revision":"b11e1be4f8aee59f"},{"raw":"game.wasm.8","gzip":"game.wasm.8.gz","rawBytes":25165824,"gzipBytes":4201394,"revision":"4c309145bdf5c33e"},{"raw":"game.wasm.9","gzip":"game.wasm.9.gz","rawBytes":25165824,"gzipBytes":4395767,"revision":"2d268c85614ff567"},{"raw":"game.wasm.10","gzip":"game.wasm.10.gz","rawBytes":25165824,"gzipBytes":4153506,"revision":"f310d44ca62f2242"},{"raw":"game.wasm.11","gzip":"game.wasm.11.gz","rawBytes":25165824,"gzipBytes":4281026,"revision":"2631403bf7f31549"},{"raw":"game.wasm.12","gzip":"game.wasm.12.gz","rawBytes":25165824,"gzipBytes":4152745,"revision":"38d14a9b64e7d88f"},{"raw":"game.wasm.13","gzip":"game.wasm.13.gz","rawBytes":25165824,"gzipBytes":4188680,"revision":"f4ef5d0524cd35da"},{"raw":"game.wasm.14","gzip":"game.wasm.14.gz","rawBytes":25165824,"gzipBytes":4113795,"revision":"f4d64c9437c2032d"},{"raw":"game.wasm.15","gzip":"game.wasm.15.gz","rawBytes":25165824,"gzipBytes":4089721,"revision":"da6c66d1b4637f40"},{"raw":"game.wasm.16","gzip":"game.wasm.16.gz","rawBytes":25165824,"gzipBytes":4382492,"revision":"54fac2d69f043d76"},{"raw":"game.wasm.17","gzip":"game.wasm.17.gz","rawBytes":25165824,"gzipBytes":4290287,"revision":"47e842ba6aeee9bc"},{"raw":"game.wasm.18","gzip":"game.wasm.18.gz","rawBytes":25165824,"gzipBytes":4198617,"revision":"0834f0e9532fd1ab"},{"raw":"game.wasm.19","gzip":"game.wasm.19.gz","rawBytes":25165824,"gzipBytes":4183052,"revision":"1cfab7ba65acdf1b"},{"raw":"game.wasm.20","gzip":"game.wasm.20.gz","rawBytes":25165824,"gzipBytes":4252074,"revision":"0f693807487e6ad2"},{"raw":"game.wasm.21","gzip":"game.wasm.21.gz","rawBytes":25165824,"gzipBytes":4164060,"revision":"c1129800b6295d42"},{"raw":"game.wasm.22","gzip":"game.wasm.22.gz","rawBytes":25165824,"gzipBytes":4236143,"revision":"07760c6ffa88f1a5"},{"raw":"game.wasm.23","gzip":"game.wasm.23.gz","rawBytes":25165824,"gzipBytes":4259697,"revision":"ee62032010e79dd2"},{"raw":"game.wasm.24","gzip":"game.wasm.24.gz","rawBytes":25165824,"gzipBytes":4250233,"revision":"7b607d40d409455d"},{"raw":"game.wasm.25","gzip":"game.wasm.25.gz","rawBytes":25165824,"gzipBytes":4304706,"revision":"cc70f8849e16484b"},{"raw":"game.wasm.26","gzip":"game.wasm.26.gz","rawBytes":25165824,"gzipBytes":4303876,"revision":"73782549a007fcf8"},{"raw":"game.wasm.27","gzip":"game.wasm.27.gz","rawBytes":25165824,"gzipBytes":4173938,"revision":"86f76a4adb44b6fe"},{"raw":"game.wasm.28","gzip":"game.wasm.28.gz","rawBytes":25165824,"gzipBytes":4274791,"revision":"582f71ba0c8d693d"},{"raw":"game.wasm.29","gzip":"game.wasm.29.gz","rawBytes":13916115,"gzipBytes":2459683,"revision":"d427bd57fe31ecae"}];
  const query = new URLSearchParams(location.search);
  const raw = typeof DecompressionStream !== "function" || query.get("rawCode") === "1";
  const ahead = 3;
  Module.instantiateWasm = (imports, done) => {
    const controller = new AbortController();
    const queue = new Map();
    let loaded = 0, i = 0, active = null;
    let total = parts.reduce((a,p)=>a+(raw?p.rawBytes:p.gzipBytes),0);
    PortLoader.codeTotal(total);
    performance.mark("leaf-code-start");
    const open = async p => {
      let compressed = !raw;
      const fetchPart = file => fetch(file+(p.revision?"?rev="+p.revision:""), {signal:controller.signal});
      let r = await fetchPart(compressed?p.gzip:p.raw);
      if (compressed && (r.status === 404 || r.status === 410)) {
        compressed = false;
        total += p.rawBytes - p.gzipBytes; PortLoader.codeTotal(total);
        r = await fetchPart(p.raw);
      }
      if (r.status !== 200 || !r.body) throw new Error("HTTP "+r.status+" for "+(compressed?p.gzip:p.raw));
      // Literal gzip payloads under static hosts; tolerate HTTP content decoding too.
      const decodedByHttp = compressed && /\bgzip\b/i.test(r.headers.get("Content-Encoding")||"");
      if (decodedByHttp) compressed = false;
      const wire = compressed ? p.gzipBytes : p.rawBytes;
      const reported = decodedByHttp ? p.gzipBytes : wire;
      let count = 0;
      const checked = r.body.pipeThrough(new TransformStream({
        transform(chunk, ctl) {
          count += chunk.byteLength;
          if (count > wire) throw new Error("Wrong code part size: "+p.raw);
          loaded += decodedByHttp ? (chunk.byteLength / wire) * reported : chunk.byteLength;
          PortLoader.codeProgress(Math.min(total, Math.round(loaded)));
          ctl.enqueue(chunk);
        },
        flush() { if (count !== wire) throw new Error("Incomplete code part: "+p.raw); }
      }));
      return { reader: (compressed ? checked.pipeThrough(new DecompressionStream("gzip")) : checked).getReader(), count: 0 };
    };
    const prime = () => {
      for (let k=i;k<Math.min(i+ahead,parts.length);k++) if(!queue.has(k)) {
        const task=open(parts[k]);task.catch(()=>{});queue.set(k,task);
      }
    };
    const code = new ReadableStream({
      start() { prime(); },
      async pull(ctl) {
        while (i < parts.length) {
          if (!active) active = await queue.get(i);
          const {done:end,value} = await active.reader.read();
          if (!end) {
            active.count += value.byteLength;
            if (active.count > parts[i].rawBytes) throw new Error("Oversized decoded code: "+parts[i].raw);
            ctl.enqueue(value);
            return;
          }
          if (active.count !== parts[i].rawBytes) throw new Error("Incomplete decoded code: "+parts[i].raw);
          active.reader.releaseLock();
          active=null;queue.delete(i++);
          prime();
        }
        PortLoader.codeProgress(total);
        PortLoader.setStatus("Compiling…");
        performance.mark("leaf-code-received");
        ctl.close();
      },
      cancel() { controller.abort(); }
    });
    WebAssembly.instantiateStreaming(new Response(code,{headers:{"Content-Type":"application/wasm"}}), imports)
     .then(r=>{performance.mark("leaf-code-ready");done(r.instance,r.module);})
     .catch(e=>{controller.abort();PortLoader.fail("Failed to load: "+(e?.message||"a code part was damaged. Reload to try again."));});
    return {};
  };
})();

