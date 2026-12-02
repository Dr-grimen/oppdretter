/**
 * Kvart laksefiskanlegg må kunne nåast gjennom velkomsten.
 *
 * Første utgåve viste tolv anlegg per område. Område 3 har 153, og
 * Storevikholmen — anlegget Sondre sjølv har jobba på — er nummer 123
 * alfabetisk. Han ville ikkje funne det.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Lok = { n: number; nm: string; f: string | null; km: string | null; lf?: boolean };
const data = JSON.parse(
  readFileSync(new URL("../data/app/data.json", import.meta.url), "utf8"),
) as { lokalitetar: Lok[] };
const laksefisk = data.lokalitetar.filter((l) => l.lf !== false);

test("kvart laksefiskanlegg har både fylke og kommune", () => {
  const utan = laksefisk.filter((l) => !l.f || !l.km);
  assert.equal(
    utan.length, 0,
    `${utan.length} anlegg kan ikkje nåast: ${utan.slice(0, 3).map((l) => l.nm).join(", ")}`,
  );
});

test("ingen kommune i eit fylke har fleire enn 60 anlegg å rulle gjennom", () => {
  const tal = new Map<string, number>();
  for (const l of laksefisk) tal.set(`${l.f}/${l.km}`, (tal.get(`${l.f}/${l.km}`) ?? 0) + 1);
  const verst = [...tal.entries()].sort((a, b) => b[1] - a[1])[0];
  assert.ok(verst, "ingen kommunar i datasettet");
  assert.ok(verst[1] <= 60, `${verst[0]} har ${verst[1]} anlegg — for mange utan eit steg til`);
});

test("Storevikholmen kan nåast gjennom fylke og kommune", () => {
  const sv = laksefisk.find((l) => l.n === 11492);
  assert.ok(sv, "Storevikholmen manglar i datasettet");
  assert.equal(sv.f, "VESTLAND");
  assert.ok(sv.km, "Storevikholmen manglar kommune");
  const iKommunen = laksefisk.filter((l) => l.f === sv.f && l.km === sv.km);
  assert.ok(iKommunen.length <= 60, `${sv.km} har ${iKommunen.length} anlegg`);
});

test("velkomsten har eit kommunesteg", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(app, /velkomstKommune/, "kommunesteget manglar");
  assert.match(app, /VEL KOMMUNE/, "kommunevalet blir ikkje vist");
});

/* PONAMN var referert i velkomsten men aldri definert i app.js. Det kasta
   ReferenceError i det nokon valde eit område, og eg hadde ikkje køyrt det. */
test("velkomsten viser til namn som faktisk finst i app.js", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  for (const namn of ["FYLKESORDEN"]) {
    assert.match(
      app, new RegExp(`(const|let|var|function)\\s+${namn}\\b`),
      `${namn} blir brukt men er ikkje definert i app.js`,
    );
  }
  assert.doesNotMatch(app, /PONAMN/, "PONAMN finst ikkje i app.js");
});

/* Med kommune vald fanst berre «Byt fylke», så ein måtte byrje på nytt for
   å sjå nabokommunen. Knappen sender tom verdi, og handteringa må godta
   tom streng — ein sanningstest på dataset-verdien slepper henne ikkje inn. */
test("ein kan byte kommune utan å byte fylke", () => {
  const app = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(app, /Byt kommune/, "«Byt kommune» manglar");
  assert.match(
    app, /'velkomstKommune' in b\.dataset/,
    "handteringa må bruke 'in', elles blir tom verdi ignorert",
  );
});
