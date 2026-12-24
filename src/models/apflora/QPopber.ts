import type { PopberId } from './Popber.ts';
import type { PopId } from './Pop.ts';

/** Represents the view apflora.q_popber */
export default interface QPopber {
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
}