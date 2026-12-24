// The nav-data hooks are loaded by name: an open tree folder and a bookmark
// import the module their menu names. A templated import() limits nothing —
// it offers every file in this directory to the bundler, tests included, and
// the contract test alone shipped the TypeScript compiler into the offline
// copy (3.4 of its 11.7 MB). So the candidates are named here.
export const fetcherModules = import.meta.glob('./use*NavData.ts')

/**
 * Loads the nav-data module a menu names. What shape it has is the caller's
 * to vouch for, as it was with the bare import.
 */
export const loadFetcherModule = <Module>(
  fetcherName: string,
): Promise<Module> => {
  const load = fetcherModules[`./${fetcherName}.ts`]
  // a name without a module fails like the import it replaces did
  return load ?
      (load() as Promise<Module>)
    : Promise.reject(new Error(`No nav-data module for "${fetcherName}"`))
}
