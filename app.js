const SELF_PAY = {
  yes: "Selbstzahler möglich",
  no: "Keine Selbstzahler",
  unclear: "Selbstzahler: bitte erfragen",
};

const REFERRAL = { true: ", ohne Überweisung", false: ", mit Überweisung" };

const $ = (selector) => document.querySelector(selector);
const state = { providers: [], categories: [], services: new Map(), markers: new Map(), position: null };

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

function popupHtml(p) {
  const { street, zip, city, country } = p.address;
  const prices = p.prices
    .map((x) => `<li><span>${escapeHtml(x.label)}</span><b>${euro(x)}</b></li>`).join("");
  const phone = p.contact.phone
    ? `<a href="tel:${escapeHtml(p.contact.phone.replace(/[^+\d]/g, ""))}">${escapeHtml(p.contact.phone)}</a><br>` : "";
  const date = new Date(p.verification.checkedAt).toLocaleDateString("de-DE");
  return `<h2>${escapeHtml(p.name)}</h2>
    <div>${p.services.map((s) => escapeHtml(state.services.get(s).label)).join(", ")}</div>
    <b class="${p.selfPay}">${SELF_PAY[p.selfPay]}${REFERRAL[p.withoutReferral] ?? ""}</b>
    ${p.indicationRequired ? "<div>Medizinischer Grund nötig (Röntgen)</div>" : ""}
    <p>${escapeHtml(street)}<br>${escapeHtml(zip)} ${escapeHtml(city)} (${country})</p>
    <p>${phone}<a href="${escapeHtml(p.contact.website)}" target="_blank" rel="noopener">Website öffnen</a></p>
    ${prices ? `<ul>${prices}</ul>` : ""}
    ${p.note ? `<p>${escapeHtml(p.note)}</p>` : ""}
    <p class="source">Geprüft am ${date}, <a href="${escapeHtml(p.verification.source)}" target="_blank" rel="noopener">Quelle</a>${
      p.coordinates.precision === "street" ? ". Pin zeigt die Straße, nicht das Haus." : ""}</p>`;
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
    normalize(`${p.name} ${p.address.street} ${p.address.zip} ${p.address.city}`).includes(query));
  if (state.position) list.sort((a, b) => distanceKm(a) - distanceKm(b));
  return list;
}

function markCurrent(id) {
  document.querySelectorAll("#results button").forEach((b) =>
    b.setAttribute("aria-current", String(b.dataset.id === id)));
}

function render({ fit = true } = {}) {
  const list = visibleProviders();
  cluster.clearLayers();
  cluster.addLayers(list.map((p) => state.markers.get(p.id)));
  const selected = $("input[name=category]:checked").value;
  const notices = state.categories.filter((c) => c.notice && (selected === "all" || c.id === selected));
  $("#notice").hidden = !notices.length;
  $("#notice").textContent = notices.map((c) => c.notice).join(" ");

  $("#count").textContent = list.length
    ? `${list.length} Anbieter`
    : "Kein Anbieter passt zu diesen Filtern. Entferne einen Filter oder suche nach einem anderen Ort.";
  $("#results").innerHTML = list.map((p) => {
    const km = distanceKm(p);
    return `<li><button type="button" data-id="${escapeHtml(p.id)}">
      <span class="row"><strong>${symbol(p.categories[0], "dot")}${escapeHtml(p.name)}</strong>${
        km === null ? "" : `<small>${Math.round(km)} km</small>`}</span>
      <small>${escapeHtml(p.address.street)}, ${escapeHtml(p.address.zip)} ${escapeHtml(p.address.city)}</small>
      <small class="${p.selfPay}">${SELF_PAY[p.selfPay]}</small></button></li>`;
  }).join("");

  if (fit && list.length) {
    map.fitBounds(list.map((p) => [p.coordinates.lat, p.coordinates.lng]),
      { padding: [45, 45], maxZoom: 13, animate: false });
  }
}

function locate() {
  const status = $("#locate-status");
  if (!navigator.geolocation) {
    status.textContent = "Dein Browser unterstützt keine Standortabfrage.";
    return;
  }
  status.textContent = "Standort wird ermittelt …";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      state.position = L.latLng(coords.latitude, coords.longitude);
      status.textContent = "Nach Luftlinie sortiert. Dein Standort bleibt im Browser.";
      render({ fit: false });
    },
    () => { status.textContent = "Standort nicht verfügbar. Suche stattdessen nach Ort oder PLZ."; },
    { timeout: 10000 });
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

async function start() {
  const [dataset, borders] = await Promise.all([
    load("data/providers.json", window.PROVIDERS),
    load("data/borders.json", window.BORDERS),
  ]);
  state.providers = dataset.providers;
  state.categories = dataset.categories;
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
    }).bindPopup(popupHtml(p), { maxWidth: 300 });
    marker.on("popupopen", () => markCurrent(p.id)).on("popupclose", () => markCurrent(null));
    state.markers.set(p.id, marker);
  }

  $("#filters").addEventListener("input", () => render());
  $("#filters").addEventListener("submit", (event) => event.preventDefault());
  $("#locate").addEventListener("click", locate);
  $("#results").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const marker = state.markers.get(button.dataset.id);
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13), { animate: false });
    const open = () => cluster.zoomToShowLayer(marker, () => marker.openPopup());
    open();
    // Bei mehreren Anbietern an einer Adresse schließt der Zoom das Popup wieder
    if (!marker.isPopupOpen()) open();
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
