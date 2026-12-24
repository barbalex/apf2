import type { ApHistoryYear } from './ApHistory.ts';
import type { ApId } from './Ap.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { ProjektId } from './Projekt.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.v_ap_history */
export default interface VApHistory {
  year: ApHistoryYear;

  id: ApId;

  art_id: AeTaxonomiesId | null;

  proj_id: ProjektId | null;

  bearbeitung: number | null;

  start_jahr: number | null;

  umsetzung: number | null;

  bearbeiter: AdresseId | null;

  ekf_beobachtungszeitpunkt: string | null;

  changed_by: string | null;

  created_at: string;

  updated_at: string;

  ap_bearbstand_werte_by_bearbeitung: unknown;

  ap_umsetzung_werte_by_umsetzung: unknown;

  adresse_by_bearbeiter: unknown;

  ae_taxonomy_by_art_id: unknown;
}