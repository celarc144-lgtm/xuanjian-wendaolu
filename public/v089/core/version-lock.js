
(() => {
  const VERSION='0.8.9', LABEL='v'+VERSION;
  function lockVersion(){
    document.querySelectorAll('.version-tag').forEach(el=>{if(el.textContent!==LABEL)el.textContent=LABEL;el.removeAttribute('data-build');el.title='当前版本 '+LABEL});
    const t='玄鉴仙族模拟器 '+LABEL;if(document.title!==t)document.title=t;
    document.getElementById('v077BuildMark')?.remove();
  }
  lockVersion();
  document.addEventListener('DOMContentLoaded',lockVersion,{once:true});
  const watch=()=>{
    document.querySelectorAll('.version-tag').forEach(el=>new MutationObserver(()=>{if(el.textContent!==LABEL)el.textContent=LABEL}).observe(el,{subtree:true,childList:true,characterData:true}));
    const title=document.querySelector('title');if(title)new MutationObserver(()=>{if(document.title!=='玄鉴仙族模拟器 '+LABEL)document.title='玄鉴仙族模拟器 '+LABEL}).observe(title,{subtree:true,childList:true,characterData:true});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
  window.__XJ_BUILD={version:VERSION};
})();

