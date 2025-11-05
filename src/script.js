import { API_KEY } from "./secrets.js";

//  references to elements 
const ipEl = document.getElementById("ip");
const locationEl = document.getElementById("location");
const timezoneEl = document.getElementById("timezone");
const ispEl = document.getElementById("isp");
const errorEl = document.getElementById("error");

console.log("script.js loaded");

// Helper to show errors to the user
function setError(message = "") {
  errorEl.textContent = message;
}

function classifyQuery(q) {
  const value = q.trim();

  
  const ipv4 =
    /^(25[0-5]|2[0-4]\d|1?\d?\d)\.(25[0-5]|2[0-4]\d|1?\d?\d)\.(25[0-5]|2[0-4]\d|1?\d?\d)\.(25[0-5]|2[0-4]\d|1?\d?\d)$/;

  if (ipv4.test(value)) return { type: "ip", cleaned: value };

  //  domain check 
  const domain = /^(?!-)([a-zA-Z0-9-]{1,63}\.)+[a-zA-Z]{2,}$/;
  if (domain.test(value)) return { type: "domain", cleaned: value };

  return { type: "invalid", cleaned: value };
}

function renderInfo(data) {
  document.getElementById("ip").textContent = data.ip ?? "";

  const loc = data.location;
  document.getElementById("location").textContent = loc
    ? [loc.city, loc.region, loc.postalCode, loc.country].filter(Boolean).join(", ")
    : "";

  document.getElementById("timezone").textContent = loc?.timezone ? `UTC ${loc.timezone}` : "";
  document.getElementById("isp").textContent = data.isp ?? "";
}

let map;       // the Leaflet map instance
let marker;    // the marker

function initMap(lat, lng) {
  if (!map) {
    // First time: create the map and marker
    map = L.map("map").setView([lat, lng], 13);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    marker = L.marker([lat, lng]).addTo(map);
  } else {
    // Next times: reuse map, move camera and marker
    map.setView([lat, lng], 13);
    marker.setLatLng([lat, lng]);
  }
}

// initMap(data.location.lat, data.location.lng);

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
if (form && input) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    fetchAndRenderByQuery(input.value);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  setError("");
  try {
    const url = `https://geo.ipify.org/api/v2/country,city?apiKey=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    const data = await res.json();
    console.log("IPify data:", data);

    // Update the UI
    renderInfo(data);

    // NEW: show map centered on your IP location
    initMap(data.location.lat, data.location.lng);
  } catch (err) {
    console.error(err);
    setError("Could not load your IP info. See console for details.");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("search-form");
  const input = document.getElementById("search-input");

  if (!form || !input) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // don’t reload page
    const q = input.value;
    fetchAndRenderByQuery(q);
  });
});

async function fetchAndRenderByQuery(raw) {
  setError("");

  const { type, cleaned } = classifyQuery(raw);
  if (type === "invalid") {
    setError("Please enter a valid IPv4 address (e.g., 8.8.8.8) or domain (e.g., example.com).");
    return;
  }

  // Build the correct URL parameter
  const param = type === "ip" ? `ipAddress=${encodeURIComponent(cleaned)}` 
                              : `domain=${encodeURIComponent(cleaned)}`;
  const url = `https://geo.ipify.org/api/v2/country,city?apiKey=${API_KEY}&${param}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    const data = await res.json();

    renderInfo(data);

    // Move the map to the new coordinates
    initMap(data.location.lat, data.location.lng);
  } catch (err) {
    console.error(err);
    setError("Lookup failed. Try another IP or domain.");
  }
}