import assert from 'node:assert/strict';
import { assertMatchingTranslationKeys, assertNonEmptyStrings } from '../src/i18n/validate.ts';
import { getLocaleConfig, locales, siteUrl } from '../src/i18n/locales.ts';

// These are validator fixtures, not page translations. Actual dictionaries call
// the same guards when imported by their build-time consumers.
const reference = { title: 'Title', nested: { label: 'Label' }, lines: ['Line'] };
assert.doesNotThrow(() => assertNonEmptyStrings(reference));
assert.doesNotThrow(() => assertMatchingTranslationKeys(reference, structuredClone(reference)));
assert.throws(() => assertMatchingTranslationKeys(reference, { title: 'Title', lines: ['Line'] }), /missing: nested/);
assert.throws(() => assertMatchingTranslationKeys(reference, { ...reference, nested: { other: 'Label' } }), /missing: label/);
assert.throws(() => assertMatchingTranslationKeys(reference, { ...reference, extra: 'Extra' }), /extra: extra/);
assert.throws(() => assertNonEmptyStrings({ title: '' }), /title: translation must not be empty/);
assert.throws(() => assertNonEmptyStrings({ nested: { label: ' \n\t' } }), /nested.label: translation must not be empty/);
assert.throws(() => assertNonEmptyStrings({ title: undefined }), /title: expected a string/);

for (const locale of locales) {
  const config = getLocaleConfig(locale);
  assertNonEmptyStrings(config, `localeConfig.${locale}`);
  assert.equal(config.url, new URL(config.path, siteUrl).href);
}
console.log('Translation structure guards and locale URLs passed.');
