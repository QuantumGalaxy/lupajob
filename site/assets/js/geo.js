// Offline city table + helpers, shared by the collector (Node) and the Jobs page (browser).
// Coordinates are approximate city centres — good enough to sort jobs by distance.

// [name, region code, country, lat, lng, aliases]
const C = [
  // United States
  ['New York', 'NY', 'US', 40.71, -74.01, 'nyc|new york city|manhattan|brooklyn'], ['Los Angeles', 'CA', 'US', 34.05, -118.24], ['Chicago', 'IL', 'US', 41.88, -87.63],
  ['Houston', 'TX', 'US', 29.76, -95.37], ['Phoenix', 'AZ', 'US', 33.45, -112.07], ['Philadelphia', 'PA', 'US', 39.95, -75.17], ['San Antonio', 'TX', 'US', 29.42, -98.49],
  ['San Diego', 'CA', 'US', 32.72, -117.16], ['Dallas', 'TX', 'US', 32.78, -96.80, 'dallas-fort worth|dfw'], ['Fort Worth', 'TX', 'US', 32.76, -97.33], ['Austin', 'TX', 'US', 30.27, -97.74],
  ['San Jose', 'CA', 'US', 37.34, -121.89], ['San Francisco', 'CA', 'US', 37.77, -122.42, 'sf|bay area|san francisco bay area'], ['Oakland', 'CA', 'US', 37.80, -122.27],
  ['Palo Alto', 'CA', 'US', 37.44, -122.14], ['Mountain View', 'CA', 'US', 37.39, -122.08], ['Sunnyvale', 'CA', 'US', 37.37, -122.04], ['Santa Clara', 'CA', 'US', 37.35, -121.96],
  ['Menlo Park', 'CA', 'US', 37.45, -122.18], ['Irvine', 'CA', 'US', 33.68, -117.83], ['Sacramento', 'CA', 'US', 38.58, -121.49], ['Seattle', 'WA', 'US', 47.61, -122.33],
  ['Bellevue', 'WA', 'US', 47.61, -122.20], ['Redmond', 'WA', 'US', 47.67, -122.12], ['Portland', 'OR', 'US', 45.52, -122.68], ['Denver', 'CO', 'US', 39.74, -104.99],
  ['Boulder', 'CO', 'US', 40.01, -105.27], ['Salt Lake City', 'UT', 'US', 40.76, -111.89], ['Las Vegas', 'NV', 'US', 36.17, -115.14], ['Boston', 'MA', 'US', 42.36, -71.06],
  ['Cambridge', 'MA', 'US', 42.37, -71.11], ['Washington', 'DC', 'US', 38.91, -77.04, 'washington dc|washington, d.c.|dc'], ['Arlington', 'VA', 'US', 38.88, -77.10],
  ['Baltimore', 'MD', 'US', 39.29, -76.61], ['Atlanta', 'GA', 'US', 33.75, -84.39], ['Miami', 'FL', 'US', 25.76, -80.19], ['Tampa', 'FL', 'US', 27.95, -82.46],
  ['Orlando', 'FL', 'US', 28.54, -81.38], ['Jacksonville', 'FL', 'US', 30.33, -81.66], ['Charlotte', 'NC', 'US', 35.23, -80.84], ['Raleigh', 'NC', 'US', 35.78, -78.64],
  ['Durham', 'NC', 'US', 35.99, -78.90], ['Nashville', 'TN', 'US', 36.16, -86.78], ['Memphis', 'TN', 'US', 35.15, -90.05], ['New Orleans', 'LA', 'US', 29.95, -90.07],
  ['Detroit', 'MI', 'US', 42.33, -83.05], ['Ann Arbor', 'MI', 'US', 42.28, -83.74], ['Columbus', 'OH', 'US', 39.96, -83.00], ['Cleveland', 'OH', 'US', 41.50, -81.69],
  ['Cincinnati', 'OH', 'US', 39.10, -84.51], ['Pittsburgh', 'PA', 'US', 40.44, -79.99], ['Indianapolis', 'IN', 'US', 39.77, -86.16], ['Minneapolis', 'MN', 'US', 44.98, -93.27],
  ['St. Louis', 'MO', 'US', 38.63, -90.20, 'saint louis'], ['Kansas City', 'MO', 'US', 39.10, -94.58], ['Milwaukee', 'WI', 'US', 43.04, -87.91], ['Omaha', 'NE', 'US', 41.26, -95.93],
  ['Oklahoma City', 'OK', 'US', 35.47, -97.52], ['Albuquerque', 'NM', 'US', 35.08, -106.65], ['Tucson', 'AZ', 'US', 32.22, -110.97], ['Scottsdale', 'AZ', 'US', 33.49, -111.93],
  ['Newark', 'NJ', 'US', 40.74, -74.17], ['Jersey City', 'NJ', 'US', 40.73, -74.08], ['Princeton', 'NJ', 'US', 40.36, -74.66], ['Stamford', 'CT', 'US', 41.05, -73.54],
  ['Hartford', 'CT', 'US', 41.76, -72.69], ['Providence', 'RI', 'US', 41.82, -71.41], ['Richmond', 'VA', 'US', 37.54, -77.44], ['Reston', 'VA', 'US', 38.96, -77.36],
  ['Louisville', 'KY', 'US', 38.25, -85.76], ['Birmingham', 'AL', 'US', 33.52, -86.80], ['Honolulu', 'HI', 'US', 21.31, -157.86], ['Anchorage', 'AK', 'US', 61.22, -149.90],
  ['Boise', 'ID', 'US', 43.62, -116.20], ['Des Moines', 'IA', 'US', 41.59, -93.62], ['Madison', 'WI', 'US', 43.07, -89.40], ['Plano', 'TX', 'US', 33.02, -96.70], ['Irving', 'TX', 'US', 32.81, -96.95],
  // Canada
  ['Toronto', 'ON', 'CA', 43.65, -79.38, 'gta|greater toronto area'], ['Mississauga', 'ON', 'CA', 43.59, -79.64], ['Brampton', 'ON', 'CA', 43.73, -79.76], ['Ottawa', 'ON', 'CA', 45.42, -75.70],
  ['Waterloo', 'ON', 'CA', 43.46, -80.52, 'kitchener-waterloo'], ['Kitchener', 'ON', 'CA', 43.45, -80.49], ['Hamilton', 'ON', 'CA', 43.26, -79.87], ['London', 'ON', 'CA', 42.98, -81.25, 'london, on|london, ontario'],
  ['Markham', 'ON', 'CA', 43.86, -79.34], ['Montreal', 'QC', 'CA', 45.50, -73.57, 'montréal'], ['Quebec City', 'QC', 'CA', 46.81, -71.21, 'québec'], ['Laval', 'QC', 'CA', 45.61, -73.71],
  ['Vancouver', 'BC', 'CA', 49.28, -123.12], ['Burnaby', 'BC', 'CA', 49.25, -122.98], ['Surrey', 'BC', 'CA', 49.19, -122.85], ['Victoria', 'BC', 'CA', 48.43, -123.37],
  ['Calgary', 'AB', 'CA', 51.05, -114.07], ['Edmonton', 'AB', 'CA', 53.55, -113.49], ['Winnipeg', 'MB', 'CA', 49.90, -97.14], ['Regina', 'SK', 'CA', 50.45, -104.62],
  ['Saskatoon', 'SK', 'CA', 52.13, -106.67], ['Halifax', 'NS', 'CA', 44.65, -63.58], ['Fredericton', 'NB', 'CA', 45.96, -66.64], ["St. John's", 'NL', 'CA', 47.56, -52.71],
  // India
  ['Bengaluru', 'KA', 'IN', 12.97, 77.59, 'bangalore|bengaluru urban'], ['Mumbai', 'MH', 'IN', 19.08, 72.88, 'bombay|navi mumbai'], ['Pune', 'MH', 'IN', 18.52, 73.86],
  ['Hyderabad', 'TG', 'IN', 17.39, 78.49, 'secunderabad'], ['Chennai', 'TN', 'IN', 13.08, 80.27, 'madras'], ['Delhi', 'DL', 'IN', 28.61, 77.21, 'new delhi|ncr|delhi ncr'],
  ['Gurugram', 'HR', 'IN', 28.46, 77.03, 'gurgaon'], ['Noida', 'UP', 'IN', 28.54, 77.39, 'greater noida'], ['Kolkata', 'WB', 'IN', 22.57, 88.36, 'calcutta'],
  ['Ahmedabad', 'GJ', 'IN', 23.02, 72.57], ['Gandhinagar', 'GJ', 'IN', 23.22, 72.65, 'gift city'], ['Surat', 'GJ', 'IN', 21.17, 72.83], ['Vadodara', 'GJ', 'IN', 22.31, 73.18, 'baroda'],
  ['Jaipur', 'RJ', 'IN', 26.91, 75.79], ['Lucknow', 'UP', 'IN', 26.85, 80.95], ['Kanpur', 'UP', 'IN', 26.45, 80.33], ['Indore', 'MP', 'IN', 22.72, 75.86], ['Bhopal', 'MP', 'IN', 23.26, 77.41],
  ['Nagpur', 'MH', 'IN', 21.15, 79.09], ['Nashik', 'MH', 'IN', 20.00, 73.79], ['Coimbatore', 'TN', 'IN', 11.02, 76.96], ['Madurai', 'TN', 'IN', 9.93, 78.12],
  ['Kochi', 'KL', 'IN', 9.93, 76.27, 'cochin|ernakulam'], ['Thiruvananthapuram', 'KL', 'IN', 8.52, 76.94, 'trivandrum'], ['Visakhapatnam', 'AP', 'IN', 17.69, 83.22, 'vizag'],
  ['Vijayawada', 'AP', 'IN', 16.51, 80.65], ['Bhubaneswar', 'OD', 'IN', 20.30, 85.82], ['Chandigarh', 'CH', 'IN', 30.73, 76.78, 'mohali|panchkula'], ['Mysuru', 'KA', 'IN', 12.30, 76.64, 'mysore'],
  ['Mangaluru', 'KA', 'IN', 12.91, 74.86, 'mangalore'], ['Patna', 'BR', 'IN', 25.59, 85.14], ['Ranchi', 'JH', 'IN', 23.34, 85.31], ['Guwahati', 'AS', 'IN', 26.14, 91.74],
  ['Dehradun', 'UK', 'IN', 30.32, 78.03], ['Ludhiana', 'PB', 'IN', 30.90, 75.86], ['Raipur', 'CG', 'IN', 21.25, 81.63], ['Goa', 'GA', 'IN', 15.50, 73.83, 'panaji|panjim'],
  ['Warangal', 'TG', 'IN', 17.97, 79.59], ['Tiruchirappalli', 'TN', 'IN', 10.79, 78.70, 'trichy'],
  // Mexico
  ['Mexico City', 'CMX', 'MX', 19.43, -99.13, 'ciudad de méxico|ciudad de mexico|cdmx|mexico df|méxico, d.f.'], ['Guadalajara', 'JAL', 'MX', 20.66, -103.35, 'zapopan'],
  ['Monterrey', 'NLE', 'MX', 25.69, -100.32, 'san pedro garza garcía|san pedro garza garcia'], ['Puebla', 'PUE', 'MX', 19.04, -98.21], ['Querétaro', 'QUE', 'MX', 20.59, -100.39, 'queretaro|santiago de querétaro'],
  ['Tijuana', 'BCN', 'MX', 32.51, -117.04], ['Mexicali', 'BCN', 'MX', 32.62, -115.45], ['León', 'GUA', 'MX', 21.12, -101.68, 'leon'], ['Ciudad Juárez', 'CHH', 'MX', 31.69, -106.42, 'juarez|ciudad juarez'],
  ['Chihuahua', 'CHH', 'MX', 28.63, -106.07], ['Mérida', 'YUC', 'MX', 20.97, -89.59, 'merida'], ['Cancún', 'ROO', 'MX', 21.16, -86.85, 'cancun'], ['Toluca', 'MEX', 'MX', 19.28, -99.66],
  ['San Luis Potosí', 'SLP', 'MX', 22.16, -100.99, 'san luis potosi'], ['Aguascalientes', 'AGU', 'MX', 21.88, -102.29], ['Saltillo', 'COA', 'MX', 25.42, -101.00],
  ['Hermosillo', 'SON', 'MX', 29.07, -110.96], ['Culiacán', 'SIN', 'MX', 24.81, -107.39, 'culiacan'], ['Morelia', 'MIC', 'MX', 19.70, -101.19], ['Veracruz', 'VER', 'MX', 19.17, -96.13],
  ['Xalapa', 'VER', 'MX', 19.54, -96.91], ['Oaxaca', 'OAX', 'MX', 17.07, -96.73], ['Torreón', 'COA', 'MX', 25.54, -103.41, 'torreon'], ['Reynosa', 'TAM', 'MX', 26.09, -98.28],
  ['Cuernavaca', 'MOR', 'MX', 18.92, -99.23], ['Villahermosa', 'TAB', 'MX', 17.99, -92.93], ['Tuxtla Gutiérrez', 'CHP', 'MX', 16.75, -93.12, 'tuxtla gutierrez'],
  ['Durango', 'DUR', 'MX', 24.03, -104.65], ['Mazatlán', 'SIN', 'MX', 23.25, -106.41, 'mazatlan'], ['Puerto Vallarta', 'JAL', 'MX', 20.65, -105.23],
];

export const CITIES = C.map(([name, region, country, lat, lng, aliases]) => ({ name, region, country, lat, lng, aliases: aliases ? aliases.split('|') : [] }));

export const REGIONS = {
  US: { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' },
  CA: { AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', NT: 'Northwest Territories', NU: 'Nunavut', YT: 'Yukon' },
  IN: { AP: 'Andhra Pradesh', AS: 'Assam', BR: 'Bihar', CG: 'Chhattisgarh', CH: 'Chandigarh', DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala', MP: 'Madhya Pradesh', MH: 'Maharashtra', OD: 'Odisha', PB: 'Punjab', RJ: 'Rajasthan', TN: 'Tamil Nadu', TG: 'Telangana', UP: 'Uttar Pradesh', UK: 'Uttarakhand', WB: 'West Bengal' },
  MX: { AGU: 'Aguascalientes', BCN: 'Baja California', CHH: 'Chihuahua', CHP: 'Chiapas', CMX: 'Ciudad de México', COA: 'Coahuila', DUR: 'Durango', GUA: 'Guanajuato', JAL: 'Jalisco', MEX: 'Estado de México', MIC: 'Michoacán', MOR: 'Morelos', NLE: 'Nuevo León', OAX: 'Oaxaca', PUE: 'Puebla', QUE: 'Querétaro', ROO: 'Quintana Roo', SIN: 'Sinaloa', SLP: 'San Luis Potosí', SON: 'Sonora', TAB: 'Tabasco', TAM: 'Tamaulipas', VER: 'Veracruz', YUC: 'Yucatán' },
};

const COUNTRY_WORDS = [
  ['US', /\b(united states|u\.s\.a?\.?|usa|us)\b/i], ['CA', /\b(canada)\b/i], ['IN', /\b(india)\b/i], ['MX', /\b(mexico|méxico)\b/i],
];
const FOREIGN = /\b(united kingdom|uk|london|england|scotland|wales|germany|deutschland|france|spain|espana|portugal|netherlands|ireland|poland|italy|sweden|switzerland|austria|belgium|denmark|norway|finland|czech|romania|ukraine|israel|singapore|australia|new zealand|japan|china|hong kong|taiwan|korea|philippines|indonesia|malaysia|vietnam|thailand|brazil|brasil|argentina|colombia|chile|peru|uruguay|costa rica|guatemala|uae|dubai|abu dhabi|saudi|qatar|egypt|nigeria|kenya|south africa|pakistan|bangladesh|sri lanka|serbia|greece|turkey|emea|apac|latam|europe|berlin|paris|amsterdam|dublin|madrid|barcelona|lisbon|warsaw|munich|zurich|stockholm|tokyo|sydney|melbourne|sao paulo|buenos aires|bogota|santiago|lima)\b/;
const AMBIG = new Set(['DE', 'AL', 'GA', 'IN', 'ME', 'MD', 'PA', 'CO', 'AR', 'ID', 'MA', 'MT', 'SD', 'NE', 'SC', 'NL', 'PE', 'NT', 'NU', 'MB', 'AB', 'ON', 'QC', 'BC', 'SK', 'NS', 'NB', 'PE', 'YT']);
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** Work out city/region/country from a free-text location like "Austin, TX", "Remote - Canada", "Bengaluru, Karnataka, India". */
export function parseLocation(text, hintCountry = null) {
  const raw = String(text || '');
  const t = fold(raw);
  const remote = /\b(remote|anywhere|work from home|wfh|distributed|remoto|home office|teletrabajo)\b/.test(t);
  let country = null;
  for (const [cc, re] of COUNTRY_WORDS) if (re.test(raw)) { country = cc; break; }
  // a known city wins (and tells us the country)
  let city = null;
  for (const c of CITIES) {
    if (country && c.country !== country) continue;
    const names = [c.name, ...c.aliases].map(fold);
    if (names.some(n => new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(t))) {
      // "London" without Ontario context is almost always London, UK
      if (c.name === 'London' && !/\b(on|ontario|canada)\b/.test(t)) continue;
      city = c; break;
    }
  }
  if (city) country = country || city.country;
  let region = city?.region || null;
  if (!city && !country && FOREIGN.test(t)) return { city: null, region: null, country: 'XX', lat: null, lng: null, remote };
  if (!region) {
    // "..., TX" / "Ontario" / "Karnataka". India and Mexico by state name only (their short codes clash with countries).
    for (const [cc, regs] of Object.entries(REGIONS)) {
      if (country && cc !== country) continue;
      for (const [code, name] of Object.entries(regs)) {
        const byName = t.includes(fold(name)) && !(cc === 'US' && code === 'GA' && /georgia \((country|tbilisi)\)|tbilisi/.test(t));
        const byCode = (cc === 'US' || cc === 'CA') && raw.includes(',') && new RegExp(`(,|\\s)${code}(\\b|$)`).test(raw) && (country || !AMBIG.has(code));
        if (byName || byCode) { region = code; country = country || cc; break; }
      }
      if (region) break;
    }
  }
  if (!country && hintCountry && (city || region || remote)) country = hintCountry;
  return { city: city?.name || null, region, country, lat: city?.lat ?? null, lng: city?.lng ?? null, remote };
}

/** Find a city the user typed. */
export function findCity(q, country = null) {
  const t = fold(q); if (!t) return [];
  return CITIES.filter(c => (!country || c.country === country) && [c.name, ...c.aliases].some(n => fold(n).startsWith(t) || fold(n).includes(' ' + t)))
    .slice(0, 8);
}

export function km(a, b) {
  if (a?.lat == null || b?.lat == null) return null;
  const R = 6371, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestCity(lat, lng, country = null) {
  let best = null, bd = Infinity;
  for (const c of CITIES) { if (country && c.country !== country) continue; const d = km({ lat, lng }, c); if (d < bd) { bd = d; best = c; } }
  return best ? { ...best, km: bd } : null;
}
