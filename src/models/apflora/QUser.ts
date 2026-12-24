import type { UserId } from './User.ts';
import type { AdresseId } from './Adresse.ts';

/** Represents the view apflora.q_user */
export default interface QUser {
  id: UserId;

  name: string | null;

  email: string | null;

  role: unknown;

  pass: string | null;

  adresse_id: AdresseId | null;

  require_new_password_on_next_login: boolean | null;

  old_id: string | null;

  label: unknown;
}