import type { TpopmassnId } from './Tpopmassn.ts';
import type { TpopId } from './Tpop.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.q_tpopmassn */
export default interface QTpopmassn {
  typ: number | null;

  beschreibung: string | null;

  jahr: number | null;

  datum: string | null;

  bemerkungen: string | null;

  plan_bezeichnung: string | null;

  flaeche: number | null;

  markierung: string | null;

  anz_triebe: number | null;

  anz_pflanzen: number | null;

  anz_pflanzstellen: number | null;

  wirtspflanze: string | null;

  herkunft_pop: string | null;

  sammeldatum: string | null;

  form: string | null;

  pflanzanordnung: string | null;

  changed_by: string | null;

  id: TpopmassnId;

  tpop_id: TpopId | null;

  bearbeiter: AdresseId | null;

  plan_vorhanden: boolean | null;

  zieleinheit_einheit: number | null;

  zieleinheit_anzahl: number | null;

  von_anzahl_individuen: number | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  tpopkontrzaehl_einheit_werte_by_zieleinheit_einheit: unknown;
}