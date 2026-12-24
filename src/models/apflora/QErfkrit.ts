import type { ErfkritId } from './Erfkrit.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.q_erfkrit */
export default interface QErfkrit {
  erfolg: number | null;

  kriterien: string | null;

  changed_by: string | null;

  id: ErfkritId;

  ap_id: ApId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}