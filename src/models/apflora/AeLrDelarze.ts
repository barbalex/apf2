/** Identifier type for apflora.ae_lr_delarze */
export type AeLrDelarzeId = string & { __brand: 'apflora.ae_lr_delarze' };

/** Represents the table apflora.ae_lr_delarze */
export default interface AeLrDelarze {
  id: AeLrDelarzeId;

  name: string | null;

  label: string | null;

  einheit: string | null;
}

/** Represents the initializer for the table apflora.ae_lr_delarze */
export interface AeLrDelarzeInitializer {
  id: AeLrDelarzeId;

  name?: string | null;

  label?: string | null;

  einheit?: string | null;
}

/** Represents the mutator for the table apflora.ae_lr_delarze */
export interface AeLrDelarzeMutator {
  id?: AeLrDelarzeId;

  name?: string | null;

  label?: string | null;

  einheit?: string | null;
}