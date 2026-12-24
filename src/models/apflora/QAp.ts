import type { ApId } from './Ap.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { AdresseId } from './Adresse.ts';
import type { ProjektId } from './Projekt.ts';

/** Represents the view apflora.q_ap */
export default interface QAp {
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
}