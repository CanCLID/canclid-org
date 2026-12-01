import { preservedContent } from '../../src/i18n/preserved-content.ts';

/** Scan all DOM text, including hidden nodes. Identity attributes such as data-c are not copy. */
export async function auditEnglishHan(page) {
  if (await page.locator('html').getAttribute('lang') !== 'en') return null;
  return page.evaluate(exceptions => {
    const han = /\p{Script=Han}/u;
    const location = element => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${[...element.classList].map(name => `.${name}`).join('')}`;
    const unexpected = [];
    const preserved = [];
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const element = node.parentElement;
      const text = node.textContent.trim();
      if (!element || element.closest('script, style') || !han.test(text)) continue;
      const exception = exceptions.find(item => element.closest(item.selector));
      if (exception) preserved.push({ element: location(element), text, selector: exception.selector, reason: exception.reason });
      else unexpected.push({ element: location(element), kind: 'text', value: text });
    }
    // The screenshot exception allows Chinese pixels, never untranslated alternative text.
    // Likewise, preserved quotations/candidates do not exempt any UI or accessibility attributes.
    for (const element of document.querySelectorAll('*')) {
      for (const attribute of element.attributes) {
        if (!['aria-label', 'title', 'alt'].includes(attribute.name) && !attribute.name.startsWith('data-label-')) continue;
        if (han.test(attribute.value)) unexpected.push({ element: location(element), kind: attribute.name, value: attribute.value });
      }
    }
    return { unexpected, preserved, screenshotAlt: document.querySelector('.gt img')?.getAttribute('alt') ?? null };
  }, preservedContent.exceptions);
}
