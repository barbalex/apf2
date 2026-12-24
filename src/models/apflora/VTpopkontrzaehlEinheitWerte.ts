import type { TpopkontrzaehlEinheitWerteId } from './TpopkontrzaehlEinheitWerte.ts';

/** Represents the view apflora.v_tpopkontrzaehl_einheit_werte */
export default interface VTpopkontrzaehlEinheitWerte {
  code: number | null;

  text: string | null;

  sort: number | null;

  changed_by: string | null;

  id: TpopkontrzaehlEinheitWerteId;

  historic: boolean | null;

  corresponds_to_massn_anz_triebe: boolean | null;

  corresponds_to_massn_anz_pflanzen: boolean | null;

  created_at: string;

  updated_at: string;

  needs_no_methode_anzahl: boolean | null;

  old_id: string | null;

  label: unknown;
}