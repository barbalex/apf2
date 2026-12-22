-- Issue 847: Die drei Anpflanzungs-QKs filterten hart auf typ = 2.
-- Anpflanzungen sind aber Typen mit tpopmassn_typ_werte.anpflanzung = TRUE
-- (2: Anpflanzung, 3: historisch: Ansaat und Auspflanzung) — analog
-- q_top_mit_aktuellen_anpflanzungen_ohne_zielrelevante_einheit.
-- Typ-3-Massnahmen wurden von den QKs bisher nicht geprüft.
--
-- security_invoker: the views run as the caller, so the RLS policies of
-- the base tables apply. Without it they run as their owner postgres, who
-- bypasses RLS — a reader restricted to a few arts saw every art's rows.
--
-- The two zielrelevante views join every table by equality in hierarchy
-- order (massn → tpop → pop → ap → ekzaehleinheit). Don't ladder the joins
-- (`JOIN ( … JOIN ( … ) ON … ) ON massn.tpop_id = tpop.id`): under
-- security_invoker the RLS quals (CURRENT_USER = …) make the planner
-- underestimate every table ~40×, and with the laddered form it answered
-- the equality in a join filter — a nested loop testing every Anpflanzung
-- against every art row (60 million pairs, ~60 s per request).

DROP VIEW IF EXISTS apflora.v_q_anpflanzung_ohne_zielrelevante_einheit CASCADE;

CREATE OR REPLACE VIEW apflora.v_q_anpflanzung_ohne_zielrelevante_einheit
WITH (security_invoker = true) AS
SELECT
  ap.proj_id,
  ap.id AS ap_id,
  pop.id AS pop_id,
  pop.nr AS pop_nr,
  tpop.id AS tpop_id,
  tpop.nr AS tpop_nr,
  massn.id,
  massn.jahr
FROM
  apflora.tpopmassn massn
  INNER JOIN apflora.tpopmassn_typ_werte massn_typ ON massn_typ.code = massn.typ
  INNER JOIN apflora.tpop tpop
  INNER JOIN apflora.pop pop
  INNER JOIN apflora.ap ap
  INNER JOIN apflora.ae_taxonomies tax ON tax.id = ap.art_id ON ap.id = pop.ap_id ON pop.id = tpop.pop_id ON massn.tpop_id = tpop.id
WHERE
  massn_typ.anpflanzung = TRUE
  AND massn.zieleinheit_einheit IS NULL
ORDER BY
  pop.nr,
  tpop.nr,
  massn.jahr;

DROP VIEW IF EXISTS apflora.v_q_anpflanzung_zielrelevante_einheit_falsch CASCADE;

CREATE OR REPLACE VIEW apflora.v_q_anpflanzung_zielrelevante_einheit_falsch
WITH (security_invoker = true) AS
SELECT
  ap.proj_id,
  ap.id AS ap_id,
  pop.id AS pop_id,
  pop.nr AS pop_nr,
  tpop.id AS tpop_id,
  tpop.nr AS tpop_nr,
  massn.id,
  massn.jahr,
  zaehl_einheit_werte.text AS ek_zieleinheit,
  massn_einheit_werte.text AS massn_zieleinheit
FROM
  apflora.tpopmassn massn
  INNER JOIN apflora.tpopmassn_typ_werte massn_typ ON massn_typ.code = massn.typ
  INNER JOIN apflora.tpopkontrzaehl_einheit_werte massn_einheit_werte ON massn_einheit_werte.code = massn.zieleinheit_einheit
  INNER JOIN apflora.tpop tpop ON tpop.id = massn.tpop_id
  INNER JOIN apflora.pop pop ON pop.id = tpop.pop_id
  INNER JOIN apflora.ap ap ON ap.id = pop.ap_id
  INNER JOIN apflora.ae_taxonomies tax ON tax.id = ap.art_id
  INNER JOIN apflora.ekzaehleinheit AS ekzaehleinheit
    ON ekzaehleinheit.ap_id = ap.id
    AND ekzaehleinheit.zielrelevant = TRUE
  INNER JOIN apflora.tpopkontrzaehl_einheit_werte AS zaehl_einheit_werte ON zaehl_einheit_werte.id = ekzaehleinheit.zaehleinheit_id
WHERE
  massn_typ.anpflanzung = TRUE
  AND massn.zieleinheit_einheit <> zaehl_einheit_werte.code
  AND ekzaehleinheit.not_massn_count_unit IS FALSE
ORDER BY
  tax.artname,
  pop.nr,
  tpop.nr,
  massn.jahr;

DROP VIEW IF EXISTS apflora.v_q_anpflanzung_zielrelevante_anzahl_falsch CASCADE;

CREATE OR REPLACE VIEW apflora.v_q_anpflanzung_zielrelevante_anzahl_falsch
WITH (security_invoker = true) AS
with data AS (
  SELECT
    ap.proj_id,
    ap.id AS ap_id,
    pop.id AS pop_id,
    pop.nr AS pop_nr,
    tpop.id AS tpop_id,
    tpop.nr AS tpop_nr,
    massn.id,
    massn.jahr,
    zaehl_einheit_werte.text AS ek_zieleinheit,
    massn.zieleinheit_anzahl AS zieleinheit_anzahl,
    CASE WHEN zaehl_einheit_werte.corresponds_to_massn_anz_triebe = TRUE THEN
      massn.anz_triebe
    WHEN zaehl_einheit_werte.corresponds_to_massn_anz_pflanzen = TRUE THEN
      massn.anz_pflanzen
    END AS anzahl
  FROM
    apflora.tpopmassn massn
    INNER JOIN apflora.tpopmassn_typ_werte massn_typ ON massn_typ.code = massn.typ
    INNER JOIN apflora.tpopkontrzaehl_einheit_werte massn_einheit_werte ON massn_einheit_werte.code = massn.zieleinheit_einheit
    INNER JOIN apflora.tpop tpop ON tpop.id = massn.tpop_id
    INNER JOIN apflora.pop pop ON pop.id = tpop.pop_id
    INNER JOIN apflora.ap ap ON ap.id = pop.ap_id
    INNER JOIN apflora.ae_taxonomies tax ON tax.id = ap.art_id
    INNER JOIN apflora.ekzaehleinheit AS ekzaehleinheit
      ON ekzaehleinheit.ap_id = ap.id
      AND ekzaehleinheit.zielrelevant = TRUE
    INNER JOIN apflora.tpopkontrzaehl_einheit_werte AS zaehl_einheit_werte ON zaehl_einheit_werte.id = ekzaehleinheit.zaehleinheit_id
  WHERE
    massn_typ.anpflanzung = TRUE
    AND massn.zieleinheit_einheit IS NOT NULL
    AND ekzaehleinheit.not_massn_count_unit IS FALSE
    AND zaehl_einheit_werte.text = massn_einheit_werte.text
    AND ((zaehl_einheit_werte.corresponds_to_massn_anz_triebe = TRUE
        AND massn.anz_triebe IS NOT NULL)
      OR (zaehl_einheit_werte.corresponds_to_massn_anz_pflanzen = TRUE
        AND massn.anz_pflanzen IS NOT NULL)))
SELECT
  *
FROM
  data
WHERE
  zieleinheit_anzahl <> anzahl
  OR (zieleinheit_anzahl IS NULL
    AND anzahl IS NOT NULL)
  OR (zieleinheit_anzahl IS NOT NULL
    AND anzahl IS NULL)
ORDER BY
  pop_nr,
  tpop_nr,
  jahr;
