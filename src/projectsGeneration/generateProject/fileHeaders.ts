import {basename, extname} from 'path'
import {BootstrapEntityOptions} from '../types'
import {generatedWarning} from '../utils'

// The one place that decides what is put at the top of a generated file:
// which headers exist, which files can carry them, and when each applies.

export const FileHeader = {
  EslintDisable: 'eslintDisable',
  DoNotEdit: 'doNotEdit',
  GeneratedOnceNotice: 'generatedOnceNotice',
} as const

export type FileHeader = (typeof FileHeader)[keyof typeof FileHeader]

/** Headers a file written by `createIfNotExists` can ask for on top of the ones the rules give it. */
export type RequestableFileHeader = typeof FileHeader.EslintDisable

type CommentSyntax = 'slash' | 'hash'

const commentPrefix: Record<CommentSyntax, string> = {
  slash: '//',
  hash: '#',
}

const hasExtension = (...extensions: string[]) => (path: string) => extensions.includes(extname(path))
const hasName = (name: string) => (path: string) => basename(path) === name

/** Files that can carry headers. Any other file (md, sh, env, json, toml, …) is written as is. */
const fileKinds = [
  {kind: 'script', comment: 'slash', matches: hasExtension('.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs')},
  {kind: 'prisma', comment: 'slash', matches: hasExtension('.prisma')},
  {kind: 'yaml', comment: 'hash', matches: hasExtension('.yaml', '.yml')},
  {kind: 'dockerfile', comment: 'hash', matches: hasName('Dockerfile')},
] as const satisfies readonly {kind: string, comment: CommentSyntax, matches: (path: string) => boolean}[]

type FileKindSpec = (typeof fileKinds)[number]
type FileKind = FileKindSpec['kind']

interface FileFacts {
  kind: FileKind
  ifNotExists: boolean
  requested: readonly RequestableFileHeader[]
}

interface FileHeaderRule {
  header: FileHeader
  appliesTo: (file: FileFacts, options: BootstrapEntityOptions) => boolean
  render: (comment: CommentSyntax) => string
}

const commentBlock = (text: string) => (comment: CommentSyntax) => {
  const prefix = commentPrefix[comment]

  return `${prefix}\n${prefix} ${text}\n${prefix}\n\n`
}

/** Order here is the top-to-bottom order of the headers in a file. */
const fileHeaderRules: readonly FileHeaderRule[] = [
  {
    header: FileHeader.EslintDisable,
    appliesTo: (file, options) => file.kind === 'script' && (
      file.requested.includes(FileHeader.EslintDisable)
      || (!file.ifNotExists && Boolean(options.disableEslintInGeneratedFiles))
    ),
    render: () => '/* eslint-disable */\n\n',
  },
  {
    header: FileHeader.DoNotEdit,
    appliesTo: (file, options) => !file.ifNotExists && !options.skipWarningThisIsGenerated,
    render: commentBlock(generatedWarning),
  },
  {
    header: FileHeader.GeneratedOnceNotice,
    appliesTo: (file) => file.ifNotExists,
    render: commentBlock('Generated once, not overwritten on next generation. Edit freely.'),
  },
]

export interface FileToHeader {
  path: string
  content: string
  /** Written only if missing (`createIfNotExists`), otherwise rewritten on every regen (`create`). */
  ifNotExists: boolean
  requestedHeaders: readonly RequestableFileHeader[]
}

export const addFileHeaders = (file: FileToHeader, options: BootstrapEntityOptions): string => {
  const kindSpec = fileKinds.find(({matches}) => matches(file.path))

  if (!kindSpec) {
    return file.content
  }

  const facts: FileFacts = {kind: kindSpec.kind, ifNotExists: file.ifNotExists, requested: file.requestedHeaders}

  return fileHeaderRules
    .filter((rule) => rule.appliesTo(facts, options))
    .map((rule) => rule.render(kindSpec.comment))
    .join('') + file.content
}
