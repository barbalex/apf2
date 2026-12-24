import type { ApberId } from './Apber.ts';
import type { ApId } from './Ap.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.v_apber */
export default interface VApber {
  jahr: number | null;

  situation: string | null;

  vergleich_vorjahr_gesamtziel: string | null;

  beurteilung: number | null;

  apber_analyse: string | null;

  konsequenzen_umsetzung: string | null;

  konsequenzen_erfolgskontrolle: string | null;

  biotope_neue: string | null;

  biotope_optimieren: string | null;

  massnahmen_optimieren: string | null;

  wirkung_auf_art: string | null;

  datum: string | null;

  changed_by: string | null;

  massnahmen_ap_bearb: string | null;

  massnahmen_planung_vs_ausfuehrung: string | null;

  id: ApberId;

  ap_id: ApId | null;

  bearbeiter: AdresseId | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;

  ap_by_ap_id: unknown;
}