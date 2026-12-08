export interface ReaderPage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface ReaderChapterRef {
  number: number;
  title: string;
  scheduled?: boolean;
}

export interface ReaderSeries {
  id: number;
  slug: string;
  title: string;
}

export function chapterLabel(c: ReaderChapterRef, fmt: (n: number) => string) {
  return c.title ? `Bölüm ${fmt(c.number)}: ${c.title}` : `Bölüm ${fmt(c.number)}`;
}
