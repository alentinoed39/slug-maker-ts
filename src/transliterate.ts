// Folding tables that reduce a title to ASCII before slug normalization.

export type FoldPair = {
  readonly from: string;
  readonly to: string;
};

const SEQUENCE_FOLDS: readonly FoldPair[] = [
  { from: "ß", to: "ss" },
  { from: "æ", to: "ae" },
  { from: "Æ", to: "AE" },
  { from: "œ", to: "oe" },
  { from: "Œ", to: "OE" },
  { from: "ø", to: "o" },
  { from: "Ø", to: "O" },
  { from: "þ", to: "th" },
  { from: "Þ", to: "TH" },
  { from: "ð", to: "d" },
  { from: "Ð", to: "D" },
  { from: "ł", to: "l" },
  { from: "Ł", to: "L" },
  { from: "đ", to: "d" },
  { from: "Đ", to: "D" },
  { from: "ı", to: "i" },
  { from: "ŋ", to: "n" },
  { from: "ſ", to: "s" },
];

const GREEK_FOLDS: Readonly<Record<string, string>> = {
  α: "a", β: "b", γ: "g", δ: "d", ε: "e", ζ: "z", η: "e", θ: "th",
  ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", π: "p",
  ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
};

const CYRILLIC_FOLDS: Readonly<Record<string, string>> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh",
  з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
  ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function foldSequences(input: string): string {
  let out = input;
  for (const pair of SEQUENCE_FOLDS) {
    out = out.split(pair.from).join(pair.to);
  }
  return out;
}

export function foldScripts(input: string): string {
  let out = "";
  for (const char of input) {
    out += GREEK_FOLDS[char] ?? CYRILLIC_FOLDS[char] ?? char;
  }
  return out;
}

export function stripCombiningMarks(input: string): string {
  return input.normalize("NFD").replace(/\p{M}+/gu, "");
}

export function transliterate(input: string): string {
  return foldScripts(foldSequences(stripCombiningMarks(input)));
}
