// Approximate town positions for ranking by distance. A branch can override
// them with its own `lat` and `lng`; a church we cannot place is left unranked.
const CHURCH_PLACES = [
  ['chadwell|romford|rm6', 51.5712, 0.1318],
  ['chelmsford|cm1', 51.764, 0.472],
  ['harlow', 51.7727, 0.1024],
  ['basildon|ss16', 51.569, 0.453],
  ['south-london|south london|bexleyheath|da6', 51.456, 0.14],
  ['southend', 51.5406, 0.7077],
];
export function churchPosition(branch) {
  const lat = parseFloat(branch.lat), lng = parseFloat(branch.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  const text = [branch.slug, branch.name, branch.address].filter(Boolean).join(' ').toLowerCase();
  const place = CHURCH_PLACES.find(([names]) => names.split('|').some((name) => text.includes(name)));
  return place ? [place[1], place[2]] : null;
}
export function milesBetween(from, to) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const a = Math.sin(radians(to[0] - from[0]) / 2) ** 2 +
    Math.cos(radians(from[0])) * Math.cos(radians(to[0])) * Math.sin(radians(to[1] - from[1]) / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export function milesLabel(miles) {
  const value = miles < 10 ? miles.toFixed(1).replace(/\.0$/, '') : String(Math.round(miles));
  return value + (value === '1' ? ' mile' : ' miles');
}
export function rankChurches(here, branches) {
  return branches
    .map((branch) => ({ branch, place: churchPosition(branch) }))
    .filter((item) => item.place)
    .map((item) => ({ branch: item.branch, miles: milesBetween(here, item.place) }))
    .sort((a, b) => a.miles - b.miles);
}
