import type { ProjektId } from './Projekt.ts';

/** Represents the view apflora.v_projekt */
export default interface VProjekt {
  name: string | null;

  changed_by: string | null;

  id: ProjektId;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}