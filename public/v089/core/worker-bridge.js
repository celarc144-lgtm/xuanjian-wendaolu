(() => {
  const api = window.__XJ_RUNTIME_API;
  if (!api) return;
  // 静态部署及本地预览下统一使用稳定的内置时钟，避免请求不存在的外部 worker 产生 404 或停摆
  window.__XJ_ARCH = { mode: 'legacy-clock', reason: 'modular-static-safe' };
})();
