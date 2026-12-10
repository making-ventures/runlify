import {exists, write} from 'fs-jetpack'
import {FileCreator, FileToCreate} from './types';
import {addFileHeaders} from './fileHeaders';
import {BootstrapEntityOptions} from '../types';

export const createFilesToWriteUtils = () => {
  let files: FileToCreate[] = [];

  const create: FileCreator['create'] = (path, content) => {
    files.push({path, content, ifNotExists: false, requestedHeaders: []})
  }
  const createIfNotExists: FileCreator['createIfNotExists'] = (path, content, requestedHeaders = []) => {
    files.push({path, content, ifNotExists: true, requestedHeaders})
  }

  return {
    create,
    createIfNotExists,
    getFiles: () => files,
    reset: () => files = [],
  };
}

export const writeFiles = (files: FileToCreate[], options: BootstrapEntityOptions) => {
  for (const file of files) {
    if (file.ifNotExists && exists(file.path)) {
      continue;
    }

    write(file.path, addFileHeaders(file, options));
  }
}
