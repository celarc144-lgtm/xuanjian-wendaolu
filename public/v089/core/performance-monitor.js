
(()=>{
  const perf={samples:[],slow:0,max:0,last:0};
  window.__XJ_PERF=perf;
  window.addEventListener('xj:tick-metric',e=>{const ms=Number(e.detail?.ms||0);perf.last=ms;perf.max=Math.max(perf.max,ms);if(ms>50)perf.slow++;perf.samples.push(ms);if(perf.samples.length>120)perf.samples.shift();});
})();

