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

/* Appen skreiv adressa ved kvart fanebyte, men lytta aldri på at ho endra
   seg. Difor gjekk tilbake-knappen rett ut av appen, og ei delt lenkje
   gjorde ingenting dersom appen alt var open. */
test("appen lyttar på at adressa endrar seg", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(app, /addEventListener\('hashchange'/, "hashchange-lyttaren manglar");
  assert.match(
    app, /location\.hash\.slice\(1\)\|\|'fjord'/,
    "tom adresse må falle tilbake til startvisinga, elles gjer første tilbake-trykk ingenting",
  );
});

test("fanebyte legg til ei historikkoppføring", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(app, /history\.pushState\(null,'','#'\+view\)/, "go() må bruke pushState");
});

/* 82 anlegg har romartal i namnet. «KJEHOLMEN II» vart «Kjeholmen Ii», og
   «SAUANESET I» vart «Sauaneset i». */
test("romartal i anleggsnamn blir skrivne rett", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(app, /Ii\|Iii\|Iv/, "romartal-regelen manglar i title()");
  assert.match(app, /\(\\s\)i\$/, "regelen for einsleg I sist i namnet manglar");
});
