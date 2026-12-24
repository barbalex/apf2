import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { fetcherModules, loadFetcherModule } from './fetcherModules.ts'

const moduleNames = Object.keys(fetcherModules).map((path) => path.slice(2))

// what the source refers to: menus carry `fetcherName`, route handles
// `bookmarkFetcherName`. Scanned like the gql filter contract test
const scanSource = () => {
  const fetchers = new Set<string>()
  const templatedImports: string[] = []
  const scan = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`
      if (entry.isDirectory()) {
        scan(path)
      } else if (
        /\.tsx?$/.test(entry.name) &&
        !/\.test\.tsx?$/.test(entry.name)
      ) {
        const source = readFileSync(path, 'utf8')
        for (const match of source.matchAll(
          /(?:bookmarkFetcherName|fetcherName): '([A-Za-z0-9_]+)'/g,
        )) {
          fetchers.add(match[1] ?? '')
        }
        if (/import\(\s*`[^`]*\$\{/.test(source)) templatedImports.push(path)
      }
    }
  }
  scan('src')
  return { fetchers: [...fetchers], templatedImports }
}

describe('fetcherModules', () => {
  it('offers the nav-data hooks and no tests', () => {
    expect(moduleNames).toContain('useApNavData.ts')
    expect(moduleNames).toContain('useZieljahrsNavData.ts')
    // the templated import offered them too: the contract test alone
    // bundled the TypeScript compiler into the offline copy
    expect(moduleNames.filter((name) => /\.test\.tsx?$/.test(name))).toEqual([])
  })

  it('covers every fetcher the navigation names', () => {
    const { fetchers } = scanSource()
    expect(fetchers.length).toBeGreaterThan(40)
    for (const name of fetchers) {
      expect(moduleNames, name).toContain(`${name}.ts`)
    }
  })

  it('leaves no templated import in the app', () => {
    expect(scanSource().templatedImports).toEqual([])
  })

  it('rejects a name without a module, as the failed import did', async () => {
    await expect(loadFetcherModule('useNowhereNavData')).rejects.toThrow(
      'useNowhereNavData',
    )
  })
})
