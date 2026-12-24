import type { TpopberId } from './Tpopber.ts';
import type { TpopId } from './Tpop.ts';

/** Represents the view apflora.v_tpopber */
export default interface VTpopber {
  jahr: number | null;

  entwicklung: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: TpopberId;

  tpop_id: TpopId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}