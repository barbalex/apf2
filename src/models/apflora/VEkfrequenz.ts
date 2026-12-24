import type { EkfrequenzId } from './Ekfrequenz.ts';
import type { ApId } from './Ap.ts';
import type { default as public_EkType } from '../public/EkType.ts';
import type { default as public_EkKontrolljahreAb } from '../public/EkKontrolljahreAb.ts';

/** Represents the view apflora.v_ekfrequenz */
export default interface VEkfrequenz {
  id: EkfrequenzId;

  ap_id: ApId;

  anwendungsfall: string | null;

  code: string | null;

  kontrolljahre: number[] | null;

  anzahl_min: number | null;

  anzahl_max: number | null;

  bemerkungen: string | null;

  sort: number | null;

  changed_by: string | null;

  ek_abrechnungstyp: string | null;

  ektyp: public_EkType | null;

  kontrolljahre_ab: public_EkKontrolljahreAb | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  ap_by_ap_id: unknown;
}