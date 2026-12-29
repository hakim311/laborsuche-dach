// Empfänger für "Fehler melden". Leer: Meldung als Issue im GitHub-Projekt (braucht ein GitHub-Konto)
const REPORT_EMAIL = "";
const REPORT_ISSUES = "https://github.com/hakim311/laborsuche-dach/issues/new";

const SELF_PAY = {
  yes: "Selbstzahler möglich",
  no: "Keine Selbstzahler",
  unclear: "Selbstzahler: bitte erfragen",
};

const REFERRAL = { true: ", ohne Überweisung", false: ", mit Überweisung" };

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const DAY_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
// Tage, an denen in allen drei Ländern oft andere Zeiten gelten (Monat-Tag)
const SPECIAL_DAYS = ["01-01", "12-24", "12-25", "12-26", "12-31"];

// So lange bleibt ein Anbieter sichtbar, wenn die tägliche Prüfung seine Quelle nicht mehr bestätigt
const HIDE_AFTER_DAYS = 14;

const $ = (selector) => document.querySelector(selector);
const state = { providers: [], categories: [], services: new Map(), markers: new Map(), position: null, checks: {} };

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const euro = (p) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: p.currency }).format(p.amount);
// "münchen", "Muenchen" und "MÜNCHEN" sollen dasselbe finden
const normalize = (text) =>
  text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

// Farbe und Form kommen aus den Daten. Ein Anbieter zeigt die Farbe seiner ersten Kategorie.
const category = (id) => state.categories.find((c) => c.id === id);
const symbol = (id, className) =>
  `<i class="${className} ${category(id).shape}" style="background:${category(id).color}"></i>`;

// Der Ring zeigt den Anteil jeder Kategorie an der Gruppe
function clusterIcon(c) {
  const markers = c.getAllChildMarkers();
  let end = 0;
  const parts = state.categories.map(({ id, color }) => {
    const start = end;
    end += (markers.filter((m) => m.options.category === id).length / markers.length) * 100;
    return `${color} ${start}% ${end}%`;
  });
  return L.divIcon({
    className: "cluster", iconSize: [38, 38],
    html: `<div style="background:conic-gradient(${parts.join(",")})"><span>${markers.length}</span></div>`,
  });
}

const map = L.map("map", { maxZoom: 19 }).setView([49.5, 10.8], 6);
// Fasst nahe Pins zusammen und fächert Pins an derselben Adresse auf
const cluster = L.markerClusterGroup({
  maxClusterRadius: 38, showCoverageOnHover: false, animate: false,
  iconCreateFunction: clusterIcon,
}).addTo(map);

// "08:00-13:00" -> "8:00–13:00"
const formatRanges = (ranges) =>
  ranges.length ? ranges.map((r) => r.replace(/(^|-)0/g, "$1").replace("-", "–")).join(", ") : "geschlossen";

// Heutige Zeiten eines Anbieters. null = keine geprüften Öffnungszeiten vorhanden
function openingToday(p, now = new Date()) {
  const hours = p.extensions?.openingHours;
  if (!hours) return null;
  // Alle Anbieter liegen in derselben Zeitzone, das Gerät des Nutzers vielleicht nicht
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin", weekday: "short", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(now).map((x) => [x.type, x.value]));
  if (SPECIAL_DAYS.includes(`${part.month}-${part.day}`)) {
    return { open: false, text: "Heute evtl. geänderte Öffnungszeiten, bitte anrufen" };
  }
  const ranges = hours[part.weekday.toLowerCase()];
  const time = `${part.hour}:${part.minute}`;
  const open = ranges.some((r) => r.slice(0, 5) <= time && time < r.slice(6));
  if (!ranges.length) return { open, text: "Heute geschlossen" };
  return { open, text: `Heute ${formatRanges(ranges)} Uhr, ${open ? "jetzt geöffnet" : "jetzt geschlossen"}` };
}

const formatDate = (day) => new Date(day).toLocaleDateString("de-DE", { timeZone: "UTC" });

function hoursHtml(p) {
  const today = openingToday(p);
  if (!today) return `<p><a href="${escapeHtml(p.contact.website)}" target="_blank" rel="noopener">Öffnungszeiten auf der Website ansehen</a></p>`;
  const { source, ...hours } = p.extensions.openingHours;
  return `<details><summary class="${today.open ? "open" : "closed"}">${today.text}</summary>
    <ul>${DAYS.map((d, i) => `<li><span>${DAY_LABELS[i]}</span><span>${formatRanges(hours[d])}</span></li>`).join("")}</ul>
    <p class="source">An Feiertagen abweichend. <a href="${escapeHtml(source)}" target="_blank" rel="noopener">Quelle</a></p></details>`;
}

function routeUrl({ address }) {
  const destination = `${address.street}, ${address.zip} ${address.city}, ${address.country}`;
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination })}`;
}

function reportUrl(p) {
  const title = `Fehler melden: ${p.name}`;
  const body = `Eintrag: ${p.name} (${p.id})\n\nWas stimmt nicht?\n`;
  // encodeURIComponent, weil Mailprogramme "+" nicht als Leerzeichen lesen
  const query = (subject) => `${subject}=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  return REPORT_EMAIL ? `mailto:${REPORT_EMAIL}?${query("subject")}` : `${REPORT_ISSUES}?${query("title")}`;
}

function popupHtml(p) {
  const { street, zip, city, country } = p.address;
  const prices = p.prices
    .map((x) => `<li><span>${escapeHtml(x.label)}</span><b>${euro(x)}</b></li>`).join("");
  const phone = p.contact.phone
    ? `<a href="tel:${escapeHtml(p.contact.phone.replace(/[^+\d]/g, ""))}">${escapeHtml(p.contact.phone)}</a><br>` : "";
  const confirmed = state.checks[p.id];
  return `<h2>${escapeHtml(p.name)}</h2>
    <div>${p.services.map((s) => escapeHtml(state.services.get(s).label)).join(", ")}</div>
    <b class="${p.selfPay}">${SELF_PAY[p.selfPay]}${REFERRAL[p.withoutReferral] ?? ""}</b>
    ${p.indicationRequired ? "<div>Medizinischer Grund nötig (Röntgen)</div>" : ""}
    <p>${escapeHtml(street)}<br>${escapeHtml(zip)} ${escapeHtml(city)} (${country})</p>
    ${hoursHtml(p)}
    <p>${phone}<a href="${escapeHtml(p.contact.website)}" target="_blank" rel="noopener">Website öffnen</a><br>
      <a href="${escapeHtml(routeUrl(p))}" target="_blank" rel="noopener">Route in Google Maps</a><br>
      <a href="${escapeHtml(reportUrl(p))}" target="_blank" rel="noopener">Fehler melden</a></p>
    ${prices ? `<ul>${prices}</ul>` : ""}
    ${p.note ? `<p>${escapeHtml(p.note)}</p>` : ""}
    <p class="source">Geprüft am ${formatDate(p.verification.checkedAt)}, <a href="${escapeHtml(p.verification.source)}" target="_blank" rel="noopener">Quelle</a>${
      p.coordinates.precision === "street" ? ". Pin zeigt die Straße, nicht das Haus." : ""}${
      confirmed ? `<br>Quelle automatisch bestätigt am ${formatDate(confirmed)}` : ""}</p>`;
}

function distanceKm(p) {
  return state.position
    ? map.distance(state.position, [p.coordinates.lat, p.coordinates.lng]) / 1000 : null;
}

function visibleProviders() {
  const query = normalize($("#query").value.trim());
  const selected = $("input[name=category]:checked").value;
  const country = $("input[name=country]:checked").value;
  const list = state.providers.filter((p) =>
    (selected === "all" || p.categories.includes(selected)) &&
    (country === "all" || p.address.country === country) &&
    (!$("#confirmed").checked || p.selfPay === "yes") &&
    (!$("#priced").checked || p.prices.length > 0) &&
    (!$("#open").checked || openingToday(p)?.open) &&
    normalize(`${p.name} ${p.address.street} ${p.address.zip} ${p.address.city}`).includes(query));
  if (!state.position) return list;
  const radius = Number($("#radius").value) || Infinity;
  return list.filter((p) => distanceKm(p) <= radius).sort((a, b) => distanceKm(a) - distanceKm(b));
}

function markCurrent(id) {
  document.querySelectorAll("#results button").forEach((b) =>
    b.setAttribute("aria-current", String(b.dataset.id === id)));
}

function emptyMessage() {
  if ($("#open").checked) return "Kein passender Anbieter mit geprüften Zeiten ist gerade geöffnet. Entferne den Filter, um alle zu sehen.";
  if (state.position && $("#radius").value) return "Kein passender Anbieter in diesem Umkreis. Vergrößere den Umkreis oder entferne einen Filter.";
  return "Kein Anbieter passt zu diesen Filtern. Entferne einen Filter oder suche nach einem anderen Ort.";
}

function render() {
  const list = visibleProviders();
  cluster.clearLayers();
  cluster.addLayers(list.map((p) => state.markers.get(p.id)));
  const selected = $("input[name=category]:checked").value;
  const notices = state.categories.filter((c) => c.notice && (selected === "all" || c.id === selected));
  $("#notice").hidden = !notices.length;
  $("#notice").textContent = notices.map((c) => c.notice).join(" ");

  $("#count").textContent = list.length ? `${list.length} Anbieter` : emptyMessage();
  $("#open-hint").hidden = !$("#open").checked;
  $("#results").innerHTML = list.map((p, index) => {
    const km = distanceKm(p);
    const today = openingToday(p);
    return `<li><button type="button" data-id="${escapeHtml(p.id)}">
      ${km !== null && index === 0 ? '<span class="nearest">Am nächsten</span>' : ""}
      <span class="row"><strong>${symbol(p.categories[0], "dot")}${escapeHtml(p.name)}</strong>${
        km === null ? "" : `<small>${km < 1 ? "unter 1" : Math.round(km)} km</small>`}</span>
      <small>${escapeHtml(p.address.street)}, ${escapeHtml(p.address.zip)} ${escapeHtml(p.address.city)}</small>
      <small class="${p.selfPay}">${SELF_PAY[p.selfPay]}</small>${
        today ? `<small class="${today.open ? "open" : "closed"}">${today.text}</small>` : ""}</button></li>`;
  }).join("");

  // Mit Standort zeigt die Karte ihn und die drei nächsten Anbieter, sonst alle Treffer
  const points = (state.position ? list.slice(0, 3) : list).map((p) => [p.coordinates.lat, p.coordinates.lng]);
  if (points.length) {
    map.fitBounds(state.position ? [state.position, ...points] : points,
      { padding: [45, 45], maxZoom: 13, animate: false });
  }
}

// Standort des Nutzers: sortiert die Liste nach Entfernung und zeigt ihn auf der Karte
const here = L.marker([0, 0], {
  icon: L.divIcon({ className: "here", iconSize: [18, 18] }), title: "Dein Standort", alt: "Dein Standort", interactive: false,
});
let request = 0; // Nur die letzte Anfrage zählt, falls sich zwei überschneiden

function setPosition(lat, lng, message) {
  state.position = L.latLng(lat, lng);
  here.setLatLng(state.position).addTo(map);
  $("#locate-status").textContent = message;
  $("#near-options").hidden = false;
  render();
  $("#locate-status").scrollIntoView();
}

function clearPosition() {
  request++;
  state.position = null;
  here.remove();
  $("#near").reset();
  $("#locate-status").textContent = "";
  $("#near-options").hidden = true;
  render();
}

function locate() {
  const status = $("#locate-status");
  if (!navigator.geolocation) {
    status.textContent = "Dein Browser unterstützt keine Standortabfrage. Gib stattdessen eine Adresse ein.";
    return;
  }
  const current = ++request;
  status.textContent = "Standort wird ermittelt …";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (current !== request) return;
      $("#address").value = "";
      setPosition(coords.latitude, coords.longitude, "Entfernung ab deinem Standort (Luftlinie). Er bleibt in deinem Browser.");
    },
    () => { if (current === request) status.textContent = "Standort nicht verfügbar. Gib stattdessen eine Adresse ein."; },
    { timeout: 10000 });
}

// Adresse über Nominatim suchen, nur beim Absenden und nicht bei jedem Tastendruck (Nutzungsregeln)
async function searchAddress(event) {
  event.preventDefault();
  const query = $("#address").value.trim();
  if (!query) return;
  const status = $("#locate-status");
  const current = ++request;
  status.textContent = "Adresse wird gesucht …";
  const country = $("input[name=country]:checked").value;
  const params = new URLSearchParams({
    q: query, format: "jsonv2", limit: "1", "accept-language": "de",
    countrycodes: country === "all" ? "de,at,ch" : country.toLowerCase(),
  });
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Nominatim: ${response.status}`);
    const [hit] = await response.json();
    if (current !== request) return;
    if (hit) setPosition(Number(hit.lat), Number(hit.lon), `Entfernung (Luftlinie) ab: ${hit.display_name}`);
    else status.textContent = "Adresse nicht gefunden. Prüfe die Schreibweise oder gib nur PLZ oder Ort ein.";
  } catch (error) {
    console.error(error);
    if (current === request) status.textContent = "Die Adresssuche ist gerade nicht erreichbar. Versuche es später noch einmal.";
  }
}

// Die Anleitung erscheint beim ersten Besuch von selbst, danach nur noch über den Button
function setupGuide() {
  const guide = $("#guide");
  $("#legend").innerHTML = state.categories.map((c) =>
    `<span>${symbol(c.id, "dot")}${escapeHtml(c.label)}</span>`).join("");
  $("#guide-open").addEventListener("click", () => guide.showModal());
  // Klick neben das Fenster schließt es
  guide.addEventListener("click", (event) => { if (event.target === guide) guide.close(); });
  try {
    if (localStorage.getItem("guideSeen")) return;
    localStorage.setItem("guideSeen", "1");
  } catch { /* Speicher gesperrt: Anleitung erscheint bei jedem Besuch */ }
  guide.showModal();
}

async function load(path, embedded) {
  if (embedded) return embedded;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

// Vermutlich geschlossen: Die Prüfung läuft, hat diesen Anbieter aber lange nicht mehr bestätigt
function isStale(id, checks) {
  const last = checks?.confirmed?.[id];
  return Boolean(last) && (new Date(checks.checkedAt) - new Date(last)) / 86400000 > HIDE_AFTER_DAYS;
}

async function start() {
  const [dataset, borders, checks] = await Promise.all([
    load("data/providers.json", window.PROVIDERS),
    load("data/borders.json", window.BORDERS),
    load("data/checks.json").catch(() => null), // Ergebnis der täglichen Prüfung, die App läuft auch ohne
  ]);
  state.providers = dataset.providers.filter((p) => !isStale(p.id, checks));
  state.categories = dataset.categories;
  state.checks = checks?.confirmed ?? {};
  if (checks?.checkedAt) {
    $("#last-check").textContent = `Quellen zuletzt automatisch geprüft am ${formatDate(checks.checkedAt)}`;
  }
  state.services = new Map(dataset.services.map((s) => [s.id, s]));
  $("#categories").insertAdjacentHTML("beforeend", state.categories.map((c) =>
    `<label><input type="radio" name="category" value="${escapeHtml(c.id)}"><span>${
      symbol(c.id, "dot")}Nur ${escapeHtml(c.label)}</span></label>`).join(""));

  // Einfache Grenzen als Ersatz, falls die Kartenkacheln nicht laden
  const outline = L.geoJSON(borders, {
    interactive: false, style: { color: "#8fa3a9", weight: 1.5, fillColor: "#f7faf9", fillOpacity: 1 },
  }).addTo(map);
  const cities = L.layerGroup(
    [["München", 48.137, 11.575], ["Hamburg", 53.55, 9.993], ["Berlin", 52.52, 13.405],
     ["Köln", 50.938, 6.96], ["Wien", 48.208, 16.373], ["Zürich", 47.377, 8.541]].map(([name, lat, lng]) =>
      L.tooltip({ permanent: true, direction: "right", offset: [16, 0], className: "city" })
        .setLatLng([lat, lng]).setContent(name))).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).once("tileload", () => { outline.remove(); cities.remove(); }).addTo(map);

  for (const p of state.providers) {
    const marker = L.marker([p.coordinates.lat, p.coordinates.lng], {
      icon: L.divIcon({ className: "pin", iconSize: [20, 20], html: symbol(p.categories[0], "mark") }),
      title: p.name, alt: p.name, category: p.categories[0],
    }).bindPopup(() => popupHtml(p), { maxWidth: 300 });
    marker.on("popupopen", () => markCurrent(p.id)).on("popupclose", () => markCurrent(null));
    state.markers.set(p.id, marker);
  }

  $("#open-hint").textContent = `Öffnungszeiten sind für ${
    state.providers.filter((p) => p.extensions?.openingHours).length} von ${state.providers.length} Anbietern geprüft. Die übrigen sind ausgeblendet.`;
  $("#filters").addEventListener("input", () => render());
  $("#filters").addEventListener("submit", (event) => event.preventDefault());
  $("#near").addEventListener("submit", searchAddress);
  $("#locate").addEventListener("click", locate);
  $("#near-clear").addEventListener("click", clearPosition);
  $("#radius").addEventListener("change", render);
  $("#results").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const marker = state.markers.get(button.dataset.id);
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13), { animate: false });
    const open = () => cluster.zoomToShowLayer(marker, () => marker.openPopup());
    open();
    // Bei mehreren Anbietern an einer Adresse schließt der Zoom das Popup wieder
    if (!marker.isPopupOpen()) open();
    // Danach die Karte noch einmal ausrichten, damit das Popup auf kleinen Bildschirmen ganz sichtbar ist
    setTimeout(() => marker.getPopup().update());
    if (matchMedia("(max-width: 760px)").matches) $("#map").scrollIntoView();
  });
  render();
  setupGuide();
}

start().catch((error) => {
  console.error(error);
  // Browser blockieren das Laden der Daten, wenn index.html direkt als Datei geöffnet wird
  $("#count").innerHTML = location.protocol === "file:"
    ? 'Diese Datei lässt sich nicht direkt öffnen. Starte den Server (siehe README) und öffne <a href="http://localhost:8000">localhost:8000</a>.'
    : "Die Daten konnten nicht geladen werden. Lade die Seite neu.";
});
