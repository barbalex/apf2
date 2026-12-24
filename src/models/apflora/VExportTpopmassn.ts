import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';
import type { TpopId } from './Tpop.ts';
import type { EkfrequenzId } from './Ekfrequenz.ts';
import type { TpopmassnId } from './Tpopmassn.ts';

/** Represents the view apflora.v_export_tpopmassn */
export default interface VExportTpopmassn {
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

  tpopId: TpopId;

  tpopNr: number | null;

  tpopGemeinde: string | null;

  tpopFlurname: string | null;

  tpopStatus: string | null;

  tpopBekanntSeit: number | null;

  tpopStatusUnklar: boolean | null;

  tpopStatusUnklarGrund: string | null;

  tpopX: number;

  tpopY: number;

  tpopRadius: number | null;

  tpopHoehe: number | null;

  tpopExposition: string | null;

  tpopKlima: string | null;

  tpopNeigung: string | null;

  tpopBeschreibung: string | null;

  tpopKatasterNr: string | null;

  tpopApberRelevant: boolean | null;

  tpopApberRelevantGrund: number | null;

  tpopEigentuemer: string | null;

  tpopKontakt: string | null;

  tpopNutzungszone: string | null;

  tpopBewirtschafter: string | null;

  tpopBewirtschaftung: string | null;

  tpopEkfrequenz: EkfrequenzId | null;

  tpopEkfrequenzAbweichend: boolean | null;

  tpopEkfKontrolleur: string | null;

  id: TpopmassnId;

  jahr: number | null;

  datum: string | null;

  typ: string | null;

  beschreibung: string | null;

  bearbeiter: string | null;

  bemerkungen: string | null;

  planVorhanden: boolean | null;

  planBezeichnung: string | null;

  flaeche: number | null;

  form: string | null;

  pflanzanordnung: string | null;

  markierung: string | null;

  anzTriebe: number | null;

  anzPflanzen: number | null;

  anzPflanzstellen: number | null;

  zieleinheitEinheit: string | null;

  zieleinheitAnzahl: number | null;

  wirtspflanze: string | null;

  herkunftPop: string | null;

  sammeldatum: string | null;

  vonAnzahlIndividuen: number | null;

  createdAt: string;

  updatedAt: string;

  changedBy: string | null;
}