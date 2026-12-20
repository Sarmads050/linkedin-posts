// Finds new (2026+) primary-health-care research about Pakistan via the free Europe PMC API.
const EPMC = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';

const TOPICS = [
  '"primary health care"', '"primary healthcare"', '"basic health unit"', '"lady health worker"', '"community health worker"',
  'maternal', 'newborn', 'neonatal', 'antenatal', '"skilled birth"', 'immunization', 'immunisation', 'vaccination', '"zero-dose"',
  'stunting', 'wasting', 'malnutrition', 'nutrition', '"family planning"', 'contraceptive', '"health information system"', 'DHIS2',
  '"health facility"', '"health services"', '"health system"', '"universal health coverage"', '"essential package of health services"', '"lady health"', '"community midwife"', '"cash transfer"', 'coverage', 'utilization', 'utilisation',
];

export async function findCandidates({ fromDate = '2026-01-01', used = [], max = 40 } = {}) {
  const topic = TOPICS.map(t => `ABSTRACT:${t}`).join(' OR ');
  const query = `(TITLE:"Pakistan" OR ABSTRACT:"Pakistan") AND (${topic}) AND FIRST_PDATE:[${fromDate} TO 2100-12-31] AND HAS_ABSTRACT:y AND SRC:MED`;
  // read up to 4 pages (400 newest matches) so enough service-focused studies remain after filtering
  const results = [];
  let cursor = '*';
  for (let page = 0; page < 4 && cursor; page++) {
    const url = `${EPMC}?${new URLSearchParams({ query, format: 'json', pageSize: '100', resultType: 'core', sort: 'FIRST_PDATE_D desc', cursorMark: cursor })}`;
    let res;
    for (let attempt = 0; attempt < 4; attempt++) { // Europe PMC is sometimes briefly unavailable (503)
      if (attempt) await new Promise(r => setTimeout(r, 30000 * attempt));
      try { res = await fetch(url); } catch { res = null; }
      if (res && res.ok) break;
    }
    if (!res || !res.ok) throw new Error(`Europe PMC ${res ? res.status : 'unreachable'}`);
    const d = await res.json();
    results.push(...(d.resultList?.result || []));
    cursor = d.nextCursorMark && d.nextCursorMark !== cursor && (d.resultList?.result || []).length === 100 ? d.nextCursorMark : '';
  }
  const data = { resultList: { result: results } };
  const usedSet = new Set(used.map(s => String(s).toLowerCase()));
  const out = [];
  for (const r of data.resultList?.result || []) {
    const dec = x => String(x || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    const title = dec(r.title).replace(/<\/?[a-zA-Z][^>]*>/g, '');
    const abs = dec(r.abstractText).replace(/<\/?[a-zA-Z][^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const ids = [r.pmid, r.doi].filter(Boolean).map(s => String(s).toLowerCase());
    const types = (r.pubTypeList?.pubType || []).join(' ').toLowerCase();
    if (ids.some(i => usedSet.has(i))) continue;
    // must be mainly about Pakistan, and about people (not livestock)
    const pkMentions = (abs.match(/Pakistan/g) || []).length;
    if (!/Pakistan/i.test(title) && pkMentions < 2) continue;
    if (/livestock|cattle|bovine|poultry|veterinar|lumpy skin|animal/i.test(title + ' ' + abs)) continue;
    if (/withdrawn|retract|erratum|correction|protocol/i.test(title + ' ' + types)) continue;
    if (/comment|editorial|letter|news/.test(types) && !/review|research|article/.test(types)) continue;
    if (abs.length < 600) continue;
    // need real numbers to show graphically (percentages, counts)
    if ((abs.match(/\d+(\.\d+)?\s?%/g) || []).length < 2) continue;
    const pubDate = r.firstPublicationDate || r.firstIndexDate || '';
    if (pubDate < fromDate) continue;
    out.push({
      id: r.pmid || r.doi, pmid: r.pmid, doi: r.doi, title, abstract: abs,
      journal: r.journalInfo?.journal?.title || r.bookOrReportDetails?.publisher || '',
      pubDate, authors: r.authorString || '', firstAuthor: (r.authorList?.author?.[0]?.lastName) || (r.authorString || '').split(',')[0],
      types,
    });
    if (out.length >= max) break;
  }
  // keep only studies about primary health care SERVICES (delivery, use, quality, coverage, workforce, systems),
  // not plain prevalence / risk-factor surveys of a condition
  const SERVICE = /primary health ?care|primary care|lady health worker|community health worker|community midwi|basic health unit|rural health cent|health facilit|health service|health system|health care service|healthcare service|antenatal care|prenatal care|postnatal care|skilled birth|institutional deliver|facility deliver|immuni[sz]ation coverage|vaccination coverage|zero-dose|routine immuni|family planning service|contraceptive service|DHIS|health information system|HMIS|essential package|universal health coverage|health insurance|cash transfer|nutrition programme|nutrition program|nutrition service|programme evaluation|program evaluation|implementation|intervention|quality of care|utili[sz]ation|coverage|referral|outreach|EPI\b/gi;
  const HOSPITAL = /tertiary|teaching hospital|intensive care|NICU|ICU|surgical|surgery|screening for congenital/i;
  const score = s => { const t = s.title + ' ' + s.abstract; return (t.match(SERVICE) || []).length + ((s.title.match(SERVICE) || []).length * 2) - (HOSPITAL.test(t) ? 4 : 0); };
  return out.map((s, i) => ({ s, k: score(s), i })).filter(x => x.k >= 3).sort((a, b) => b.k - a.k || a.i - b.i).map(x => x.s);
}
