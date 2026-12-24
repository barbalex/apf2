import type { PopId } from './Pop.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.q_pop */
export default interface QPop {
  nr: number | null;

  name: string | null;

  status: number | null;

  status_unklar_begruendung: string | null;

  bekannt_seit: number | null;

  changed_by: string | null;

  id: PopId;

  ap_id: ApId | null;

  status_unklar: boolean | null;

  geom_point: unknown | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  lv95_x: number;

  lv95_y: number;

  wgs84_lat: number;

  wgs84_long: number;
}