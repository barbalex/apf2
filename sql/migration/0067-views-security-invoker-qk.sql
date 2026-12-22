-- The six quality-control views added in November 2026 (issues 840 and
-- 847) were created without security_invoker, so they ran as their owner
-- postgres, who bypasses RLS: a reader restricted to a few arts saw every
-- art's QK rows through them — the gap 0064-views-security-invoker.sql
-- closed for the legacy views. The creating migrations carry the option
-- now; this file sets it where the views already exist, production
-- included.
-- IF EXISTS: a database restored from a backup older than issue 840 does
-- not have the three Anpflanzung views yet.

BEGIN;

ALTER VIEW IF EXISTS apflora.v_q_tpopmassn_datum_jahr
  SET (security_invoker = true);
ALTER VIEW IF EXISTS apflora.v_q_tpopfeldkontr_datum_jahr
  SET (security_invoker = true);
ALTER VIEW IF EXISTS apflora.v_q_tpopfreiwkontr_datum_jahr
  SET (security_invoker = true);
ALTER VIEW IF EXISTS apflora.v_q_anpflanzung_ohne_zielrelevante_einheit
  SET (security_invoker = true);
ALTER VIEW IF EXISTS apflora.v_q_anpflanzung_zielrelevante_einheit_falsch
  SET (security_invoker = true);
ALTER VIEW IF EXISTS apflora.v_q_anpflanzung_zielrelevante_anzahl_falsch
  SET (security_invoker = true);

COMMIT;
