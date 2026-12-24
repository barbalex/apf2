import type { SaveToDbEvent } from '../../../shared/types.ts'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'

import { RadioButtonGroup } from '../../../shared/RadioButtonGroup.tsx'
import { TextField } from '../../../shared/TextField.tsx'
import { Select } from '../../../shared/Select.tsx'
import { userNameAtom } from '../../../../store/index.ts'
import { ifIsNumericAsNumber } from '../../../../modules/ifIsNumericAsNumber.ts'
import { ErrorBoundary } from '../../../shared/ErrorBoundary.tsx'
import { FormTitle } from '../../../shared/FormTitle/index.tsx'

import type { ComponentType } from 'react'

import type { TpopkontrId, TpopId } from '../../../../models/apflora/index.ts'

import styles from './Form.module.css'
import { apiFetch, apiUpdateByVariables } from '../../../../modules/api.ts'
import { updateFormRowInCaches } from '../../../../modules/updateFormRowInCaches.ts'
import { fetchLrDelarzeWerte } from '../../../../modules/fetchLrDelarzeWerte.ts'

// shared RadioButtonGroup's props are inferred from an untyped signature
// (dataSource infers as never, value as null);
// declare the shape this form passes
const TypedRadioButtonGroup = RadioButtonGroup as unknown as ComponentType<{
  name: string
  label: string
  dataSource: { value: number; label: string | null }[]
  value?: number | null | undefined
  saveToDb: (event: {
    target: { name?: string; value: string | number | null }
  }) => void
  error?: string | undefined
}>

interface BiotopQueryResult {
  tpopkontrById?: {
    id: TpopkontrId
    tpopId: TpopId
    flaeche?: number | null
    lrDelarze?: string | null
    lrUmgebungDelarze?: string | null
    vegetationstyp?: string | null
    konkurrenz?: string | null
    moosschicht?: string | null
    krautschicht?: string | null
    strauchschicht?: string | null
    baumschicht?: string | null
    idealbiotopUebereinstimmung?: number | null
    handlungsbedarf?: string | null
  } | null
  allTpopkontrIdbiotuebereinstWertes?: {
    nodes: {
      value: number
      label: string | null
    }[]
  } | null
  allAeLrDelarzes?: {
    nodes: {
      value: string
      label: string
    }[]
  } | null
}

export const Component = () => {
  const { tpopkontrId } = useParams()

  const userName = useAtomValue(userNameAtom)

  const tsQueryClient = useQueryClient()

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // suspense is still honoured by useQuery at runtime but is no longer part
  // of its option types; building the options outside the call keeps the
  // excess property check from complaining about it
  const tpopfeldkontrBiotopQueryOptions = {
    queryKey: ['tpopfeldkontrBiotop', tpopkontrId],
    queryFn: async () => {
      const [rows, idbiotuebereinstWerte, lrDelarzes] = await Promise.all([
        apiFetch<NonNullable<BiotopQueryResult['tpopkontrById']>[]>(
          `/v_tpopkontr?id=eq.${tpopkontrId}&select=id,tpopId:tpop_id,flaeche,lrDelarze:lr_delarze,lrUmgebungDelarze:lr_umgebung_delarze,vegetationstyp,konkurrenz,moosschicht,krautschicht,strauchschicht,baumschicht,idealbiotopUebereinstimmung:idealbiotop_uebereinstimmung,handlungsbedarf`,
        ),
        apiFetch<{ value: number; label: string | null }[]>(
          `/tpopkontr_idbiotuebereinst_werte?order=sort.asc&select=value:code,label:text`,
        ),
        fetchLrDelarzeWerte(),
      ])
      return {
        tpopkontrById: rows?.[0] ?? null,
        allTpopkontrIdbiotuebereinstWertes: {
          nodes: idbiotuebereinstWerte ?? [],
        },
        allAeLrDelarzes: { nodes: lrDelarzes },
      }
    },
    suspense: true,
  }
  const { data } = useQuery(tpopfeldkontrBiotopQueryOptions)

  const row = (data?.tpopkontrById ?? {}) as NonNullable<
    BiotopQueryResult['tpopkontrById']
  >

  const saveToDb = async (event: SaveToDbEvent) => {
    const field = event.target.name as string
    const value = ifIsNumericAsNumber(event.target.value)

    const variables: Record<string, unknown> = {
      id: row.id,
      [field]: value,
      changedBy: userName,
    }
    if (field === 'jahr') {
      variables.datum = null
    }
    if (field === 'datum') {
      // value can be null so check if it is a string
      const newJahr =
        value && typeof value === 'string' ? +value.substring(0, 4) : value
      variables.jahr = newJahr
    }
    try {
      await apiUpdateByVariables('tpopkontr', variables)
    } catch (error) {
      return setFieldErrors((prev) => ({
        ...prev,
        [field]: (error as Error).message,
      }))
    }
    // the patch is the row's new state — update the cache, no refetch (#837)
    updateFormRowInCaches({
      tsQueryClient,
      queryKey: ['tpopfeldkontrBiotop'],
      rowKey: 'tpopkontrById',
      row: variables,
    })
    setFieldErrors((prev) => {
      const { [field]: _, ...rest } = prev
      return rest
    })
    if (['jahr', 'datum', 'typ'].includes(field)) {
      void tsQueryClient.invalidateQueries({
        queryKey: [`treeTpopfeldkontr`],
      })
    }
  }

  const aeLrWerte = data?.allAeLrDelarzes?.nodes ?? []
  // without the list (it could not be read) what is stored stays visible
  const lrDelarzeOptions =
    aeLrWerte.length ? aeLrWerte : (
      [row.lrDelarze, row.lrUmgebungDelarze]
        .filter((value): value is string => !!value)
        .map((value) => ({ value, label: value }))
    )

  return (
    <ErrorBoundary>
      <FormTitle title="Biotop" />
      <div className={styles.formContainer}>
        <TextField
          name="flaeche"
          label="Fläche"
          type="number"
          value={row.flaeche}
          saveToDb={saveToDb}
          error={fieldErrors.flaeche}
        />
        <div className={styles.section}>Vegetation</div>
        <Select
          key={`${tpopkontrId}lrDelarze`}
          name="lrDelarze"
          label="Lebensraum nach Delarze"
          options={lrDelarzeOptions}
          value={row.lrDelarze ?? null}
          saveToDb={(event) => void saveToDb(event)}
          error={fieldErrors.lrDelarze ?? ''}
        />
        <Select
          key={`${tpopkontrId}lrUmgebungDelarze`}
          name="lrUmgebungDelarze"
          label="Umgebung nach Delarze"
          options={lrDelarzeOptions}
          value={row.lrUmgebungDelarze ?? null}
          saveToDb={(event) => void saveToDb(event)}
          error={fieldErrors.lrUmgebungDelarze ?? ''}
        />
        <TextField
          name="vegetationstyp"
          label="Vegetationstyp"
          type="text"
          value={row.vegetationstyp}
          saveToDb={saveToDb}
          error={fieldErrors.vegetationstyp}
        />
        <TextField
          name="konkurrenz"
          label="Konkurrenz"
          type="text"
          value={row.konkurrenz}
          saveToDb={saveToDb}
          error={fieldErrors.konkurrenz}
        />
        <TextField
          name="moosschicht"
          label="Moosschicht"
          type="text"
          value={row.moosschicht}
          saveToDb={saveToDb}
          error={fieldErrors.moosschicht}
        />
        <TextField
          name="krautschicht"
          label="Krautschicht"
          type="text"
          value={row.krautschicht}
          saveToDb={saveToDb}
          error={fieldErrors.krautschicht}
        />
        <TextField
          name="strauchschicht"
          label="Strauchschicht"
          type="text"
          value={row.strauchschicht}
          saveToDb={saveToDb}
          error={fieldErrors.strauchschicht}
        />
        <TextField
          name="baumschicht"
          label="Baumschicht"
          type="text"
          value={row.baumschicht}
          saveToDb={saveToDb}
          error={fieldErrors.baumschicht}
        />
        <div className={styles.section}>Beurteilung</div>
        <TextField
          name="handlungsbedarf"
          label="Handlungsbedarf"
          type="text"
          value={row.handlungsbedarf}
          saveToDb={saveToDb}
          error={fieldErrors.handlungsbedarf}
        />
        <TypedRadioButtonGroup
          name="idealbiotopUebereinstimmung"
          label="Übereinstimmung mit Idealbiotop"
          dataSource={data?.allTpopkontrIdbiotuebereinstWertes?.nodes ?? []}
          value={row.idealbiotopUebereinstimmung}
          saveToDb={(event) => void saveToDb(event)}
          error={fieldErrors.idealbiotopUebereinstimmung}
        />
      </div>
    </ErrorBoundary>
  )
}
