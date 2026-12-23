(() => {
  'use strict';
  const assets = new URL('.', document.currentScript.src);
  if (!window.GATLIllustrations) { const u = new URL('illustrations.js', assets).href; /* RC7.8 */
    if (document.readyState === 'loading') document.write('<script src="'+u+'"><\/script>'); else { const sc = document.createElement('script'); sc.src = u; document.head.append(sc); } }
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // Les missions de scénario décrivent leurs compétences sous la forme {ref, evaluated} ;
  // sans cette conversion, elles étaient écartées et aucune compétence n'était affichée.
  const items = (value) => Array.isArray(value)
    ? value.map(v => typeof v === 'string' ? v : String(v?.ref || v?.code || v?.label || '')).filter(v => v.trim())
    : [];
  function list(title, entries, ordered) {
    const section = element('div', '', 'gatl-guide-section');
    const body = element(ordered ? 'ol' : 'ul', '', ordered ? 'gatl-guide-flow' : 'gatl-guide-objectives');
    for (const entry of entries) body.append(element('li', entry));
    section.append(element('h3', title), body);
    return section;
  }
  function skillLabel(code) {
    return window.CPRO?.estCode(code) ? code+' · '+window.CPRO.libelle(code) : code;
  }
  function mount(anchor, info) {
    if (!anchor || !info) return;
    const surface = anchor.parentElement;
    if (!surface) return;
    surface.classList.add('gatl-mission-surface');
    const old = Array.from(surface.children).find(child => child.classList.contains('gatl-mission-guide'));
    if (old) old.remove();
    const card = element('section', '', 'gatl-mission-guide');
    card.setAttribute('aria-label', 'Repères de la mission');
    if (info.brand) {
      const brand = element('div', '', 'gatl-guide-brand');
      const shield = element('img');
      shield.src = new URL('logo-chateau.svg', assets).href;
      shield.alt = '';
      brand.append(shield, element('span', 'Château d’Épluches · GATL'));
      card.append(brand);
    }
    const overview = element('div', '', 'gatl-guide-overview');
    const brief = element('div', '', 'gatl-guide-summary');
    brief.append(element('h2', 'Ta mission'));
    if (info.summary) brief.append(element('p', info.summary));
    if (info.production) {
      const work = element('p');
      work.append(element('strong', 'À rendre'), document.createTextNode(' · '+info.production));
      brief.append(work);
    }
    if (Number(info.duration) > 0) brief.append(element('p', info.duration+' min', 'gatl-guide-timing'));
    overview.append(brief);
    /* RC7.8 : illustration dessinée selon le thème (transport, quai, stock, sécurité…) ; photo sinon. */
    const illu = info.illustration && window.GATLIllustrations ? window.GATLIllustrations.svg(info.illustration) : '';
    if (illu) {
      const fig = element('div', '', 'gatl-guide-photo gatl-guide-illu'); fig.innerHTML = illu;
      fig.firstElementChild?.setAttribute('aria-label', 'Illustration du thème de la mission');
      overview.append(fig);
    } else if (info.photo) {
      const photo = element('img', '', 'gatl-guide-photo');
      const packing = info.photo === 'conditionnement';
      photo.src = new URL(packing ? 'poste-conditionnement.jpg' : 'quai-logistique.jpg', assets).href;
      photo.alt = packing ? 'Poste de conditionnement avec un colis et ses fournitures' : 'Palettes et poste de lecture des codes-barres dans un entrepôt';
      photo.width = 1080; photo.height = 720; photo.decoding = 'async';
      /* RC8 : les photos RC7.8 ne sont pas dans le dépôt ; si l'image manque, on affiche l'illustration du thème. */
      photo.onerror = () => {
        if (!window.GATLIllustrations) { photo.remove(); return; }
        const fig = element('div', '', 'gatl-guide-photo gatl-guide-illu');
        fig.innerHTML = window.GATLIllustrations.svg(packing ? 'conditionnement' : 'quai');
        photo.replaceWith(fig);
      };
      overview.append(photo);
    }
    card.append(overview);
    const codes = items(info.competences);
    const objectives = items(info.objectives);
    const domainTitle = info.domain === 'OTM' ? 'Compétence du référentiel OTM' : 'Compétences visées';
    const labels = codes.length ? codes.map(skillLabel) : objectives;
    if (labels.length) { const l = list(domainTitle, labels, false); if (codes.length) l.classList.add('gatl-guide-skills'); card.append(l); }
    if (codes.length && objectives.length) card.append(list('À la fin de la mission, tu sauras', objectives, false));
    const steps = items(info.steps);
    if (steps.length) card.append(list('Déroulé', steps, true));
    if (info.schemaCodes || info.schemaMission) {
      const zone = element('div', '', 'gatl-guide-section gatl-guide-schema');
      const poser = () => {
        const cle = info.schemaMission && window.GATLSchemas?.theme ? window.GATLSchemas.theme(info.schemaMission) : window.GATLSchemas?.mission(info.schemaCodes);
        if (!cle) return;
        zone.append(element('h3', 'La méthode en un schéma')); zone.insertAdjacentHTML('beforeend', window.GATLSchemas.svg(cle)); card.append(zone);
      };
      if (window.GATLSchemas) poser(); else {
        document.addEventListener('gatl-schemas', poser, { once: true });
        /* RC7.8 : la page d’exercice charge elle-même la bibliothèque de schémas si besoin. */
        if (!document.querySelector('script[src*="schemas.js"]')) { const sc = document.createElement('script'); sc.src = new URL('schemas.js', assets).href; document.head.append(sc); }
      }
    }
    anchor.after(card);
  }
  function fromMission(anchor, mission) {
    const steps = mission.steps || [];
    const packing = /prépar|expédition|command|conditionn/i.test(mission.service||'');
    mount(anchor, {
      summary:mission.summary, production:mission.production,
      objectives:mission.objectives, duration:mission.duration,
      competences:mission.competences, steps:steps.map(s=>s.title?.replace(/^(?:AC)?\d+\s*[·–:-]\s*/i,'')),
      domain:mission.id?.startsWith('PORT-OTM-')?'OTM':null,
      schemaCodes:/^CAP-/.test(mission.id||'')?null:mission.competences,
      schemaMission:/^CAP-/.test(mission.id||'')?null:mission,
      photo:/^(ECO|RH|CAP)-/.test(mission.id||'')?false:packing?'conditionnement':true,
      illustration:/^(ECO|RH|CAP)-/.test(mission.id||'')?'':(window.GATLIllustrations?.pour(mission)||'')
    });
  }
  window.GATLPresentation = { mount, fromMission };
  document.addEventListener('DOMContentLoaded', () => {
    const data = document.getElementById('gatl-visual-context');
    const main = document.querySelector('main');
    const title = main?.querySelector('h1');
    const header = title?.closest('header');
    const bloc = header || title?.closest('.hero,.top');
    if (data && title) mount(bloc && main.contains(bloc) && bloc !== main ? bloc : title, JSON.parse(data.textContent));
  });
})();
