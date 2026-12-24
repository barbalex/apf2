import type { AssozartId } from './Assozart.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.q_assozart */
export default interface QAssozart {
  bemerkungen: string | null;

  changed_by: string | null;

  id: AssozartId;

  ae_id: AeTaxonomiesId | null;

  ap_id: ApId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}