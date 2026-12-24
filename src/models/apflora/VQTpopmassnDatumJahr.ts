import type { ProjektId } from './Projekt.ts';
import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';
import type { TpopId } from './Tpop.ts';
import type { TpopmassnId } from './Tpopmassn.ts';

/** Represents the view apflora.v_q_tpopmassn_datum_jahr */
export default interface VQTpopmassnDatumJahr {
  proj_id: ProjektId | null;

  ap_id: ApId;

  pop_id: PopId;

  pop_nr: number | null;

  tpop_id: TpopId;

  tpop_nr: number | null;

  id: TpopmassnId;

  jahr: number | null;

  datum: string | null;

  bemerkung: string;
}