import {FileToHeader, RequestableFileHeader} from './fileHeaders'

export type FileToCreate = FileToHeader

export interface FileCreator {
  /** Written on every regen; headers come from the rules in `fileHeaders.ts`. */
  create: (path: string, content: string) => void;
  /** Written only if missing; headers come from the rules, plus the ones it asks for. */
  createIfNotExists: (path: string, content: string, requestedHeaders?: readonly RequestableFileHeader[]) => void;
}
