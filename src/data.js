// WachenWerk 3D – Kataloge, Preise, Quellen und Lerninhalte
// Alle Maße in Metern. Maße und Preise sind Lehr-/Modellannahmen, keine Normwerte.

export const VERSION = '1.0.0';

// Funktionskategorien steuern den Wachen-Check
export const FUNC = {
  einsatz: 'Einsatz/Fahrzeuge', unrein: 'Hygiene – unrein', rein: 'Hygiene – rein', lager: 'Lager/Logistik',
  sozial: 'Aufenthalt/Verpflegung', ruhe: 'Ruhe', sanitaer: 'Sanitär/Umkleide', verwaltung: 'Verwaltung',
  verkehr: 'Verkehrsfläche', technik: 'Gebäudetechnik', freizeit: 'Freizeit/Gesundheit', ausbildung: 'Ausbildung', aussen: 'Außenfläche',
};

// Raumtypen: name, Farbe, Funktion, Höhe (m), Preis je m² (Lehrannahme)
export const ROOMS = {
  halle:        { n: 'Fahrzeughalle', c: '#c9d6e3', f: 'einsatz', h: 4.5, g: 'Einsatz & Fahrzeuge' },
  vorbereitung: { n: 'Fahrzeug-Vor-/Nachbereitung', c: '#d3dfe8', f: 'einsatz', h: 4.5, g: 'Einsatz & Fahrzeuge' },
  waschhalle:   { n: 'Waschhalle', c: '#bcd3e6', f: 'einsatz', h: 4.5, g: 'Einsatz & Fahrzeuge' },
  werkstatt:    { n: 'Werkstatt', c: '#c7cdd6', f: 'einsatz', h: 3.2, g: 'Einsatz & Fahrzeuge' },
  desinfektion: { n: 'Desinfektionsraum', c: '#e6cfe8', f: 'unrein', h: 3.0, g: 'Hygiene' },
  schleuse:     { n: 'Hygieneschleuse', c: '#ead9ec', f: 'unrein', h: 3.0, g: 'Hygiene' },
  umk_schwarz:  { n: 'Umkleide Schwarzbereich', c: '#d9d2e6', f: 'sanitaer', sw: 'schwarz', h: 3.0, g: 'Hygiene' },
  umk_weiss:    { n: 'Umkleide Weißbereich', c: '#eef0f8', f: 'sanitaer', sw: 'weiss', h: 3.0, g: 'Hygiene' },
  waescherei:   { n: 'Wäscherei (unreine Wäsche)', c: '#e3d4ea', f: 'unrein', h: 3.0, g: 'Hygiene' },
  abfall:       { n: 'Abfallraum', c: '#d8cfc4', f: 'unrein', h: 3.0, g: 'Hygiene' },
  putz:         { n: 'Putzmittelraum', c: '#e1e1d5', f: 'technik', h: 3.0, g: 'Hygiene' },
  medlager:     { n: 'Medizinisches Materiallager', c: '#d2ecd9', f: 'rein', h: 3.0, g: 'Lager' },
  medikamente:  { n: 'Medikamentenraum', c: '#c6e6cf', f: 'rein', h: 3.0, g: 'Lager' },
  waeschelager: { n: 'Lager saubere Wäsche', c: '#ddf2e3', f: 'rein', h: 3.0, g: 'Lager' },
  o2lager:      { n: 'Sauerstofflager', c: '#d6e9f2', f: 'lager', h: 3.0, g: 'Lager' },
  lager:        { n: 'Lager allgemein', c: '#e4e0d6', f: 'lager', h: 3.0, g: 'Lager' },
  aufenthalt:   { n: 'Aufenthaltsraum', c: '#f6e4c4', f: 'sozial', h: 3.0, g: 'Personal' },
  kueche:       { n: 'Küche', c: '#f7dcb5', f: 'sozial', h: 3.0, g: 'Personal' },
  speise:       { n: 'Speiseraum', c: '#f4e2c9', f: 'sozial', h: 3.0, g: 'Personal' },
  ruhe:         { n: 'Ruheraum', c: '#d5def5', f: 'ruhe', h: 3.0, g: 'Personal' },
  wc:           { n: 'WC', c: '#d4eef0', f: 'sanitaer', h: 3.0, g: 'Sanitär' },
  dusche:       { n: 'Dusche', c: '#c8e8ec', f: 'sanitaer', h: 3.0, g: 'Sanitär' },
  sanitaer:     { n: 'Sanitärraum (WC + Dusche)', c: '#cfeaee', f: 'sanitaer', h: 3.0, g: 'Sanitär' },
  wc_bf:        { n: 'Barrierefreies WC', c: '#c3e3e8', f: 'sanitaer', h: 3.0, g: 'Sanitär' },
  wachleitung:  { n: 'Wachleitung', c: '#e8e2f0', f: 'verwaltung', h: 3.0, g: 'Verwaltung' },
  buero:        { n: 'Büro / Dokumentation', c: '#ebe6f2', f: 'verwaltung', h: 3.0, g: 'Verwaltung' },
  besprechung:  { n: 'Besprechungsraum', c: '#e6e0ee', f: 'verwaltung', h: 3.0, g: 'Verwaltung' },
  archiv:       { n: 'Archiv', c: '#dcd6e4', f: 'verwaltung', h: 3.0, g: 'Verwaltung' },
  schulung:     { n: 'Schulungsraum', c: '#f0eacc', f: 'ausbildung', h: 3.0, g: 'Ausbildung & Freizeit' },
  fitness:      { n: 'Fitnessraum', c: '#f3d6cf', f: 'freizeit', h: 3.0, g: 'Ausbildung & Freizeit' },
  gaming:       { n: 'Gaming-/TV-Raum', c: '#efd2dc', f: 'freizeit', h: 3.0, g: 'Ausbildung & Freizeit' },
  sauna:        { n: 'Sauna/Wellness', c: '#f0d9c6', f: 'freizeit', h: 3.0, g: 'Ausbildung & Freizeit' },
  flur:         { n: 'Flur', c: '#eceae6', f: 'verkehr', h: 3.0, g: 'Verkehr & Technik' },
  treppenhaus:  { n: 'Treppenhaus', c: '#e2dfda', f: 'verkehr', h: 3.0, g: 'Verkehr & Technik' },
  eingang:      { n: 'Eingang/Windfang', c: '#e7e4dc', f: 'verkehr', h: 3.0, g: 'Verkehr & Technik' },
  technik:      { n: 'Technikraum', c: '#d6d6d6', f: 'technik', h: 3.0, g: 'Verkehr & Technik' },
  server:       { n: 'Serverraum', c: '#cfd3d8', f: 'technik', h: 3.0, g: 'Verkehr & Technik' },
  terrasse:     { n: 'Terrasse', c: '#e9dcc5', f: 'aussen', out: true, h: 0, g: 'Außen' },
  grill:        { n: 'Grillplatz', c: '#e4d2b8', f: 'aussen', out: true, h: 0, g: 'Außen' },
  garten:       { n: 'Garten/Grünfläche', c: '#bcdcae', f: 'aussen', out: true, h: 0, g: 'Außen' },
  ausfahrt:     { n: 'Alarmausfahrt/Zufahrt', c: '#c9c9c9', f: 'aussen', out: true, drive: true, h: 0, g: 'Außen' },
  parkplatz:    { n: 'Parkplatz Personal', c: '#d2d2d2', f: 'aussen', out: true, h: 0, g: 'Außen' },
  muell:        { n: 'Müllplatz', c: '#cfc8bb', f: 'aussen', out: true, h: 0, g: 'Außen' },
};

// Objekte: n Name, w/d/h Maße, c Farbe, s Form, p Preis (€, Lehrannahme), t Tags, nb nicht blockierend
export const ITEMS = {
  // Fahrzeuge (Maße: typische Modellannahmen für Kastenwagen/Kofferaufbau, keine Normwerte)
  rtw: { n: 'RTW', w: 2.4, d: 7.0, h: 2.9, c: '#f5f5f5', s: 'vehicle', p: 280000, t: ['fahrzeug'], g: 'Fahrzeuge' },
  ktw: { n: 'KTW', w: 2.2, d: 6.0, h: 2.7, c: '#f5f5f5', s: 'vehicle', p: 140000, t: ['fahrzeug'], g: 'Fahrzeuge' },
  nef: { n: 'NEF', w: 2.0, d: 4.9, h: 1.9, c: '#f5f5f5', s: 'car', p: 120000, t: ['fahrzeug'], g: 'Fahrzeuge' },
  pkw: { n: 'Dienst-/Privat-PKW', w: 1.8, d: 4.5, h: 1.5, c: '#6b7f99', s: 'car', p: 0, t: ['pkw'], g: 'Fahrzeuge' },
  abgas: { n: 'Abgasabsaugung', w: 0.6, d: 0.6, h: 0.4, c: '#9aa3ad', s: 'ceiling', p: 6500, t: ['abgas'], nb: true, g: 'Fahrzeuge' },
  ladestation: { n: 'Lade-/Stromeinspeisung Fahrzeug', w: 0.5, d: 0.3, h: 1.4, c: '#2f7d4f', s: 'box', p: 2500, t: ['laden'], g: 'Fahrzeuge' },
  werkbank: { n: 'Werkbank', w: 2.0, d: 0.7, h: 0.9, c: '#8d7458', s: 'table', p: 900, g: 'Fahrzeuge' },
  hochdruck: { n: 'Hochdruckreiniger', w: 0.6, d: 0.6, h: 1.0, c: '#d6b334', s: 'box', p: 1800, g: 'Fahrzeuge' },
  // Medizin & Lager
  medschrank: { n: 'Medikamentenschrank (abschließbar)', w: 1.0, d: 0.5, h: 2.0, c: '#e9eef2', s: 'cabinet', p: 1600, t: ['medikamente', 'abschliessbar'], g: 'Medizin & Lager' },
  medkuehl: { n: 'Medikamentenkühlschrank', w: 0.6, d: 0.6, h: 1.4, c: '#f0f4f7', s: 'cabinet', p: 1400, t: ['medikamente'], g: 'Medizin & Lager' },
  regal: { n: 'Lagerregal', w: 1.2, d: 0.5, h: 2.0, c: '#a9b4bf', s: 'shelf', p: 300, t: ['lager'], g: 'Medizin & Lager' },
  regalmed: { n: 'Regal Verbrauchsmaterial', w: 1.2, d: 0.6, h: 2.0, c: '#b8d1c0', s: 'shelf', p: 450, t: ['lager', 'rein'], g: 'Medizin & Lager' },
  o2: { n: 'Sauerstoffflaschen mit Halterung', w: 1.0, d: 0.4, h: 1.5, c: '#4a87c5', s: 'cylinders', p: 700, t: ['o2'], g: 'Medizin & Lager' },
  trage: { n: 'Fahrtrage (Reserve)', w: 0.6, d: 2.0, h: 0.9, c: '#c9d1d8', s: 'bed', p: 9000, g: 'Medizin & Lager' },
  tragestuhl: { n: 'Tragestuhl', w: 0.55, d: 0.8, h: 1.0, c: '#c45151', s: 'box', p: 3500, g: 'Medizin & Lager' },
  // Hygiene
  ausguss: { n: 'Ausgussbecken', w: 0.6, d: 0.6, h: 0.9, c: '#cfd6dc', s: 'sink', p: 900, t: ['becken'], g: 'Hygiene' },
  spuele: { n: 'Edelstahl-Arbeitsfläche mit Becken', w: 2.0, d: 0.7, h: 0.9, c: '#cfd6dc', s: 'counter', p: 2500, t: ['becken', 'arbeitsflaeche'], g: 'Hygiene' },
  desinfwanne: { n: 'Desinfektionswanne', w: 1.2, d: 0.7, h: 0.9, c: '#c2ccd4', s: 'sink', p: 1800, t: ['desinfwanne'], g: 'Hygiene' },
  hdspender: { n: 'Händedesinfektionsspender', w: 0.2, d: 0.15, h: 0.3, c: '#2b8a8a', s: 'wall', p: 80, t: ['hd'], nb: true, g: 'Hygiene' },
  handwasch: { n: 'Handwaschbecken mit Spendern', w: 0.6, d: 0.45, h: 0.9, c: '#e6ecef', s: 'sink', p: 600, t: ['hw', 'hd'], g: 'Hygiene' },
  waschmaschine: { n: 'Waschmaschine (Desinfektionswaschverfahren)', w: 0.7, d: 0.7, h: 0.9, c: '#eceff1', s: 'box', p: 3500, t: ['waesche'], g: 'Hygiene' },
  trockner: { n: 'Wäschetrockner', w: 0.7, d: 0.7, h: 0.9, c: '#eceff1', s: 'box', p: 1500, g: 'Hygiene' },
  waeschesammler: { n: 'Sammelbehälter Schmutzwäsche', w: 0.6, d: 0.6, h: 0.9, c: '#9473a8', s: 'box', p: 150, t: ['schmutzwaesche'], g: 'Hygiene' },
  abfallbeh: { n: 'Abfallbehälter (getrennt)', w: 1.2, d: 0.5, h: 0.9, c: '#5d6b5f', s: 'box', p: 250, t: ['abfall'], g: 'Hygiene' },
  schutzschrank: { n: 'Schrank Schutzausrüstung', w: 1.0, d: 0.5, h: 2.0, c: '#d8e8f2', s: 'cabinet', p: 700, t: ['psa'], g: 'Hygiene' },
  swspind: { n: 'Schwarz-Weiß-Spind (getrennte Fächer)', w: 0.6, d: 0.5, h: 1.9, c: '#8a96a8', s: 'locker', p: 450, t: ['swspind', 'spind'], g: 'Hygiene' },
  // Personal & Sanitär
  spind: { n: 'Spind', w: 0.4, d: 0.5, h: 1.9, c: '#8a96a8', s: 'locker', p: 250, t: ['spind'], g: 'Sanitär & Umkleide' },
  bank: { n: 'Sitzbank', w: 1.5, d: 0.4, h: 0.45, c: '#a7825b', s: 'box', p: 200, g: 'Sanitär & Umkleide' },
  wc: { n: 'WC', w: 0.4, d: 0.7, h: 0.8, c: '#ffffff', s: 'toilet', p: 900, t: ['wc'], g: 'Sanitär & Umkleide' },
  waschbecken: { n: 'Waschbecken', w: 0.6, d: 0.45, h: 0.9, c: '#ffffff', s: 'sink', p: 500, t: ['hw'], g: 'Sanitär & Umkleide' },
  dusche: { n: 'Dusche', w: 0.9, d: 0.9, h: 2.1, c: '#d8eef3', s: 'shower', p: 2200, t: ['dusche'], nb: true, g: 'Sanitär & Umkleide' },
  // Aufenthalt & Küche
  kuechenzeile: { n: 'Küchenzeile', w: 3.0, d: 0.65, h: 0.9, c: '#e8d8bd', s: 'counter', p: 8000, t: ['kueche'], g: 'Aufenthalt & Küche' },
  kuehlschrank: { n: 'Kühlschrank (Lebensmittel)', w: 0.6, d: 0.65, h: 1.8, c: '#f0f0f0', s: 'cabinet', p: 900, t: ['lebensmittel'], g: 'Aufenthalt & Küche' },
  esstisch: { n: 'Esstisch (6 Plätze)', w: 1.8, d: 0.9, h: 0.75, c: '#b88a5a', s: 'table', p: 900, g: 'Aufenthalt & Küche' },
  stuhl: { n: 'Stuhl', w: 0.45, d: 0.5, h: 0.9, c: '#6f5a46', s: 'chair', p: 120, g: 'Aufenthalt & Küche' },
  sofa: { n: 'Sofa', w: 2.2, d: 0.95, h: 0.85, c: '#7c6a8a', s: 'sofa', p: 1100, t: ['sitz'], g: 'Aufenthalt & Küche' },
  sessel: { n: 'Sessel', w: 0.9, d: 0.9, h: 0.9, c: '#7c6a8a', s: 'sofa', p: 500, g: 'Aufenthalt & Küche' },
  couchtisch: { n: 'Couchtisch', w: 1.2, d: 0.6, h: 0.45, c: '#9b7653', s: 'table', p: 250, g: 'Aufenthalt & Küche' },
  tv: { n: 'Fernseher an der Wand', w: 1.4, d: 0.1, h: 0.8, c: '#1f2937', s: 'wall', p: 900, nb: true, g: 'Aufenthalt & Küche' },
  alarmmonitor: { n: 'Alarm-/Statusmonitor', w: 0.9, d: 0.1, h: 0.55, c: '#0f766e', s: 'wall', p: 1500, t: ['alarm'], nb: true, g: 'Aufenthalt & Küche' },
  teppich: { n: 'Teppich', w: 2.0, d: 1.4, h: 0.02, c: '#b9a18a', s: 'flat', p: 200, nb: true, g: 'Aufenthalt & Küche' },
  pflanze: { n: 'Zimmerpflanze', w: 0.5, d: 0.5, h: 1.2, c: '#3f7f4a', s: 'plant', p: 80, g: 'Aufenthalt & Küche' },
  // Ruhe & Büro
  bett: { n: 'Bett', w: 1.0, d: 2.1, h: 0.5, c: '#7b93c4', s: 'bed', p: 700, t: ['bett'], g: 'Ruhe & Büro' },
  nachttisch: { n: 'Nachttisch', w: 0.45, d: 0.4, h: 0.55, c: '#a07c58', s: 'box', p: 120, g: 'Ruhe & Büro' },
  kleiderschrank: { n: 'Kleiderschrank', w: 1.0, d: 0.6, h: 2.0, c: '#c2a27f', s: 'cabinet', p: 500, g: 'Ruhe & Büro' },
  schreibtisch: { n: 'Schreibtisch mit PC', w: 1.6, d: 0.8, h: 0.75, c: '#cdb391', s: 'desk', p: 1800, t: ['arbeitsplatz'], g: 'Ruhe & Büro' },
  buerostuhl: { n: 'Bürostuhl', w: 0.6, d: 0.6, h: 1.0, c: '#2f3a48', s: 'chair', p: 300, g: 'Ruhe & Büro' },
  aktenschrank: { n: 'Aktenschrank (abschließbar)', w: 1.0, d: 0.45, h: 2.0, c: '#b5bcc5', s: 'cabinet', p: 600, t: ['abschliessbar', 'akten'], g: 'Ruhe & Büro' },
  besprechungstisch: { n: 'Besprechungstisch (8 Plätze)', w: 2.4, d: 1.1, h: 0.75, c: '#b88a5a', s: 'table', p: 1500, g: 'Ruhe & Büro' },
  tresor: { n: 'Tresor (z. B. BtM)', w: 0.6, d: 0.6, h: 1.0, c: '#5b6470', s: 'box', p: 2500, t: ['abschliessbar', 'medikamente'], g: 'Ruhe & Büro' },
  // Freizeit & Außen
  laufband: { n: 'Laufband', w: 0.9, d: 2.0, h: 1.4, c: '#3b4554', s: 'box', p: 3500, t: ['fitness'], g: 'Freizeit & Außen' },
  ergometer: { n: 'Ergometer', w: 0.6, d: 1.2, h: 1.3, c: '#3b4554', s: 'box', p: 1500, t: ['fitness'], g: 'Freizeit & Außen' },
  kraftstation: { n: 'Kraftstation', w: 1.8, d: 1.4, h: 2.1, c: '#4b5563', s: 'frame', p: 3000, t: ['fitness'], g: 'Freizeit & Außen' },
  kicker: { n: 'Tischkicker', w: 1.4, d: 0.75, h: 0.9, c: '#2f6f3e', s: 'table', p: 700, g: 'Freizeit & Außen' },
  billard: { n: 'Billardtisch', w: 2.5, d: 1.4, h: 0.8, c: '#1f6f43', s: 'table', p: 3500, g: 'Freizeit & Außen' },
  konsole: { n: 'Spielkonsole mit TV', w: 1.6, d: 0.45, h: 0.6, c: '#1f2937', s: 'box', p: 1500, g: 'Freizeit & Außen' },
  grill: { n: 'Gasgrill', w: 1.3, d: 0.6, h: 1.1, c: '#363b42', s: 'box', p: 900, t: ['grill'], g: 'Freizeit & Außen' },
  gartentisch: { n: 'Gartentisch mit Stühlen', w: 2.0, d: 1.8, h: 0.75, c: '#9c7b55', s: 'table', p: 800, g: 'Freizeit & Außen' },
  liegestuhl: { n: 'Liegestuhl', w: 0.7, d: 1.9, h: 0.4, c: '#d7b27c', s: 'box', p: 150, g: 'Freizeit & Außen' },
  baum: { n: 'Baum', w: 2.5, d: 2.5, h: 6.0, c: '#3d7a3d', s: 'tree', p: 400, g: 'Freizeit & Außen' },
  strauch: { n: 'Strauch', w: 1.2, d: 1.2, h: 1.2, c: '#4f8f4f', s: 'plant', p: 60, g: 'Freizeit & Außen' },
  fahrrad: { n: 'Fahrradständer', w: 2.5, d: 0.8, h: 0.8, c: '#7d8791', s: 'frame', p: 600, g: 'Freizeit & Außen' },
  // Technik, Sicherheit, Verbindungen
  feuerloescher: { n: 'Feuerlöscher', w: 0.3, d: 0.2, h: 0.6, c: '#c62828', s: 'wall', p: 120, t: ['feuerloescher'], nb: true, g: 'Technik & Verbindung' },
  serverschrank: { n: 'Server-/Netzwerkschrank', w: 0.8, d: 0.8, h: 2.0, c: '#2b3138', s: 'cabinet', p: 6000, g: 'Technik & Verbindung' },
  heizung: { n: 'Heizungsanlage', w: 1.0, d: 0.8, h: 1.8, c: '#c9c9c9', s: 'box', p: 15000, g: 'Technik & Verbindung' },
  notstrom: { n: 'Notstromversorgung', w: 1.5, d: 0.9, h: 1.5, c: '#5f7f3f', s: 'box', p: 25000, t: ['notstrom'], g: 'Technik & Verbindung' },
  treppe: { n: 'Treppe (verbindet Geschosse)', w: 1.2, d: 3.6, h: 3.0, c: '#b0a898', s: 'stairs', p: 12000, t: ['vertikal'], nb: true, g: 'Technik & Verbindung' },
  aufzug: { n: 'Aufzug (verbindet Geschosse)', w: 1.6, d: 1.6, h: 3.0, c: '#9aa5b1', s: 'lift', p: 60000, t: ['vertikal'], nb: true, g: 'Technik & Verbindung' },
};

// Öffnungen
export const OPENINGS = {
  tuer: { n: 'Tür', w: 1.0, h: 2.1, p: 900, walk: true },
  doppeltuer: { n: 'Doppeltür', w: 1.8, h: 2.1, p: 2000, walk: true },
  tor: { n: 'Hallentor', w: 3.5, h: 4.0, p: 9000, walk: true, drive: true },
  fenster: { n: 'Fenster', w: 1.5, h: 1.3, p: 900, walk: false },
};

// Schnellbau: Raum plus Möbel (relative Position in m, Tür an Seite s: n/e/s/w mit Versatz o)
export const QUICK = [
  { id: 'q_halle2', n: 'Fahrzeughalle für 2 Fahrzeuge', room: 'halle', w: 9, d: 12, items: [['rtw', 1.3, 2.5], ['rtw', 5.3, 2.5], ['abgas', 2.2, 9.6], ['abgas', 6.2, 9.6], ['ladestation', 0.2, 1.0], ['hdspender', 8.7, 11.5]], doors: [['tor', 'n', 1.0], ['tor', 'n', 5.0], ['tuer', 's', 7.5]] },
  { id: 'q_desinf', n: 'Desinfektionsraum', room: 'desinfektion', w: 4, d: 4, items: [['spuele', 0.1, 0.1], ['ausguss', 3.3, 0.1], ['desinfwanne', 0.1, 3.2], ['hdspender', 3.7, 3.7], ['schutzschrank', 2.9, 3.4], ['abfallbeh', 2.7, 1.2]], doors: [['tuer', 'w', 1.5]] },
  { id: 'q_umk', n: 'Umkleide mit Schwarz-Weiß-Spinden', room: 'umk_schwarz', w: 4, d: 4.5, items: [['swspind', 0.1, 0.1], ['swspind', 0.75, 0.1], ['swspind', 1.4, 0.1], ['swspind', 2.05, 0.1], ['bank', 1.0, 2.5], ['waeschesammler', 3.3, 3.8]], doors: [['tuer', 's', 0.5]] },
  { id: 'q_ruhe', n: 'Einzelruheraum', room: 'ruhe', w: 3, d: 3.5, items: [['bett', 0.1, 0.1], ['nachttisch', 1.2, 0.1], ['kleiderschrank', 1.9, 2.8]], doors: [['tuer', 's', 0.6]] },
  { id: 'q_kueche', n: 'Küche mit Essplatz', room: 'kueche', w: 4.5, d: 4, items: [['kuechenzeile', 0.1, 0.1], ['kuehlschrank', 3.6, 0.1], ['esstisch', 1.4, 2.2]], doors: [['tuer', 's', 3.2]] },
  { id: 'q_aufenthalt', n: 'Aufenthaltsraum', room: 'aufenthalt', w: 5, d: 4.5, items: [['sofa', 0.2, 0.2], ['couchtisch', 0.7, 1.5], ['tv', 1.0, 4.35], ['alarmmonitor', 3.0, 0.05], ['pflanze', 4.3, 0.2]], doors: [['tuer', 's', 3.8]] },
  { id: 'q_sanitaer', n: 'Sanitärraum (WC + Dusche)', room: 'sanitaer', w: 3, d: 3, items: [['wc', 0.2, 0.1], ['waschbecken', 1.0, 0.1], ['dusche', 2.0, 2.0]], doors: [['tuer', 's', 0.2]] },
  { id: 'q_medlager', n: 'Medizinisches Materiallager', room: 'medlager', w: 3.5, d: 3.5, items: [['regalmed', 0.1, 0.1], ['regalmed', 1.4, 0.1], ['medschrank', 0.1, 2.9], ['medkuehl', 1.2, 2.8]], doors: [['tuer', 'e', 1.3]] },
  { id: 'q_buero', n: 'Wachleitung', room: 'wachleitung', w: 3.5, d: 3.5, items: [['schreibtisch', 0.3, 0.2], ['buerostuhl', 0.8, 1.05], ['aktenschrank', 2.4, 2.9]], doors: [['tuer', 's', 0.4]] },
  { id: 'q_fitness', n: 'Fitnessraum', room: 'fitness', w: 5, d: 4, items: [['laufband', 0.2, 0.2], ['ergometer', 1.4, 0.2], ['kraftstation', 3.0, 0.2]], doors: [['tuer', 's', 0.5]] },
  { id: 'q_gaming', n: 'Gaming-/TV-Raum', room: 'gaming', w: 4, d: 4, items: [['sofa', 0.9, 2.8], ['konsole', 1.2, 0.1], ['kicker', 1.3, 1.4]], doors: [['tuer', 'e', 2.8]] },
  { id: 'q_flur', n: 'Flur 2 × 10 m', room: 'flur', w: 2, d: 10, items: [['feuerloescher', 0.05, 5]], doors: [] },
  { id: 'q_terrasse', n: 'Terrasse mit Grill', room: 'terrasse', w: 6, d: 4, items: [['gartentisch', 0.5, 0.5], ['grill', 4.2, 0.4]], doors: [] },
  { id: 'q_ausfahrt', n: 'Alarmausfahrt 10 × 8 m', room: 'ausfahrt', w: 10, d: 8, items: [], doors: [] },
];

// Fahrzeugnormen (B.02.05) – Zuordnungsaufgabe
export const VEHICLE_TASK = [
  { v: 'rtw', name: 'Rettungswagen (RTW)', norm: 'EN1789', type: 'C', explain: 'Der RTW ist in der DIN EN 1789 als Krankenkraftwagen Typ C („Rettungswagen“) beschrieben: ausgelegt für Transport, Erstversorgung und Überwachung von Notfallpatienten. Die Norm legt u. a. Anforderungen an Patientenraum, Konstruktion, Prüfung und Ausstattung fest.' },
  { v: 'ktw', name: 'Krankentransportwagen (KTW)', norm: 'EN1789', type: 'A|B', explain: 'Krankentransportwagen werden in der DIN EN 1789 als Typ A (A1 für einen, A2 für einen oder mehrere Patienten) oder als Typ B („Notfallkrankenwagen“) beschrieben. Welcher Typ vorgehalten wird, legt der Träger bzw. die regionale Vorgabe fest – in Bayern gemäß lokaler Vorgabe/ÄLRD prüfen.' },
  { v: 'nef', name: 'Notarzteinsatzfahrzeug (NEF)', norm: '75079', type: '-', explain: 'Das NEF transportiert keine Patienten und ist deshalb kein Krankenkraftwagen nach DIN EN 1789. Für Notarzteinsatzfahrzeuge gilt die nationale DIN 75079.' },
];
export const NORM_OPTIONS = [['', '– wählen –'], ['EN1789', 'DIN EN 1789'], ['75079', 'DIN 75079'], ['13049', 'DIN 13049'], ['1865', 'DIN EN 1865']];
export const TYPE_OPTIONS = [['', '– wählen –'], ['A1', 'Typ A1'], ['A2', 'Typ A2'], ['B', 'Typ B'], ['C', 'Typ C'], ['-', 'kein Typ nach EN 1789']];

// Quellen (öffentlich einsehbare Seiten; Normtexte selbst sind kostenpflichtig)
export const SRC = {
  din13049: { t: 'DIN 13049:2023-03 Rettungswachen – Bemessungs- und Planungsgrundlage', u: 'https://www.dinmedia.de/de/norm/din-13049/362000113' },
  en1789: { t: 'DIN EN 1789:2024-07 Rettungsdienstfahrzeuge und deren Ausrüstung – Krankenkraftwagen', u: 'https://www.dinmedia.de/de/norm/din-en-1789/375087483' },
  din75079: { t: 'DIN 75079:2025-04 Notarzt-Einsatzfahrzeuge (NEF)', u: 'https://www.dinmedia.de/de/norm/din-75079/388433461' },
  din: { t: 'DIN e. V.: Normen und Recht', u: 'https://www.din.de/de/ueber-normen-und-standards/normen-und-recht' },
  trba250: { t: 'TRBA 250 Biologische Arbeitsstoffe im Gesundheitswesen und in der Wohlfahrtspflege', u: 'https://www.baua.de/DE/Angebote/Regelwerk/TRBA/TRBA-250' },
  asr18: { t: 'ASR A1.8 Verkehrswege', u: 'https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A1-8' },
  asr23: { t: 'ASR A2.3 Fluchtwege und Notausgänge', u: 'https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A2-3' },
  asr22: { t: 'ASR A2.2 Maßnahmen gegen Brände', u: 'https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A2-2' },
  asr41: { t: 'ASR A4.1 Sanitärräume', u: 'https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A4-1' },
  asr42: { t: 'ASR A4.2 Pausen- und Bereitschaftsräume', u: 'https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A4-2.html' },
  trgs554: { t: 'TRGS 554 Abgase von Dieselmotoren', u: 'https://www.baua.de/DE/Angebote/Regelwerk/TRGS/TRGS-554' },
  srd_desinf: { t: 'Sicherer Rettungsdienst: Desinfektionsbereich', u: 'https://sicherer-rettungsdienst.de/rettungswache/rettungswache/desinfektionsbereich' },
  srd_sw: { t: 'Sicherer Rettungsdienst: Sanitär- und Umkleideräume', u: 'https://www.sicherer-rettungsdienst.de/rettungswache/rettungswache/sanitaer-umkleideraeume' },
  modell: { t: 'WachenWerk-Lehrannahme (kein Normwert)', u: '' },
};

// Normen-Kompass: kurze Lernkarten
export const COMPASS = [
  { h: 'Was ist eine Norm?', b: 'Eine Norm ist eine schriftlich festgelegte, allgemein anerkannte Regel für ein Produkt, eine Dienstleistung oder ein Verfahren. Sie entsteht im Konsens: Hersteller, Anwender, Behörden, Wissenschaft und Prüfstellen erarbeiten sie gemeinsam in Normenausschüssen. Ziel sind Sicherheit, Qualität, Austauschbarkeit und eine gemeinsame Sprache.', q: 'Warum ist es für einen Patienten wichtig, dass jede Trage in jedes Fahrzeug passt?', s: ['din'] },
  { h: 'DIN, EN, ISO', b: 'DIN ist das Deutsche Institut für Normung e. V. in Berlin. Eine reine „DIN“ gilt national. „DIN EN“ ist eine europäische Norm (CEN), die Deutschland unverändert übernommen hat; nationale Normen zum selben Thema müssen dann zurückgezogen werden. „DIN EN ISO“ ist eine internationale Norm, die zugleich europäisch und deutsch übernommen wurde.', q: 'Was bedeutet es für einen Hersteller, wenn eine Norm als DIN EN erscheint?', s: ['din'] },
  { h: 'Sind Normen Pflicht?', b: 'Normen sind zunächst Empfehlungen privater Regelsetzer. Verbindlich werden sie, wenn ein Gesetz, eine Verordnung, ein Vertrag oder eine Ausschreibung auf sie verweist. Sie gelten häufig als „anerkannte Regeln der Technik“. Gesetze (z. B. Arbeitsschutzgesetz, BayRDG), Verordnungen (z. B. Arbeitsstättenverordnung) und Technische Regeln (ASR, TRBA) sind davon zu unterscheiden.', q: 'Wer kann eine Rettungswache dazu verpflichten, nach DIN 13049 zu bauen?', s: ['din'] },
  { h: 'DIN EN 1789 – Krankenkraftwagen', b: 'Die europäische Norm DIN EN 1789 beschreibt Anforderungen an Konstruktion, Prüfung, Leistung und Ausstattung von Krankenkraftwagen, besonders an den Patientenraum. Sie unterscheidet Typ A (Krankentransportwagen; A1 für einen, A2 für einen oder mehrere Patienten), Typ B (Notfallkrankenwagen) und Typ C (Rettungswagen). Aktuelle Ausgabe: 2024-07.', q: 'Warum braucht ein Typ C einen größeren Patientenraum als ein Typ A?', s: ['en1789'] },
  { h: 'DIN 75079 – NEF', b: 'Das Notarzteinsatzfahrzeug bringt Notärztin oder Notarzt und Ausrüstung zum Einsatzort, transportiert aber keine Patienten. Deshalb gilt nicht die DIN EN 1789, sondern die nationale DIN 75079 (aktuelle Ausgabe 2025-04).', q: 'Welche Folgen hat es für die Planung der Halle, wenn NEF und RTW unterschiedlich groß sind?', s: ['din75079'] },
  { h: 'Vorgaben des ÄLRD', b: 'Die Ärztliche Leitung Rettungsdienst (ÄLRD) legt im Rettungsdienstbereich medizinische Vorgaben fest, etwa zu Medikamenten, Ausstattung und Algorithmen (in Bayern auf Grundlage des BayRDG). Diese Vorgaben sind regional verschieden. WachenWerk kennzeichnet sie deshalb als „gemäß lokaler Vorgabe/ÄLRD“ und gibt keine Inhalte vor.', q: 'Welche Ausstattung auf Ihrer Wache wird durch den ÄLRD und nicht durch eine Norm bestimmt?', s: [] },
  { h: 'DIN 13049 – Rettungswachen', b: 'DIN 13049 (Ausgabe 2023-03) ist die Bemessungs- und Planungsgrundlage für Rettungswachen. Laut öffentlichem Inhaltsverzeichnis enthält sie Anforderungen an Grundstück und Technik, an die Räume einschließlich Fahrzeughalle, an Außenanlagen sowie Tabellen zum Raum- und Flächenbedarf, abhängig von Fahrzeugart und Vorhaltezeit. Die konkreten Werte stehen im (kostenpflichtigen) Normtext; WachenWerk verwendet sie nicht.', q: 'Welche Angaben braucht man, bevor man die Größe einer Wache bestimmen kann?', s: ['din13049'] },
  { h: 'Hygiene: rein und unrein', b: 'Benutztes, möglicherweise kontaminiertes Material („unrein“) und aufbereitetes oder neues Material („rein“) sollen sich auf ihren Wegen nicht begegnen. Kontaminiertes Material gehört auf kurzem Weg von der Halle in den Desinfektionsbereich, ohne durch Küche, Aufenthalts- oder Ruheräume zu führen. Grundlage für den Arbeitsschutz ist die TRBA 250.', q: 'Wie gelangt eine benutzte Vakuummatratze bei Ihnen von der Halle zur Aufbereitung?', s: ['trba250', 'srd_desinf'] },
  { h: 'Schwarz-Weiß-Trennung', b: 'Getragene Einsatzkleidung (schwarz) und Privatkleidung bzw. saubere Kleidung (weiß) werden getrennt aufbewahrt, damit Krankheitserreger nicht in den privaten oder sozialen Bereich gelangen. Pausen- und Bereitschaftsräume sollen nicht mit kontaminierter Schutzkleidung betreten werden. Umsetzung: getrennte Umkleiden oder Spinde mit getrennten Fächern, Duschmöglichkeit dazwischen.', q: 'In welcher Reihenfolge gehen Sie nach einem Infektionstransport durch Ihre Wache?', s: ['trba250', 'srd_sw'] },
  { h: 'Arbeitsstätten: ASR', b: 'Die Technischen Regeln für Arbeitsstätten (ASR) konkretisieren die Arbeitsstättenverordnung, z. B. zu Verkehrswegen (A1.8), Fluchtwegen und Notausgängen (A2.3), Brandschutz (A2.2), Sanitärräumen (A4.1) und Pausen- und Bereitschaftsräumen (A4.2). Wer sie einhält, kann davon ausgehen, die Verordnung zu erfüllen (Vermutungswirkung).', q: 'Was passiert im Brandfall, wenn ein Sofa vor der einzigen Tür zum Flur steht?', s: ['asr18', 'asr23', 'asr41', 'asr42'] },
  { h: 'Fahrzeughalle', b: 'In der Halle werden Fahrzeuge abgestellt, ausgerüstet, geladen und vor- bzw. nachbereitet. Wichtig sind ausreichende Bewegungsflächen um das Fahrzeug (Türen öffnen, Trage entnehmen), unabhängige Ausfahrten, die Ableitung von Dieselabgasen (TRGS 554), Stromeinspeisung für Geräte und Kühlschränke sowie Händehygiene direkt am Fahrzeug.', q: 'Warum sollten Fahrzeuge sich bei einer Alarmierung nicht gegenseitig zuparken?', s: ['din13049', 'trgs554'] },
];

// Preise (Lehrannahmen, Preisstand 2026, keine DIN-276-Kostenermittlung)
export const PRICES = { building: 2400, hall: 1700, outside: 140, driveway: 110, stand: 'Lehrannahme Stand 12/2026, nicht marktvalidiert' };
