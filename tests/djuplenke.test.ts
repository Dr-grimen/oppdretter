/**
 * Lenkjer til eit anlegg eller eit fartøy må alltid vinne over startvisinga.
 *
 * Då «Min fjord» blei startside, sette #anlegg/<nr> framleis berre S.selected
 * og ikkje S.view. Fjorden vann, og alle lenkjer til anlegg slutta å virke
 * same dag — utan at nokon test merka det.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");

test("#anlegg/<nr> set visinga til kartet, ikkje berre valt anlegg", () => {
  const i = app.indexOf("hash.startsWith('anlegg/')");
  assert.ok(i > 0, "fann ikkje handteringa av #anlegg/");
  const blokk = app.slice(i, i + 320);
  assert.match(blokk, /S\.view='kart'/, "lenkja set ikkje visinga");
  assert.match(blokk, /S\.selected=l\.n/, "lenkja vel ikkje anlegget");
  assert.match(blokk, /opneVedLasting=l\.n/, "lenkja rullar ikkje til panelet");
});

test("#fartoy/<mmsi> set visinga til fartøy", () => {
  const i = app.indexOf("hash.startsWith('fartoy/')");
  assert.ok(i > 0, "fann ikkje handteringa av #fartoy/");
  assert.match(app.slice(i, i + 240), /S\.view='fartoy'/);
});

test("startvisinga er Min fjord", () => {
  assert.match(app, /view:'fjord'/, "startvisinga er endra utan at testen er oppdatert");
});

test("oppdateringsmeldinga kjem ikkje når sida alt er den nye", () => {
  const reg = readFileSync(new URL("../app/register-sw.js", import.meta.url), "utf8");
  assert.match(reg, /app-build/, "samanliknar ikkje versjon på sida");
  assert.match(reg, /SKIP_WAITING/, "tek ikkje over stille når versjonane er like");
});
