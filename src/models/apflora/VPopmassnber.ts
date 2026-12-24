import type { PopmassnberId } from './Popmassnber.ts';
import type { PopId } from './Pop.ts';

/** Represents the view apflora.v_popmassnber */
export default interface VPopmassnber {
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

  tpopmassn_erfbeurt_werte_by_beurteilung: unknown;

  pop_by_pop_id: unknown;
}