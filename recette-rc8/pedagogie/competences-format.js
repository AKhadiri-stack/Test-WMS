/* Compétences d'une mission : certaines missions les stockent en chaînes ("C1.4.1"),
   d'autres en objets ({ref:"AGO-P1", evaluated:true}). Tout affichage qui les concatène
   directement produit « [object Object] ». Ce module ramène les deux formes à un code,
   sans rien perdre : l'objet d'origine reste accessible par refObjet().
   RC9 · corrige le défaut relevé le 23/12 dans le formulaire de correction. */
(function () {
  const codeDe = (v) => {
    if (v == null) return '';
    if (typeof v === 'string') return v.trim();
    if (typeof v === 'object') return String(v.ref || v.code || v.competence || v.id || v.label || '').trim();
    return String(v).trim();
  };
  const liste = (value) => (Array.isArray(value) ? value : value ? [value] : [])
    .map(codeDe).filter(Boolean);
  // Retrouve l'entrée d'origine (objet ou chaîne) correspondant à un code, pour ne rien perdre.
  const refObjet = (value, code) => (Array.isArray(value) ? value : []).find(v => codeDe(v) === code) ?? code;
  window.GATLCompetences = { codeDe, liste, refObjet };
})();
