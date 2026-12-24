import type { TpopmassnberId } from './Tpopmassnber.ts';
import type { TpopId } from './Tpop.ts';

/** Represents the view apflora.v_tpopmassnber */
export default interface VTpopmassnber {
  jahr: number | null;

  beurteilung: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: TpopmassnberId;

  tpop_id: TpopId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  tpop_by_tpop_id: unknown;
}