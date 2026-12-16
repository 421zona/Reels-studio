// Sinkronisasi preset gerak ke pratinjau DOM (#stageCanvas).
// Pratinjau memakai CSS (motion.css); modul ini hanya mengatur atribut dan
// memicu pulsa glitch saat pergantian adegan.
import './motion.css';

var pulseTimer = null;

export function syncMotionPreview(root, presetId, restart) {
  if (!root) return;
  var id = presetId && presetId !== 'classic' ? presetId : '';
  if (restart) {
    root.removeAttribute('data-motion');
    void root.offsetWidth;
  }
  if (id) root.setAttribute('data-motion', id);
  else root.removeAttribute('data-motion');
}

export function pulseMotionPreview(root, presetId, sceneIndex) {
  if (!root || !presetId || presetId === 'classic') return;
  if (presetId !== 'glitch-halus' || sceneIndex <= 0) return;
  if (pulseTimer) {
    clearTimeout(pulseTimer);
    pulseTimer = null;
  }
  root.classList.remove('motion-glitch-pulse');
  void root.offsetWidth;
  root.classList.add('motion-glitch-pulse');
  pulseTimer = setTimeout(function () {
    pulseTimer = null;
    if (root) root.classList.remove('motion-glitch-pulse');
  }, 110);
}
