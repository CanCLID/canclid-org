import type { Category } from "../data/projects";

export interface ChapterMessages {
    cat: Category;
    zh: string;
    nav: string;
    seal: string;
    reach: string[];
    /** Two phrases that each fit a line on a narrow phone. */
    preview: [string, string];
    expand: string;
    say: string;
    sayLink?: { text: string; url: string };
    sayTail?: string;
}

export interface PageMessages {
    skip: string;
    home: string;
    switchLanguage: string;
    chapterNav: string;
    overview: string;
    externalNav: string;
    projects: string;
    mapDescription: string;
    headlineLabel: string;
    headlineIntro: string;
    headlineFirst: string;
    headlineSecond: string;
    headlineEnd: string;
    lede: string;
    shortLede: string;
    scroll: string;
    jyutpingExample: string;
    readings: {
        open: string;
        hint: string;
        keyboardHint: string;
        title: string;
        chapter: string;
        all: string;
        search: string;
        empty: string;
        close: string;
    };
    collapse: string;
    translateAlt: string;
    audioPlay: string;
    audioPause: string;
    audioError: string;
    audioRetry: string;
    audioProgress: string;
    audioGloss: string;
    playKeys: string;
    playGo: string;
    playBack: string;
    allHeading: string;
    moreStart: string;
    moreJoin: string;
    moreEnd: string;
    contact: string;
    worldwide: string;
    memberCities: string;
    loading: {
        title: string;
        initial: string;
        renderer: string;
        textures: string;
        terrain: string;
        landmarks: string;
        built: string;
        ready: string;
        slow: string;
        skip: string;
        enter: string;
        preview: string;
        replay: string;
        exitPreview: string;
    };
    typing: { heading: string; play: string; pause: string; replay: string; steps: [string, string, string] };
    flatMapLabel: string;
    chapters: ChapterMessages[];
}
