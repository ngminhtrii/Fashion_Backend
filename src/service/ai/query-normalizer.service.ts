import { sanitizeFullTextQuery } from '../../common/utils/product-fulltext.util';

/** Conversational multi-word phrases stripped before FTS (longest first). */
const MULTI_WORD_FILLERS: string[] = [
  'shop bạn',
  'shop ban',
  'cho mình',
  'cho minh',
  'giúp mình',
  'giup minh',
  'tôi muốn',
  'toi muon',
  'mình muốn',
  'minh muon',
  'muốn tìm',
  'muon tim',
  'tìm kiếm',
  'tim kiem',
  'có những',
  'co nhung',
  'sản phẩm',
  'san pham',
  'đang có',
  'dang co',
  'tìm giúp',
  'tim giup',
  'xem giúp',
  'xem giup',
  'hiện tại',
  'hien tai',
  'những mẫu',
  'nhung mau',
  'liên quan đến',
  'lien quan den',
  'liên quan',
  'lien quan',
];

/** Single-token conversational fillers — not product/style descriptors. */
const STOP_WORDS = new Set([
  'shop',
  'ban',
  'bạn',
  'cho',
  'minh',
  'mình',
  'toi',
  'tôi',
  'muon',
  'muốn',
  'co',
  'có',
  'nhung',
  'những',
  'san',
  'sản',
  'pham',
  'phẩm',
  'mau',
  'mẫu',
  'nao',
  'nào',
  'hien',
  'hiện',
  'tai',
  'tại',
  'dang',
  'đang',
  'tim',
  'tìm',
  'giup',
  'giúp',
  'xem',
  'khong',
  'không',
  'nhe',
  'nhé',
  've',
  'về',
  'cac',
  'các',
  'mot',
  'một',
  'vai',
  'vài',
  'loai',
  'loại',
  'gi',
  'gì',
  'duoc',
  'được',
  'outfit',
  'di',
  'đi',
  'a',
  'ạ',
  'la',
  'là',
  'theo',
  'voi',
  'với',
  'va',
  'và',
  'please',
  'thanks',
  'thank',
  'you',
  'some',
  'any',
  'the',
  'for',
  'me',
  'my',
  'i',
  'want',
  'need',
  'find',
  'search',
  'show',
  'list',
  'about',
  'looking',
  'to',
  'items',
  'item',
  'products',
  'product',
  'store',
  'fashion',
  'cua',
  'của',
  'giup',
]);

const stripAccents = (value: string): string =>
  value.normalize('NFD').replace(/\p{M}/gu, '');

const tokenize = (text: string): string[] => text.split(/\s+/).filter(Boolean);

const removePhraseTokens = (tokens: string[], phraseWords: string[]): string[] => {
  if (!phraseWords.length || tokens.length < phraseWords.length) return tokens;

  const normPhrase = phraseWords.map((w) => stripAccents(w.toLowerCase()));
  const result = [...tokens];

  for (let i = 0; i <= result.length - phraseWords.length; ) {
    const slice = result
      .slice(i, i + phraseWords.length)
      .map((t) => stripAccents(t.toLowerCase()));
    const matched = slice.every((t, j) => t === normPhrase[j]);
    if (matched) {
      result.splice(i, phraseWords.length);
      continue;
    }
    i += 1;
  }

  return result;
};

const removeMultiWordFillers = (tokens: string[]): string[] => {
  let current = tokens;
  const sorted = [...MULTI_WORD_FILLERS].sort(
    (a, b) => b.split(/\s+/).length - a.split(/\s+/).length,
  );

  for (const phrase of sorted) {
    current = removePhraseTokens(current, tokenize(phrase));
  }

  return current;
};

const removeStopWordTokens = (tokens: string[]): string[] =>
  tokens.filter((token) => {
    const norm = stripAccents(token.toLowerCase());
    return norm.length >= 2 && !STOP_WORDS.has(norm);
  });

export const queryNormalizerService = {
  /**
   * Local fallback normalizer — strips conversational filler, keeps product/style terms.
   * Not used when Gemini structured extraction succeeds.
   */
  normalize(raw: string): string {
    const cleaned = sanitizeFullTextQuery(raw).toLowerCase();
    if (!cleaned) return '';

    let tokens = tokenize(cleaned);
    tokens = removeMultiWordFillers(tokens);
    tokens = removeStopWordTokens(tokens);

    const normalized = tokens.join(' ').trim().slice(0, 200);

    if (normalized !== cleaned) {
      console.info('[QueryNormalizer]', { raw: raw.slice(0, 120), normalized });
    }

    return normalized;
  },

  /** Subphrase variants for FTS retry (does not re-run filler stripping). */
  buildSearchVariants(keywords: string): string[] {
    const primary = sanitizeFullTextQuery(keywords).toLowerCase().trim();
    const variants = new Set<string>();

    if (primary) variants.add(primary);

    const tokens = tokenize(primary);
    for (let i = 0; i < tokens.length; i++) {
      for (let len = Math.min(4, tokens.length - i); len >= 1; len--) {
        const phrase = tokens.slice(i, i + len).join(' ');
        if (phrase.length >= 2) variants.add(phrase);
      }
    }

    return [...variants].slice(0, 8);
  },
};
