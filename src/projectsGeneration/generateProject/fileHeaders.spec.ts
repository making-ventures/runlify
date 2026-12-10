import {describe, expect, it} from 'jest-without-globals'
import {addFileHeaders, FileHeader, FileToHeader} from './fileHeaders'
import {BootstrapEntityOptions, defaultBootstrapEntityOptions} from '../types'

// yarn test --testPathPattern fileHeaders

const content = 'body\n'
const eslintDisable = '/* eslint-disable */\n\n'
const doNotEditSlash = '//\n// DO NOT EDIT! THIS IS GENERATED FILE\n//\n\n'
const doNotEditHash = '#\n# DO NOT EDIT! THIS IS GENERATED FILE\n#\n\n'
const generatedOnceSlash = '//\n// Generated once, not overwritten on next generation. Edit freely.\n//\n\n'
const generatedOnceHash = '#\n# Generated once, not overwritten on next generation. Edit freely.\n#\n\n'

const created = (path: string): FileToHeader => ({path, content, ifNotExists: false, requestedHeaders: []})
const createdIfNotExists = (path: string, requestedHeaders: FileToHeader['requestedHeaders'] = []): FileToHeader =>
  ({path, content, ifNotExists: true, requestedHeaders})

const options = (overrides: Partial<BootstrapEntityOptions> = {}): BootstrapEntityOptions =>
  ({...defaultBootstrapEntityOptions, ...overrides})

describe('addFileHeaders', () => {
  describe('files rewritten on every regen (create)', () => {
    it.each(['a.ts', 'a.tsx', 'schema.prisma'])('%s gets the slash do-not-edit header', (path) => {
      expect(addFileHeaders(created(path), options())).toBe(doNotEditSlash + content)
    })

    it.each(['values.yaml', '.gitlab-ci.yml', 'Dockerfile'])('%s gets the hash do-not-edit header', (path) => {
      expect(addFileHeaders(created(path), options())).toBe(doNotEditHash + content)
    })

    it.each(['README.md', 'ciNotify.sh', '.env', 'default.json'])('%s is written as is', (path) => {
      expect(addFileHeaders(created(path), options({disableEslintInGeneratedFiles: true}))).toBe(content)
    })

    it('skipWarningThisIsGenerated drops the do-not-edit header', () => {
      expect(addFileHeaders(created('a.ts'), options({skipWarningThisIsGenerated: true}))).toBe(content)
    })
  })

  describe('disableEslintInGeneratedFiles', () => {
    it('is off by default and when missing from options.json', () => {
      const {disableEslintInGeneratedFiles: _, ...withoutFlag} = options()

      expect(addFileHeaders(created('a.ts'), withoutFlag as BootstrapEntityOptions)).toBe(doNotEditSlash + content)
    })

    it('puts eslint-disable above the do-not-edit header of a regenerated script', () => {
      expect(addFileHeaders(created('a.tsx'), options({disableEslintInGeneratedFiles: true})))
        .toBe(eslintDisable + doNotEditSlash + content)
    })

    it('does not depend on skipWarningThisIsGenerated', () => {
      expect(addFileHeaders(created('a.ts'), options({disableEslintInGeneratedFiles: true, skipWarningThisIsGenerated: true})))
        .toBe(eslintDisable + content)
    })

    it('leaves non-script files alone', () => {
      expect(addFileHeaders(created('schema.prisma'), options({disableEslintInGeneratedFiles: true}))).toBe(doNotEditSlash + content)
    })

    it('leaves files written only if missing alone', () => {
      expect(addFileHeaders(createdIfNotExists('a.ts'), options({disableEslintInGeneratedFiles: true}))).toBe(generatedOnceSlash + content)
    })
  })

  describe('files written only if missing (createIfNotExists)', () => {
    it.each(['a.ts', 'a.tsx', 'schema.prisma'])('%s gets the slash generated-once notice', (path) => {
      expect(addFileHeaders(createdIfNotExists(path), options())).toBe(generatedOnceSlash + content)
    })

    it.each(['values.yaml', 'Dockerfile'])('%s gets the hash generated-once notice', (path) => {
      expect(addFileHeaders(createdIfNotExists(path), options())).toBe(generatedOnceHash + content)
    })

    it.each(['migration_lock.toml', 'README.md'])('%s is written as is', (path) => {
      expect(addFileHeaders(createdIfNotExists(path), options())).toBe(content)
    })

    it('keeps the notice with skipWarningThisIsGenerated', () => {
      expect(addFileHeaders(createdIfNotExists('a.ts'), options({skipWarningThisIsGenerated: true}))).toBe(generatedOnceSlash + content)
    })

    it('gets eslint-disable it asks for, on top, regardless of options', () => {
      expect(addFileHeaders(createdIfNotExists('a.ts', [FileHeader.EslintDisable]), options()))
        .toBe(eslintDisable + generatedOnceSlash + content)
    })
  })
})
