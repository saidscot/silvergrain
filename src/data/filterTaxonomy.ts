import {EditParams, FilterCategoryId} from '../types/studio';

interface TaxonomyInput {
  name: string;
  desc: string;
  params: Partial<EditParams>;
}

/**
 * Deterministic, domain-accurate subcategory classifier adapted strictly to the
 * 500 existing Silvergrain filters so every filter belongs to a meaningful
 * subcategory and no empty subcategories are created.
 */
export function assignFilterSubcategory(
  categoryId: FilterCategoryId,
  input: TaxonomyInput
): string {
  const hay = `${input.name} ${input.desc}`.toLowerCase();
  const has = (...terms: string[]) => terms.some((t) => hay.includes(t));

  switch (categoryId) {
    case 'nature-landscape': {
      if (has('forest', 'pine', 'jungle', 'canopy', 'moss', 'woodland', 'misty morning')) return 'Forest';
      if (has('autumn', 'fall', 'copper', 'sienna')) return 'Autumn';
      if (has('mountain', 'alpine', 'ridge', 'highland', 'wild landscape', 'wild nature')) return 'Mountains';
      if (has('desert', 'arid', 'terracotta', 'earth', 'ochre')) return 'Desert & Earth';
      if (has('tropical', 'paradise', 'turquoise', 'lagoon', 'palm')) return 'Tropical';
      if (has('ocean', 'sea', 'coastal', 'crystal blue', 'surf', 'cliff')) return 'Ocean';
      if (has('flower', 'spring', 'garden', 'botanical', 'meadow')) return 'Flowers & Spring';
      return 'Green Nature';
    }

    case 'sunlight-golden-hour': {
      if (has('flare', 'sunbeam', 'light leak', 'beam')) return 'Sun Flare';
      if (has('sunrise', 'morning')) return 'Sunrise';
      if (has('sunset', 'evening', 'dusk', 'horizon', 'twilight', 'late afternoon')) return 'Sunset';
      if (has('summer', 'tropical', 'beach', 'bright summer')) return 'Summer Light';
      if (has('soft', 'dream', 'glow', 'peach', 'romance', 'honey', 'bliss')) return 'Soft Glow';
      if (has('golden hour', 'golden sun', 'golden skin', 'golden sky', 'golden film', 'golden memories', 'amber')) {
        return 'Golden Hour';
      }
      return 'Warm Sunlight';
    }

    case 'cinematic-movie': {
      if (has('teal', 'action movie', 'dark teal', 'urban cinema', 'orange')) return 'Teal & Orange';
      if (has('hollywood', 'epic', 'silver screen', 'classic movie', 'gold')) return 'Hollywood';
      if (has('night', 'rain', 'neon', 'tungsten')) return 'Night Cinema';
      if (has('cold', 'blue', 'winter', 'thriller')) return 'Cold Cinema';
      if (has('warm', 'sunset', 'romance', 'dream', 'glow', 'soft')) return 'Warm Cinema';
      if (has('noir', 'drama', 'dramatic', 'deep shadows', 'deep movie')) return 'Movie Drama';
      if (has('vintage', 'retro', 'story', 'portrait', 'skin', 'matte', 'atmosphere')) return 'Film Look';
      return 'Moody Cinema';
    }

    case 'vintage-analog-film': {
      if (has('cross-processed', 'cross process')) return 'Cross Process';
      if (has('grain', 'pushed', '1600', 'photojournalism', 'skate')) return 'Film Grain';
      if (has('fade', 'matte', 'polaroid', 'washed', 'sepia', 'heirloom', 'archival', 'chocolate')) return 'Faded Film';
      if (has('classic film')) return 'Classic Film';
      if (has('analog')) return 'Analog';
      if (has('retro')) return 'Retro';
      return 'Vintage';
    }

    case 'portrait-skin': {
      if (has('golden', 'sunset', 'honey')) return 'Golden';
      if (has('studio', 'fashion', 'bright portrait')) return 'Studio';
      if (has('editorial', 'luxury', 'fine art', 'timeless', 'classic portrait', 'moody')) return 'Editorial';
      if (has('cinematic', 'film portrait', 'dramatic', 'vintage')) return 'Cinematic';
      if (has('soft', 'dream', 'glamour', 'pastel', 'matte', 'cream', 'rose', 'focus')) return 'Soft';
      if (has('warm', 'peach')) return 'Warm';
      return 'Natural';
    }

    case 'black-and-white': {
      if (has('noir', 'deep black', 'deep shadows', 'rich blacks', 'darkroom')) return 'Noir';
      if (has('silver', 'platinum', 'bright mono')) return 'Silver';
      if (has('matte', 'vintage mono', 'old film', 'soft mono')) return 'Matte';
      if (has('documentary', 'street', 'newspaper', 'urban')) return 'Documentary';
      if (has('dramatic', 'high contrast', 'cinematic')) return 'Dramatic';
      if (has('fine art', 'portrait', 'studio', 'minimal', 'cold mono', 'warm mono')) return 'Fine Art';
      return 'Classic';
    }

    case 'warm-cool-styles': {
      if (has('arctic', 'ice', 'glacier', 'winter', 'polar', 'frost')) return 'Ice & Polar';
      if (has('aqua', 'turquoise', 'ocean')) return 'Ocean & Aqua';
      if (has('sage', 'olive', 'mint', 'botanical')) return 'Botanical';
      if (has('slate', 'gray', 'steel', 'cool blue', 'silver blue')) return 'Cool';
      if (has('chocolate', 'coffee', 'cocoa', 'sepia', 'rustic', 'terracotta', 'cinnamon')) return 'Earthy';
      return 'Warm';
    }

    case 'pastel-dreamy': {
      if (has('pink', 'rose', 'blush', 'cotton candy')) return 'Pink & Rose';
      if (has('lavender', 'violet', 'lilac')) return 'Lavender';
      if (has('blue', 'sky', 'ocean', 'morning')) return 'Blue & Sky';
      if (has('peach', 'summer', 'sweet', 'romance')) return 'Peach & Warm';
      if (has('milky', 'creamy', 'matte', 'gentle', 'pastel green', 'soft nature')) return 'Milky & Matte';
      if (has('film', 'vintage')) return 'Dreamy Film';
      return 'Soft Glow';
    }

    case 'moody-dark': {
      if (has('forest', 'green', 'nature')) return 'Dark Forest';
      if (has('cinema', 'film', 'noir')) return 'Dark Cinema';
      if (has('night', 'midnight', 'blue', 'cold', 'teal')) return 'Cold & Night';
      if (has('earth', 'brown', 'orange', 'sunset', 'gold', 'romance')) return 'Earthy & Warm';
      if (has('low key', 'shadow play', 'deep contrast', 'urban dark', 'editorial')) return 'Low Key & Noir';
      return 'Shadow & Matte';
    }

    case 'street-urban': {
      if (has('night', 'neon', 'rain', 'subway')) return 'Urban Night';
      if (has('industrial', 'concrete', 'asphalt')) return 'Industrial';
      if (has('film', 'vintage', 'retro', 'cinema', 'gold')) return 'Street Film';
      if (has('documentary', 'portrait', 'urban life', 'urban classic')) return 'Documentary';
      if (has('noir', 'modern', 'matte', 'contrast')) return 'Modern & Noir';
      return 'City';
    }

    case 'night-neon': {
      if (has('cyber', 'tokyo', 'electric noir', 'drive')) return 'Cyber';
      if (has('purple', 'violet', 'pink', 'magenta', 'plum', 'romance')) return 'Purple & Pink';
      if (has('electric blue', 'blue night', 'blue hour', 'dark blue', 'rain')) return 'Electric Blue';
      if (has('midnight', 'deep night')) return 'Midnight';
      if (has('city', 'street', 'lights', 'cinema', 'portrait', 'film', 'sunset')) return 'Night City';
      return 'Neon';
    }

    case 'food-product': {
      if (has('coffee', 'bakery', 'espresso')) return 'Coffee & Bakery';
      if (has('restaurant', 'gourmet', 'dark food')) return 'Restaurant';
      if (has('luxury', 'glossy')) return 'Luxury Product';
      if (has('minimal', 'clean product', 'matte product')) return 'Minimal Product';
      if (has('studio')) return 'Studio';
      if (has('commercial')) return 'Commercial';
      return 'Food';
    }

    case 'architecture-interior': {
      if (has('nordic', 'minimal', 'modern white', 'timeless')) return 'Nordic & Minimal';
      if (has('warm interior', 'luxury interior', 'natural wood', 'dark interior', 'soft interior')) {
        return 'Warm Interior';
      }
      if (has('interior', 'room')) return 'Modern Interior';
      if (has('concrete', 'industrial', 'stone', 'brutalist')) return 'Concrete & Industrial';
      if (has('geometry', 'building', 'blue architecture', 'clean')) return 'Urban Geometry';
      return 'Classic & Film';
    }

    case 'travel-adventure': {
      if (has('tropical', 'beach', 'island', 'paradise', 'summer vacation')) return 'Tropical & Beach';
      if (has('desert', 'mountain', 'canyon', 'golden journey')) return 'Mountains & Desert';
      if (has('ocean', 'mediterranean', 'horizon')) return 'Ocean & Coast';
      if (has('european', 'city')) return 'City & Europe';
      if (has('film', 'road trip', 'vintage', 'diary', 'memories', 'cinema')) return 'Road Trip & Film';
      return 'Wild Adventure';
    }

    case 'creative-special-effects': {
      if (has('prism', 'rainbow', 'crystal')) return 'Prism';
      if (has('light leak', 'flare', 'rays', 'sunburst', 'flash')) return 'Light Leak & Flare';
      if (has('chromatic', 'glitch', 'vhs', 'holographic')) return 'Chromatic & Glitch';
      if (has('duotone', 'double tone', 'tritone', 'split color', 'selective', 'cyanotype', 'lith')) {
        return 'Duotone & Split';
      }
      if (has('blur', 'dream', 'fantasy', 'orton')) return 'Dreamy & Blur';
      if (has('glow', 'bloom', 'halation')) return 'Glow & Bloom';
      return 'Experimental';
    }
  }
}

const CATEGORY_BASE_KEYWORDS: Record<FilterCategoryId, string[]> = {
  'nature-landscape': ['nature', 'landscape', 'outdoor', 'scenic', 'earth', 'foliage', 'greenery'],
  'sunlight-golden-hour': ['sun', 'sunlight', 'golden', 'warm', 'hour', 'glow', 'daylight'],
  'cinematic-movie': ['cinematic', 'cinema', 'movie', 'film', 'theatrical', 'widescreen', 'anamorphic'],
  'vintage-analog-film': ['vintage', 'analog', 'retro', 'film', '35mm', 'emulsion', 'nostalgia'],
  'portrait-skin': ['portrait', 'beauty', 'skin', 'editorial', 'face', 'people', 'clean'],
  'black-and-white': ['black and white', 'bw', 'b&w', 'mono', 'monochrome', 'silver', 'grayscale'],
  'warm-cool-styles': ['color', 'tone', 'mood', 'warm', 'cool', 'palette', 'style'],
  'pastel-dreamy': ['pastel', 'dreamy', 'soft', 'airy', 'light', 'delicate', 'ethereal'],
  'moody-dark': ['moody', 'dark', 'shadow', 'low-key', 'dramatic', 'deep', 'brooding'],
  'street-urban': ['street', 'urban', 'city', 'documentary', 'metropolitan', 'reportage'],
  'night-neon': ['night', 'neon', 'after-hours', 'low-light', 'electric', 'cyber', 'glow'],
  'food-product': ['food', 'product', 'culinary', 'table', 'commercial', 'studio', 'catalog'],
  'architecture-interior': ['architecture', 'interior', 'building', 'space', 'design', 'minimal', 'geometry'],
  'travel-adventure': ['travel', 'adventure', 'vacation', 'trip', 'wanderlust', 'outdoor', 'journey'],
  'creative-special-effects': ['creative', 'effects', 'fx', 'artistic', 'experimental', 'optical'],
};

/**
 * Generates rich, deterministic local search keywords from category, subcategory,
 * name, description, and actual optical filter parameters (temperature, monochrome,
 * grain, glow, fade, leaks, chromatic aberration, etc.).
 */
export function buildFilterKeywords(
  categoryId: FilterCategoryId,
  subcategory: string,
  input: TaxonomyInput
): string[] {
  const kw = new Set<string>();

  for (const base of CATEGORY_BASE_KEYWORDS[categoryId]) {
    kw.add(base);
  }
  subcategory
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2)
    .forEach((w) => kw.add(w));

  const p = input.params;
  if (p.monochrome || (typeof p.saturation === 'number' && p.saturation <= -85)) {
    kw.add('monochrome');
    kw.add('black and white');
    kw.add('bw');
  }
  if (typeof p.temperature === 'number') {
    if (p.temperature >= 14) {
      kw.add('warm');
      kw.add('golden');
      kw.add('amber');
    } else if (p.temperature <= -12) {
      kw.add('cool');
      kw.add('cold');
      kw.add('blue');
    }
  }
  if (typeof p.filmGrain === 'number' && p.filmGrain >= 16) {
    kw.add('grain');
    kw.add('film');
    kw.add('analog');
    kw.add('35mm');
  }
  if (typeof p.glow === 'number' && p.glow >= 18) {
    kw.add('glow');
    kw.add('bloom');
    kw.add('soft');
    kw.add('halation');
  }
  if ((p.levels?.blackPoint ?? 0) >= 12 || (typeof p.blacks === 'number' && p.blacks >= 12)) {
    kw.add('matte');
    kw.add('faded');
  }
  if (typeof p.exposure === 'number') {
    if (p.exposure <= -0.12) kw.add('dark');
    if (p.exposure >= 0.14) kw.add('bright');
  }
  if (typeof p.contrast === 'number' && p.contrast >= 24) {
    kw.add('high contrast');
    kw.add('dramatic');
  }
  if (typeof p.vibrance === 'number' && p.vibrance >= 22) {
    kw.add('vibrant');
    kw.add('vivid');
  }
  if (p.lightLeakStyle && p.lightLeakStyle !== 'none') {
    kw.add('light leak');
    kw.add('flare');
    kw.add(p.lightLeakStyle);
  }
  if (typeof p.chromaticAberration === 'number' && p.chromaticAberration >= 14) {
    kw.add('chromatic');
    kw.add('prism');
    kw.add('rgb');
  }
  if (typeof p.anamorphicFlare === 'number' && p.anamorphicFlare >= 14) {
    kw.add('anamorphic');
    kw.add('lens flare');
    kw.add('cinematic');
  }
  if ((p.lensBlur ?? 0) >= 10 || (p.radialBlur ?? 0) >= 10 || (p.motionBlur ?? 0) >= 10) {
    kw.add('blur');
    kw.add('soft focus');
  }
  if (p.splitToning && p.splitToning.shadowSat >= 24) {
    const h = p.splitToning.shadowHue;
    if (h >= 165 && h <= 215) kw.add('teal');
    if (h >= 195 && h <= 245) kw.add('blue');
    if (h >= 250 && h <= 315) kw.add('purple');
    if (h >= 110 && h <= 165) kw.add('green');
  }

  return Array.from(kw);
}
