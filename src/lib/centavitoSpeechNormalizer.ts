/**
 * CENTAVITO VOICE 4.0 — NORMALIZADOR DE PRONUNCIACIÓN FINANCIERA EN ESPAÑOL COLOMBIANO
 *
 * Convierte cifras monetarias COP, millones/miles de millones, porcentajes, decimales,
 * códigos de recurso (R10.1, R10.5, R31), rubros CCP (2.1.1), siglas institucionales (UPTC,
 * SIIF, CSU, SGR, PAC, ICES) y fechas en español hablado natural sin alterar la precisión
 * ni el significado de ninguna cifra.
 *
 * También resume inteligentemente tablas extensas y segmenta el texto en oraciones
 * para reproducción de baja latencia e interrupción inmediata (barge-in).
 */

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete',
  'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés',
  'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
];

const TENS = [
  '', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa',
];

const HUNDREDS = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos',
  'seiscientos', 'setecientos', 'ochocientos', 'novecientos',
];

function underThousandToWords(n: number, apocopateOne = false): string {
  if (n === 0) return '';
  if (n === 100) return 'cien';
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(HUNDREDS[h]);
  if (rem > 0) {
    if (rem < 30) {
      if (apocopateOne && rem === 1) parts.push('un');
      else if (apocopateOne && rem === 21) parts.push('veintiún');
      else parts.push(UNITS[rem]);
    } else {
      const t = Math.floor(rem / 10);
      const u = rem % 10;
      if (u === 0) parts.push(TENS[t]);
      else parts.push(`${TENS[t]} y ${apocopateOne && u === 1 ? 'un' : UNITS[u]}`);
    }
  }
  return parts.join(' ');
}

/** Convierte un entero no negativo (hasta 999 billones) a español natural colombiano */
export function integerToSpanishWords(raw: number, apocopateFinalOne = false): string {
  if (!Number.isFinite(raw)) return 'cero';
  const neg = raw < 0;
  const n = Math.floor(Math.abs(raw));
  if (n === 0) return 'cero';

  const parts: string[] = [];
  const trillions = Math.floor(n / 1_000_000_000_000); // billones en escala larga hispana
  const afterTril = n % 1_000_000_000_000;
  const millions = Math.floor(afterTril / 1_000_000);
  const afterMil = afterTril % 1_000_000;
  const thousands = Math.floor(afterMil / 1_000);
  const rest = afterMil % 1_000;

  if (trillions > 0) {
    if (trillions === 1) parts.push('un billón');
    else parts.push(`${integerToSpanishWords(trillions, true)} billones`);
  }

  if (millions > 0) {
    if (millions === 1) {
      parts.push('un millón');
    } else {
      const mThousands = Math.floor(millions / 1_000);
      const mRest = millions % 1_000;
      const mParts: string[] = [];
      if (mThousands > 0) {
        mParts.push(mThousands === 1 ? 'mil' : `${underThousandToWords(mThousands, true)} mil`);
      }
      if (mRest > 0) {
        mParts.push(underThousandToWords(mRest, true));
      }
      parts.push(`${mParts.join(' ')} millones`);
    }
  }

  if (thousands > 0) {
    if (thousands === 1) parts.push('mil');
    else parts.push(`${underThousandToWords(thousands, true)} mil`);
  }

  if (rest > 0) {
    parts.push(underThousandToWords(rest, apocopateFinalOne));
  }

  const out = parts.join(' ').replace(/\s+/g, ' ').trim();
  return neg ? `menos ${out}` : out;
}

/** Pronuncia la parte decimal preservando ceros a la izquierda: "07" -> "cero siete", "6" -> "seis" */
export function decimalDigitsToSpanish(decStr: string): string {
  const digits = decStr.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length > 1) {
    // Ej. "07" -> "cero siete", "005" -> "cero cero cinco"
    let leadingZeros = 0;
    while (leadingZeros < digits.length && digits[leadingZeros] === '0') leadingZeros++;
    const rest = digits.slice(leadingZeros);
    const zeroWords = Array(leadingZeros).fill('cero').join(' ');
    if (!rest) return zeroWords;
    const restNum = Number(rest);
    return `${zeroWords} ${integerToSpanishWords(restNum)}`;
  }
  const num = Number(digits);
  return integerToSpanishWords(num);
}

/** Parsea string numérico estilo colombiano ("565.247,6" o "76.000.000.000" o "94,07") */
function parseColombianNumber(numStr: string): { intPart: number; decStr: string | null } | null {
  const cleaned = numStr.trim();
  if (!cleaned) return null;

  // Caso con coma decimal colombiana: 565.247,6 o 94,07
  if (cleaned.includes(',')) {
    const [intRaw, decRaw] = cleaned.split(',');
    const intDigits = intRaw.replace(/\./g, '');
    if (!/^\d+$/.test(intDigits)) return null;
    return { intPart: Number(intDigits), decStr: decRaw || null };
  }

  // Caso con múltiples puntos de miles: 76.000.000.000 o 523.289.951.391
  const dotParts = cleaned.split('.');
  if (dotParts.length > 2 && dotParts.slice(1).every((p) => p.length === 3 && /^\d+$/.test(p))) {
    const intDigits = dotParts.join('');
    return { intPart: Number(intDigits), decStr: null };
  }

  // Caso de un solo punto: si tiene exactamente 3 dígitos después y >0 antes, suele ser miles en COP (ej. $76.000)
  if (dotParts.length === 2) {
    const [a, b] = dotParts;
    if (/^\d+$/.test(a) && /^\d+$/.test(b)) {
      if (b.length === 3 && a.length >= 1) {
        return { intPart: Number(a + b), decStr: null };
      }
      return { intPart: Number(a), decStr: b };
    }
  }

  if (/^\d+$/.test(cleaned)) {
    return { intPart: Number(cleaned), decStr: null };
  }
  return null;
}

function speakAmountValue(numStr: string, unit: 'pesos' | 'millones' | 'usd'): string {
  const parsed = parseColombianNumber(numStr);
  if (!parsed) return numStr;

  const { intPart, decStr } = parsed;
  if (unit === 'millones') {
    if (decStr && Number(decStr) > 0) {
      return `${integerToSpanishWords(intPart)} coma ${decimalDigitsToSpanish(decStr)} millones de pesos`;
    }
    if (intPart === 1) return 'un millón de pesos';
    return `${integerToSpanishWords(intPart, true)} millones de pesos`;
  }

  if (unit === 'usd') {
    if (decStr && Number(decStr) > 0) {
      return `${integerToSpanishWords(intPart)} coma ${decimalDigitsToSpanish(decStr)} dólares`;
    }
    return `${integerToSpanishWords(intPart, true)} dólares`;
  }

  // Pesos completos
  if (intPart === 0 && !decStr) return 'cero pesos';
  const endsInMillions = intPart >= 1_000_000 && intPart % 1_000_000 === 0;
  const intWords = integerToSpanishWords(intPart, true);
  if (decStr && Number(decStr) > 0) {
    return `${integerToSpanishWords(intPart)} coma ${decimalDigitsToSpanish(decStr)} pesos`;
  }
  return endsInMillions ? `${intWords} de pesos` : `${intWords} pesos`;
}

const MONTH_ABBR_MAP: Record<string, string> = {
  ene: 'enero',
  feb: 'febrero',
  mar: 'marzo',
  abr: 'abril',
  may: 'mayo',
  jun: 'junio',
  jul: 'julio',
  ago: 'agosto',
  sep: 'septiembre',
  sept: 'septiembre',
  oct: 'octubre',
  nov: 'noviembre',
  dic: 'diciembre',
};

const ACRONYM_MAP: [RegExp, string][] = [
  [/\bUPTC\b/g, 'u pe te ce'],
  [/\bVAFI\b/g, 'vafi'],
  [/\bVAF\b/g, 'vicerrectoría administrativa y financiera'],
  [/\bSIIF\b/g, 'sif'],
  [/\bGOOBI\b/g, 'gubi'],
  [/\bCSU\b/g, 'consejo superior universitario'],
  [/\bSGR\b/g, 'sistema general de regalías'],
  [/\bPAC\b/g, 'p a c'],
  [/\bPOA\b/g, 'p o a'],
  [/\bICES\b/g, 'íces'],
  [/\bIPC\b/g, 'i pe ce'],
  [/\bMEN\b/g, 'ministerio de educación'],
  [/\bDIAN\b/g, 'dian'],
  [/\bPILA\b/g, 'pila'],
  [/\bCxP\b/gi, 'cuentas por pagar'],
  [/\bCRP\b/g, 'certificado de registro presupuestal'],
  [/\bCDP\b/g, 'certificado de disponibilidad presupuestal'],
  [/\bCOP\b/g, 'pesos colombianos'],
  [/\bUNISALUD\b/gi, 'unisalud'],
  [/\bHHI\b/g, 'índice de concentración HHI'],
  [/\bWAPE\b/g, 'error porcentual ponderado'],
  [/\bRMSE\b/g, 'raíz del error cuadrático medio'],
  [/\bMAE\b/g, 'error absoluto medio'],
];

/**
 * Normaliza texto financiero escrito para que cualquier motor TTS (neuronal o Web Speech)
 * lo pronuncie en español colombiano natural y preciso.
 */
export function normalizeFinancialSpeech(rawText: string): string {
  if (!rawText) return '';

  let text = rawText;

  // 1. Eliminar bloques de código y tablas Markdown extensas (se resumen para voz)
  const hadMarkdownTable = /\n\|[^\n]+\|\n\|[\s:|-]+\|/m.test(text);
  text = text.replace(/```[\s\S]*?```/g, ' ');
  text = text.replace(/^\s*\|.*\|\s*$/gm, ' ');

  // 2. Limpiar marcado markdown y símbolos decorativos
  text = text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_`>~]/g, ' ')
    .replace(/[•▪►▸→⇒←✓✔✅⚠️🚨📊📈📉💵💰🎓⚖️🔮🔍🗺️👥]/g, ' ')
    .replace(/—|–/g, ', ')
    .replace(/−/g, '-');

  // 3. Códigos de recursos institucionales: R10.1, R10.5, R16.0, R31, R34
  text = text.replace(/\bR(\d{1,2})\.(\d{1,2})\b/g, (_m, a, b) => {
    return `recurso ${integerToSpanishWords(Number(a))} punto ${integerToSpanishWords(Number(b))}`;
  });
  text = text.replace(/\bR(\d{1,2})\b/g, (_m, a) => {
    return `recurso ${integerToSpanishWords(Number(a))}`;
  });

  // 4. Códigos de rubros presupuestales CCP de 3+ niveles: 2.1.1, 2.1.2.1
  text = text.replace(/\b(?:rubro\s+|grupo\s+)?(\d)\.(\d)\.(\d)(?:\.(\d))?\b/gi, (_m, a, b, c, d) => {
    const segs = [a, b, c, ...(d ? [d] : [])].map((x) => integerToSpanishWords(Number(x)));
    return `rubro ${segs.join(' punto ')}`;
  });

  // 5. Fechas abreviadas tipo "31-dic", "29-oct", "1-dic"
  text = text.replace(
    /\b(\d{1,2})-(ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic)\b/gi,
    (_m, dayRaw, monRaw) => {
      const day = Number(dayRaw);
      const mon = MONTH_ABBR_MAP[monRaw.toLowerCase()] || monRaw;
      const dayWord = day === 1 ? 'primero' : integerToSpanishWords(day);
      return `${dayWord} de ${mon}`;
    }
  );

  // 6. Valores monetarios en millones: +$11.512,9 M | -$155,1 M | $565.247,6 M | $76.000 M
  text = text.replace(
    /([+-]?)\s*\$\s*([\d.]+(?:,\d+)?)\s*(?:M\b|MM\b|millones\b)/gi,
    (_m, sign, num) => {
      const prefix = sign === '-' ? 'menos ' : sign === '+' ? 'más ' : '';
      return `${prefix}${speakAmountValue(num, 'millones')}`;
    }
  );

  // 7. Valores en dólares: US$0.10 o USD 10
  text = text.replace(/(?:US\$|USD\s*)([\d.,]+)/gi, (_m, num) => speakAmountValue(num, 'usd'));

  // 8. Valores monetarios completos en COP: $76.000.000.000 | -$1.999.300.000 | $0
  text = text.replace(/([+-]?)\s*\$\s*([\d.]+(?:,\d+)?)/g, (_m, sign, num) => {
    const prefix = sign === '-' ? 'menos ' : sign === '+' ? 'más ' : '';
    return `${prefix}${speakAmountValue(num, 'pesos')}`;
  });

  // 9. Porcentajes: 94,07 % | -15% | +4,5% | 98.60%
  text = text.replace(/([+-]?)\s*(\d+(?:[.,]\d+)?)\s*%/g, (_m, sign, rawNum) => {
    const prefix = sign === '-' ? 'menos ' : sign === '+' ? 'más ' : '';
    const sep = rawNum.includes(',') ? ',' : rawNum.includes('.') ? '.' : null;
    if (sep) {
      const [intPart, decPart] = rawNum.split(sep);
      return `${prefix}${integerToSpanishWords(Number(intPart))} coma ${decimalDigitsToSpanish(decPart)} por ciento`;
    }
    return `${prefix}${integerToSpanishWords(Number(rawNum))} por ciento`;
  });

  // 10. Fórmulas abreviadas comunes en finanzas públicas UPTC
  text = text
    .replace(/\bC\s*-\s*P\b/g, 'compromisos menos pagos')
    .replace(/\bO\s*-\s*P\b/g, 'obligaciones menos pagos')
    .replace(/\bC\s*-\s*O\b/g, 'compromisos menos obligaciones')
    .replace(/\bC\s*≥\s*O\s*≥\s*P\b/g, 'compromisos mayores o iguales a obligaciones y estas a pagos')
    .replace(/\bart\.\s*(\d+)/gi, (_m, n) => `artículo ${integerToSpanishWords(Number(n))}`)
    .replace(/\barts\.\s*(\d+)\s*-\s*(\d+)/gi, (_m, a, b) => `artículos ${integerToSpanishWords(Number(a))} al ${integerToSpanishWords(Number(b))}`);

  // 11. Siglas institucionales y técnicas
  for (const [rx, spoken] of ACRONYM_MAP) {
    text = text.replace(rx, spoken);
  }

  // 12. Espaciado y puntuación natural
  text = text
    .replace(/\s*\|\s*/g, '. ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();

  if (hadMarkdownTable && !/en pantalla/i.test(text)) {
    text += ' Puedes consultar el detalle completo de la tabla en pantalla.';
  }

  return text;
}

/** Resume inteligentemente textos largos para lectura hablada fluida */
export function summarizeForVoice(rawText: string, maxChars = 540): string {
  const normalized = normalizeFinancialSpeech(rawText);
  if (normalized.length <= maxChars) return normalized;

  const sentences = splitIntoSpeechChunks(normalized, maxChars);
  let acc = '';
  for (const s of sentences) {
    if ((acc + ' ' + s).trim().length > maxChars - 58) break;
    acc = (acc ? acc + ' ' : '') + s;
  }
  if (!acc) {
    acc = normalized.slice(0, maxChars - 60).replace(/\s+\S*$/, '') + '.';
  }
  if (!/en pantalla/i.test(acc)) {
    acc += ' El desglose completo está disponible en pantalla.';
  }
  return acc.trim();
}

/**
 * Divide texto normalizado en fragmentos oracionales naturales para streaming de audio
 * de baja latencia y barge-in instantáneo (patrón limpio inspirado en arquitectura JARVIS).
 */
export function splitIntoSpeechChunks(normalizedText: string, maxChunkLen = 220): string[] {
  const clean = normalizedText.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChunkLen) return [clean];

  const rawSentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of rawSentences) {
    if (!sentence.trim()) continue;
    if ((current + ' ' + sentence).trim().length <= maxChunkLen) {
      current = (current ? current + ' ' : '') + sentence.trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxChunkLen) {
        current = sentence.trim();
      } else {
        // Dividir por comas si una oración única es demasiado extensa
        const clauses = sentence.split(/(?<=,)\s+/);
        let sub = '';
        for (const cl of clauses) {
          if ((sub + ' ' + cl).trim().length <= maxChunkLen) {
            sub = (sub ? sub + ' ' : '') + cl.trim();
          } else {
            if (sub) chunks.push(sub);
            sub = cl.trim();
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}
