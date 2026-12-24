export interface resolve_reverse_relation_params {
  p_table: string;

  p_relation_key: string;

  child_table: string;

  child_fk_col: string;

  parent_pk_col: string;
}

/** Return type for resolve_reverse_relation */
export interface resolve_reverse_relation_return_type {
  child_table: string;

  child_fk_col: string;

  parent_pk_col: string;
}