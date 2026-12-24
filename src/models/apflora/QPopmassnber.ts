import type { PopmassnberId } from './Popmassnber.ts';
import type { PopId } from './Pop.ts';

/** Represents the view apflora.q_popmassnber */
export default interface QPopmassnber {
  jahr: number | null;

  beurteilung: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: PopmassnberId;

  pop_id: PopId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}