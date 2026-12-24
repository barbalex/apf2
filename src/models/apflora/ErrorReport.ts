/** Identifier type for apflora.error_report */
export type ErrorReportId = string & { __brand: 'apflora.error_report' };

/** Represents the table apflora.error_report */
export default interface ErrorReport {
  id: ErrorReportId;

  created_at: string;

  release: string | null;

  kind: string;

  message: string;

  stack: string | null;

  url: string | null;

  user_agent: string | null;
}

/** Represents the initializer for the table apflora.error_report */
export interface ErrorReportInitializer {
  /** Default value: uuidv7() */
  id?: ErrorReportId;

  /** Default value: now() */
  created_at?: string;

  release?: string | null;

  kind: string;

  message: string;

  stack?: string | null;

  url?: string | null;

  user_agent?: string | null;
}

/** Represents the mutator for the table apflora.error_report */
export interface ErrorReportMutator {
  id?: ErrorReportId;

  created_at?: string;

  release?: string | null;

  kind?: string;

  message?: string;

  stack?: string | null;

  url?: string | null;

  user_agent?: string | null;
}