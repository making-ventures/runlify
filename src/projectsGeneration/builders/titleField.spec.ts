import {expect} from 'jest-without-globals'
import CatalogBuilder from './CatalogBuilder'
import SystemMetaBuilder from './SystemMetaBuilder'
import {resolveLocalizedTitleFields} from './localizedTitleFields'
import {getRecordRepresentationProp} from '../generators/fileTemplates/ui/resources'

// yarn test --testPathPattern titleField

const ru = {id: 'ru', title: 'Russian'}
const en = {id: 'en', title: 'English'}

const statuses = () => {
  const catalog = new CatalogBuilder('statuses', 'ru')
  catalog.addField('titleRu').setType('string')
  catalog.addField('titleEn').setType('string')
  catalog.addField('code').setType('int')
  catalog.addLinkField('users', 'userId')
  return catalog
}

describe('title field', () => {
  test('defaults to id', () => {
    expect(statuses().build().titleField).toBe('id')
  })

  test('isTitleField sets the default title', () => {
    const catalog = new CatalogBuilder('statuses', 'ru')
    catalog.addField('title', undefined, {isTitleField: true}).setType('string')
    expect(catalog.build().titleField).toBe('title')
    expect(catalog.build().titleFields).toBeUndefined()
  })

  test('setTitleFieldByName with a string sets the default title, id is allowed', () => {
    const catalog = statuses().setTitleFieldByName('titleRu')
    expect(catalog.build().titleField).toBe('titleRu')
    expect(new CatalogBuilder('statuses', 'ru').setTitleFieldByName('id').build().titleField).toBe('id')
  })

  test('isTitleField on two fields throws', () => {
    const catalog = new CatalogBuilder('statuses', 'ru')
    catalog.addField('titleRu', undefined, {isTitleField: true})
    expect(() => catalog.addField('titleEn', undefined, {isTitleField: true})).toThrow(/already set by isTitleField on "titleRu"/)
  })

  test('isTitleField and setTitleFieldByName together throw, in any order', () => {
    const first = new CatalogBuilder('statuses', 'ru')
    first.addField('titleRu', undefined, {isTitleField: true})
    first.addField('titleEn')
    expect(() => first.setTitleFieldByName('titleEn')).toThrow(/already set/)
    expect(() => first.setTitleFieldByName({ru: 'titleRu', en: 'titleEn'})).toThrow(/already set/)

    const second = statuses().setTitleFieldByName('titleRu')
    expect(() => second.addField('name', undefined, {isTitleField: true})).toThrow(/already set by setTitleFieldByName\("titleRu"\)/)
  })

  test('setTitleFieldByName twice throws', () => {
    const catalog = statuses().setTitleFieldByName('titleRu')
    expect(() => catalog.setTitleFieldByName('titleEn')).toThrow(/already set/)
  })

  test('a link field can not be a title', () => {
    expect(() => statuses().setTitleFieldByName('userId')).toThrow(/is a link/)
    expect(() => statuses().setTitleFieldByName({ru: 'userId', en: 'titleEn'})).toThrow(/is a link/)
  })

  test('unknown field throws', () => {
    expect(() => statuses().setTitleFieldByName('nope')).toThrow(/no field with name "nope"/)
    expect(() => statuses().setTitleFieldByName({})).toThrow(/map is empty/)
  })

  test('language map is kept in the built entity', () => {
    const built = statuses().setTitleFieldByName({ru: 'titleRu', en: 'titleEn'}).build()
    expect(built.titleFields).toEqual({ru: 'titleRu', en: 'titleEn'})
    expect(built.titleField).toBe('titleRu')
  })

  test('registry dimensions follow the same rule', () => {
    const registry = new SystemMetaBuilder('test').addInfoRegistry('balances', false)
    registry.addDimension('title', undefined, {isTitleField: true})
    expect(() => registry.addResource('name', undefined, {isTitleField: true})).toThrow(/already set/)
  })
})

describe('resolveLocalizedTitleFields', () => {
  const entity = (titleFields: Record<string, string>) =>
    statuses().setTitleFieldByName(titleFields).build()

  test('entity without a map is returned as is', () => {
    const built = statuses().build()
    expect(resolveLocalizedTitleFields(built, [ru, en], 'ru')).toBe(built)
  })

  test('default title is the default-language field', () => {
    expect(resolveLocalizedTitleFields(entity({ru: 'titleRu', en: 'titleEn'}), [en, ru], 'en').titleField).toBe('titleEn')
  })

  test('every system language is required', () => {
    expect(() => resolveLocalizedTitleFields(entity({ru: 'titleRu'}), [ru, en], 'ru')).toThrow(/missing: en/)
  })

  test('languages outside the system are rejected', () => {
    expect(() => resolveLocalizedTitleFields(entity({ru: 'titleRu', uz: 'titleEn'}), [ru], 'ru')).toThrow(/not system languages: uz/)
  })

  test('title fields must be strings', () => {
    expect(() => resolveLocalizedTitleFields(entity({ru: 'titleRu', en: 'code'}), [ru, en], 'ru')).toThrow(/"code" for language "en".*string scalar/)
  })
})

describe('SystemMetaBuilder with localized titles', () => {
  test('resolves the default title against the final default language', () => {
    const system = new SystemMetaBuilder('test')
    const catalog = system.addCatalog('statuses')
    catalog.addField('titleRu').setType('string')
    catalog.addField('titleEn').setType('string')
    catalog.setTitleFieldByName({ru: 'titleRu', en: 'titleEn'})
    system.setDefailtLanguage('en')

    const built = system.build().catalogs.find((c) => c.name === 'statuses')
    expect(built?.titleField).toBe('titleEn')
    expect(built?.titleFields).toEqual({ru: 'titleRu', en: 'titleEn'})
  })

  test('a language added later must be covered', () => {
    const system = new SystemMetaBuilder('test')
    const catalog = system.addCatalog('statuses')
    catalog.addField('titleRu').setType('string')
    catalog.addField('titleEn').setType('string')
    catalog.setTitleFieldByName({ru: 'titleRu', en: 'titleEn'})
    system.addLanguage('uz')

    expect(() => system.build()).toThrow(/missing: uz/)
  })
})

describe('getRecordRepresentationProp', () => {
  test('plain title field', () => {
    const built = statuses().setTitleFieldByName('titleRu').build()
    expect(getRecordRepresentationProp(built)).toBe(`recordRepresentation='titleRu'`)
  })

  test('localized title fields', () => {
    const built = statuses().setTitleFieldByName({ru: 'titleRu', en: 'titleEn'}).build()
    expect(getRecordRepresentationProp(built))
      .toBe(`recordRepresentation={localizedRepresentation({en: 'titleEn', ru: 'titleRu'}, 'titleRu')}`)
  })
})
