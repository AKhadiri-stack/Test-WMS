'use strict';
/* RC8 · Illustrations des missions (dessins originaux, vectoriels, sans photo externe).
   Remplace le fichier RC7.8 attendu par exercice-visuel.js mais absent du dépôt.
   API : GATLIllustrations.pour(mission) -> clé de thème ; GATLIllustrations.svg(clé) -> SVG. */
const GATLIllustrations = (() => {
  const C = { ciel:'#e3f2fd', sol:'#b0bec5', bleu:'#1565c0', nuit:'#112841', orange:'#f1a648', bois:'#c8a165', carton:'#d7a86e', vert:'#2e7d32', rouge:'#c62828', gris:'#607d8b', blanc:'#ffffff' };
  const cadre = (titre, corps) => `<svg viewBox="0 0 480 300" role="img" xmlns="http://www.w3.org/2000/svg"><title>${titre}</title>`
    + `<rect width="480" height="300" rx="18" fill="${C.ciel}"/><rect y="228" width="480" height="72" fill="${C.sol}"/>`
    + `<path d="M0 262H480" stroke="${C.blanc}" stroke-width="3" stroke-dasharray="18 14" opacity=".7"/>${corps}</svg>`;
  const carton = (x, y, w = 34, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${C.carton}" stroke="#8d6e3f"/><path d="M${x} ${y + 7}h${w}" stroke="#8d6e3f" opacity=".6"/>`;
  const palette = (x, y, n = 3, cols = 3) => {
    let s = `<rect x="${x}" y="${y}" width="${cols * 34 + 4}" height="8" fill="${C.bois}"/><rect x="${x + 4}" y="${y + 8}" width="10" height="6" fill="${C.bois}"/><rect x="${x + cols * 17 - 3}" y="${y + 8}" width="10" height="6" fill="${C.bois}"/><rect x="${x + cols * 34 - 10}" y="${y + 8}" width="10" height="6" fill="${C.bois}"/>`;
    for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) s += carton(x + 2 + c * 34, y - 26 * (r + 1));
    return s;
  };
  const personne = (x, y, gilet = C.orange, peau = '#c98e63', cheveux = '#3e2723') =>
    `<g transform="translate(${x} ${y})"><circle cx="0" cy="-58" r="11" fill="${peau}"/><path d="M-11 -61q11-14 22 0v-4q-11-12-22 0z" fill="${cheveux}"/>`
    + `<rect x="-13" y="-46" width="26" height="32" rx="6" fill="${gilet}"/><path d="M-13 -36h26M-13 -26h26" stroke="#fff59d" stroke-width="3"/>`
    + `<rect x="-11" y="-14" width="9" height="28" fill="${C.nuit}"/><rect x="2" y="-14" width="9" height="28" fill="${C.nuit}"/></g>`;
  const racks = (x, y) => {
    let s = '';
    for (let i = 0; i < 2; i++) {
      const bx = x + i * 150;
      s += `<rect x="${bx}" y="${y}" width="6" height="150" fill="${C.bleu}"/><rect x="${bx + 124}" y="${y}" width="6" height="150" fill="${C.bleu}"/>`;
      for (let l = 0; l < 3; l++) s += `<rect x="${bx}" y="${y + 40 + l * 50}" width="130" height="6" fill="${C.orange}"/>` + palette(bx + 12, y + 40 + l * 50 - 8, 1, 3);
      s += `<text x="${bx + 65}" y="${y - 6}" text-anchor="middle" font-family="system-ui" font-size="13" font-weight="700" fill="${C.nuit}">Allée ${i ? 'B' : 'A'}</text>`;
    }
    return s;
  };
  const camion = x => `<g transform="translate(${x} 150)"><rect width="150" height="78" rx="4" fill="${C.blanc}" stroke="${C.gris}"/><rect x="150" y="26" width="48" height="52" rx="6" fill="${C.bleu}"/><rect x="160" y="34" width="26" height="18" fill="${C.ciel}"/><circle cx="34" cy="80" r="13" fill="${C.nuit}"/><circle cx="170" cy="80" r="13" fill="${C.nuit}"/><text x="75" y="44" text-anchor="middle" font-family="system-ui" font-size="14" font-weight="700" fill="${C.bleu}">TRANSPORT</text></g>`;
  const scenes = {
    quai: ['Quai de réception avec un camion et une palette', camion(220) + `<rect x="20" y="120" width="180" height="108" fill="#cfd8dc"/><rect x="40" y="140" width="140" height="88" fill="${C.gris}"/><text x="110" y="132" text-anchor="middle" font-family="system-ui" font-size="13" font-weight="700" fill="${C.nuit}">Quai 2</text>` + palette(60, 202, 2, 3) + personne(200, 228)],
    stock: ['Racks de stockage avec adresses', racks(40, 60) + personne(380, 228, C.orange, '#8d5524', '#1b1b1b')],
    preparation: ['Préparation de commande sur palette', palette(150, 206, 4, 3) + personne(330, 228, C.orange, '#f1c27d', '#a1662f') + `<rect x="360" y="150" width="54" height="36" rx="4" fill="${C.nuit}"/><rect x="366" y="156" width="42" height="18" fill="#80cbc4"/><text x="387" y="200" text-anchor="middle" font-family="system-ui" font-size="11" fill="${C.nuit}">Scanner</text>`],
    conditionnement: ['Poste de conditionnement avec un colis', `<rect x="80" y="150" width="300" height="14" fill="${C.bois}"/><rect x="96" y="164" width="12" height="64" fill="${C.gris}"/><rect x="352" y="164" width="12" height="64" fill="${C.gris}"/>` + carton(170, 104, 90, 46) + `<path d="M170 127h90" stroke="${C.orange}" stroke-width="5"/><rect x="290" y="118" width="54" height="32" fill="${C.blanc}" stroke="${C.gris}"/><path d="M296 126h30M296 134h40M296 142h22" stroke="${C.nuit}"/>` + personne(420, 228, C.bleu, '#c98e63', '#3e2723')],
    inventaire: ['Inventaire avec terminal de saisie', racks(20, 60) + personne(380, 228, C.vert, '#f1c27d', '#5d4037') + `<rect x="394" y="146" width="22" height="34" rx="3" fill="${C.nuit}"/><rect x="398" y="150" width="14" height="12" fill="#80cbc4"/>`],
    securite: ['Circulation en sécurité dans l’entrepôt', `<rect x="20" y="236" width="440" height="20" fill="#fff59d" opacity=".8"/><text x="240" y="251" text-anchor="middle" font-family="system-ui" font-size="12" font-weight="700" fill="${C.nuit}">ALLÉE PIÉTONS</text>` + `<g transform="translate(70 150)"><rect width="90" height="50" rx="6" fill="${C.orange}"/><rect x="70" y="-60" width="8" height="110" fill="${C.gris}"/><rect x="78" y="40" width="50" height="6" fill="${C.gris}"/><rect x="10" y="-34" width="44" height="34" fill="none" stroke="${C.nuit}" stroke-width="4"/><circle cx="20" cy="56" r="12" fill="${C.nuit}"/><circle cx="72" cy="56" r="10" fill="${C.nuit}"/></g>` + personne(330, 228, C.orange, '#8d5524', '#1b1b1b') + `<polygon points="410,110 450,180 370,180" fill="#ffd600" stroke="${C.nuit}" stroke-width="3"/><text x="410" y="168" text-anchor="middle" font-size="34" font-weight="800" font-family="system-ui" fill="${C.nuit}">!</text>`],
    transport: ['Camion en livraison', camion(130) + `<path d="M20 120q60-50 120 0" stroke="${C.bleu}" stroke-width="3" fill="none" stroke-dasharray="6 6"/>`]
  };
  // RC9 lot 4 · Planches documentaires (fond blanc, sans décor) appelées par un document de mission : { illustration: 'clé' }.
  // Le dessin vient de ce fichier (code de la plateforme), jamais du contenu saisi en base.
  const planche = (titre, corps, h = 300) => `<svg viewBox="0 0 480 ${h}" role="img" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif"><title>${titre}</title><rect width="480" height="${h}" rx="14" fill="#fff" stroke="#c9d6e2"/>${corps}</svg>`;
  const cartonPicto = (x, y, code, picto) => `<g transform="translate(${x} ${y})"><rect width="84" height="96" rx="4" fill="${C.carton}" stroke="#8d6e3f" stroke-width="1.5"/><path d="M0 16h84" stroke="#8d6e3f" opacity=".5"/><rect x="38" y="0" width="8" height="96" fill="#e9c999" opacity=".8"/>`
    + `<rect x="14" y="26" width="56" height="56" fill="#fff" stroke="#111" stroke-width="2"/><g transform="translate(14 26)" stroke="#111" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${picto}</g><text x="42" y="114" text-anchor="middle" font-size="14" font-weight="700" fill="${C.nuit}">${code}</text></g>`;
  const PICTO = {
    fragile: `<path d="M17 8h22l-2 16a9 9 0 0 1-18 0z"/><path d="M28 33v13M19 47h18"/>`,
    haut: `<path d="M18 40V14M11 21l7-8 7 8M38 40V14M31 21l7-8 7 8"/><path d="M8 46h40"/>`,
    sec: `<path d="M8 28a20 20 0 0 1 40 0z" fill="#111"/><path d="M28 28v14a4 4 0 0 1-8 0"/><path d="M12 6v5M24 3v5M36 6v5M46 10v5" stroke-width="2.5"/>`,
    pile: `<rect x="10" y="30" width="36" height="16"/><rect x="10" y="12" width="36" height="16" stroke-dasharray="4 3"/><text x="28" y="44" text-anchor="middle" font-size="13" stroke="none" fill="#111" font-weight="700">3</text><path d="M28 2v8M23 6l5-5 5 5"/>`,
    crochet: `<path d="M22 8v18a8 8 0 1 0 16 0v-3"/><path d="M6 6l44 44" stroke="#c62828" stroke-width="4"/>`,
  };
  const docs = {
    'pictos-iso780': ['Pictogrammes de manutention imprimés sur les cartons (norme ISO 780)', planche('Pictogrammes de manutention imprimés sur les cartons (norme ISO 780)',
      `<text x="20" y="28" font-size="15" font-weight="700" fill="${C.nuit}">Ce que tu vois sur les cartons du camion Verrerie Lumen</text>`
      + cartonPicto(18, 48, 'C1', PICTO.fragile) + cartonPicto(110, 48, 'C2', PICTO.haut) + cartonPicto(202, 48, 'C3', PICTO.sec) + cartonPicto(294, 48, 'C4', PICTO.pile) + cartonPicto(386, 48, 'C5', PICTO.crochet)
      + `<text x="20" y="192" font-size="12" fill="#486581">Imprimés en noir et sans texte, ils se comprennent dans tous les pays.</text>`
      + `<text x="20" y="210" font-size="11" fill="#486581">Document pédagogique : cartons fictifs, dessins inspirés de la norme ISO 780.</text>`, 226)],
    'stock-dents-de-scie': ['Évolution d’un stock entre deux livraisons', planche('Évolution d’un stock entre deux livraisons',
      `<text x="20" y="26" font-size="15" font-weight="700" fill="${C.nuit}">Comment évolue le stock entre deux livraisons</text>`
      + `<path d="M60 250V44M60 250H460" stroke="${C.nuit}" stroke-width="2" fill="none"/><text x="18" y="52" font-size="12" fill="${C.nuit}">Stock</text><text x="420" y="270" font-size="12" fill="${C.nuit}">Temps</text>`
      + `<rect x="61" y="214" width="398" height="36" fill="#ffe0e0"/><text x="300" y="238" font-size="12" fill="${C.rouge}">stock de sécurité</text>`
      + `<path d="M60 70L230 205V80L400 214V90L460 140" stroke="${C.bleu}" stroke-width="3.5" fill="none" stroke-linejoin="round"/>`
      + `<path d="M61 150H459" stroke="${C.orange}" stroke-width="2.5" stroke-dasharray="8 6"/><text x="408" y="170" font-size="12" font-weight="700" fill="#b25e00">point de</text><text x="408" y="184" font-size="12" font-weight="700" fill="#b25e00">commande</text>`
      + `<circle cx="160" cy="150" r="6" fill="${C.orange}"/><path d="M160 166V188M160 188H230" stroke="#b25e00" stroke-width="2" fill="none"/><path d="M222 183l8 5-8 5" fill="#b25e00"/>`
      + `<text x="238" y="200" font-size="11" fill="#b25e00">délai de livraison</text><text x="112" y="78" font-size="11" fill="#486581">le stock baisse</text><text x="236" y="72" font-size="11" fill="#486581">livraison reçue</text>`
      + `<text x="20" y="284" font-size="11" fill="#486581">On commande quand le stock touche le point de commande :</text><text x="20" y="299" font-size="11" fill="#486581">la livraison arrive avant d’entamer le stock de sécurité.</text>`, 312)],
  };
  function doc(cle) { const d = docs[cle]; return d ? d[1] : ''; }
  function pour(m) {
    const t = ((m?.service || '') + ' ' + (m?.title || m?.titre || '') + ' ' + (m?.module || '')).toLowerCase();
    if (/inventaire|écart|ecart/.test(t)) return 'inventaire';
    if (/sécurit|securit|risque|epi|circulation/.test(t)) return 'securite';
    if (/condition|emball|colis/.test(t)) return 'conditionnement';
    if (/transport|tournée|tournee|livraison|affrètement/.test(t)) return 'transport';
    if (/réception|reception|quai|déchargement/.test(t)) return 'quai';
    if (/stock|rack|adress|rangement|implant/.test(t)) return 'stock';
    if (/prépar|prepar|commande|expédition|expedition|palett/.test(t)) return 'preparation';
    return 'quai';
  }
  function svg(cle) { const s = scenes[cle] || scenes.quai; return cadre(s[0], s[1]); }
  return { pour, svg, doc, themes: Object.keys(scenes), documents: Object.keys(docs) };
})();
window.GATLIllustrations = GATLIllustrations;
document.dispatchEvent(new Event('gatl-illustrations'));
