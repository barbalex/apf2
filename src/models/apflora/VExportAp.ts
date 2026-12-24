import type { ApId } from './Ap.ts';

/** Represents the view apflora.v_export_ap */
export default interface VExportAp {
  id: ApId;

  artname: string | null;

  bearbeitung: string | null;

  startJahr: number | null;

  umsetzung: string | null;

  avName: string | null;

  avEmail: unknown;

  createdAt: string;

  updatedAt: string;

  changedBy: string | null;
}