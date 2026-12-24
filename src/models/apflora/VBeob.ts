import type { BeobId } from './Beob.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { TpopId } from './Tpop.ts';

/** Represents the view apflora.v_beob */
export default interface VBeob {
  id_field: string | null;

  datum: string | null;

  autor: string | null;

  data: unknown | null;

  id: BeobId;

  art_id: AeTaxonomiesId | null;

  tpop_id: TpopId | null;

  nicht_zuordnen: boolean | null;

  bemerkungen: string | null;

  changed_by: string | null;

  art_id_original: AeTaxonomiesId | null;

  geom_point: unknown | null;

  infoflora_informiert_datum: string | null;

  quelle: string | null;

  id_original: string | null;

  id_evab: string | null;

  id_evab_lc: string | null;

  obs_id: string | null;

  created_at: string;

  updated_at: string;

  absenz: boolean | null;

  label: unknown;

  lv95_x: number;

  lv95_y: number;

  wgs84_lat: number;

  wgs84_long: number;
}