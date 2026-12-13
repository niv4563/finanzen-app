/* ---------- Mitteilung, wenn ein Budget fast aufgebraucht ist (Android) ----------
   Bisher gab es diese Warnung nur in der PC-Version (Browser-Mitteilung). Neu auch als
   Android-Mitteilung: einmal bei 90 % und einmal bei 100 % pro Kategorie und Monat.
   Nur Lebenskosten und Freizeit (Fixkosten wie Miete sind immer zu 100 % «aufgebraucht»).
   Ohne «Namen und Beträge zeigen» lautet die Mitteilung nur «Ein Budget ist fast aufgebraucht». */
function bwNextAt(){ const n = new Date(), t = new Date(n); t.setHours(19, 0, 0, 0); if(t.getTime() <= n.getTime() + 60000){ t.setDate(t.getDate() + 1); t.setHours(9, 0, 0, 0); } return t.getTime(); }
function bwItems(){
  const ym = TODAY, m = C.m[ym]; if(!m) return [];
  const sent = (D.settings.bwSent ??= {}); for(const k of Object.keys(sent)) if(!k.startsWith(ym)) delete sent[k];
  const det = !!D.settings.notifyDetail, out = [];
  for(const c of D.cats){ if(c.archived || !['leben', 'freizeit'].includes(c.group)) continue;
    const plan = +(m.plan?.[c.id]) || 0, ist = +(C.ist?.[c.id]?.[ym]) || 0; if(plan < 20) continue;
    const r = ist / plan, lvl = r >= 1 ? 100 : r >= 0.9 ? 90 : 0; if(!lvl) continue;
    const key = `${ym}:${c.id}:${lvl}`; if(!sent[key]) sent[key] = bwNextAt();
    if(sent[key] > Date.now() + 60000) out.push({id: 1900 + out.length, at: sent[key],
      title: det ? (lvl === 100 ? `Budget aufgebraucht: ${c.name}` : `Budget fast aufgebraucht: ${c.name}`) : 'Finanzen',
      text: det ? `CHF ${chf0(ist)} von ${chf0(plan)} ausgegeben (${Math.round(r * 100)} %). Rest: CHF ${chf0(Math.max(0, plan - ist))}.` : (lvl === 100 ? 'Ein Budget ist aufgebraucht.' : 'Ein Budget ist fast aufgebraucht.')}); }
  return out.slice(0, 10);
}
notifyItems = (prev => function(){ const out = prev.apply(this, arguments); try{ out.push(...bwItems()); out.sort((a, b) => a.at - b.at); }catch(e){ console.warn(e); } return out.slice(0, 50); })(notifyItems);
