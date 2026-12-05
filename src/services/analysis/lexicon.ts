const DOSE_UNITS =
  'ml|cc|mg|damla|pompa|şase|sase|tablets?|tab|hap|ölçek|olcek|drops?|pumps?|sachets?|scoops?|pills?|gotas?|pulsaci[oó]n(?:es)?|sobres?|comprimidos?|comp|pastillas?|cucharadas?|medidas?';

const FRACTIONS = 'yarım|çeyrek|1\\/2|1\\/4|half|quarter|medio|media|un\\s+cuarto';

const NOT_LETTER_AFTER = '(?![\\p{L}])';
const NOT_LETTER_BEFORE = '(?<![\\p{L}])';

const MORNING = 'sabah|morning|mañana|manana';
const EVENING = 'ak[sş]am|evening|night|noche|tarde';
const AND = 've|&|and|y|-|\\/|,';

const UNTIL_FINISHED =
  "bitene\\s*(?:kadar|dek)|until\\s+(?:it(?:'s|\\s+is)?\\s+)?(?:finished|gone|empty|done)|hasta\\s+(?:que\\s+)?(?:se\\s+)?(?:acabe|termine|agote)|hasta\\s+terminar";

const TWICE_DAILY =
  'g[üu]nde\\s*2(?:\\s*(?:kez|defa))?|2\\s*(?:kez|defa)|iki\\s*(?:kez|defa)|twice|2\\s*times|two\\s*times|2\\s*veces|dos\\s*veces|12\\s*saatte\\s*bir';

const TWICE_DAILY_SUFFIX = '(?:\\s*(?:a\\s+day|daily|per\\s+day|al\\s+d[ií]a|diarias?))?';

const DAY_WORDS = 'gün|gun|days?|días?|dias?';

export const LEXICON = {
  untilFinished: new RegExp(`(?:${UNTIL_FINISHED})`, 'i'),
  days: new RegExp(`(?<![.,\\d])(\\d{1,2})\\s*(?:${DAY_WORDS}|g|d)${NOT_LETTER_AFTER}`, 'iu'),
  morning: new RegExp(`(?:${MORNING})`, 'i'),
  evening: new RegExp(`(?:${EVENING})`, 'i'),
  twiceDaily: new RegExp(`(?:${TWICE_DAILY})`, 'i'),
  skin: /(?:pomad|krem|mantar|oksijen|ointment|cream|fungal|fungus|peroxide|pomada|crema|hongo|oxigenada)/i,
  oral: /(?:ağız|agiz|kantaron|proseptik|mouth|oral|boca|bucal|st\.?\s*john|san\s*juan)/i,
  eyeOrEar: /(?:göz|goz|kulak|\beye|\bear\b|ojo|o[ií]do)/i,
  drops: /(?:damla|drop|gota)/i,
  supplement:
    /(?:vitamin|flora|şase|sase|probiyotik|probiotic|supplement|suplemento|probi[oó]tico|sachet|sobre)/i,
  dose: new RegExp(
    `((?:\\d+(?:[.,]\\d+)?|(?:${FRACTIONS}))\\s*(?:${DOSE_UNITS})${NOT_LETTER_AFTER}|ince\\s*tabaka|thin\\s*layer|capa\\s*fina|bölge\\s*temizlenecek)`,
    'iu',
  ),
  noise: [
    new RegExp(`\\d{1,2}\\s*(?:${DAY_WORDS})${NOT_LETTER_AFTER}`, 'giu'),
    new RegExp(`(?:${UNTIL_FINISHED})`, 'gi'),
    new RegExp(`(?:${MORNING})\\s*(?:${AND})?\\s*(?:${EVENING})`, 'gi'),
    new RegExp(`(?:${TWICE_DAILY})${TWICE_DAILY_SUFFIX}`, 'gi'),
    new RegExp(
      `${NOT_LETTER_BEFORE}(?:sabahlar[ıi]?|ak[sş]amlar[ıi]?|${MORNING}|${EVENING})${NOT_LETTER_AFTER}`,
      'giu',
    ),
  ],
} as const;
