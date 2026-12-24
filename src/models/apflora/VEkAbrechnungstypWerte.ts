import type { EkAbrechnungstypWerteId } from './EkAbrechnungstypWerte.ts';

/** Represents the view apflora.v_ek_abrechnungstyp_werte */
export default interface VEkAbrechnungstypWerte {
  id: EkAbrechnungstypWerteId;

  code: string | null;

  text: string | null;

  sort: number | null;

  changed_by: string | null;

  historic: boolean | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}