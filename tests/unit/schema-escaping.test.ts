import { existsSync, readFileSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { describe, expect, it, vi } from 'vitest'

import { currencies } from '../../src/data/currencies'
import { columnToCodeConverter as postgresColumn } from '../../node_modules/@payloadcms/drizzle/dist/postgres/columnToCodeConverter.js'
import { columnToCodeConverter as sqliteColumn } from '../../node_modules/@payloadcms/drizzle/dist/sqlite/columnToCodeConverter.js'
import { createSchemaGenerator } from '../../node_modules/@payloadcms/drizzle/dist/utilities/createSchemaGenerator.js'

function parse(code: string) {
  const result = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    reportDiagnostics: true,
    fileName: 'schema.ts',
  })
  expect(
    result.diagnostics?.map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
    ),
  ).toEqual([])
  return ts.createSourceFile('schema.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
}

function enumValues(source: ts.SourceFile, name: string) {
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText(source) !== name) continue
      const call = declaration.initializer
      if (!call || !ts.isCallExpression(call)) throw new Error(`Missing enum call: ${name}`)
      const options = call.arguments[1]
      if (!ts.isArrayLiteralExpression(options)) throw new Error(`Missing enum options: ${name}`)
      return options.elements.map((option) => {
        if (!ts.isStringLiteral(option)) throw new Error(`Non-string option: ${name}`)
        return option.text
      })
    }
  }
  throw new Error(`Missing enum: ${name}`)
}

const fontDisplay = [
  "'Google Sans', ui-sans-serif, system-ui, sans-serif",
  "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
  'ui-sans-serif, system-ui, -apple-system, sans-serif',
  "Georgia, 'Times New Roman', serif",
]
const tricky = 'quote\'"\\\n\r\t\0` ${notCode} \u2028\u2029\u0631.\u0639. \u20ac'
const options = [...fontDisplay, "so'm", tricky, '', 'duplicate', 'duplicate']

describe('local generated schema', () => {
  const artifact = new URL('../../src/payload-generated-schema.ts', import.meta.url)
  // This artifact is Git-ignored; generator regressions below still run on clean checkouts.
  it.skipIf(!existsSync(artifact))(
    'parses the entire artifact without loading Payload or a database',
    () => {
      const code = readFileSync(artifact, 'utf8')
      const source = parse(code)
      expect(enumValues(source, 'enum_site_settings_theme_font_display')).toEqual(fontDisplay)
      expect(enumValues(source, 'enum_site_settings_theme_font_body')).toEqual([
        fontDisplay[1],
        fontDisplay[0],
        fontDisplay[2],
        fontDisplay[3],
      ])
      for (const [suffix, property] of [
        ['currency_code', 'code'],
        ['country', 'country'],
        ['currency_name', 'name'],
        ['currency_symbol', 'symbol'],
      ] as const) {
        expect(enumValues(source, `enum_site_settings_currency_default_${suffix}`)).toEqual(
          currencies.map((currency) => currency[property]),
        )
      }
    },
  )
})

describe('installed Drizzle schema generator', () => {
  it('installs the durable patch after a reverse/forward dry-run and reapplies idempotently', async () => {
    const require = createRequire(import.meta.url)
    const { parsePatchFile } = require('patch-package/dist/patch/parse.js')
    const { reversePatch } = require('patch-package/dist/patch/reverse.js')
    const { executeEffects } = require('patch-package/dist/patch/apply.js')
    const patchName = '@payloadcms+drizzle+3.88.0.patch'
    // Resolve from the repo root: `import.meta.url` is rewritten by some
    // sandboxed/transformed runners and can point outside the project.
    const patch = readFileSync(path.resolve(process.cwd(), 'patches', patchName), 'utf8')
    const effects = parsePatchFile(patch)
    const files = [
      'dist/utilities/createSchemaGenerator.js',
      'dist/postgres/columnToCodeConverter.js',
      'dist/sqlite/columnToCodeConverter.js',
    ]
    const directory = await mkdtemp(path.join(tmpdir(), 'schema-patch-'))
    try {
      const packageRoot = path.join(directory, 'node_modules/@payloadcms/drizzle')
      const expected = new Map<string, string>()
      for (const file of [...files, 'package.json']) {
        const installed = path.resolve(process.cwd(), 'node_modules/@payloadcms/drizzle', file)
        const destination = path.join(packageRoot, file)
        await mkdir(path.dirname(destination), { recursive: true })
        await copyFile(installed, destination)
        expected.set(file, await readFile(installed, 'utf8'))
      }
      await mkdir(path.join(directory, 'patches'))
      await writeFile(path.join(directory, 'patches', patchName), patch)
      await writeFile(
        path.join(directory, 'package.json'),
        JSON.stringify({ name: 'schema-patch-test', version: '1.0.0' }),
      )
      const reverse = reversePatch(effects)
      executeEffects(reverse, { cwd: directory, dryRun: true })
      executeEffects(reverse, { cwd: directory, dryRun: false })
      executeEffects(effects, { cwd: directory, dryRun: true })
      const cli = require.resolve('patch-package')
      for (let attempt = 0; attempt < 2; attempt++) {
        const output = execFileSync(process.execPath, [cli, '--error-on-fail', '--error-on-warn'], {
          cwd: directory,
          encoding: 'utf8',
          timeout: 30_000,
        })
        expect(output).toContain('@payloadcms/drizzle@3.88.0')
        for (const [file, content] of expected) {
          expect(await readFile(path.join(packageRoot, file), 'utf8')).toBe(content)
        }
      }
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it.each([undefined, tricky])(
    'preserves enums, locales, names and keys with schema %j',
    async (schemaName) => {
      const generate = createSchemaGenerator({
        columnToCodeConverter: postgresColumn,
        corePackageSuffix: 'pg-core',
        enumImport: 'pgEnum',
        schemaImport: 'pgSchema',
        tableImport: 'pgTable',
      })
      const adapter = {
        packageName: '@payloadcms/db-postgres',
        schemaName,
        payload: { config: { localization: { localeCodes: options } } },
        rawTables: {
          fixture: {
            columns: {
              [tricky]: {
                type: 'enum',
                name: tricky,
                enumName: 'enum_fixture',
                options,
                default: tricky,
              },
              locale: { type: 'enum', name: 'locale', locale: true },
              reference: {
                type: 'integer',
                name: 'reference',
                reference: { table: 'fixture', name: tricky, onDelete: 'cascade' },
              },
            },
            indexes: {
              idx: { name: tricky, on: tricky },
              unique: { name: tricky, on: [tricky], unique: true },
            },
            foreignKeys: {
              fk: {
                name: tricky,
                columns: [tricky],
                foreignColumns: [{ table: 'fixture', name: tricky }],
                onDelete: 'cascade',
                onUpdate: 'cascade',
              },
            },
          },
        },
        rawRelations: {
          fixture: {
            [tricky]: {
              type: 'one',
              to: 'fixture',
              fields: [{ table: 'fixture', name: tricky }],
              references: [tricky],
              relationName: tricky,
            },
            children: { type: 'many', to: 'fixture', relationName: tricky },
          },
        },
      }
      // Exercise only the generator with an in-memory adapter, never a Payload instance.
      const directory = await mkdtemp(path.join(tmpdir(), 'schema-escaping-'))
      let code: string
      try {
        const outputFile = path.join(directory, 'schema.ts')
        await generate.call(adapter as unknown as ThisParameterType<typeof generate>, {
          outputFile,
          log: false,
          prettify: false,
        })
        code = await readFile(outputFile, 'utf8')
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
      const source = parse(code)
      expect(enumValues(source, 'enum_fixture')).toEqual(options)
      expect(enumValues(source, 'enum__locales')).toEqual(options)
      const literals: string[] = []
      const visit = (node: ts.Node) => {
        if (ts.isStringLiteral(node)) literals.push(node.text)
        ts.forEachChild(node, visit)
      }
      visit(source)
      expect(literals.filter((value) => value === tricky).length).toBeGreaterThanOrEqual(15)
      expect(code).toContain(`fixture[${JSON.stringify(tricky)}]`)
      expect(code).toContain(`columns[${JSON.stringify(tricky)}]`)
    },
  )
})

describe.each([
  ['postgres', postgresColumn],
  ['sqlite', sqliteColumn],
] as const)('%s column escaping', (dialect, convert) => {
  function render(column: Parameters<typeof convert>[0]['column']) {
    const code = convert({
      adapter: { packageName: `@payloadcms/db-${dialect}` } as Parameters<
        typeof convert
      >[0]['adapter'],
      addEnum: vi.fn(),
      addImport: vi.fn(),
      column,
      locales: options,
      tableKey: 'fixture',
    })
    parse(`const column = ${code}`)
    return code
  }

  it('round-trips column names and string defaults', () => {
    const code = render({ type: 'varchar', name: tricky, default: tricky })
    const result = runInNewContext(code, {
      [dialect === 'sqlite' ? 'text' : 'varchar']: (name: string) => ({
        default: (value: string) => ({ name, value }),
      }),
    })
    expect(result).toEqual({ name: tricky, value: tricky })
  })

  it('round-trips JSON defaults without SQL or template interpolation', () => {
    const value = { text: tricky, currency: "so'm", nested: [true, null, 3] }
    const code = render({ type: 'jsonb', name: 'json', default: value })
    const result = runInNewContext(code, {
      sql: { raw: (value: string) => value },
      [dialect === 'sqlite' ? 'text' : 'jsonb']: () => ({ default: (value: string) => value }),
    })
    expect(result).toBe(
      dialect === 'sqlite'
        ? JSON.stringify(value)
        : `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`,
    )
  })

  it('preserves ordinary numeric defaults', () => {
    const code = render({ type: 'numeric', name: 'amount', default: 12.5 })
    expect(runInNewContext(code, { numeric: () => ({ default: (value: number) => value }) })).toBe(
      12.5,
    )
  })

  if (dialect === 'sqlite') {
    it.each([false, true])('round-trips SQLite enum options (locale: %s)', (locale) => {
      const code = render(
        locale
          ? { type: 'enum', name: 'locale', locale: true }
          : { type: 'enum', name: 'choice', enumName: 'enum_fixture', options },
      )
      expect(
        runInNewContext(code, { text: (_name: string, config: { enum: string[] }) => config.enum }),
      ).toEqual(options)
    })
  } else {
    it('preserves raw geometry SQL without interpreting template characters', () => {
      const code = render({ type: 'geometry', name: 'point', default: tricky })
      expect(
        runInNewContext(code, {
          sql: { raw: (value: string) => value },
          geometryColumn: () => ({ default: (value: string) => value }),
        }),
      ).toBe(tricky)
    })
  }
})
