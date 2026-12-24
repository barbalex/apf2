import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.q_adresse */
export default interface QAdresse {
  name: string | null;

  adresse: string | null;

  telefon: string | null;

  email: string | null;

  changed_by: string | null;

  id: AdresseId;

  freiw_erfko: boolean | null;

  created_at: string;

  updated_at: string;

  old_id: string | null;

  label: unknown;
}