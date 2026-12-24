import type { EkzaehleinheitId } from './Ekzaehleinheit.ts';
import type { ApId } from './Ap.ts';
import type { TpopkontrzaehlEinheitWerteId } from './TpopkontrzaehlEinheitWerte.ts';

/** Represents the view apflora.v_ekzaehleinheit */
export default interface VEkzaehleinheit {
  id: EkzaehleinheitId;

  ap_id: ApId;

  zaehleinheit_id: TpopkontrzaehlEinheitWerteId | null;

  zielrelevant: boolean | null;

  sort: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  not_massn_count_unit: boolean | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  tpopkontrzaehl_einheit_werte_by_zaehleinheit_id: unknown;

  ap_by_ap_id: unknown;
}