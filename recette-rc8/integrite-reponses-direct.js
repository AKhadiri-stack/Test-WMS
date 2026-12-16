/* Même contenu que integrite-reponses.js, chargeable aussi quand la page est ouverte par double-clic. */
(()=>{'use strict';
// Signaux des champs de réponse et de la visibilité de cette page uniquement.
function protectResponse(field, { onSignal, onNotice, isRestoring, threshold = 60, blockReplacement = false } = {}) {
  let previous = field.value || '';
  const block = event => {
    event.preventDefault();
    onSignal?.('paste_blocked');
    onNotice?.('Le collage est désactivé dans les zones de réponse.');
  };
  for (const type of ['paste', 'drop']) field.addEventListener(type, block);
  for (const type of ['copy', 'cut', 'contextmenu']) field.addEventListener(type, event => event.preventDefault());
  field.addEventListener('beforeinput', event => {
    if (/^insertFrom(Paste|Drop)/.test(event.inputType || '') ||
        (blockReplacement && event.inputType === 'insertReplacementText')) block(event);
  });
  field.addEventListener('input', event => {
    const next = field.value || '';
    let start = 0, oldEnd = previous.length, newEnd = next.length;
    while (start < oldEnd && start < newEnd && previous[start] === next[start]) start++;
    while (oldEnd > start && newEnd > start && previous[oldEnd - 1] === next[newEnd - 1]) { oldEnd--; newEnd--; }
    previous = next;
    const added = newEnd - start;
    if (!isRestoring?.() && !event.isComposing && event.inputType !== 'insertCompositionText' && added >= threshold) {
      onSignal?.('bulk_insert', added);
    }
  });
  return () => { previous = field.value || ''; };
}

function observeTab({ active, onExit, onReturn, target = document, clock = Date.now }) {
  let hiddenAt = null;
  const settle = () => {
    if (hiddenAt === null) return;
    const duration = Math.max(0, clock() - hiddenAt);
    hiddenAt = null;
    onReturn(duration);
  };
  const changed = () => {
    if (target.visibilityState !== 'hidden') return settle();
    if (hiddenAt !== null || !active()) return;
    hiddenAt = clock();
    onExit();
  };
  target.addEventListener('visibilitychange', changed);
  return settle;
}

window.GATLIntegrite={protectResponse,observeTab};})();
