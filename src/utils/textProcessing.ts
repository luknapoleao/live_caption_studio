/**
 * Pos-processamento de texto transcrito.
 *
 * Aplica, em ordem:
 *  1. Limpeza de espacos.
 *  2. Remocao de repeticoes simples (palavras/bigramas duplicados em sequencia).
 *  3. Capitalizacao automatica (inicio de frase e apos pontuacao final).
 *  4. Correcao basica de pontuacao (ponto final, espacos antes de pontuacao).
 *
 * Exemplo:
 *   entrada: "entao pessoal hoje nos vamos falar sobre producao audiovisual"
 *   saida:   "Entao pessoal, hoje vamos falar sobre producao audiovisual."
 *
 * Observacao: as regras sao heuristicas e propositalmente conservadoras para
 * nao distorcer o conteudo falado ao vivo.
 */

/** Conectivos comuns no inicio de frase que costumam pedir virgula em PT. */
const PT_DISCOURSE_MARKERS = [
  "entao",
  "então",
  "bom",
  "bem",
  "olha",
  "veja",
  "pois bem",
  "enfim",
  "ou seja",
];

/** Reduz multiplos espacos e remove espacos nas bordas. */
export function normalizeSpaces(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Remove repeticoes imediatas de palavras (ex.: "vamos vamos") e de bigramas
 * (ex.: "nos vamos nos vamos"). Util para hesitacoes captadas pela IA.
 */
export function removeSimpleRepetitions(text: string): string {
  const words = text.split(" ").filter(Boolean);

  // Remove palavras duplicadas consecutivas (case-insensitive).
  const dedupWords: string[] = [];
  for (const word of words) {
    const prev = dedupWords[dedupWords.length - 1];
    if (!prev || prev.toLowerCase() !== word.toLowerCase()) {
      dedupWords.push(word);
    }
  }

  // Remove bigramas duplicados consecutivos.
  const result: string[] = [];
  let i = 0;
  while (i < dedupWords.length) {
    if (i + 3 < dedupWords.length) {
      const a = `${dedupWords[i]} ${dedupWords[i + 1]}`.toLowerCase();
      const b = `${dedupWords[i + 2]} ${dedupWords[i + 3]}`.toLowerCase();
      if (a === b) {
        result.push(dedupWords[i], dedupWords[i + 1]);
        i += 4;
        continue;
      }
    }
    result.push(dedupWords[i]);
    i += 1;
  }

  return result.join(" ");
}

/** Capitaliza a primeira letra de cada frase. */
export function capitalizeSentences(text: string): string {
  // Capitaliza o primeiro caractere alfabetico do texto e apos . ! ?
  return text.replace(/(^\s*|[.!?]\s+)([a-zà-ÿ])/g, (_, sep: string, ch: string) => {
    return sep + ch.toUpperCase();
  });
}

/** Insere uma virgula apos marcadores de discurso no inicio da frase. */
export function applyDiscourseCommas(text: string): string {
  let out = text;
  for (const marker of PT_DISCOURSE_MARKERS) {
    const re = new RegExp(`(^|[.!?]\\s+)(${marker})\\s+`, "gi");
    out = out.replace(re, (_, sep: string, m: string) => `${sep}${m}, `);
  }
  return out;
}

/** Garante pontuacao final e remove espacos antes de pontuacao. */
export function fixBasicPunctuation(text: string): string {
  let out = text;
  // Remove espaco antes de pontuacao.
  out = out.replace(/\s+([,.!?;:])/g, "$1");
  // Garante espaco apos pontuacao quando seguida de letra.
  out = out.replace(/([,.!?;:])([^\s])/g, "$1 $2");
  out = normalizeSpaces(out);
  // Adiciona ponto final se o texto nao terminar com pontuacao.
  if (out.length > 0 && !/[.!?]$/.test(out)) {
    out += ".";
  }
  return out;
}

/**
 * Pipeline completo de pos-processamento de uma frase transcrita.
 */
export function processCaption(raw: string): string {
  if (!raw) return "";
  let text = normalizeSpaces(raw);
  text = removeSimpleRepetitions(text);
  text = applyDiscourseCommas(text);
  text = capitalizeSentences(text);
  text = fixBasicPunctuation(text);
  return text;
}

/**
 * Quebra o texto em linhas respeitando o limite de caracteres, sem cortar
 * palavras. Usado para exibicao/preview e para formatar o envio ao vMix.
 */
export function wrapText(text: string, maxCharsPerLine: number): string[] {
  if (maxCharsPerLine <= 0) return [text];
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line.length === 0) {
      line = word;
    } else if (line.length + 1 + word.length <= maxCharsPerLine) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
