/** Deliberate Cantonese content in both locales; these are not missing translations. */
export const preservedContent = {
    seals: ["正音", "落字", "辨文", "留聲"],
    audioQuote: {
        parts: ["當今天下嘅英雄，", "就係使君你，同我喇。"],
        text: "當今天下嘅英雄，就係使君你，同我喇。",
    },
    exceptions: [
        { selector: ".hd .brand .bn", reason: "The header preserves the Cantonese organization name in both editions." },
        { selector: ".labels .lh", reason: "English map labels reveal the original Cantonese place names alongside Jyutping on hover." },
        { selector: "#place-readings .han", reason: "Place readings pair the same Cantonese names with Jyutping and English." },
        { selector: ".jp-example .han", reason: "The character in the Jyutping example illustrates its pronunciation." },
        { selector: ".seal", reason: "The four Cantonese seals are decorative artwork." },
        { selector: ".zg-quote", reason: "The recording's original Cantonese quotation is followed by an English gloss." },
        { selector: ".jt-stage, .jt-cand, [data-typing-glyphs]", reason: "The IME demonstrates Cantonese input and candidates; controls are translated." },
        { selector: ".gt img", reason: "The source screenshot demonstrates Google Translate's Cantonese output; its alt is translated." },
        { selector: ".lang-switch", reason: "The link to the Cantonese version names its target language as 粵." },
    ],
} as const;
