"""Cuts the web fonts in public/fonts/ down to the characters the built page uses.

Run through `npm run font` (scripts/subset-font.mjs finds a Python that has fonttools), from the root of
the repository, after `npm run build`.

Two source files, both in fonts-src/ (which is not in git):

  KuMincho-R.otf     the foundry's Ku Mincho (Version 1.10). Everything it has comes from here: its Latin,
                     figures and punctuation are the real ones.
  KuMincho-R.woff2   the extended file (some 50,000 Han characters). Only the Han characters the
                     foundry's file lacks are taken from it: its Latin, figures and punctuation are
                     malformed, full-width shapes and must never reach the page.

  public/fonts/km-page.woff2       from the first
  public/fonts/km-page-ext.woff2   from the second (always written, so that the stylesheet's reference
                                   resolves; it holds only a space when nothing is needed from it)
"""
import os
import sys
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

MAIN = 'fonts-src/KuMincho-R.otf'
EXTENDED = 'fonts-src/KuMincho-R.woff2'
OUT_MAIN = 'public/fonts/km-page.woff2'
OUT_EXT = 'public/fonts/km-page-ext.woff2'
BASIC = ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,-/()@:;!?「」，。、'
# What the page uses: vertical forms for the vertical chapter names of the index, ligatures, localised
# forms, and half-width forms for text-combine-upright. The file's other features are stylistic sets and
# width variants nothing on the page asks for; leaving them out drops four hundred glyphs and a quarter
# of the size.
FEATURES = ['vert', 'vrt2', 'locl', 'ccmp', 'liga', 'calt', 'hwid']


class PageText(HTMLParser):
    """Read rendered characters, including labels later displayed by controls.

    HTMLParser decodes entities such as &eacute; before collecting glyphs. Script
    and style contents are not page text and must not inflate the subset.
    """

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.excluded = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.excluded += 1
        elif not self.excluded:
            for name, value in attrs:
                if value and (name.startswith('data-label-') or name in ('title', 'aria-label')):
                    self.parts.append(value)

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.excluded:
            self.excluded -= 1

    def handle_data(self, data):
        if not self.excluded:
            self.parts.append(data)


def built_characters(directory):
    pages = sorted(Path(directory).rglob('*.html'))
    if not pages:
        sys.exit(f'No HTML pages in {directory}: run `npm run build` first.')
    characters = set(BASIC)
    for path in pages:
        parser = PageText()
        parser.feed(path.read_text(encoding='utf-8'))
        characters.update(''.join(parser.parts))
    print(f'Collecting characters from {len(pages)} built HTML pages.')
    return sorted(characters)


def is_han(ch):
    cp = ord(ch)
    return 0x3400 <= cp <= 0x9FFF or 0xF900 <= cp <= 0xFAFF or 0x20000 <= cp <= 0x3134F


def cut(source, chars, out):
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = FEATURES
    font = subset.load_font(source, options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=''.join(chars))
    subsetter.subset(font)
    subset.save_font(font, out, options)
    return os.path.getsize(out)


def main():
    if not os.path.exists('dist/index.html'):
        sys.exit('dist/index.html not found: run `npm run build` first.')
    if not os.path.exists(MAIN):
        sys.exit(f'{MAIN} not found: put the licensed Ku Mincho file there.')
    page = built_characters('dist')
    os.makedirs('fonts-src', exist_ok=True)
    os.makedirs('public/fonts', exist_ok=True)
    open('fonts-src/page.txt', 'w', encoding='utf-8').write(''.join(page))

    main_has = TTFont(MAIN, lazy=True).getBestCmap()
    from_main = [c for c in page if ord(c) in main_has]
    missing = [c for c in page if ord(c) not in main_has and not c.isspace()]
    from_ext = []
    if os.path.exists(EXTENDED):
        ext_has = TTFont(EXTENDED, lazy=True).getBestCmap()
        from_ext = [c for c in missing if is_han(c) and ord(c) in ext_has]
    left = [c for c in missing if c not in from_ext]

    size = cut(MAIN, from_main, OUT_MAIN)
    print(f'{OUT_MAIN}: {len(from_main)} characters, {round(size / 1024)} KB (the whole file is {round(os.path.getsize(MAIN) / 1024 / 1024, 1)} MB).')
    if os.path.exists(EXTENDED):
        size = cut(EXTENDED, from_ext or [' '], OUT_EXT)
        print(f'{OUT_EXT}: {len(from_ext)} characters the main file lacks ({"".join(from_ext) or "none"}), {round(size / 1024, 1)} KB.')
    else:
        print(f'{EXTENDED} not found: {OUT_EXT} left as it is.')
    if left:
        print(f'In neither file, left to the fallback fonts: {"".join(left)}')


if __name__ == '__main__':
    main()
