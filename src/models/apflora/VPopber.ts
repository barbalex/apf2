import type { PopberId } from './Popber.ts';
import type { PopId } from './Pop.ts';

/** Represents the view apflora.v_popber */
export default interface VPopber {
  jahr: number | null;

  entwicklung: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: PopberId;

  pop_id: PopId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  tpop_entwicklung_werte_by_entwicklung: unknown;

  pop_by_pop_id: unknown;
}