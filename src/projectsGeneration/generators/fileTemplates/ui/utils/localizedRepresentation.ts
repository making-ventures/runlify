const uiLocalizedRepresentationTmpl = () => `import {RaRecord} from 'react-admin';
import i18nProvider from '../i18nProvider';

/**
 * Builds a \`recordRepresentation\` that shows the title field of the current
 * locale, falling back to \`defaultField\` when the record's value is empty.
 *
 * Generated resources use it for entities with per-language titles
 * (\`setTitleFieldByName({ru: ..., en: ...})\` in the meta). In custom
 * components read a record's title with react-admin's
 * \`useGetRecordRepresentation(resource)\` — the language map lives in the meta.
 *
 * A plain function, no hooks: react-admin remounts the app on locale change,
 * and \`i18nProvider.getLocale()\` already returns the new locale by then.
 */
export const localizedRepresentation = (fields: Record<string, string>, defaultField: string) =>
  (record: RaRecord) => record[fields[i18nProvider.getLocale()]] || record[defaultField];
`

export default uiLocalizedRepresentationTmpl
