import type { AssozartId } from './Assozart.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.v_assozart */
export default interface VAssozart {
  bemerkungen: string | null;

  changed_by: string | null;

  id: AssozartId;

  ae_id: AeTaxonomiesId | null;

  ap_id: ApId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  ae_taxonomy_by_ae_id: unknown;

  ap_by_ap_id: unknown;
}