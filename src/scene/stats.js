export function mountStats(getScene) {
  if (!import.meta.env.DEV) return () => {};
  const panel = document.createElement('aside');
  panel.className = 'scene-stats';
  panel.hidden = true;
  panel.setAttribute('aria-label','Performance statistics');
  panel.innerHTML = '<strong>RENDER / P</strong><dl><div><dt>FPS</dt><dd data-stat="fps">0</dd></div><div><dt>Frame</dt><dd data-stat="frameTime">0 ms</dd></div><div><dt>Draw calls</dt><dd data-stat="drawCalls">0</dd></div><div><dt>Triangles</dt><dd data-stat="triangles">0</dd></div><div><dt>Textures</dt><dd data-stat="textures">0</dd></div><div><dt>Geometries</dt><dd data-stat="geometries">0</dd></div><div><dt>Heap</dt><dd data-stat="heap">n/a</dd></div></dl>';
  document.body.append(panel);
  const key = (event) => { if (event.key.toLowerCase() !== 'p' || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input,textarea,select,[contenteditable]')) return; panel.hidden = !panel.hidden; if (!panel.hidden) update(); };
  const update = () => { if (panel.hidden) return; const scene=getScene(); const stats=scene?.getStats?.(); if (!stats) return; for (const [name,value] of Object.entries(stats)) { const node=panel.querySelector(`[data-stat="${name}"]`); if (!node) continue; node.textContent=name==='fps'?value.toFixed(1):name==='frameTime'?`${value.toFixed(1)} ms`:name==='heap'?(value?`${(value/1048576).toFixed(1)} MB`:'n/a'):String(value); } };
  document.addEventListener('keydown',key);
  const timer=setInterval(update,250);
  return () => { document.removeEventListener('keydown',key); clearInterval(timer); panel.remove(); };
}
