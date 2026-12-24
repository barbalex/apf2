import type { ApartId } from './Apart.ts';
import type { ApId } from './Ap.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';

/** Represents the view apflora.q_apart */
export default interface QApart {
  changed_by: string | null;

  id: ApartId;

  ap_id: ApId | null;

  art_id: AeTaxonomiesId | null;

  created_at: string;

  updated_at: string | null;

  old_id: string | null;

  label: unknown;
}