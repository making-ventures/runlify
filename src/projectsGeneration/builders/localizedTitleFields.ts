import {BaseSavableEntity, Language} from './buildedTypes'

/**
 * Validates `titleFields` (set by `setTitleFieldByName({ru: ..., en: ...})`)
 * against the system languages and returns the entity with `titleField`
 * resolved to the default-language field.
 *
 * Done on system build, not in the entity builder: languages and the default
 * language may change (addLanguage/deleteLanguage/setDefailtLanguage) after
 * the entity is declared.
 */
export const resolveLocalizedTitleFields = <T extends BaseSavableEntity>(
  entity: T,
  languages: Language[],
  defaultLanguage: string,
): T => {
  const {titleFields} = entity
  if (!titleFields) {
    return entity
  }

  const languageIds = languages.map(({id}) => id)
  const missing = languageIds.filter((id) => !(id in titleFields))
  const extra = Object.keys(titleFields).filter((id) => !languageIds.includes(id))

  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      `Title fields of "${entity.name}" must cover exactly the system languages [${languageIds.join(', ')}]` +
        (missing.length > 0 ? `; missing: ${missing.join(', ')}` : '') +
        (extra.length > 0 ? `; not system languages: ${extra.join(', ')}` : ''),
    )
  }

  for (const [language, fieldName] of Object.entries(titleFields)) {
    const field = entity.fields.find((f) => f.name === fieldName)
    if (!field || field.category !== 'scalar' || field.type !== 'string') {
      throw new Error(
        `Title field "${fieldName}" for language "${language}" of "${entity.name}" must be a string scalar field`,
      )
    }
  }

  return {...entity, titleField: titleFields[defaultLanguage]}
}
