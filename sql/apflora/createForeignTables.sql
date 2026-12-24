-- The ae tables (arteigenschaften.ch) that lived here are gone: the ae
-- database is not reachable as a foreign server any more.
-- apflora.ae_lr_delarze is a local table now - see
-- sql/migration/0069-ae-lr-delarze-local.sql.

-- does not work
-- because of big installation dependencies...
-- https://github.com/pramsey/pgsql-ogr-fdw/issues/182
CREATE EXTENSION ogr_fdw;

CREATE SERVER ogdzhwfs_server FOREIGN DATA WRAPPER ogr_fdw OPTIONS (
  datasource 'WFS:https://maps.zh.ch/wfs/OGDZHWFS',
  format 'WFS'
);

CREATE FOREIGN TABLE betreuungsgebiete (
  bezeichnung text,
  nr integer,
  geodb_oid integer)
SERVER "ogdzhwfs_server" OPTIONS (
  layer 'ms:ogd-0428_aln_fns_betreuungsgebiete_f'
);
