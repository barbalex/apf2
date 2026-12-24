import type { CurrentissueId } from './Currentissue.ts';

/** Represents the view apflora.v_currentissue */
export default interface VCurrentissue {
  id: CurrentissueId;

  sort: number | null;

  title: string | null;

  issue: string | null;

  old_id: string | null;

  label: unknown;
}