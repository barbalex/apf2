import type { ZielId } from './Ziel.ts';
import type { ApId } from './Ap.ts';

/** Represents the view apflora.v_ziel */
export default interface VZiel {
  typ: number | null;

  jahr: number;

  bezeichnung: string | null;

  changed_by: string | null;

  id: ZielId;

  ap_id: ApId | null;

  created_at: string;

  updated_at: string;

  erreichung: string | null;

  bemerkungen: string | null;

  old_id: string | null;

  label: unknown;
}