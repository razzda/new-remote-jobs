const CODES = 'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FO FR GA GB GD GE GG GH GI GL GM GN GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW'.split(' ');
export const plain = s => String(s ?? '').toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const english = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = code => { try { return english.of(code); } catch { return code; } };

const NAMES = new Map(Object.entries({ uk: 'GB', england: 'GB', scotland: 'GB', wales: 'GB', 'northern ireland': 'GB', 'great britain': 'GB', usa: 'US', 'u s': 'US', 'u s a': 'US', 'united states of america': 'US', america: 'US', holland: 'NL', 'the netherlands': 'NL', danmark: 'DK', deutschland: 'DE', osterreich: 'AT', schweiz: 'CH', suisse: 'CH', espana: 'ES', italia: 'IT', sverige: 'SE', norge: 'NO', suomi: 'FI', nederland: 'NL', belgie: 'BE', belgique: 'BE', polska: 'PL', brasil: 'BR', 'czech republic': 'CZ', turkey: 'TR', uae: 'AE', 'ivory coast': 'CI', 'hong kong': 'HK', macau: 'MO', 'viet nam': 'VN', korea: 'KR', 'republic of korea': 'KR', 'russian federation': 'RU', maroc: 'MA', slovensko: 'SK', magyarorszag: 'HU', eire: 'IE', 'republic of ireland': 'IE' }));
for (const c of CODES) NAMES.set(plain(countryName(c)), c);
/** A country as a buyer or a job board writes it: "Germany", "DE", "usa". */
export const countryCode = text => { const t = String(text ?? '').trim(), up = t.toUpperCase(); return NAMES.get(plain(t)) ?? (up === 'UK' ? 'GB' : CODES.includes(up) ? up : null); };

const REGIONS = {
  europe: 'AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK',
  eu: 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK',
  nordics: 'DK FI FO GL IS NO SE', scandinavia: 'DK NO SE', dach: 'DE AT CH', benelux: 'BE NL LU',
  'north america': 'US CA MX', 'latin america': 'AR BO BR BZ CL CO CR CU DO EC GT GY HN HT JM MX NI PA PE PR PY SR SV TT UY VE', 'middle east': 'AE BH IL IQ IR JO KW LB OM PS QA SA SY TR YE',
  asia: 'BD BN BT CN HK ID IN JP KG KH KR KZ LA LK MM MN MO MV MY NP PH PK SG TH TJ TM TW UZ VN', oceania: 'AU FJ NZ PG',
  africa: 'AO BF BI BJ BW CD CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS SZ TD TG TN TZ UG ZA ZM ZW',
};
Object.assign(REGIONS, { 'european union': REGIONS.eu, nordic: REGIONS.nordics, latam: REGIONS['latin america'], apac: `${REGIONS.asia} ${REGIONS.oceania}`, emea: `${REGIONS.europe} ${REGIONS['middle east']} ${REGIONS.africa}` });
/** The country codes of a region such as "Europe" or "Nordics", or null. */
export const regionCodes = text => REGIONS[plain(text)]?.split(' ') ?? null;
