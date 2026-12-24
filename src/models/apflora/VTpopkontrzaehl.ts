import type { TpopkontrzaehlId } from './Tpopkontrzaehl.ts';
import type { TpopkontrId } from './Tpopkontr.ts';

/** Represents the view apflora.v_tpopkontrzaehl */
export default interface VTpopkontrzaehl {
  anzahl: number | null;

  einheit: number | null;

  methode: number | null;

  changed_by: string | null;

  id: TpopkontrzaehlId;

  tpopkontr_id: TpopkontrId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}