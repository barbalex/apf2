import type { TpopId } from './Tpop.ts';
import type { PopId } from './Pop.ts';
import type { EkfrequenzId } from './Ekfrequenz.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.v_tpop */
export default interface VTpop {
  nr: number | null;

  gemeinde: string | null;

  flurname: string | null;

  radius: number | null;

  hoehe: number | null;

  exposition: string | null;

  klima: string | null;

  neigung: string | null;

  beschreibung: string | null;

  kataster_nr: string | null;

  status: number | null;

  status_unklar_grund: string | null;

  bekannt_seit: number | null;

  eigentuemer: string | null;

  kontakt: string | null;

  nutzungszone: string | null;

  bewirtschafter: string | null;

  bewirtschaftung: string | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: TpopId;

  pop_id: PopId | null;

  status_unklar: boolean | null;

  apber_relevant: boolean | null;

  apber_relevant_grund: number | null;

  geom_point: unknown | null;

  ekfrequenz: EkfrequenzId | null;

  ekfrequenz_abweichend: boolean | null;

  ekfrequenz_startjahr: number | null;

  ekf_kontrolleur: AdresseId | null;

  boden_typ: string | null;

  boden_kalkgehalt: string | null;

  boden_durchlaessigkeit: string | null;

  boden_humus: string | null;

  boden_naehrstoffgehalt: string | null;

  boden_abtrag: string | null;

  wasserhaushalt: string | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  lv95_x: number;

  lv95_y: number;

  wgs84_lat: number;

  wgs84_long: number;

  pop_status_werte_by_status: unknown;

  tpop_apberrelevant_grund_werte_by_apber_relevant_grund: unknown;

  pop_by_pop_id: unknown;

  ekfrequenz_by_ekfrequenz: unknown;

  adresse_by_ekf_kontrolleur: unknown;
}