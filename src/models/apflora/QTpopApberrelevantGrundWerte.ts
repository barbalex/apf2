import type { TpopApberrelevantGrundWerteId } from './TpopApberrelevantGrundWerte.ts';

/** Represents the view apflora.q_tpop_apberrelevant_grund_werte */
export default interface QTpopApberrelevantGrundWerte {
  id: TpopApberrelevantGrundWerteId;

  code: number | null;

  text: string | null;

  sort: number | null;

  changed_by: string | null;

  historic: boolean | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}