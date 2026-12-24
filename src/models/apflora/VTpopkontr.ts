import type { TpopkontrId } from './Tpopkontr.ts';
import type { TpopId } from './Tpop.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.v_tpopkontr */
export default interface VTpopkontr {
  typ: string | null;

  datum: string | null;

  jahr: number | null;

  vitalitaet: string | null;

  ueberlebensrate: number | null;

  entwicklung: number | null;

  ursachen: string | null;

  erfolgsbeurteilung: string | null;

  umsetzung_aendern: string | null;

  kontrolle_aendern: string | null;

  bemerkungen: string | null;

  lr_delarze: string | null;

  flaeche: number | null;

  lr_umgebung_delarze: string | null;

  vegetationstyp: string | null;

  konkurrenz: string | null;

  moosschicht: string | null;

  krautschicht: string | null;

  strauchschicht: string | null;

  baumschicht: string | null;

  idealbiotop_uebereinstimmung: number | null;

  handlungsbedarf: string | null;

  flaeche_ueberprueft: number | null;

  deckung_vegetation: number | null;

  deckung_nackter_boden: number | null;

  deckung_ap_art: number | null;

  vegetationshoehe_maximum: number | null;

  vegetationshoehe_mittel: number | null;

  gefaehrdung: string | null;

  changed_by: string | null;

  id: TpopkontrId;

  tpop_id: TpopId | null;

  bearbeiter: AdresseId | null;

  plan_vorhanden: boolean | null;

  jungpflanzen_vorhanden: boolean | null;

  ekf_bemerkungen: string | null;

  apber_nicht_relevant: boolean | null;

  apber_nicht_relevant_grund: string | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label_ek: unknown;

  label_ekf: unknown;

  adresse_by_bearbeiter: unknown;

  tpop_by_tpop_id: unknown;

  tpopkontrzaehls_by_tpopkontr_id: unknown;
}