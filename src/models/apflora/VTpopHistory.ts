import type { ApHistoryYear } from './ApHistory.ts';
import type { TpopHistoryId } from './TpopHistory.ts';
import type { PopHistoryId } from './PopHistory.ts';

/** Represents the view apflora.v_tpop_history */
export default interface VTpopHistory {
  year: ApHistoryYear;

  id: TpopHistoryId;

  pop_id: PopHistoryId | null;

  nr: number | null;

  gemeinde: string | null;

  flurname: string | null;

  geom_point: unknown | null;

  radius: number | null;

  hoehe: number | null;

  exposition: string | null;

  klima: string | null;

  neigung: string | null;

  beschreibung: string | null;

  kataster_nr: string | null;

  status: number | null;

  status_unklar: boolean | null;

  status_unklar_grund: string | null;

  apber_relevant: boolean | null;

  apber_relevant_grund: number | null;

  bekannt_seit: number | null;

  eigentuemer: string | null;

  kontakt: string | null;

  nutzungszone: string | null;

  bewirtschafter: string | null;

  bewirtschaftung: string | null;

  ekfrequenz: string | null;

  ekfrequenz_startjahr: number | null;

  ekfrequenz_abweichend: boolean | null;

  ekf_kontrolleur: string | null;

  bemerkungen: string | null;

  changed_by: string | null;

  boden_typ: string | null;

  boden_kalkgehalt: string | null;

  boden_durchlaessigkeit: string | null;

  boden_humus: string | null;

  boden_naehrstoffgehalt: string | null;

  boden_abtrag: string | null;

  wasserhaushalt: string | null;

  created_at: string;

  updated_at: string;

  pop_status_werte_by_status: unknown;

  tpop_apberrelevant_grund_werte_by_apber_relevant_grund: unknown;

  ekfrequenz_by_ekfrequenz: unknown;

  adresse_by_ekf_kontrolleur: unknown;

  pop_by_pop_id: unknown;
}