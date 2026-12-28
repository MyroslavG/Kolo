// Run against a running Kolo server: node web/scripts/check-ottawa-search.mjs
import assert from "node:assert/strict";

const origin = process.env.KOLO_TEST_ORIGIN || "http://127.0.0.1:3000";
const downtown = { lat: 45.4215, lng: -75.6972 };
const kanata = { lat: 45.3088, lng: -75.8987 };
const hull = { lat: 45.4295, lng: -75.7131 };

async function mobile(query, city, point) {
  const response = await fetch(new URL("/api/mobile/search", origin), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, city, point, locale: "uk", localOnly: false }),
  });
  assert.equal(response.status, 200);
  return response.json();
}

async function web(query, location) {
  const url = new URL("/search", origin);
  url.search = new URLSearchParams({ q: query, locationReady: "1", ...location }).toString();
  const response = await fetch(url);
  assert.equal(response.status, 200);
  const html = await response.text();
  return Array.from(html.matchAll(/<a\b[^>]*\bhref="\/business\/([^"?]+)\?from=search(?:&amp;|&)[^"]*"/g), match => match[1]);
}

function resultIds(answer) {
  assert.equal(answer.status, "results");
  assert.equal(answer.place, "Ottawa");
  return [answer.matches, answer.suggestions].map(hits => hits.map(hit => hit.businessId));
}

for (const query of ["Where to eat?", "photographer"]) {
  const typed = resultIds(await mobile(query, "Ottawa"));
  assert.ok(typed[0].length > 0, "Expected at least one published Ottawa match for " + query);
  for (const [label, point] of [["Моя локація", downtown], ["Kanata, ON", kanata], ["Оттава", undefined]]) {
    assert.deepEqual(resultIds(await mobile(query, label, point)), typed, query + " / " + label);
  }

  const cards = await web(query, { city: "ottawa" });
  assert.equal(cards.length, typed[0].length, "Expected a web card for every mobile match");
  assert.deepEqual(await web(query, { near: "Моя локація", lat: downtown.lat, lng: downtown.lng }), cards);
  assert.deepEqual(await web(query, { near: "Ottawa", lat: kanata.lat, lng: kanata.lng }), cards);
  console.log(query, cards.length, cards.join(", "));
}

// A punctuation-only query checks the resolved place without requesting an AI answer.
assert.equal((await mobile("?", "My location", hull)).place, "Gatineau");
assert.equal((await mobile("?", "Kanata")).place, "Kanata");
assert.equal((await mobile("?", "My location", { lat: 50, lng: -90 })).place, "");
console.log("Neighbouring city, manually selected neighbourhood and remote GPS checks passed.");

// A profile describing a neighbouring activity is a lead, not proof of skydiving.
const parachute = await mobile("парашут", "Оттава");
const lead = parachute.suggestions.find(hit => /paragliding flights/iu.test(hit.evidence ?? ""));
assert.ok(lead, "Expected the Ottawa paragliding profile as a related activity");
assert.ok(!parachute.matches.some(hit => hit.businessId === lead.businessId));
const parachutePage = new URL("/search", origin);
parachutePage.search = new URLSearchParams({ q: "парашут", city: "ottawa", locationReady: "1" }).toString();
const html = await (await fetch(parachutePage)).text();
assert.ok(html.includes('href="/business/tandem-paragliding#contact"'), "Expected the same lead on the website");
console.log("Parachute search surfaces the Ottawa paragliding profile as a related result on both clients.");
