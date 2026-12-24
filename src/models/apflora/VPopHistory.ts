import type { ApHistoryYear } from './ApHistory.ts';
import type { PopHistoryId } from './PopHistory.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.v_pop_history */
export default interface VPopHistory {
  year: ApHistoryYear;

  id: PopHistoryId;

  ap_id: ApId | null;

  nr: number | null;

  name: string | null;

  status: number | null;

  status_unklar: boolean | null;

  status_unklar_begruendung: string | null;

  bekannt_seit: number | null;

  geom_point: unknown | null;

  changed_by: string | null;

  created_at: string;

  updated_at: string;

  pop_status_werte_by_status: unknown;

  ap_by_ap_id: unknown;
}