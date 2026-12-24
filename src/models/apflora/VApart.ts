import type { ApartId } from './Apart.ts';
import type { ApId } from './Ap.ts';
import type { AeTaxonomiesId } from './AeTaxonomies.ts';

/** Represents the view apflora.v_apart */
export default interface VApart {
  changed_by: string | null;

  id: ApartId;

  ap_id: ApId | null;

  art_id: AeTaxonomiesId | null;

  created_at: string;

  updated_at: string | null;

  old_id: string | null;

  label: unknown;

  ae_taxonomy_by_art_id: unknown;

  ap_by_ap_id: unknown;
}