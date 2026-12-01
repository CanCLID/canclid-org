function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reject blank copy at build time, including nested dictionary values. */
export function assertNonEmptyStrings(value: unknown, label = 'translations'): void {
  if (typeof value === 'string') {
    if (!value.trim()) throw new Error(`${label}: translation must not be empty`);
    return;
  }
  if (Array.isArray(value)) {
    if (!value.length) throw new Error(`${label}: translation array must not be empty`);
    value.forEach((entry, index) => assertNonEmptyStrings(entry, `${label}[${index}]`));
    return;
  }
  if (isRecord(value)) {
    const entries = Object.entries(value);
    if (!entries.length) throw new Error(`${label}: translation object must not be empty`);
    entries.forEach(([key, entry]) => assertNonEmptyStrings(entry, `${label}.${key}`));
    return;
  }
  throw new Error(`${label}: expected a string, translation object, or array`);
}

/** Check exact nested keys and array lengths without requiring identical text. */
export function assertMatchingTranslationKeys(
  reference: unknown,
  candidate: unknown,
  label = 'translations',
): void {
  if (typeof reference === 'string') {
    if (typeof candidate !== 'string') throw new Error(`${label}: expected a string`);
    return;
  }
  if (Array.isArray(reference)) {
    if (!Array.isArray(candidate) || candidate.length !== reference.length) {
      throw new Error(`${label}: translation array length does not match`);
    }
    reference.forEach((entry, index) =>
      assertMatchingTranslationKeys(entry, candidate[index], `${label}[${index}]`));
    return;
  }
  if (isRecord(reference) && isRecord(candidate)) {
    const expected = Object.keys(reference);
    const missing = expected.filter((key) => !Object.hasOwn(candidate, key));
    const extra = Object.keys(candidate).filter((key) => !Object.hasOwn(reference, key));
    if (missing.length || extra.length) {
      throw new Error(`${label}: translation keys do not match (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'})`);
    }
    expected.forEach((key) =>
      assertMatchingTranslationKeys(reference[key], candidate[key], `${label}.${key}`));
    return;
  }
  throw new Error(`${label}: translation structure does not match`);
}
