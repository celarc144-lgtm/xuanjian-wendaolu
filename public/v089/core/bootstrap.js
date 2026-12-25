
(()=>{
  const api=window.__XJ_RUNTIME_API;
  if(!api){console.error('[架构分支] runtime API 未加载');return;}
  document.documentElement.dataset.xjArchitecture='modular-branch';
  window.__XJ_ARCH_INFO={branch:'0.8.9-modular',runtime:api.version,protocol:location.protocol};
})();

