import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';
import type { TpopId } from './Tpop.ts';
import type { EkfrequenzId } from './Ekfrequenz.ts';

/** Represents the view apflora.v_export_tpop */
export default interface VExportTpop {
  apId: ApId;

  apFamilie: string | null;

  apArtname: string | null;

  apBearbeitung: string | null;

  apStartJahr: number | null;

  apUmsetzung: string | null;

  avName: string | null;

  avEmail: unknown;

  popId: PopId;

  popNr: number | null;

  popName: string | null;

  popStatus: string | null;

  popBekanntSeit: number | null;

  popStatusUnklar: boolean | null;

  popStatusUnklarBegruendung: string | null;

  popX: number;

  popY: number;

  id: TpopId;

  nr: number | null;

  gemeinde: string | null;

  flurname: string | null;

  status: number | null;

  statusDecodiert: string | null;

  bekanntSeit: number | null;

  statusUnklar: boolean | null;

  statusUnklarGrund: string | null;

  x: number;

  y: number;

  radius: number | null;

  hoehe: number | null;

  exposition: string | null;

  klima: string | null;

  neigung: string | null;

  beschreibung: string | null;

  katasterNr: string | null;

  apberRelevant: boolean | null;

  apberRelevantGrund: number | null;

  eigentuemer: string | null;

  kontakt: string | null;

  nutzungszone: string | null;

  bewirtschafter: string | null;

  bewirtschaftung: string | null;

  ekfrequenz: EkfrequenzId | null;

  ekfrequenzAbweichend: boolean | null;

  ekfKontrolleur: string | null;

  createdAt: string;

  updatedAt: string;

  changedBy: string | null;

  angesiedeltNachBeginnAp: boolean;
}