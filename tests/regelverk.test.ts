/**
 * Lusegrensa er sjølve ryggrada i appen. Den som endrar henne, endrar kva
 * tusen anlegg blir kalla «over grensa».
 *
 * 2.12.2026 spurde Sondre om det kjem ein ny luseregel i 2027. Svaret var nei:
 * FOR-2012-12-05-1140 § 8 er uendra sidan FOR-2017-03-06-275, og Lovdata viser
 * inga komande ikrafttreding. Lusekvotane er FORESLÅTT, ikkje vedtekne —
 * Stortinget sende havbruksmeldinga tilbake for utgreiing og høyring.
 *
 * Desse testane finst for at ingen skal skrive eit uvedteke regelverk inn i
 * appen fordi det stod i ei avis.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lusegrense } from "../src/events/lusegrense.ts";

const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");

test("grensene er framleis dei som står i § 8 på Lovdata", () => {
  const SOR = "46"; // Vestland
  const NORD = "18"; // Nordland

  // Sør: 0,2 i veke 16-21, 0,5 elles.
  assert.equal(lusegrense(SOR, 2026, 15).verdi, 0.5, "veke 15 sør");
  assert.equal(lusegrense(SOR, 2026, 16).verdi, 0.2, "veke 16 sør");
  assert.equal(lusegrense(SOR, 2026, 21).verdi, 0.2, "veke 21 sør");
  assert.equal(lusegrense(SOR, 2026, 22).verdi, 0.5, "veke 22 sør");

  // Nord: 0,2 i veke 21-26, 0,5 elles. Veke 22-26 skil nord frå sør.
  assert.equal(lusegrense(NORD, 2026, 20).verdi, 0.5, "veke 20 nord");
  assert.equal(lusegrense(NORD, 2026, 21).verdi, 0.2, "veke 21 nord");
  assert.equal(lusegrense(NORD, 2026, 26).verdi, 0.2, "veke 26 nord");
  assert.equal(lusegrense(NORD, 2026, 27).verdi, 0.5, "veke 27 nord");

  // Same veke, ulik grense. Dette er heile poenget med regionsplittinga.
  assert.notEqual(
    lusegrense(SOR, 2026, 24).verdi,
    lusegrense(NORD, 2026, 24).verdi,
    "veke 24 må vere 0,5 i sør og 0,2 i nord",
  );
});

test("Trøndelag reknast som sør, slik forskrifta seier «Nord-Trøndelag og sørover»", () => {
  assert.equal(lusegrense("50", 2026, 18).verdi, 0.2, "Trøndelag veke 18");
  assert.equal(lusegrense("50", 2026, 24).verdi, 0.5, "Trøndelag veke 24");
});

test("appen seier tydeleg at inga ny lusegrense er vedteken", () => {
  assert.ok(
    appJs.includes("Regelverk på veg"),
    "regelverksseksjonen manglar i app.js",
  );
  assert.ok(
    appJs.includes("Ingen ny lusegrense er vedteken"),
    "appen må seie rett ut at inga ny grense er vedteken",
  );
  assert.ok(
    appJs.includes("Stortinget vedtok det ikkje"),
    "lusekvotane må stå som forslag, ikkje som gjeldande rett",
  );
});

test("regelverksteksten har ikkje fått ASCII-skade", () => {
  const i = appJs.indexOf("Regelverk på veg");
  const bolk = appJs.slice(i, i + 1900);
  for (const feil of ["Troendelag", "soerover", "hoeyring", "maalt", "aaleine", "doedsrate"]) {
    assert.ok(!bolk.includes(feil), `ASCII-erstatning i teksten: ${feil}`);
  }
  assert.ok(bolk.includes("§ 8"), "paragrafteiknet er borte");
  assert.ok(bolk.includes("Trøndelag"), "Trøndelag er feilskriven");
});
