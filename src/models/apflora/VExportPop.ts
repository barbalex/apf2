import type { ApId } from './Ap.ts';
import type { PopId } from './Pop.ts';

/** Represents the view apflora.v_export_pop */
export default interface VExportPop {
  apId: ApId;

  apArtname: string | null;

  apBearbeitung: string | null;

  apStartJahr: number | null;

  apUmsetzung: string | null;

  avName: string | null;

  avEmail: unknown;

  id: PopId;

  nr: number | null;

  name: string | null;

  status: string | null;

  bekanntSeit: number | null;

  statusUnklar: boolean | null;

  statusUnklarBegruendung: string | null;

  x: number;

  y: number;

  createdAt: string;

  updatedAt: string;

  changedBy: string | null;
}