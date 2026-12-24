import type { ProjektId } from './Projekt.ts';
import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';
import type { TpopId } from './Tpop.ts';
import type { TpopkontrId } from './Tpopkontr.ts';

/** Represents the view apflora.v_q_tpopfreiwkontr_datum_jahr */
export default interface VQTpopfreiwkontrDatumJahr {
  proj_id: ProjektId | null;

  ap_id: ApId;

  pop_id: PopId;

  pop_nr: number | null;

  tpop_id: TpopId;

  tpop_nr: number | null;

  id: TpopkontrId;

  jahr: number | null;

  datum: string | null;

  bemerkung: string;
}