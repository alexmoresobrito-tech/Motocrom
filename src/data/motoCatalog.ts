import type { CatalogMoto, MotoCard, MotoCategory, MotoRarity } from '../types/moto';

export const CATALOG_BRANDS = [
  'Yamaha',
  'Honda',
  'Kawasaki',
  'Suzuki',
  'Ducati',
  'BMW',
  'KTM',
  'Aprilia',
  'Triumph',
  'Harley-Davidson',
  'Royal Enfield',
  'Vespa',
  'Piaggio',
  'Kymco',
  'Husqvarna',
  'GasGas',
  'Benelli',
  'MV Agusta',
] as const;

type RawTuple = [
  brand: (typeof CATALOG_BRANDS)[number],
  model: string,
  category: MotoCategory,
  displacementCc: number,
  rarity: MotoRarity,
];

const RAW_CATALOG: RawTuple[] = [
  // YAMAHA (14)
  ['Yamaha', 'NMAX 125', 'Scooter', 125, 'Común'],
  ['Yamaha', 'XMAX 125', 'Scooter', 125, 'Común'],
  ['Yamaha', 'XMAX 300', 'Scooter', 292, 'Común'],
  ['Yamaha', 'TMAX 560', 'Scooter', 562, 'Rara'],
  ['Yamaha', 'MT-125', 'Naked', 125, 'Común'],
  ['Yamaha', 'MT-07', 'Naked', 689, 'Común'],
  ['Yamaha', 'MT-09', 'Naked', 890, 'Rara'],
  ['Yamaha', 'MT-10 SP', 'Naked', 998, 'Épica'],
  ['Yamaha', 'Ténéré 700', 'Trail', 689, 'Rara'],
  ['Yamaha', 'Tracer 9 GT', 'Trail', 890, 'Rara'],
  ['Yamaha', 'XSR700', 'Clásica', 689, 'Rara'],
  ['Yamaha', 'XSR900 GP', 'Clásica', 890, 'Épica'],
  ['Yamaha', 'YZF-R7', 'Deportiva', 689, 'Rara'],
  ['Yamaha', 'YZF-R1M', 'Deportiva', 998, 'Legendaria'],

  // HONDA (15)
  ['Honda', 'PCX 125', 'Scooter', 125, 'Común'],
  ['Honda', 'SH125i Scoopy', 'Scooter', 125, 'Común'],
  ['Honda', 'Forza 125', 'Scooter', 125, 'Común'],
  ['Honda', 'Forza 350', 'Scooter', 330, 'Común'],
  ['Honda', 'X-ADV 750', 'Scooter', 745, 'Rara'],
  ['Honda', 'CB125R', 'Naked', 125, 'Común'],
  ['Honda', 'CB500F', 'Naked', 471, 'Común'],
  ['Honda', 'CB650R', 'Naked', 649, 'Rara'],
  ['Honda', 'CB750 Hornet', 'Naked', 755, 'Rara'],
  ['Honda', 'CB1000R Black Edition', 'Naked', 998, 'Épica'],
  ['Honda', 'NX500', 'Trail', 471, 'Común'],
  ['Honda', 'XL750 Transalp', 'Trail', 755, 'Rara'],
  ['Honda', 'CRF1100L Africa Twin', 'Trail', 1084, 'Épica'],
  ['Honda', 'CMX500 Rebel', 'Custom', 471, 'Común'],
  ['Honda', 'CBR1000RR-R Fireblade SP', 'Deportiva', 1000, 'Legendaria'],

  // KAWASAKI (11)
  ['Kawasaki', 'Z125', 'Naked', 125, 'Común'],
  ['Kawasaki', 'Z400', 'Naked', 399, 'Común'],
  ['Kawasaki', 'Z650', 'Naked', 649, 'Común'],
  ['Kawasaki', 'Z900', 'Naked', 948, 'Rara'],
  ['Kawasaki', 'Z H2', 'Naked', 998, 'Épica'],
  ['Kawasaki', 'Z650RS', 'Clásica', 649, 'Rara'],
  ['Kawasaki', 'Z900RS', 'Clásica', 948, 'Épica'],
  ['Kawasaki', 'Versys 650', 'Trail', 649, 'Común'],
  ['Kawasaki', 'Ninja 400', 'Deportiva', 399, 'Común'],
  ['Kawasaki', 'Ninja ZX-6R', 'Deportiva', 636, 'Rara'],
  ['Kawasaki', 'Ninja H2R', 'Deportiva', 998, 'Legendaria'],

  // SUZUKI (10)
  ['Suzuki', 'Burgman 125', 'Scooter', 125, 'Común'],
  ['Suzuki', 'Burgman 400', 'Scooter', 400, 'Común'],
  ['Suzuki', 'SV650', 'Naked', 645, 'Común'],
  ['Suzuki', 'GSX-8S', 'Naked', 776, 'Rara'],
  ['Suzuki', 'GSX-S1000', 'Naked', 999, 'Épica'],
  ['Suzuki', 'V-Strom 650', 'Trail', 645, 'Común'],
  ['Suzuki', 'V-Strom 800DE', 'Trail', 776, 'Rara'],
  ['Suzuki', 'V-Strom 1050DE', 'Trail', 1037, 'Rara'],
  ['Suzuki', 'GSX-R1000R', 'Deportiva', 999, 'Épica'],
  ['Suzuki', 'Hayabusa GSX-1300R', 'Deportiva', 1340, 'Legendaria'],

  // DUCATI (12)
  ['Ducati', 'Scrambler Icon', 'Clásica', 803, 'Rara'],
  ['Ducati', 'Monster 937', 'Naked', 937, 'Rara'],
  ['Ducati', 'Streetfighter V2', 'Naked', 955, 'Épica'],
  ['Ducati', 'Streetfighter V4 S', 'Naked', 1103, 'Épica'],
  ['Ducati', 'Hypermotard 950 SP', 'Supermotard', 937, 'Épica'],
  ['Ducati', 'Hypermotard 698 Mono', 'Supermotard', 659, 'Rara'],
  ['Ducati', 'Multistrada V2', 'Trail', 937, 'Rara'],
  ['Ducati', 'Multistrada V4 Pikes Peak', 'Trail', 1158, 'Épica'],
  ['Ducati', 'DesertX', 'Trail', 937, 'Épica'],
  ['Ducati', 'Diavel V4', 'Custom', 1158, 'Épica'],
  ['Ducati', 'Panigale V2', 'Deportiva', 955, 'Épica'],
  ['Ducati', 'Panigale V4 R', 'Deportiva', 998, 'Legendaria'],

  // BMW (12)
  ['BMW', 'C 400 GT', 'Scooter', 350, 'Rara'],
  ['BMW', 'CE 04', 'Scooter', 0, 'Rara'],
  ['BMW', 'G 310 R', 'Naked', 313, 'Común'],
  ['BMW', 'F 900 R', 'Naked', 895, 'Rara'],
  ['BMW', 'S 1000 R', 'Naked', 999, 'Épica'],
  ['BMW', 'F 800 GS', 'Trail', 895, 'Rara'],
  ['BMW', 'F 900 GS', 'Trail', 895, 'Rara'],
  ['BMW', 'R 1250 GS Adventure', 'Trail', 1254, 'Épica'],
  ['BMW', 'R 1300 GS', 'Trail', 1300, 'Épica'],
  ['BMW', 'R nineT', 'Clásica', 1170, 'Épica'],
  ['BMW', 'R 18', 'Custom', 1802, 'Épica'],
  ['BMW', 'M 1000 RR', 'Deportiva', 999, 'Legendaria'],

  // KTM (10)
  ['KTM', '125 Duke', 'Naked', 125, 'Común'],
  ['KTM', '390 Duke', 'Naked', 399, 'Común'],
  ['KTM', '790 Duke', 'Naked', 799, 'Rara'],
  ['KTM', '990 Duke', 'Naked', 947, 'Épica'],
  ['KTM', '1390 Super Duke R', 'Naked', 1350, 'Épica'],
  ['KTM', '390 Adventure', 'Trail', 373, 'Común'],
  ['KTM', '890 Adventure R', 'Trail', 889, 'Rara'],
  ['KTM', '1290 Super Adventure S', 'Trail', 1301, 'Épica'],
  ['KTM', '690 SMC R', 'Supermotard', 693, 'Rara'],
  ['KTM', 'RC 8C', 'Deportiva', 889, 'Legendaria'],

  // APRILIA (9)
  ['Aprilia', 'SR GT 125', 'Scooter', 125, 'Común'],
  ['Aprilia', 'SX 125', 'Supermotard', 125, 'Común'],
  ['Aprilia', 'RS 125', 'Deportiva', 125, 'Común'],
  ['Aprilia', 'RS 457', 'Deportiva', 457, 'Rara'],
  ['Aprilia', 'RS 660', 'Deportiva', 659, 'Rara'],
  ['Aprilia', 'Tuono 660', 'Naked', 659, 'Rara'],
  ['Aprilia', 'Tuareg 660', 'Trail', 659, 'Rara'],
  ['Aprilia', 'Tuono V4 Factory', 'Naked', 1077, 'Épica'],
  ['Aprilia', 'RSV4 Factory', 'Deportiva', 1099, 'Legendaria'],

  // TRIUMPH (11)
  ['Triumph', 'Speed 400', 'Clásica', 398, 'Común'],
  ['Triumph', 'Trident 660', 'Naked', 660, 'Rara'],
  ['Triumph', 'Street Triple 765 RS', 'Naked', 765, 'Épica'],
  ['Triumph', 'Speed Triple 1200 RS', 'Naked', 1160, 'Épica'],
  ['Triumph', 'Bonneville T100', 'Clásica', 900, 'Rara'],
  ['Triumph', 'Bonneville T120', 'Clásica', 1200, 'Épica'],
  ['Triumph', 'Scrambler 900', 'Clásica', 900, 'Rara'],
  ['Triumph', 'Scrambler 1200 XE', 'Clásica', 1200, 'Épica'],
  ['Triumph', 'Tiger Sport 660', 'Trail', 660, 'Rara'],
  ['Triumph', 'Tiger 900 Rally Pro', 'Trail', 888, 'Épica'],
  ['Triumph', 'Rocket 3 R', 'Custom', 2458, 'Legendaria'],

  // HARLEY-DAVIDSON (10)
  ['Harley-Davidson', 'Nightster', 'Custom', 975, 'Rara'],
  ['Harley-Davidson', 'Sportster S', 'Custom', 1252, 'Épica'],
  ['Harley-Davidson', 'Iron 883', 'Custom', 883, 'Rara'],
  ['Harley-Davidson', 'Forty-Eight', 'Custom', 1202, 'Rara'],
  ['Harley-Davidson', 'Street Bob 114', 'Custom', 1868, 'Épica'],
  ['Harley-Davidson', 'Fat Boy 114', 'Custom', 1868, 'Épica'],
  ['Harley-Davidson', 'Breakout 117', 'Custom', 1923, 'Épica'],
  ['Harley-Davidson', 'Low Rider ST', 'Custom', 1923, 'Épica'],
  ['Harley-Davidson', 'Pan America 1250', 'Trail', 1252, 'Épica'],
  ['Harley-Davidson', 'CVO Road Glide', 'Custom', 1977, 'Legendaria'],

  // ROYAL ENFIELD (8)
  ['Royal Enfield', 'HNTR 350', 'Clásica', 349, 'Común'],
  ['Royal Enfield', 'Meteor 350', 'Custom', 349, 'Común'],
  ['Royal Enfield', 'Classic 350', 'Clásica', 349, 'Común'],
  ['Royal Enfield', 'Himalayan 450', 'Trail', 452, 'Rara'],
  ['Royal Enfield', 'Scram 411', 'Trail', 411, 'Común'],
  ['Royal Enfield', 'Interceptor 650', 'Clásica', 648, 'Rara'],
  ['Royal Enfield', 'Continental GT 650', 'Clásica', 648, 'Rara'],
  ['Royal Enfield', 'Super Meteor 650', 'Custom', 648, 'Rara'],

  // VESPA (8)
  ['Vespa', 'Primavera 50', 'Scooter', 49, 'Común'],
  ['Vespa', 'Primavera 125', 'Scooter', 125, 'Común'],
  ['Vespa', 'Sprint 125', 'Scooter', 125, 'Común'],
  ['Vespa', 'GTS 125', 'Scooter', 125, 'Común'],
  ['Vespa', 'GTS 300 Super', 'Scooter', 278, 'Rara'],
  ['Vespa', 'Elettrica', 'Scooter', 0, 'Rara'],
  ['Vespa', 'Sei Giorni II', 'Scooter', 278, 'Épica'],
  ['Vespa', '946 Dragon', 'Scooter', 125, 'Legendaria'],

  // PIAGGIO (7)
  ['Piaggio', 'Liberty 125', 'Scooter', 125, 'Común'],
  ['Piaggio', 'Medley 125', 'Scooter', 125, 'Común'],
  ['Piaggio', 'Beverly 300', 'Scooter', 278, 'Común'],
  ['Piaggio', 'Beverly 400', 'Scooter', 399, 'Rara'],
  ['Piaggio', 'MP3 300', 'Scooter', 278, 'Rara'],
  ['Piaggio', 'MP3 530 Exclusive', 'Scooter', 530, 'Épica'],
  ['Piaggio', '1 Active', 'Scooter', 0, 'Común'],

  // KYMCO (8)
  ['Kymco', 'Agility City 125', 'Scooter', 125, 'Común'],
  ['Kymco', 'Super Dink 125', 'Scooter', 125, 'Común'],
  ['Kymco', 'Super Dink 350', 'Scooter', 321, 'Común'],
  ['Kymco', 'X-Town 125', 'Scooter', 125, 'Común'],
  ['Kymco', 'Dink R 125', 'Scooter', 125, 'Común'],
  ['Kymco', 'Xciting VS 400', 'Scooter', 400, 'Rara'],
  ['Kymco', 'DT X360', 'Scooter', 321, 'Rara'],
  ['Kymco', 'AK 550 Premium', 'Scooter', 550, 'Rara'],

  // HUSQVARNA (8)
  ['Husqvarna', 'Svartpilen 125', 'Naked', 125, 'Común'],
  ['Husqvarna', 'Svartpilen 401', 'Naked', 399, 'Rara'],
  ['Husqvarna', 'Vitpilen 401', 'Naked', 399, 'Rara'],
  ['Husqvarna', 'Svartpilen 801', 'Naked', 799, 'Rara'],
  ['Husqvarna', '701 Supermoto', 'Supermotard', 693, 'Épica'],
  ['Husqvarna', '701 Enduro', 'Trail', 693, 'Rara'],
  ['Husqvarna', 'Norden 901', 'Trail', 889, 'Épica'],
  ['Husqvarna', 'FS 450', 'Supermotard', 450, 'Épica'],

  // GASGAS (7)
  ['GasGas', 'SM 700', 'Supermotard', 693, 'Rara'],
  ['GasGas', 'ES 700', 'Trail', 693, 'Rara'],
  ['GasGas', 'EC 250', 'Trail', 249, 'Rara'],
  ['GasGas', 'EC 300', 'Trail', 293, 'Rara'],
  ['GasGas', 'EC 350F', 'Trail', 350, 'Rara'],
  ['GasGas', 'MC 250F', 'Supermotard', 250, 'Rara'],
  ['GasGas', 'MC 450F Factory Edition', 'Supermotard', 450, 'Épica'],

  // BENELLI (8)
  ['Benelli', 'BN 125', 'Naked', 125, 'Común'],
  ['Benelli', 'Leoncino 125', 'Clásica', 125, 'Común'],
  ['Benelli', 'Leoncino 500', 'Clásica', 500, 'Común'],
  ['Benelli', 'Leoncino 800', 'Clásica', 754, 'Rara'],
  ['Benelli', 'TRK 502', 'Trail', 500, 'Común'],
  ['Benelli', 'TRK 502 X', 'Trail', 500, 'Común'],
  ['Benelli', 'TRK 702 X', 'Trail', 698, 'Rara'],
  ['Benelli', '752S', 'Naked', 754, 'Rara'],

  // MV AGUSTA (8)
  ['MV Agusta', 'Brutale 800 RR', 'Naked', 798, 'Épica'],
  ['MV Agusta', 'Dragster 800 RR', 'Naked', 798, 'Épica'],
  ['MV Agusta', 'Turismo Veloce 800 Lusso', 'Trail', 798, 'Épica'],
  ['MV Agusta', 'F3 RR', 'Deportiva', 798, 'Épica'],
  ['MV Agusta', 'Superveloce 800', 'Clásica', 798, 'Legendaria'],
  ['MV Agusta', 'Superveloce 1000 Serie Oro', 'Deportiva', 998, 'Legendaria'],
  ['MV Agusta', 'Brutale 1000 RR', 'Naked', 998, 'Legendaria'],
  ['MV Agusta', 'Rush 1000', 'Naked', 998, 'Legendaria'],
];

export const MOTO_CATALOG: CatalogMoto[] = RAW_CATALOG.map(
  ([brand, model, category, displacementCc, rarity], idx) => ({
    id: `${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}_${model
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}_${idx + 1}`,
    brand,
    model,
    category,
    displacementCc,
    rarity,
  })
);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const NOISE_TOKENS = new Set([
  'abs',
  'sp',
  'se',
  'rr',
  'r',
  's',
  'gt',
  'pro',
  'edition',
  'special',
  'factory',
  'limited',
  'black',
  'pure',
  'standard',
  'tech',
  'max',
  'plus',
  'ie',
  'i',
  'e5',
  'euro5',
]);

function tokenizeModel(model: string): string[] {
  return normalizeText(model)
    .split(' ')
    .filter((t) => t.length > 0);
}

/**
 * Matches a captured MotoCard against the internal European catalog.
 * Handles exact matches and close variants (e.g. "MT-07 Pure" -> "MT-07",
 * "R 1250 GS" -> "R 1250 GS Adventure").
 */
export function matchCardToCatalog(card: Pick<MotoCard, 'brand' | 'model'>): CatalogMoto | null {
  const normBrand = normalizeText(card.brand);
  const normModel = normalizeText(card.model);
  if (!normBrand || !normModel) return null;

  const brandCandidates = MOTO_CATALOG.filter((entry) => {
    const entryBrand = normalizeText(entry.brand);
    return (
      entryBrand === normBrand ||
      normBrand.includes(entryBrand) ||
      entryBrand.includes(normBrand)
    );
  });

  if (brandCandidates.length === 0) {
    return null;
  }

  // 1. Exact normalized match or compact (no spaces) match
  const compactModel = normModel.replace(/\s+/g, '');
  for (const candidate of brandCandidates) {
    const candNorm = normalizeText(candidate.model);
    if (candNorm === normModel || candNorm.replace(/\s+/g, '') === compactModel) {
      return candidate;
    }
  }

  // 2. Prefix / containment match or strong token overlap
  const cardTokens = tokenizeModel(card.model);
  const coreCardTokens = cardTokens.filter((t) => !NOISE_TOKENS.has(t));

  let bestMatch: CatalogMoto | null = null;
  let bestScore = 0;

  for (const candidate of brandCandidates) {
    const candNorm = normalizeText(candidate.model);
    const candTokens = tokenizeModel(candidate.model);
    const coreCandTokens = candTokens.filter((t) => !NOISE_TOKENS.has(t));

    let score = 0;

    if (normModel.includes(candNorm) || candNorm.includes(normModel)) {
      score += 0.72;
    }

    const activeCard = coreCardTokens.length > 0 ? coreCardTokens : cardTokens;
    const activeCand = coreCandTokens.length > 0 ? coreCandTokens : candTokens;

    const shared = activeCard.filter((t) => activeCand.includes(t));
    const unionCount = new Set([...activeCard, ...activeCand]).size;

    if (unionCount > 0) {
      score += (shared.length / unionCount) * 0.85;
    }

    // Require numeric displacement/series token agreement if both specify numbers (e.g. 125 vs 300, 700 vs 900)
    const cardNums = cardTokens.filter((t) => /^\d+$/.test(t));
    const candNums = candTokens.filter((t) => /^\d+$/.test(t));
    if (cardNums.length > 0 && candNums.length > 0) {
      const sameNum = cardNums.some((n) => candNums.includes(n));
      if (!sameNum) {
        score -= 0.7;
      } else {
        score += 0.25;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = candidate;
    }
  }

  return bestScore >= 0.78 ? bestMatch : null;
}
