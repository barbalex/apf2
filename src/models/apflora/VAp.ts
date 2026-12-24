import type { ApId } from './Ap.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { AdresseId } from './Adresse.ts';
import type { ProjektId } from './Projekt.ts';

/** Represents the view apflora.v_ap */
export default interface VAp {
  bearbeitung: number | null;

  start_jahr: number | null;

  umsetzung: number | null;

  changed_by: string | null;

  id: ApId;

  art_id: AeTaxonomiesId | null;

  bearbeiter: AdresseId | null;

  proj_id: ProjektId | null;

  ekf_beobachtungszeitpunkt: string | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  ae_taxonomy_by_art_id: unknown;

  ap_bearbstand_werte_by_bearbeitung: unknown;

  ap_umsetzung_werte_by_umsetzung: unknown;

  adresse_by_bearbeiter: unknown;

  projekt_by_proj_id: unknown;
}