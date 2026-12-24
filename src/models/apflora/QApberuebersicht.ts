import type { ApberuebersichtId } from './Apberuebersicht.ts';
import type { ProjektId } from './Projekt.ts';

/** Represents the view apflora.q_apberuebersicht */
export default interface QApberuebersicht {
  jahr: number | null;

  bemerkungen: string | null;

  changed_by: string | null;

  id: ApberuebersichtId;

  proj_id: ProjektId | null;

  history_date: string | null;

  created_at: string;

  updated_at: string;

  history_fixed: boolean | null;

  old_id: string | null;

  label: unknown;
}