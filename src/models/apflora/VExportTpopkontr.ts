import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';
import type { TpopId } from './Tpop.ts';
import type { EkfrequenzId } from './Ekfrequenz.ts';
import type { TpopkontrId } from './Tpopkontr.ts';

/** Represents the view apflora.v_export_tpopkontr */
export default interface VExportTpopkontr {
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

  statusDecodiert: string | null;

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

  id: TpopkontrId;

  jahr: number | null;

  datum: string | null;

  typ: string | null;

  bearbeiter: string | null;

  ueberlebensrate: number | null;

  vitalitaet: string | null;

  entwicklung: string | null;

  ursachen: string | null;

  erfolgsbeurteilung: string | null;

  umsetzungAendern: string | null;

  kontrolleAendern: string | null;

  bemerkungen: string | null;

  lrDelarze: string | null;

  lrUmgebungDelarze: string | null;

  vegetationstyp: string | null;

  konkurrenz: string | null;

  moosschicht: string | null;

  krautschicht: string | null;

  strauchschicht: string | null;

  baumschicht: string | null;

  idealbiotopUebereinstimmung: string | null;

  handlungsbedarf: string | null;

  flaecheUeberprueft: number | null;

  flaeche: number | null;

  planVorhanden: boolean | null;

  deckungVegetation: number | null;

  deckungNackterBoden: number | null;

  deckungApArt: number | null;

  jungpflanzenVorhanden: boolean | null;

  vegetationshoeheMaximum: number | null;

  vegetationshoeheMittel: number | null;

  gefaehrdung: string | null;

  createdAt: string;

  updatedAt: string;

  changedBy: string | null;

  apberNichtRelevant: boolean | null;

  apberNichtRelevantGrund: string | null;

  ekfBemerkungen: string | null;

  zaehlungen: string;
}