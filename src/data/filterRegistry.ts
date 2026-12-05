import {buildCategoryFilters, FilterSeedSpec} from './filterCategoryBuilder';
import {SAMPLE_ASSETS} from './samplePhotos';
import {PresetItem} from '../types/studio';

// A. SUNLIGHT & GOLDEN HOUR — 40 FILTERS
const SUNLIGHT_SPECS: FilterSeedSpec[] = [
  {name: 'Golden Sun', desc: 'Radiant golden highlights with honeyed shadows', temp: 26, tint: 6, exp: 0.14, con: 14, hi: -16, sh: 16, vib: 22, glow: 14, sHiH: 42, sHiS: 26, sShH: 28, sShS: 10},
  {name: 'Golden Hour', desc: 'Classic low-angle amber glow across highlights', temp: 30, tint: 8, exp: 0.1, con: 16, hi: -20, sh: 18, vib: 24, glow: 18, sHiH: 38, sHiS: 30, sShH: 215, sShS: 12, vig: -14},
  {name: 'Golden Sunset', desc: 'Deep dusk amber with soft coral horizon tones', temp: 34, tint: 14, exp: -0.04, con: 20, hi: -24, sh: 14, vib: 28, sHiH: 30, sHiS: 34, sShH: 258, sShS: 18, vig: -18},
  {name: 'Soft Sunlight', desc: 'Airy diffused daylight with gentle highlight rolloff', temp: 14, tint: 4, exp: 0.18, con: -8, hi: -22, sh: 24, vib: 12, glow: 22, fade: 8, gam: 1.06},
  {name: 'Warm Sunrise', desc: 'Fresh morning peach warmth and crisp sky contrast', temp: 22, tint: 12, exp: 0.12, con: 10, hi: -14, sh: 20, vib: 20, sHiH: 26, sHiS: 22, sShH: 205, sShS: 14},
  {name: 'Summer Glow', desc: 'Bright sunlit vibrancy with creamy skin-safe halation', temp: 20, tint: 5, exp: 0.22, con: 8, hi: -12, sh: 22, vib: 26, glow: 26, sHiH: 44, sHiS: 20},
  {name: 'Sun Kissed', desc: 'Bronzed highlights and warm organic midtones', temp: 24, tint: 9, exp: 0.08, con: 14, hi: -18, sh: 12, sat: 6, vib: 18, wMidH: 32, wMidS: 18},
  {name: 'Morning Light', desc: 'Clean early-morning clarity with soft gold highlights', temp: 12, tint: 2, exp: 0.16, con: 6, hi: -16, sh: 26, clr: 10, vib: 14, sHiH: 48, sHiS: 16},
  {name: 'Evening Sun', desc: 'Rich late-day copper contrast and deeper shadows', temp: 28, tint: 10, exp: -0.08, con: 22, hi: -20, sh: 8, bl: -8, vib: 20, vig: -22, sHiH: 34, sHiS: 28},
  {name: 'Golden Dream', desc: 'Dreamy golden bloom and lifted matte shadow toe', temp: 25, tint: 7, exp: 0.12, con: -10, hi: -18, sh: 22, fade: 14, glow: 34, sHiH: 40, sHiS: 28},
  {name: 'Amber Light', desc: 'Focused amber highlights with cool neutral shadows', temp: 32, tint: 4, exp: 0.04, con: 18, hi: -15, sh: 10, sat: -4, vib: 22, sHiH: 36, sHiS: 36, sShH: 210, sShS: 16},
  {name: 'Sunset Bliss', desc: 'Warm rose-gold sky gradient and velvety midtones', temp: 29, tint: 16, exp: 0.05, con: 12, hi: -22, sh: 16, vib: 24, glow: 20, sHiH: 24, sHiS: 32, sShH: 280, sShS: 14},
  {name: 'Solar Warmth', desc: 'High-energy solar gold with crisp micro-contrast', temp: 36, tint: 5, exp: 0.15, con: 18, hi: -10, sh: 12, clr: 16, vib: 24, dhz: 10},
  {name: 'Honey Sun', desc: 'Smooth golden-honey curve with subtle yellow-orange shift', temp: 27, tint: 3, exp: 0.1, con: 8, hi: -18, sh: 18, gam: 1.04, hsl: {yellow: {hue: -10, saturation: 18}, orange: {hue: 4, saturation: 14}}},
  {name: 'Golden Skin', desc: 'Flattering golden-hour portrait light without orange clipping', sample: SAMPLE_ASSETS.forestHeroWebp, temp: 18, tint: 6, exp: 0.08, con: 8, hi: -20, sh: 20, tex: -10, vib: 14, hsl: {orange: {hue: 2, saturation: -4, luminance: 8}}},
  {name: 'Summer Afternoon', desc: 'Bright coastal afternoon clarity and open shadows', sample: SAMPLE_ASSETS.tropicalBeach, temp: 16, tint: 3, exp: 0.2, con: 12, hi: -14, sh: 24, vib: 22, clr: 12, dhz: 8},
  {name: 'Orange Sun', desc: 'Bold tangerine sunset warmth and deep shadow separation', temp: 40, tint: 12, exp: -0.02, con: 24, hi: -22, sh: 6, vib: 26, sHiH: 22, sHiS: 40, vig: -16},
  {name: 'Radiant Day', desc: 'Crisp sunlit whites and clean natural saturation', temp: 14, tint: 2, exp: 0.24, con: 14, wh: 14, hi: -10, sh: 18, vib: 20, shp: 18},
  {name: 'Sun Flare', desc: 'Optical amber corner light leak with soft lens bloom', temp: 24, tint: 8, exp: 0.14, con: -4, hi: -16, sh: 20, glow: 28, leak: 'amber', leakInt: 32},
  {name: 'Soft Golden', desc: 'Restrained champagne gold for editorial daylight', temp: 16, tint: 5, exp: 0.1, con: -6, hi: -24, sh: 22, fade: 10, sat: -8, vib: 16, sHiH: 44, sHiS: 18},
  {name: 'Warm Horizon', desc: 'Wide landscape golden balance with atmospheric dehaze', sample: SAMPLE_ASSETS.mountainSunset, temp: 22, tint: 7, exp: 0.04, con: 16, hi: -26, sh: 16, dhz: 16, clr: 14, vib: 18},
  {name: 'Desert Sun', desc: 'Dry ochre warmth, muted greens, and crisp sunlight', temp: 30, tint: 6, exp: 0.08, con: 20, hi: -18, sh: 10, sat: -6, clr: 18, hsl: {green: {hue: -24, saturation: -34}, yellow: {hue: -14, saturation: 14}}},
  {name: 'Golden Memories', desc: 'Nostalgic warm film toe with delicate silver grain', temp: 23, tint: 6, exp: 0.06, con: -2, bl: 12, fade: 16, grn: 20, sHiH: 46, sHiS: 26, sShH: 185, sShS: 12},
  {name: 'Tropical Sun', desc: 'Luminous gold paired with vivid turquoise waters', sample: SAMPLE_ASSETS.tropicalBeach, temp: 18, tint: 4, exp: 0.16, con: 14, vib: 28, hsl: {aqua: {hue: -6, saturation: 24}, blue: {hue: -10, saturation: 16}}},
  {name: 'Peach Light', desc: 'Delicate peach-coral glow across bright highlights', temp: 19, tint: 18, exp: 0.14, con: -4, hi: -18, sh: 22, glow: 16, sHiH: 18, sHiS: 26},
  {name: 'Sunlit Garden', desc: 'Warm dappled sunlight with fresh botanical greens', sample: SAMPLE_ASSETS.forestMist, temp: 16, tint: 2, exp: 0.12, con: 10, sh: 20, vib: 20, hsl: {green: {hue: 6, saturation: 14, luminance: 4}, yellow: {hue: -6, saturation: 16}}},
  {name: 'Golden Beach', desc: 'Warm sandy tones with sunlit teal surf accents', sample: SAMPLE_ASSETS.tropicalBeach, temp: 24, tint: 5, exp: 0.12, con: 12, hi: -20, sh: 18, vib: 22, hsl: {orange: {saturation: 14}, aqua: {saturation: 18, luminance: 4}}},
  {name: 'Sun Glow', desc: 'High-luminance golden bloom and soft contrast curve', temp: 22, tint: 8, exp: 0.2, con: -6, hi: -10, sh: 20, glow: 38, vib: 16, gam: 1.08},
  {name: 'Summer Romance', desc: 'Warm rosy afternoon haze with gentle shadow fade', temp: 20, tint: 14, exp: 0.1, con: -8, bl: 10, fade: 12, glow: 20, sHiH: 28, sHiS: 24, sShH: 310, sShS: 10},
  {name: 'Sunset Magic', desc: 'Dramatic violet-gold twilight color split', temp: 26, tint: 18, exp: -0.05, con: 22, hi: -24, sh: 14, vib: 30, sHiH: 34, sHiS: 34, sShH: 268, sShS: 24},
  {name: 'Warm Daylight', desc: 'Balanced sunlit warmth for clean everyday shoots', temp: 12, tint: 3, exp: 0.1, con: 10, hi: -14, sh: 16, vib: 14, shp: 14},
  {name: 'Golden Sky', desc: 'Deepened sky highlights with rich golden clouds', sample: SAMPLE_ASSETS.mountainSunset, temp: 24, tint: 10, exp: 0.02, con: 18, hi: -34, sh: 18, dhz: 18, vib: 24, sHiH: 40, sHiS: 28},
  {name: 'Sunbeam', desc: 'Directional warm light leak with airy lift', temp: 21, tint: 5, exp: 0.16, con: 4, hi: -14, sh: 24, leak: 'vintage', leakInt: 26, glow: 16},
  {name: 'Late Afternoon', desc: 'Calm long-shadow golden tone with subtle vignette', temp: 25, tint: 6, exp: -0.02, con: 16, hi: -18, sh: 10, vig: -20, wHiH: 38, wHiS: 22, wShH: 220, wShS: 10},
  {name: 'Vintage Sunshine', desc: 'Sunbleached retro warmth and textured 35mm grain', temp: 28, tint: 4, exp: 0.08, con: -8, bl: 16, fade: 20, sat: -14, grn: 26, sHiH: 48, sHiS: 28},
  {name: 'Bright Summer', desc: 'Crisp luminous exposure with energetic summer colors', temp: 15, tint: 4, exp: 0.28, con: 12, wh: 16, hi: -12, sh: 22, vib: 28, sat: 8},
  {name: 'Golden Film', desc: 'Analog daylight stock pushed toward amber highlights', temp: 22, tint: 7, exp: 0.06, con: 12, hi: -20, sh: 14, bl: 8, fade: 10, grn: 22, rCurve: 0.03, bCurve: -0.04},
  {name: 'Sunset Portrait', desc: 'Warm sunset rim glow tuned to protect portrait skin', sample: SAMPLE_ASSETS.mountainSunset, temp: 22, tint: 10, exp: 0.06, con: 10, hi: -22, sh: 22, glow: 16, tex: -8, hsl: {orange: {hue: 4, saturation: -6, luminance: 6}}},
  {name: 'Warm Nature', desc: 'Sunlit golden foliage and earthy wood midtones', sample: SAMPLE_ASSETS.forestMist, temp: 20, tint: 4, exp: 0.04, con: 14, clr: 14, vib: 18, hsl: {green: {hue: -12, saturation: 8}, yellow: {hue: -10, saturation: 18}}},
  {name: 'Sunlight Dream', desc: 'Pastel golden mist with radiant luminous bloom', temp: 18, tint: 11, exp: 0.18, con: -12, hi: -16, sh: 28, fade: 14, glow: 42, sat: -6, vib: 16},
];

// B. NATURE & LANDSCAPE — 40 FILTERS
const NATURE_SPECS: FilterSeedSpec[] = [
  {name: 'Deep Forest', desc: 'Rich pine shadows with controlled specular highlights', sample: SAMPLE_ASSETS.forestMist, temp: -6, tint: -6, exp: -0.1, con: 20, hi: -22, sh: 10, clr: 18, hsl: {green: {hue: 12, saturation: 18, luminance: -16}}},
  {name: 'Fresh Nature', desc: 'Crisp sunlit greens and clean sky balance', temp: 4, tint: -2, exp: 0.1, con: 10, hi: -14, sh: 18, vib: 22, hsl: {green: {hue: 4, saturation: 16, luminance: 6}}},
  {name: 'Emerald Green', desc: 'Jewel-toned emerald foliage with cool shadow depth', temp: -10, tint: -8, con: 18, dhz: 14, vib: 18, hsl: {green: {hue: 18, saturation: 24, luminance: -10}, yellow: {hue: 14, saturation: -12}}},
  {name: 'Tropical Paradise', desc: 'Vivid turquoise water and lush palm greens', sample: SAMPLE_ASSETS.tropicalBeach, temp: 8, exp: 0.12, con: 14, vib: 30, hsl: {aqua: {hue: -4, saturation: 28}, green: {hue: 8, saturation: 22}}},
  {name: 'Wild Nature', desc: 'High-clarity rugged outdoor contrast and micro-texture', sample: SAMPLE_ASSETS.mountainSunset, con: 24, clr: 26, tex: 18, dhz: 16, hi: -20, sh: 16, vib: 16},
  {name: 'Forest Mist', desc: 'Soft lifted haze with cool evergreen calm', sample: SAMPLE_ASSETS.forestMist, temp: -12, exp: 0.04, con: -8, bl: 14, fade: 16, sat: -16, glow: 14, hsl: {green: {hue: 14, saturation: -18}}},
  {name: 'Mountain Air', desc: 'Crisp alpine clarity with clean sapphire skies', sample: SAMPLE_ASSETS.mountainSunset, temp: -10, exp: 0.08, con: 16, dhz: 22, clr: 22, shp: 20, hsl: {blue: {hue: -4, saturation: 18, luminance: -6}}},
  {name: 'Alpine Green', desc: 'Cool highland pine tones and crisp stone whites', temp: -8, tint: -4, con: 18, wh: 12, hi: -18, clr: 18, hsl: {green: {hue: 16, saturation: 12, luminance: -8}}},
  {name: 'Jungle Life', desc: 'Dense humid greens with punchy leaf contrast', temp: 2, tint: -10, con: 22, sh: 12, vib: 24, dhz: 12, hsl: {green: {hue: 10, saturation: 26, luminance: -12}, yellow: {hue: 8, saturation: 10}}},
  {name: 'Green Earth', desc: 'Balanced woodland greens and rich soil browns', temp: 6, con: 14, hi: -16, sh: 14, clr: 14, hsl: {orange: {saturation: 12, luminance: -8}, green: {hue: -4, saturation: 10, luminance: -6}}},
  {name: 'Spring Garden', desc: 'Bright botanical freshness and tender highlight lift', sample: SAMPLE_ASSETS.pastelFlowers, temp: 6, tint: 2, exp: 0.16, con: 4, sh: 22, vib: 24, hsl: {green: {hue: -6, saturation: 18, luminance: 10}, yellow: {saturation: 14}}},
  {name: 'Natural Light', desc: 'True-to-eye outdoor dynamic range optimization', exp: 0.06, con: 8, hi: -18, sh: 20, clr: 8, vib: 12, shp: 12},
  {name: 'Botanical', desc: 'Editorial olive-sage foliage with refined low saturation', sample: SAMPLE_ASSETS.pastelFlowers, temp: 4, tint: -6, con: 10, sat: -14, vib: 10, hsl: {green: {hue: -14, saturation: -16, luminance: -8}}},
  {name: 'Fresh Leaves', desc: 'Vibrant sunlit chlorophyll and crisp leaf edges', temp: 6, tint: -4, exp: 0.1, con: 12, tex: 16, shp: 18, vib: 20, hsl: {green: {hue: 2, saturation: 24, luminance: 8}}},
  {name: 'Wildflower', desc: 'Meadow warmth with lively floral reds and yellows', sample: SAMPLE_ASSETS.pastelFlowers, temp: 12, tint: 6, exp: 0.1, con: 10, vib: 26, hsl: {red: {saturation: 18}, yellow: {saturation: 20}, purple: {saturation: 18}}},
  {name: 'Green Dream', desc: 'Soft misty green glow with gentle split toning', temp: -4, tint: -8, exp: 0.08, con: -6, fade: 10, glow: 24, sHiH: 135, sHiS: 16, sShH: 170, sShS: 18},
  {name: 'Nature Film', desc: 'Organic 35mm outdoor film grain and balanced shadows', temp: 6, con: 12, bl: 8, fade: 10, grn: 22, vib: 14, bCurve: -0.02, gCurve: 0.02},
  {name: 'Forest Shadow', desc: 'Moody under-canopy contrast and deep moss tones', temp: -8, tint: -4, exp: -0.18, con: 24, bl: -12, hi: -24, vig: -26, hsl: {green: {hue: 16, saturation: -12, luminance: -20}}},
  {name: 'Earth Tones', desc: 'Muted clay, ochre, and desaturated pine harmony', temp: 14, con: 14, sat: -20, clr: 14, hsl: {green: {hue: -24, saturation: -34, luminance: -10}, orange: {saturation: 10, luminance: -6}}},
  {name: 'Natural Warmth', desc: 'Gentle sunlit outdoor balance with open shadow detail', temp: 14, tint: 3, exp: 0.08, con: 10, hi: -16, sh: 20, vib: 16},
  {name: 'Ocean Breeze', desc: 'Airy coastal azure with crisp white sea foam', sample: SAMPLE_ASSETS.coastalCliffs, temp: -12, exp: 0.12, con: 10, wh: 14, vib: 20, hsl: {aqua: {saturation: 22, luminance: 6}, blue: {hue: -8, saturation: 18}}},
  {name: 'Deep Ocean', desc: 'Rich cobalt sea depth and dramatic storm contrast', sample: SAMPLE_ASSETS.coastalCliffs, temp: -18, exp: -0.06, con: 24, dhz: 18, clr: 18, hsl: {blue: {hue: 4, saturation: 24, luminance: -16}, aqua: {saturation: 14, luminance: -10}}},
  {name: 'Crystal Blue', desc: 'Clean bright glacier-blue clarity', sample: SAMPLE_ASSETS.tropicalBeach, temp: -14, exp: 0.14, con: 14, clr: 16, vib: 22, hsl: {aqua: {hue: 4, saturation: 28, luminance: 8}, blue: {hue: -6, saturation: 22}}},
  {name: 'Turquoise Sea', desc: 'Shifted tropical aqua highlights and warm sand', sample: SAMPLE_ASSETS.tropicalBeach, temp: 4, con: 14, vib: 24, hsl: {blue: {hue: -18, saturation: 20}, aqua: {hue: -6, saturation: 32, luminance: 6}}},
  {name: 'Tropical Water', desc: 'Sunlit cyan shallows with warm golden beach contrast', sample: SAMPLE_ASSETS.tropicalBeach, temp: 10, exp: 0.1, con: 16, hi: -16, sh: 16, vib: 26, hsl: {aqua: {hue: -10, saturation: 30}, orange: {saturation: 14}}},
  {name: 'Blue Lagoon', desc: 'Deep teal lagoon shadows with soft pastel sky', sample: SAMPLE_ASSETS.tropicalBeach, temp: -10, con: 12, hi: -22, sh: 18, sHiH: 192, sHiS: 18, sShH: 205, sShS: 26},
  {name: 'Ocean Dream', desc: 'Dreamy coastal mist with silver-blue highlights', sample: SAMPLE_ASSETS.coastalCliffs, temp: -14, exp: 0.06, con: -6, fade: 12, glow: 22, sat: -10, sHiH: 200, sHiS: 20},
  {name: 'Coastal Mood', desc: 'Overcast basalt cliff mood with muted slate blues', sample: SAMPLE_ASSETS.coastalCliffs, temp: -12, exp: -0.08, con: 18, sat: -24, clr: 20, vig: -20, hsl: {blue: {saturation: -12, luminance: -12}}},
  {name: 'Mountain Sunset', desc: 'Dramatic alpine ridge gold against cool shadowed valleys', sample: SAMPLE_ASSETS.mountainSunset, temp: 20, tint: 10, con: 22, hi: -26, sh: 16, dhz: 16, sHiH: 34, sHiS: 28, sShH: 225, sShS: 20},
  {name: 'Autumn Forest', desc: 'Copper and burnt-sienna foliage shift', sample: SAMPLE_ASSETS.forestMist, temp: 18, tint: 4, con: 16, clr: 14, hsl: {green: {hue: -42, saturation: -14, luminance: -10}, yellow: {hue: -24, saturation: 22}, orange: {hue: -6, saturation: 20}}},
  {name: 'Golden Autumn', desc: 'Luminous amber fall canopy with rich warm shadows', sample: SAMPLE_ASSETS.forestMist, temp: 26, tint: 6, con: 18, vib: 20, hsl: {green: {hue: -50, saturation: -20}, yellow: {hue: -18, saturation: 28, luminance: 4}, orange: {saturation: 22}}},
  {name: 'Wild Landscape', desc: 'Bold HDR-free tonal separation for dramatic terrain', sample: SAMPLE_ASSETS.mountainSunset, con: 26, hi: -32, sh: 26, clr: 28, dhz: 18, shp: 22},
  {name: 'Misty Morning', desc: 'Soft low-contrast dawn fog and airy cool highlights', sample: SAMPLE_ASSETS.forestMist, temp: -8, exp: 0.14, con: -14, bl: 18, fade: 18, glow: 18, sat: -18},
  {name: 'Nature Glow', desc: 'Warm dappled bloom across sunlit landscapes', temp: 12, exp: 0.1, con: 6, hi: -14, sh: 20, glow: 28, vib: 20},
  {name: 'Green Vintage', desc: 'Retro botanical film with faded emerald shadows', temp: 4, tint: -8, con: -4, bl: 16, fade: 18, sat: -18, grn: 24, sShH: 158, sShS: 24},
  {name: 'Summer Nature', desc: 'Sun-drenched bright meadows and crisp foliage', temp: 14, exp: 0.16, con: 12, hi: -14, sh: 20, vib: 26, hsl: {green: {hue: -4, saturation: 18, luminance: 6}}},
  {name: 'Desert Landscape', desc: 'Arid terracotta warmth and sun-baked clarity', sample: SAMPLE_ASSETS.mountainSunset, temp: 28, tint: 8, con: 20, dhz: 18, clr: 20, hsl: {orange: {hue: -6, saturation: 18}, yellow: {hue: -16, saturation: 12}, blue: {hue: -10, saturation: 12}}},
  {name: 'Earthy Green', desc: 'Subdued pine-moss tones paired with warm cedar shadows', temp: 8, tint: -4, con: 16, sat: -16, clr: 14, hsl: {green: {hue: -16, saturation: -24, luminance: -14}}},
  {name: 'Forest Cinema', desc: 'Theatrical dark emerald shadows and golden highlight beams', sample: SAMPLE_ASSETS.forestMist, temp: -4, con: 22, hi: -20, bl: -10, sHiH: 44, sHiS: 24, sShH: 168, sShS: 30, vig: -24},
  {name: 'Paradise Island', desc: 'Vibrant postcard turquoise, warm palm gold, and crisp sky', sample: SAMPLE_ASSETS.tropicalBeach, temp: 12, exp: 0.14, con: 16, hi: -18, sh: 18, vib: 32, hsl: {aqua: {hue: -8, saturation: 32}, yellow: {saturation: 18}, green: {saturation: 16}}},
];

// C. CINEMATIC & MOVIE — 40 FILTERS
const CINEMATIC_SPECS: FilterSeedSpec[] = [
  {name: 'Hollywood Gold', desc: 'Blockbuster amber highlights with deep neutral cinema blacks', con: 22, hi: -18, sh: 10, temp: 12, sat: -8, vib: 18, sHiH: 42, sHiS: 30, sShH: 212, sShS: 22, vig: -22},
  {name: 'Teal Orange', desc: 'Signature theatrical cyan-shadow and warm skin-tone split', con: 22, vib: 24, sat: -6, sHiH: 32, sHiS: 38, sShH: 192, sShS: 44, wShH: 194, wShS: 26, wHiH: 34, wHiS: 24, vig: -18},
  {name: 'Cinema Blue', desc: 'Cool anamorphic midnight steel palette', temp: -24, con: 20, hi: -14, sat: -14, sHiH: 205, sHiS: 22, sShH: 222, sShS: 36, ana: 18, vig: -22},
  {name: 'Dark Cinema', desc: 'Low-key theatrical shadow crush and restrained color', exp: -0.24, con: 28, bl: -16, hi: -24, sat: -26, clr: 18, vig: -32},
  {name: 'Movie Night', desc: 'Neon-friendly tungsten night film with gentle halation', sample: SAMPLE_ASSETS.nightStreet, temp: -12, con: 24, hi: -20, sh: 14, glow: 22, sHiH: 36, sHiS: 24, sShH: 204, sShS: 32},
  {name: 'Film Drama', desc: 'High-impact midtone punch and crisp micro-contrast', con: 32, hi: -18, sh: -10, clr: 24, sat: -16, ana: 20, vig: -28},
  {name: 'Moody Hollywood', desc: 'Desaturated slate shadow base with warm golden key light', exp: -0.14, con: 20, hi: -26, sat: -28, sHiH: 40, sHiS: 26, sShH: 208, sShS: 28, vig: -26},
  {name: 'Epic Cinema', desc: 'Wide-format dynamic contrast and atmospheric depth', sample: SAMPLE_ASSETS.mountainSunset, con: 26, dhz: 20, clr: 22, hi: -24, sh: 16, vib: 16, sHiH: 38, sHiS: 22, sShH: 202, sShS: 26},
  {name: 'Cinematic Warm', desc: 'Tungsten-lit warmth with soft highlight bloom', temp: 24, tint: 6, con: 16, hi: -16, glow: 18, sHiH: 40, sHiS: 30, sShH: 24, sShS: 16, vig: -16},
  {name: 'Cinematic Cold', desc: 'Crisp winter thriller blue grading and muted reds', temp: -28, tint: -4, con: 20, sat: -20, sHiH: 198, sHiS: 20, sShH: 218, sShS: 38, vig: -20},
  {name: 'Movie Romance', desc: 'Soft rosy highlights, lifted shadow toe, and tender bloom', sample: SAMPLE_ASSETS.pastelFlowers, temp: 14, tint: 12, con: -4, bl: 10, fade: 12, glow: 24, sHiH: 26, sHiS: 26, sShH: 245, sShS: 14},
  {name: 'Film Noir', desc: 'Classic hard-boiled silver monochrome cinema', mono: true, exp: -0.18, con: 46, bl: -24, clr: 26, grn: 22, vig: -36},
  {name: 'Cinema Gold', desc: 'Burnished brass highlights over rich espresso shadows', temp: 20, con: 20, hi: -18, sh: 8, wHiH: 44, wHiS: 30, wShH: 30, wShS: 18, vig: -22},
  {name: 'Blue Drama', desc: 'Intense cobalt midtones and moody overcast contrast', temp: -22, con: 26, dhz: 16, sat: -18, wMidH: 216, wMidS: 24, wShH: 224, wShS: 30},
  {name: 'Orange Cinema', desc: 'Dune-inspired terracotta warmth and deep contrast', temp: 34, tint: 8, con: 24, hi: -20, bl: -10, sat: -6, wHiH: 28, wHiS: 32, vig: -20},
  {name: 'Shadow Film', desc: 'Deeply sculpted shadows with subtle cyan undertone', exp: -0.2, con: 22, sh: -16, bl: -14, sat: -20, sShH: 196, sShS: 28, grn: 18, vig: -28},
  {name: 'Hollywood Vintage', desc: '1960s Technicolor-inspired warmth with soft grain', temp: 16, con: 14, bl: 10, fade: 12, vib: 18, grn: 24, rCurve: 0.04, bCurve: -0.04, sHiH: 46, sHiS: 24},
  {name: 'Cinema Matte', desc: 'Lifted cinema black floor with smooth muted color', con: -6, bl: 22, fade: 22, hi: -18, sat: -20, sHiH: 40, sHiS: 18, sShH: 208, sShS: 20},
  {name: 'Action Movie', desc: 'High-clarity metallic punch with teal shadow aggression', con: 30, clr: 30, dhz: 20, sat: -12, vib: 20, sHiH: 34, sHiS: 24, sShH: 190, sShS: 36, vig: -24},
  {name: 'Cinematic Skin', desc: 'Theatrical teal-slate backdrop with natural portrait skin', sample: SAMPLE_ASSETS.modernInterior, con: 16, hi: -18, sh: 14, sat: -8, sShH: 198, sShS: 26, hsl: {orange: {hue: 2, saturation: 4, luminance: 6}, blue: {hue: -8, saturation: 12}}},
  {name: 'Deep Shadows', desc: 'Chiaroscuro shadow falloff preserving clean bright accents', exp: -0.14, con: 30, sh: -22, bl: -20, wh: 10, clr: 16, vig: -30},
  {name: 'Movie Sunset', desc: 'Widescreen golden-magenta sunset drama', sample: SAMPLE_ASSETS.mountainSunset, temp: 26, tint: 16, con: 20, hi: -24, vib: 24, ana: 16, sHiH: 28, sHiS: 32, sShH: 235, sShS: 22},
  {name: 'Urban Cinema', desc: 'Rainy street teal-green shadows with sodium highlights', sample: SAMPLE_ASSETS.nightStreet, temp: -10, tint: -8, con: 22, clr: 20, sHiH: 40, sHiS: 24, sShH: 182, sShS: 34, vig: -22},
  {name: 'Night Film', desc: 'High-ISO tungsten motion picture stock', sample: SAMPLE_ASSETS.nightStreet, temp: -16, con: 20, hi: -16, sh: 18, grn: 26, glow: 20, sHiH: 22, sHiS: 22, sShH: 206, sShS: 30},
  {name: 'Cinema Glow', desc: 'Pro-Mist halation around highlights over cinema contrast', con: 16, hi: -12, sh: 12, glow: 38, sHiH: 40, sHiS: 22, sShH: 205, sShS: 22},
  {name: 'Classic Movie', desc: 'Balanced 35mm motion picture print density', con: 18, hi: -18, sh: 12, bl: 6, fade: 8, sat: -10, grn: 18, sCurve: 0.04, vig: -16},
  {name: 'Film Story', desc: 'Indie festival warmth with soft olive shadows', temp: 12, tint: -4, con: 10, bl: 10, fade: 12, sat: -14, grn: 20, sHiH: 48, sHiS: 20, sShH: 160, sShS: 18},
  {name: 'Dark Teal', desc: 'Heavy cyan-teal lowlights with moody dark tone', exp: -0.16, temp: -16, tint: -10, con: 22, sat: -18, wShH: 186, wShS: 38, vig: -28},
  {name: 'Golden Cinema', desc: 'Luminous gold grading inspired by period dramas', temp: 24, con: 18, hi: -16, sh: 12, bl: 6, glow: 16, wHiH: 42, wHiS: 28, wMidH: 38, wMidS: 14},
  {name: 'Vintage Cinema', desc: 'Aged theatrical print with warm whites and faded blacks', temp: 18, con: 6, bl: 18, fade: 20, sat: -18, grn: 28, rCurve: 0.03, bCurve: -0.05},
  {name: 'Cinema Rain', desc: 'Cool slate blue-green overcast sheen with specular pop', sample: SAMPLE_ASSETS.nightStreet, temp: -18, tint: -6, con: 20, clr: 22, wh: 10, sat: -20, sShH: 194, sShS: 28},
  {name: 'Dramatic Light', desc: 'High-contrast spotlight sculpture with crisp micro-detail', con: 34, hi: -14, sh: -16, clr: 26, dhz: 16, sat: -12, vig: -30},
  {name: 'Movie Portrait', desc: 'Flattering cinematic close-up lighting and smooth grain', sample: SAMPLE_ASSETS.architecture, con: 14, hi: -18, sh: 16, tex: -8, grn: 14, sHiH: 38, sHiS: 18, sShH: 206, sShS: 22, vig: -20},
  {name: 'Film Atmosphere', desc: 'Hazy cinematic depth with soft bloom and muted palette', con: 8, bl: 14, fade: 14, glow: 24, sat: -22, sHiH: 44, sHiS: 16, sShH: 210, sShS: 24},
  {name: 'Cinema Soft', desc: 'Gentle S-curve with low clarity for lyrical filmmaking', con: 4, hi: -20, sh: 20, clr: -12, glow: 22, sat: -10, sHiH: 38, sHiS: 16, sShH: 214, sShS: 16},
  {name: 'Retro Cinema', desc: '1970s cinema warmth with subtle magenta shadow shift', temp: 16, tint: 8, con: 14, bl: 14, fade: 16, grn: 26, sHiH: 46, sHiS: 26, sShH: 300, sShS: 18},
  {name: 'Deep Movie', desc: 'Rich saturated cinema blacks and clean color density', exp: -0.1, con: 28, bl: -16, dhz: 14, vib: 18, sHiH: 36, sHiS: 20, sShH: 202, sShS: 28},
  {name: 'Moody Film', desc: 'Understated Nordic arthouse tone with fine grain', exp: -0.12, temp: -12, con: 14, hi: -24, bl: 8, fade: 10, sat: -28, grn: 20, vig: -24},
  {name: 'Silver Screen', desc: 'High-gloss platinum cinema print with subtle blue sheen', con: 24, sat: -48, clr: 18, wh: 12, sHiH: 205, sHiS: 14, sShH: 220, sShS: 20, grn: 16},
  {name: 'Cinematic Dream', desc: 'Ethereal anamorphic flare with golden-violet bloom', con: 10, hi: -14, sh: 18, glow: 34, ana: 24, sHiH: 36, sHiS: 24, sShH: 256, sShS: 24},
];

// D. VINTAGE & ANALOG FILM — 40 FILTERS (Vintage 01–10, Retro 01–10, Analog 01–10, Classic Film 01–10)
const VINTAGE_ANALOG_SPECS: FilterSeedSpec[] = [
  // Vintage 01–10
  {name: 'Vintage 01', desc: 'Warm 1970s faded print with ochre highlights and fine grain', temp: 22, tint: 4, con: -6, bl: 18, fade: 20, sat: -18, grn: 24, sHiH: 46, sHiS: 28, sShH: 182, sShS: 16, rCurve: 0.03, bCurve: -0.04},
  {name: 'Vintage 02', desc: 'Cool faded teal shadow floor with muted pastel highlights', temp: -10, tint: -4, con: -8, bl: 20, fade: 22, sat: -22, grn: 26, sHiH: 52, sHiS: 18, sShH: 176, sShS: 24, bCurve: 0.03},
  {name: 'Vintage 03', desc: 'Sun-aged amber album print with subtle paper texture', temp: 28, tint: 8, con: -4, bl: 14, fade: 18, sat: -14, grn: 28, texOv: 18, sHiH: 40, sHiS: 32, rCurve: 0.04, bCurve: -0.05},
  {name: 'Vintage 04', desc: 'Soft sepia-rose heirloom tone with airy midtones', temp: 16, tint: 14, exp: 0.08, con: -12, bl: 22, fade: 24, sat: -26, grn: 22, sHiH: 28, sHiS: 24, sShH: 325, sShS: 14},
  {name: 'Vintage 05', desc: 'Dusty olive-green shadow cast and crisp bright whites', temp: 8, tint: -12, con: 8, bl: 12, fade: 14, sat: -16, grn: 26, gCurve: 0.03, sShH: 145, sShS: 22},
  {name: 'Vintage 06', desc: 'High-fade matte Polaroid nostalgia with warm edge leak', temp: 18, tint: 6, con: -14, bl: 26, fade: 28, sat: -20, grn: 20, leak: 'vintage', leakInt: 24, gam: 1.06},
  {name: 'Vintage 07', desc: 'Deep aged bronze shadows with darkroom vignette', temp: 24, tint: 2, exp: -0.08, con: 14, bl: 8, fade: 12, sat: -24, grn: 30, vig: -26, sHiH: 38, sHiS: 26},
  {name: 'Vintage 08', desc: 'Cool slate 1980s magazine print with punchy reds', temp: -12, tint: 4, con: 12, bl: 10, fade: 14, sat: -12, grn: 24, hsl: {red: {saturation: 18}, blue: {hue: -8, saturation: -10}}},
  {name: 'Vintage 09', desc: 'Creamy sunlit postcard tone with soft focus bloom', temp: 20, tint: 10, exp: 0.1, con: -10, bl: 18, fade: 20, glow: 20, sat: -18, grn: 18, bCurve: -0.04},
  {name: 'Vintage 10', desc: 'Archival chocolate brown blacks and antique ivory whites', temp: 26, tint: 5, con: 6, bl: 16, fade: 18, sat: -32, grn: 32, wShH: 28, wShS: 26, wHiH: 46, wHiS: 22},

  // Retro 01–10
  {name: 'Retro 01', desc: 'Cross-processed golden highlights and cyan midtones', temp: 16, tint: -6, con: 16, sat: -8, vib: 18, grn: 24, sHiH: 52, sHiS: 32, sShH: 188, sShS: 26, sCurve: 0.04},
  {name: 'Retro 02', desc: '1980s warm neon-ready retro pop with crisp contrast', temp: 12, tint: 12, con: 20, vib: 22, grn: 20, sHiH: 32, sHiS: 24, sShH: 262, sShS: 22},
  {name: 'Retro 03', desc: 'Faded mustard yellows and muted coastal blues', temp: 20, tint: -2, con: 4, bl: 16, fade: 18, sat: -14, grn: 26, hsl: {yellow: {hue: -14, saturation: 20}, blue: {hue: -12, saturation: -14}}},
  {name: 'Retro 04', desc: 'Magenta-tinted 90s disposable flash aesthetic', temp: 6, tint: 18, exp: 0.1, con: 18, hi: -10, sh: 12, grn: 28, sShH: 318, sShS: 20, vig: -16},
  {name: 'Retro 05', desc: 'Warm cassette-era amber with subtle crimson light leak', temp: 24, tint: 6, con: 10, bl: 12, fade: 14, grn: 26, leak: 'crimson', leakInt: 22},
  {name: 'Retro 06', desc: 'Cool mint-green fluorescent shadows and neutral highlights', temp: -14, tint: -14, con: 14, bl: 10, fade: 12, grn: 24, gCurve: 0.04, sShH: 164, sShS: 24},
  {name: 'Retro 07', desc: 'Punchy saturated 70s slide film with warm shadows', temp: 18, tint: 4, con: 24, bl: -8, vib: 24, grn: 22, rCurve: 0.03, bCurve: -0.03},
  {name: 'Retro 08', desc: 'Washed pastel boardwalk tones with heavy shadow lift', temp: 14, tint: 8, exp: 0.14, con: -14, bl: 24, fade: 26, sat: -18, grn: 20},
  {name: 'Retro 09', desc: 'Gritty 90s skate-zine contrast and coarse film grain', temp: -4, con: 26, clr: 18, bl: 6, fade: 8, sat: -16, grn: 42, vig: -20},
  {name: 'Retro 10', desc: 'Warm sunset road-trip retro with golden prism edge', temp: 26, tint: 10, con: 12, bl: 12, fade: 14, grn: 24, leak: 'amber', leakInt: 26, sHiH: 38, sHiS: 28},

  // Analog 01–10
  {name: 'Analog 01', desc: 'Balanced ISO 400 daylight color negative emulsion', temp: 8, tint: 3, con: 10, hi: -18, sh: 16, bl: 8, fade: 8, vib: 14, grn: 20, rCurve: 0.02, bCurve: -0.02},
  {name: 'Analog 02', desc: 'Fine-grain ISO 160 portrait negative with creamy highlights', sample: SAMPLE_ASSETS.modernInterior, temp: 10, tint: 5, exp: 0.08, con: 4, hi: -22, sh: 20, bl: 6, fade: 6, sat: -6, vib: 12, grn: 14},
  {name: 'Analog 03', desc: 'Pushed ISO 800 cool night emulsion with subtle bloom', sample: SAMPLE_ASSETS.nightStreet, temp: -16, tint: -4, con: 18, hi: -16, sh: 14, grn: 30, glow: 18, sHiH: 18, sHiS: 20, sShH: 196, sShS: 24},
  {name: 'Analog 04', desc: 'Vibrant ISO 200 travel negative with rich emerald greens', sample: SAMPLE_ASSETS.tropicalBeach, temp: 6, tint: -4, con: 14, hi: -16, sh: 14, vib: 20, grn: 18, hsl: {green: {hue: 8, saturation: 14}, blue: {hue: -6, saturation: 14}}},
  {name: 'Analog 05', desc: 'Warm golden consumer 35mm roll with gentle fade', temp: 18, tint: 4, con: 8, bl: 12, fade: 14, vib: 16, grn: 24, bCurve: -0.04},
  {name: 'Analog 06', desc: 'Cool Japanese daylight negative with crisp cyan skies', temp: -12, tint: -6, exp: 0.06, con: 10, hi: -18, sh: 18, grn: 18, hsl: {blue: {hue: -12, saturation: 14}, green: {hue: 10, saturation: 8}}},
  {name: 'Analog 07', desc: 'High-acutance ISO 100 medium format clarity', con: 16, hi: -20, sh: 14, clr: 14, shp: 20, grn: 10, sCurve: 0.04},
  {name: 'Analog 08', desc: 'Overexposed airy pastel negative (+1 stop pull)', exp: 0.28, temp: 8, tint: 6, con: -10, hi: -24, sh: 28, bl: 10, fade: 10, sat: -10, grn: 16},
  {name: 'Analog 09', desc: 'Underexposed moody pushed 1600 film stock', exp: -0.18, con: 24, bl: 8, fade: 10, sat: -18, grn: 44, sShH: 174, sShS: 20, vig: -20},
  {name: 'Analog 10', desc: 'Neutral archival reference negative with organic toe', temp: 2, con: 12, hi: -16, sh: 12, bl: 6, fade: 8, sat: -6, grn: 18, gam: 0.98},

  // Classic Film 01–10
  {name: 'Classic Film 01', desc: 'Rich reversal slide film with deep contrast and pure colors', con: 26, hi: -14, bl: -12, vib: 22, dhz: 12, grn: 14, sCurve: 0.06},
  {name: 'Classic Film 02', desc: 'Warm editorial 120mm film with refined shadow density', temp: 14, con: 14, hi: -20, sh: 14, bl: 4, sat: -8, grn: 16, sHiH: 40, sHiS: 18},
  {name: 'Classic Film 03', desc: 'Cool documentary street print with crisp grain', sample: SAMPLE_ASSETS.architecture, temp: -10, con: 20, clr: 16, sat: -16, grn: 26, vig: -16},
  {name: 'Classic Film 04', desc: 'Soft sepia-warm matte print with lifted blacks', temp: 18, tint: 6, con: -6, bl: 18, fade: 20, sat: -24, grn: 22, sHiH: 44, sHiS: 22},
  {name: 'Classic Film 05', desc: 'Golden sunlit cinema-cut 35mm emulsion', temp: 20, con: 16, hi: -18, sh: 12, glow: 14, grn: 22, sHiH: 38, sHiS: 24, sShH: 208, sShS: 16},
  {name: 'Classic Film 06', desc: 'Crisp Nordic winter film with cool shadows', temp: -18, con: 16, hi: -14, sh: 14, sat: -14, grn: 18, bCurve: 0.03},
  {name: 'Classic Film 07', desc: 'Rich velvet darkroom print with deep midtone gamma', exp: -0.06, con: 22, gam: 0.92, hi: -18, bl: -8, sat: -12, grn: 20, vig: -20},
  {name: 'Classic Film 08', desc: 'Luminous gallery print with gentle highlight rolloff', exp: 0.12, con: 8, hi: -24, sh: 22, wh: 8, sat: -10, grn: 14},
  {name: 'Classic Film 09', desc: 'High-ISO grainy photojournalism roll', con: 24, clr: 20, bl: 6, sat: -20, grn: 48, vig: -18},
  {name: 'Classic Film 10', desc: 'Timeless balanced color print with subtle silver sheen', temp: 6, tint: 2, con: 14, hi: -18, sh: 14, bl: 6, fade: 8, sat: -10, vib: 14, grn: 18},
];

// E. PORTRAIT & SKIN — 40 FILTERS (carefully tuned to protect authentic natural skin)
const PORTRAIT_SPECS: FilterSeedSpec[] = [
  {name: 'Natural Portrait', desc: 'True-to-life complexion with gentle highlight protection', temp: 4, tint: 2, con: 6, hi: -18, sh: 16, tex: -8, nr: 14, vib: 8, hsl: {orange: {hue: 2, saturation: -4, luminance: 6}}},
  {name: 'Soft Skin', desc: 'Delicate skin smoothing with airy diffused light', temp: 6, tint: 4, exp: 0.1, con: -6, hi: -20, sh: 22, tex: -22, clr: -8, nr: 22, glow: 14, hsl: {orange: {saturation: -6, luminance: 8}}},
  {name: 'Golden Skin', desc: 'Warm sunlit complexion glow without artificial orange', temp: 16, tint: 4, exp: 0.06, con: 8, hi: -18, sh: 16, tex: -10, vib: 12, hsl: {orange: {hue: 4, saturation: -6, luminance: 6}, yellow: {saturation: -8}}},
  {name: 'Warm Beauty', desc: 'Soft amber key light and luminous catchlights', temp: 14, tint: 6, exp: 0.1, con: 10, hi: -16, sh: 18, tex: -14, glow: 16, hsl: {red: {saturation: 4}, orange: {saturation: -4, luminance: 6}}},
  {name: 'Studio Light', desc: 'Crisp studio key sculpture with clean neutral shadows', con: 18, hi: -14, sh: 12, clr: 12, shp: 20, sat: -6, vig: -18},
  {name: 'Peach Portrait', desc: 'Soft peach-cream highlights for warm editorial beauty', temp: 12, tint: 12, exp: 0.12, con: -2, hi: -18, sh: 20, tex: -12, sHiH: 22, sHiS: 18, hsl: {orange: {hue: -2, saturation: -4, luminance: 8}}},
  {name: 'Clean Portrait', desc: 'Pure neutral white balance and crisp commercial clarity', temp: -2, exp: 0.1, con: 10, hi: -16, sh: 18, wh: 10, shp: 16, sat: -4},
  {name: 'Editorial Skin', desc: 'Magazine-grade muted backdrop with balanced skin luminance', con: 14, hi: -20, sh: 14, sat: -14, vib: 10, tex: -6, hsl: {orange: {hue: 2, saturation: 4, luminance: 6}, green: {saturation: -24}, blue: {saturation: -16}}},
  {name: 'Luxury Portrait', desc: 'Refined low-saturation shadow depth and warm ivory highlights', temp: 8, con: 16, hi: -20, bl: -6, sat: -18, vib: 10, vig: -22, sHiH: 40, sHiS: 14},
  {name: 'Soft Glamour', desc: 'Diffused optical bloom and silky tonal transitions', exp: 0.12, con: -8, hi: -18, sh: 24, glow: 28, tex: -18, nr: 18, sat: -6},
  {name: 'Natural Glow', desc: 'Healthy radiant skin with subtle sunlit halation', temp: 10, exp: 0.12, con: 4, hi: -14, sh: 20, glow: 20, vib: 12, tex: -8},
  {name: 'Warm Face', desc: 'Cozy indoor window warmth tuned for close-ups', temp: 18, tint: 5, exp: 0.04, con: 8, hi: -18, sh: 16, tex: -10, hsl: {orange: {saturation: -8, luminance: 6}}},
  {name: 'Cool Portrait', desc: 'Crisp north-facing window light with cool shadows', temp: -12, tint: 2, exp: 0.06, con: 10, hi: -16, sh: 18, sat: -8, sShH: 215, sShS: 14},
  {name: 'Dream Skin', desc: 'Airy matte lift with delicate pastel radiance', temp: 8, tint: 8, exp: 0.16, con: -12, bl: 14, fade: 14, tex: -18, glow: 24, sat: -10},
  {name: 'Classic Portrait', desc: 'Balanced timeless contrast with rich natural tones', temp: 6, con: 14, hi: -16, sh: 14, bl: -4, shp: 14, vig: -14},
  {name: 'Matte Beauty', desc: 'Velvety lifted black point and restrained color', temp: 4, con: -6, bl: 18, fade: 18, hi: -18, sat: -16, tex: -12, nr: 14},
  {name: 'Golden Beauty', desc: 'Rich warm honey light with smooth highlight compression', temp: 20, tint: 6, exp: 0.08, con: 10, hi: -22, sh: 18, glow: 14, hsl: {orange: {hue: 4, saturation: -6, luminance: 8}}},
  {name: 'Film Portrait', desc: 'Medium-format 160 film skin curve and delicate grain', temp: 8, tint: 4, con: 8, hi: -20, sh: 18, bl: 8, fade: 8, grn: 16, sat: -8, vib: 10},
  {name: 'Cream Portrait', desc: 'Warm ivory whites and buttery soft shadow rolloff', temp: 12, tint: 4, exp: 0.14, con: -6, hi: -20, sh: 22, fade: 10, sat: -12, sHiH: 42, sHiS: 18},
  {name: 'Pastel Portrait', desc: 'Gentle botanical blush highlights and open shadows', sample: SAMPLE_ASSETS.pastelFlowers, temp: 6, tint: 10, exp: 0.16, con: -10, sh: 24, sat: -14, vib: 12, sHiH: 335, sHiS: 14},
  {name: 'Fashion Portrait', desc: 'High-clarity runway contrast and crisp eye acutance', con: 24, hi: -14, bl: -8, clr: 18, shp: 24, sat: -12, vib: 12, vig: -16},
  {name: 'Dramatic Portrait', desc: 'Sculpted Rembrandt shadows with concentrated key light', exp: -0.1, con: 28, sh: -14, bl: -14, clr: 16, sat: -16, vig: -30},
  {name: 'Moody Skin', desc: 'Deep understated shadows keeping warm natural skin intact', exp: -0.14, con: 18, hi: -22, bl: -8, sat: -22, hsl: {orange: {saturation: 8, luminance: 4}}, vig: -24},
  {name: 'Sunset Portrait', desc: 'Warm backlit dusk glow balanced for skin tones', temp: 22, tint: 10, exp: 0.06, con: 10, hi: -22, sh: 20, glow: 18, sHiH: 30, sHiS: 20, hsl: {orange: {saturation: -8, luminance: 6}}},
  {name: 'Bright Portrait', desc: 'High-key airy exposure for clean studio lookbooks', exp: 0.24, con: 4, hi: -16, sh: 28, wh: 14, sat: -6, tex: -8},
  {name: 'Vintage Beauty', desc: 'Soft 1960s studio portrait fade and silver grain', temp: 14, tint: 6, con: -4, bl: 16, fade: 18, sat: -20, grn: 22, glow: 14},
  {name: 'Soft Focus', desc: 'Subtle radial lens softness and glowing skin highlights', exp: 0.1, con: -6, hi: -16, sh: 20, blur: 18, glow: 22, tex: -16},
  {name: 'Neutral Skin', desc: 'Color-accurate reference profile with zero cast', temp: 0, tint: 0, con: 8, hi: -14, sh: 14, shp: 12, nr: 10, hsl: {orange: {hue: 0, saturation: -2, luminance: 4}}},
  {name: 'Warm Studio', desc: 'Balanced tungsten softbox warmth and clean dark backdrop', temp: 14, con: 16, hi: -16, sh: 10, shp: 18, vig: -22, sHiH: 38, sHiS: 14},
  {name: 'Cool Studio', desc: 'Clean daylight strobe look with subtle slate shadows', temp: -10, con: 16, hi: -14, sh: 12, shp: 18, vig: -18, sShH: 212, sShS: 16},
  {name: 'Natural Face', desc: 'Balanced micro-contrast preserving authentic skin texture', temp: 5, con: 10, hi: -16, sh: 16, clr: 6, tex: -4, vib: 10},
  {name: 'Portrait Glow', desc: 'Radiant highlight bloom with rich natural eye contrast', temp: 8, exp: 0.1, con: 10, hi: -12, sh: 16, glow: 26, shp: 14},
  {name: 'Rose Skin', desc: 'Healthy cool-rose blush tint with soft highlight curve', temp: 2, tint: 12, exp: 0.08, con: 4, hi: -18, sh: 18, tex: -10, hsl: {red: {hue: -4, saturation: 8, luminance: 4}}},
  {name: 'Honey Portrait', desc: 'Golden honeyed midtones and creamy highlight rolloff', temp: 18, tint: 2, exp: 0.06, con: 10, hi: -20, sh: 18, wMidH: 38, wMidS: 14, hsl: {orange: {saturation: -4, luminance: 6}}},
  {name: 'Fine Art Portrait', desc: 'Painterly tonal compression with delicate film grain', temp: 4, con: 12, hi: -24, sh: 18, bl: 10, fade: 10, sat: -20, grn: 16, sShH: 205, sShS: 14},
  {name: 'Cinematic Beauty', desc: 'Subtle teal-amber close-up lighting with smooth grain', con: 16, hi: -18, sh: 14, sat: -10, glow: 14, grn: 12, sHiH: 36, sHiS: 18, sShH: 200, sShS: 20, vig: -18},
  {name: 'Golden Hour Face', desc: 'Sun-drenched late afternoon radiance tailored for faces', temp: 24, tint: 7, exp: 0.08, con: 8, hi: -22, sh: 22, glow: 16, hsl: {orange: {hue: 4, saturation: -10, luminance: 8}}},
  {name: 'Editorial Warm', desc: 'Subtle amber-ivory magazine grading with crisp detail', temp: 12, tint: 3, con: 14, hi: -18, sh: 14, sat: -12, shp: 16, sHiH: 42, sHiS: 14},
  {name: 'Editorial Cool', desc: 'Crisp Nordic fashion tone with cool shadow neutrality', temp: -12, tint: -2, con: 14, hi: -18, sh: 14, sat: -16, shp: 16, sShH: 214, sShS: 16},
  {name: 'Timeless Portrait', desc: 'Enduring darkroom tonal balance with subtle vignette', temp: 6, con: 12, hi: -18, sh: 16, bl: 4, sat: -10, vib: 8, grn: 12, vig: -16},
];

// F. BLACK & WHITE — 30 FILTERS
const BW_SPECS: FilterSeedSpec[] = [
  {name: 'Classic B&W', desc: 'Balanced panchromatic silver gelatin print', mono: true, con: 18, hi: -12, sh: 12, grn: 16},
  {name: 'Noir', desc: 'Deep crushed blacks and dramatic spotlight contrast', mono: true, exp: -0.2, con: 46, bl: -26, clr: 26, vig: -36, grn: 22},
  {name: 'Silver Screen', desc: 'Luminous 1940s studio monochrome with bright highlights', mono: true, exp: 0.08, con: 24, wh: 18, hi: -8, glow: 16, grn: 18},
  {name: 'Deep Black', desc: 'Ink-rich blacks with crisp white separation', mono: true, exp: -0.1, con: 34, bl: -30, wh: 14, dhz: 16},
  {name: 'Soft Mono', desc: 'Gentle low-contrast tonal curve with open shadows', mono: true, exp: 0.1, con: -12, hi: -18, sh: 24, bl: 12, fade: 12},
  {name: 'High Contrast', desc: 'Bold graphic black-and-white separation', mono: true, con: 52, bl: -20, wh: 20, clr: 24, shp: 20},
  {name: 'Matte Mono', desc: 'Faded darkroom matte paper with lifted shadows', mono: true, con: -4, bl: 24, fade: 26, hi: -14, grn: 18},
  {name: 'Fine Art', desc: 'Gallery-grade zone system tonal balance', mono: true, con: 20, hi: -22, sh: 18, clr: 18, shp: 18, grn: 12, sCurve: 0.05},
  {name: 'Dramatic Mono', desc: 'High-structure landscape and architectural monochrome', mono: true, con: 36, clr: 38, dhz: 24, sh: -10, grn: 24, vig: -24},
  {name: 'Vintage Mono', desc: 'Aged silver bromide print with heavy fade and grain', mono: true, con: 6, bl: 20, fade: 22, grn: 36, texOv: 18, vig: -20},
  {name: 'Street Mono', desc: 'Gritty 35mm Tri-X pushed street reportage', sample: SAMPLE_ASSETS.architecture, mono: true, con: 30, clr: 24, bl: -12, grn: 38, shp: 18},
  {name: 'Portrait Mono', desc: 'Flattering medium-contrast monochrome for skin tones', sample: SAMPLE_ASSETS.coastalCliffs, mono: true, exp: 0.06, con: 14, hi: -16, sh: 20, tex: -10, nr: 14, vig: -16},
  {name: 'Silver Grain', desc: 'Expressive high-ISO halide grain structure', mono: true, con: 22, wh: 14, clr: 14, grn: 52},
  {name: 'Darkroom', desc: 'Rich wet-print contrast with deep shadow toe', mono: true, exp: -0.08, con: 28, gam: 0.92, bl: -14, hi: -16, grn: 20, vig: -22},
  {name: 'Film Noir', desc: 'Chiaroscuro crime-cinema black and white with bloom', mono: true, exp: -0.16, con: 42, bl: -24, glow: 18, grn: 24, vig: -34},
  {name: 'Soft Silver', desc: 'Airy platinum-palladium tonal delicacy', mono: true, exp: 0.14, con: 4, wh: 16, hi: -18, sh: 22, grn: 10},
  {name: 'Cold Mono', desc: 'Cyanotype-inspired cool slate monochrome', mono: false, sat: -94, con: 22, sHiH: 208, sHiS: 14, sShH: 218, sShS: 24, grn: 16},
  {name: 'Warm Mono', desc: 'Classic warm-tone fiber paper monochrome', mono: false, sat: -94, con: 20, sHiH: 40, sHiS: 18, sShH: 32, sShS: 16, grn: 18},
  {name: 'Classic Newspaper', desc: 'High-acutance editorial newsprint contrast and grit', mono: true, con: 32, bl: 14, fade: 16, clr: 28, tex: 22, grn: 44},
  {name: 'Deep Shadows', desc: 'Moody low-key shadow weight with clean highlights', mono: true, exp: -0.22, con: 32, sh: -22, bl: -22, wh: 12, vig: -28},
  {name: 'Studio Mono', desc: 'Clean commercial monochrome with razor micro-detail', sample: SAMPLE_ASSETS.modernInterior, mono: true, con: 24, hi: -12, sh: 12, clr: 16, shp: 24, grn: 6},
  {name: 'Fine Art Portrait', desc: 'Velvety gallery portrait mono with gentle luminous lift', sample: SAMPLE_ASSETS.forestMist, mono: true, exp: 0.08, con: 16, hi: -20, sh: 22, fade: 8, glow: 14, vig: -18},
  {name: 'Urban Mono', desc: 'Concrete-focused architectural street black and white', sample: SAMPLE_ASSETS.architecture, mono: true, con: 28, clr: 32, tex: 20, dhz: 16, grn: 20},
  {name: 'Documentary', desc: 'Authentic unvarnished reportage contrast', mono: true, con: 22, hi: -16, sh: 14, clr: 16, grn: 26, sCurve: 0.04},
  {name: 'Old Film', desc: '1930s archival ortho film look with heavy fade and grain', mono: true, con: 14, bl: 22, fade: 26, grn: 46, vig: -30, texOv: 24},
  {name: 'Bright Mono', desc: 'Luminous high-key white balance monochrome', mono: true, exp: 0.34, con: 6, wh: 22, sh: 26, hi: -10, grn: 10},
  {name: 'Minimal Mono', desc: 'Clean low-grain architectural simplicity', mono: true, exp: 0.1, con: 12, hi: -14, sh: 16, clr: 10, grn: 0},
  {name: 'Rich Blacks', desc: 'Deep velvety D-max black density with bright whites', mono: true, con: 38, bl: -28, wh: 16, gam: 0.94, grn: 14},
  {name: 'Cinematic Mono', desc: 'Widescreen monochrome with dramatic vignette and halation', mono: true, exp: -0.06, con: 30, bl: -14, glow: 20, grn: 20, vig: -28},
  {name: 'Timeless B&W', desc: 'Refined silver-gelatin master balance for all subjects', mono: true, con: 22, hi: -16, sh: 16, bl: -6, wh: 8, clr: 12, grn: 16},
];

// G. PASTEL & DREAMY — 30 FILTERS
const PASTEL_SPECS: FilterSeedSpec[] = [
  {name: 'Pastel Pink', desc: 'Soft blush highlights with airy low-contrast lift', exp: 0.18, temp: 4, tint: 18, con: -12, hi: -16, sh: 24, sat: -10, sHiH: 338, sHiS: 24, fade: 10},
  {name: 'Soft Peach', desc: 'Warm pastel apricot glow and creamy shadows', exp: 0.16, temp: 16, tint: 14, con: -10, sh: 24, sat: -8, sHiH: 22, sHiS: 26, glow: 16},
  {name: 'Lavender Dream', desc: 'Delicate lilac shadow mist and radiant pastel bloom', exp: 0.14, temp: -8, tint: 16, con: -12, bl: 14, fade: 14, glow: 26, sHiH: 276, sHiS: 22, sShH: 264, sShS: 22},
  {name: 'Cotton Candy', desc: 'Playful sky-blue and rose-pink pastel dual tone', exp: 0.18, tint: 14, con: -8, sh: 22, vib: 14, glow: 20, sHiH: 330, sHiS: 28, sShH: 202, sShS: 24},
  {name: 'Dreamy Blue', desc: 'Ethereal powder-blue sky veil and gentle halation', exp: 0.14, temp: -16, con: -10, bl: 12, fade: 12, glow: 28, sHiH: 204, sHiS: 24},
  {name: 'Soft Sky', desc: 'Bright airy cerulean daylight with clean pastel whites', exp: 0.22, temp: -12, con: -6, hi: -18, sh: 26, sat: -12, vib: 14, hsl: {blue: {hue: -8, saturation: 12, luminance: 14}}},
  {name: 'Creamy Light', desc: 'Warm buttermilk highlights and zero harsh shadows', exp: 0.2, temp: 14, tint: 4, con: -14, hi: -20, sh: 28, bl: 12, fade: 12, sat: -14},
  {name: 'Rose Dream', desc: 'Velvety petal pink highlights with dreamy diffusion', exp: 0.14, temp: 8, tint: 20, con: -10, glow: 32, sat: -10, sHiH: 344, sHiS: 28, blur: 10},
  {name: 'Pastel Green', desc: 'Delicate mint-sage botanical softness', exp: 0.16, temp: -4, tint: -10, con: -10, sh: 24, sat: -16, sHiH: 148, sHiS: 20, hsl: {green: {hue: 8, saturation: -14, luminance: 14}}},
  {name: 'Baby Blue', desc: 'Lifted sky-pastel shadows with crisp clean whites', exp: 0.2, temp: -14, tint: 2, con: -12, bl: 16, fade: 16, sat: -12, sShH: 206, sShS: 24},
  {name: 'Soft Lavender', desc: 'Restrained violet mist for botanicals and portraits', exp: 0.14, temp: -6, tint: 14, con: -8, hi: -16, sh: 22, sat: -14, sShH: 270, sShS: 20, glow: 16},
  {name: 'Pink Glow', desc: 'Luminous rose halation radiating from bright highlights', exp: 0.16, tint: 18, con: -6, glow: 38, sHiH: 334, sHiS: 30, vib: 10},
  {name: 'Peach Dream', desc: 'Soft peach-gold sunset fog with low clarity', exp: 0.14, temp: 18, tint: 12, con: -12, clr: -14, glow: 30, fade: 14, sHiH: 26, sHiS: 28},
  {name: 'Cloud Nine', desc: 'High-key airy silver-white bloom and silky tones', exp: 0.28, temp: -4, con: -16, wh: 14, sh: 30, fade: 14, glow: 32, sat: -18},
  {name: 'Pastel Summer', desc: 'Sunlit sorbet warmth with lifted pastel shadows', sample: SAMPLE_ASSETS.tropicalBeach, exp: 0.2, temp: 12, tint: 8, con: -8, sh: 24, bl: 12, fade: 12, vib: 16, sat: -10},
  {name: 'Soft Romance', desc: 'Tender champagne-blush veil for sunlit moments', sample: SAMPLE_ASSETS.pastelFlowers, exp: 0.14, temp: 10, tint: 12, con: -10, hi: -18, sh: 24, glow: 24, sHiH: 20, sHiS: 20, sShH: 315, sShS: 12},
  {name: 'Dream Light', desc: 'Pure optical glow over gently compressed midtones', exp: 0.18, temp: 6, con: -10, hi: -14, sh: 24, glow: 42, clr: -12},
  {name: 'Angel Glow', desc: 'Bright pearlescent highlight bloom and open shadows', exp: 0.26, temp: 4, tint: 6, con: -12, wh: 16, sh: 28, glow: 46, sat: -14},
  {name: 'Powder Pink', desc: 'Matte dusty-rose tint with subtle fine grain', exp: 0.12, tint: 16, con: -10, bl: 18, fade: 20, sat: -18, grn: 14, sHiH: 348, sHiS: 22},
  {name: 'Sweet Summer', desc: 'Warm pastel apricot-lemon sunlight', exp: 0.18, temp: 16, tint: 6, con: -6, sh: 22, vib: 18, sat: -6, sHiH: 44, sHiS: 22},
  {name: 'Pastel Ocean', desc: 'Soft seafoam and pale turquoise coastal calm', sample: SAMPLE_ASSETS.tropicalBeach, exp: 0.18, temp: -10, tint: -4, con: -10, sh: 24, sat: -12, hsl: {aqua: {hue: -6, saturation: 14, luminance: 14}, blue: {luminance: 12}}},
  {name: 'Soft Morning', desc: 'Cool dawn mist with delicate ivory highlights', exp: 0.2, temp: -8, tint: 4, con: -12, hi: -18, sh: 26, bl: 12, fade: 12, glow: 20, sat: -14},
  {name: 'Milky White', desc: 'High-key alabaster tones with ultra-soft shadow floor', exp: 0.26, con: -18, bl: 22, fade: 24, wh: 12, sh: 26, sat: -24},
  {name: 'Dream Portrait', desc: 'Flattering diffused beauty glow with gentle skin softness', sample: SAMPLE_ASSETS.pastelFlowers, exp: 0.14, temp: 8, tint: 8, con: -8, hi: -18, sh: 24, tex: -18, glow: 26, sat: -10},
  {name: 'Gentle Pastel', desc: 'Restrained desaturated pastel harmony across all hues', exp: 0.16, con: -12, hi: -18, sh: 24, bl: 14, fade: 14, sat: -22, vib: 12},
  {name: 'Blush', desc: 'Warm rosy cheek-tint pastel with clean bright highlights', exp: 0.14, temp: 10, tint: 18, con: -6, hi: -16, sh: 20, sat: -8, sHiH: 350, sHiS: 26},
  {name: 'Light Romance', desc: 'Luminous peach-lavender dual pastel glow', exp: 0.18, temp: 10, tint: 14, con: -10, glow: 28, sHiH: 28, sHiS: 22, sShH: 278, sShS: 16},
  {name: 'Pink Vintage', desc: 'Retro faded rose print with nostalgic grain', exp: 0.1, tint: 16, con: -8, bl: 20, fade: 22, sat: -18, grn: 24, sHiH: 336, sHiS: 24},
  {name: 'Soft Nature', desc: 'Airy pastel meadow greens and lifted hazy shadows', sample: SAMPLE_ASSETS.forestMist, exp: 0.16, temp: 4, tint: -4, con: -12, sh: 26, bl: 14, fade: 14, sat: -16, glow: 18},
  {name: 'Dreamy Film', desc: 'Analog pastel stock with organic halation and soft grain', exp: 0.14, temp: 8, tint: 10, con: -8, bl: 16, fade: 16, glow: 26, grn: 20, sat: -12},
];

// H. MOODY & DARK — 30 FILTERS
const MOODY_SPECS: FilterSeedSpec[] = [
  {name: 'Dark Mood', desc: 'Low-key obsidian exposure with controlled desaturated tones', exp: -0.26, con: 22, hi: -26, bl: -16, sat: -28, clr: 16, vig: -30},
  {name: 'Moody Green', desc: 'Deep pine-charcoal foliage with muted earthy highlights', sample: SAMPLE_ASSETS.forestMist, exp: -0.18, con: 20, hi: -24, sat: -24, hsl: {green: {hue: 16, saturation: -32, luminance: -22}, yellow: {saturation: -30}}, vig: -26},
  {name: 'Dark Forest', desc: 'Brooding evergreen shadows with cool misty highlights', sample: SAMPLE_ASSETS.forestMist, exp: -0.24, temp: -10, con: 24, bl: -18, hi: -22, sat: -26, hsl: {green: {hue: 20, saturation: -18, luminance: -24}}, vig: -32},
  {name: 'Deep Teal', desc: 'Dense blue-green dark shadows and moody atmospheric depth', exp: -0.2, temp: -16, tint: -10, con: 24, sat: -20, sShH: 188, sShS: 36, vig: -28},
  {name: 'Midnight Blue', desc: 'Deep nocturnal navy shadows with crisp specular points', exp: -0.24, temp: -24, con: 22, bl: -14, sat: -18, sShH: 224, sShS: 38, vig: -26},
  {name: 'Shadow Play', desc: 'Strong directional shadow falloff and sculptural midtones', exp: -0.18, con: 32, sh: -24, bl: -20, clr: 22, sat: -22, vig: -34},
  {name: 'Dark Romance', desc: 'Velvety burgundy-tinted shadows and warm muted highlights', exp: -0.2, temp: 8, tint: 10, con: 18, hi: -24, sat: -24, sHiH: 34, sHiS: 20, sShH: 332, sShS: 22, vig: -28},
  {name: 'Moody Portrait', desc: 'Low-key studio mood preserving natural warm skin', sample: SAMPLE_ASSETS.forestMist, exp: -0.18, con: 20, hi: -24, bl: -12, sat: -24, hsl: {orange: {saturation: 8, luminance: 4}}, vig: -28},
  {name: 'Deep Earth', desc: 'Rich umber, clay, and dark espresso organic contrast', exp: -0.16, temp: 14, con: 22, hi: -22, sat: -26, hsl: {green: {hue: -24, saturation: -44, luminance: -18}, orange: {luminance: -10}}, vig: -24},
  {name: 'Urban Dark', desc: 'Gritty charcoal city shadows with cold steel clarity', sample: SAMPLE_ASSETS.architecture, exp: -0.22, temp: -12, con: 26, clr: 28, dhz: 16, sat: -32, vig: -28},
  {name: 'Black Velvet', desc: 'Softly crushed velvety blacks with subtle matte lift', exp: -0.24, con: 18, bl: 10, fade: 14, hi: -28, sat: -30, gam: 0.9, vig: -30},
  {name: 'Night Mood', desc: 'After-dark cinematic calm with restrained highlights', sample: SAMPLE_ASSETS.nightStreet, exp: -0.22, temp: -14, con: 22, hi: -26, bl: -14, sat: -20, sShH: 214, sShS: 28, vig: -26},
  {name: 'Dark Vintage', desc: 'Aged darkroom print with lifted smoky shadows and grain', exp: -0.18, temp: 12, con: 10, bl: 16, fade: 18, sat: -30, grn: 30, vig: -26},
  {name: 'Moody Sunset', desc: 'Brooding storm-lit amber sky against dark foreground', sample: SAMPLE_ASSETS.mountainSunset, exp: -0.16, temp: 20, tint: 8, con: 24, hi: -28, sh: -12, sat: -16, sHiH: 32, sHiS: 28, vig: -28},
  {name: 'Deep Orange', desc: 'Burnt rust highlights cutting through charcoal shadows', exp: -0.18, temp: 24, con: 26, bl: -16, sat: -20, hsl: {orange: {hue: -6, saturation: 24, luminance: -8}, green: {saturation: -42}}, vig: -26},
  {name: 'Dark Cinema', desc: 'Heavy theatrical shadows with muted slate cyan tint', exp: -0.24, temp: -14, con: 26, bl: -18, hi: -22, sat: -26, sShH: 198, sShS: 30, vig: -32},
  {name: 'Cold Shadow', desc: 'Icy steel shadow cast with crisp bright highlights', exp: -0.18, temp: -22, con: 22, hi: -18, sh: -12, sat: -24, wShH: 214, wShS: 34, vig: -24},
  {name: 'Midnight Film', desc: 'Pushed dark analog roll with heavy grain and deep contrast', exp: -0.22, temp: -10, con: 24, bl: -10, fade: 8, sat: -22, grn: 36, vig: -28},
  {name: 'Shadow Gold', desc: 'Dark obsidian shadows accented by warm antique gold highlights', exp: -0.2, temp: 12, con: 24, hi: -16, bl: -18, sat: -22, sHiH: 44, sHiS: 32, sShH: 220, sShS: 16, vig: -30},
  {name: 'Dramatic Green', desc: 'High-clarity dark emerald drama for forests and cliffs', sample: SAMPLE_ASSETS.forestMist, exp: -0.16, con: 28, clr: 28, dhz: 18, sat: -20, hsl: {green: {hue: 18, saturation: -14, luminance: -20}}, vig: -28},
  {name: 'Dark Matte', desc: 'Moody underexposed charcoal with smooth matte black floor', exp: -0.22, con: 10, bl: 18, fade: 20, hi: -26, sat: -32, vig: -24},
  {name: 'Moody Brown', desc: 'Rich dark mahogany tones and subdued cool neutrals', exp: -0.16, temp: 16, tint: 4, con: 18, hi: -24, sat: -28, wMidH: 28, wMidS: 22, wShH: 24, wShS: 20, vig: -24},
  {name: 'Dark Editorial', desc: 'Minimalist luxury shadow depth with razor sharpness', exp: -0.18, con: 24, hi: -22, bl: -14, sat: -34, shp: 22, clr: 16, vig: -24},
  {name: 'Noir Mood', desc: 'Nearly monochrome dark steel mood retaining faint color hints', exp: -0.24, con: 30, bl: -18, sat: -72, clr: 22, grn: 20, vig: -34},
  {name: 'Deep Blue', desc: 'Saturated twilight indigo shadows and moody sea tone', sample: SAMPLE_ASSETS.coastalCliffs, exp: -0.2, temp: -20, con: 24, dhz: 16, sat: -16, hsl: {blue: {hue: 6, saturation: 22, luminance: -20}}, vig: -28},
  {name: 'Dark Nature', desc: 'Somber storm-cloud wilderness with muted moss tones', sample: SAMPLE_ASSETS.coastalCliffs, exp: -0.2, temp: -8, con: 22, hi: -26, clr: 22, sat: -30, hsl: {green: {saturation: -38, luminance: -18}}, vig: -26},
  {name: 'Low Key', desc: 'Precision low-key lighting emphasizing bright subject edges', exp: -0.32, con: 34, hi: -10, sh: -26, bl: -24, sat: -22, vig: -36},
  {name: 'Night Portrait', desc: 'Intimate moody after-hours portrait tone with low noise', sample: SAMPLE_ASSETS.nightStreet, exp: -0.2, temp: -6, con: 18, hi: -20, sh: 10, nr: 24, sat: -18, sHiH: 34, sHiS: 18, sShH: 212, sShS: 26, vig: -28},
  {name: 'Shadow Film', desc: 'Deep shadow cinema negative with organic fine grain', exp: -0.22, con: 22, bl: -12, fade: 10, sat: -24, grn: 26, sShH: 200, sShS: 24, vig: -28},
  {name: 'Deep Contrast', desc: 'Maximum tonal gravity with crisp white punch and dark core', exp: -0.14, con: 40, bl: -24, wh: 14, clr: 24, dhz: 18, sat: -20, vig: -30},
];

// I. STREET & URBAN — 30 FILTERS
const STREET_SPECS: FilterSeedSpec[] = [
  {name: 'Urban Life', desc: 'Crisp documentary street clarity and authentic grit', con: 22, clr: 22, hi: -16, sh: 14, sat: -12, grn: 16, shp: 18},
  {name: 'Street Film', desc: 'Classic 35mm street roll with punchy blacks and grain', con: 24, bl: -8, fade: 8, sat: -14, grn: 28, vig: -16, sCurve: 0.04},
  {name: 'City Blue', desc: 'Cool glass-and-steel metropolitan blue grading', temp: -18, con: 20, clr: 20, sat: -14, sShH: 212, sShS: 24},
  {name: 'Concrete', desc: 'Brutalist neutral gray stone texture with muted color', con: 20, clr: 32, tex: 24, sat: -38, temp: -4, shp: 22},
  {name: 'Downtown', desc: 'High-energy mid-day street contrast and rich signage', con: 26, dhz: 16, clr: 24, vib: 16, sat: -6, bl: -10},
  {name: 'Urban Warm', desc: 'Late-afternoon brick and sun-warmed asphalt tones', temp: 16, con: 18, hi: -18, sh: 14, clr: 16, sat: -10},
  {name: 'Street Vintage', desc: 'Retro 1980s crosswalk film with faded shadow toe', temp: 10, con: 8, bl: 16, fade: 18, sat: -20, grn: 30, sHiH: 46, sHiS: 20},
  {name: 'City Night', desc: 'Wet asphalt reflections and controlled neon highlights', sample: SAMPLE_ASSETS.nightStreet, temp: -12, con: 24, hi: -24, sh: 18, dhz: 14, vib: 22, glow: 14},
  {name: 'Urban Noir', desc: 'Hard-edged metropolitan monochrome street drama', mono: true, exp: -0.12, con: 38, bl: -20, clr: 30, grn: 26, vig: -28},
  {name: 'Subway Film', desc: 'Underground fluorescent green-cyan shadow cast', temp: -16, tint: -16, con: 22, clr: 18, grn: 28, sHiH: 158, sHiS: 18, sShH: 198, sShS: 26},
  {name: 'Street Gold', desc: 'Golden hour urban reflections on concrete and glass', temp: 22, con: 20, hi: -18, sh: 12, clr: 18, sHiH: 40, sHiS: 26, vig: -16},
  {name: 'Modern City', desc: 'Clean architectural sharpness with cool specular whites', temp: -8, con: 18, wh: 14, hi: -14, clr: 22, shp: 24, sat: -12},
  {name: 'Urban Matte', desc: 'Muted street slate with flat shadow floor', con: 4, bl: 20, fade: 22, clr: 16, sat: -26, temp: -6},
  {name: 'Documentary Street', desc: 'Unfiltered reportage honesty with crisp midtone separation', con: 18, hi: -16, sh: 16, clr: 18, sat: -16, grn: 20},
  {name: 'City Rain', desc: 'Overcast wet-pavement sheen with cool teal lowlights', sample: SAMPLE_ASSETS.nightStreet, temp: -16, tint: -6, con: 22, clr: 24, dhz: 14, sat: -18, sShH: 194, sShS: 26},
  {name: 'Neon Street', desc: 'Punchy cyan-amber street signage and deep shadow contrast', sample: SAMPLE_ASSETS.nightStreet, con: 28, hi: -20, bl: -14, vib: 30, sHiH: 32, sHiS: 22, sShH: 194, sShS: 30},
  {name: 'Urban Contrast', desc: 'Aggressive shadow-highlight punch for bold street geometry', con: 36, bl: -18, wh: 14, clr: 28, dhz: 18, sat: -16},
  {name: 'Street Portrait', desc: 'Candid sidewalk portrait contrast keeping clean skin', sample: SAMPLE_ASSETS.architecture, con: 16, hi: -18, sh: 16, clr: 12, sat: -10, grn: 14, hsl: {orange: {saturation: 4, luminance: 4}}},
  {name: 'Industrial', desc: 'Raw steel, rust, and weathered factory texture', temp: -6, con: 24, clr: 34, tex: 28, sat: -30, hsl: {orange: {saturation: 16}, blue: {saturation: -18}}},
  {name: 'City Sunset', desc: 'Warm rooftop dusk glare across glass towers', temp: 24, tint: 12, con: 18, hi: -22, sh: 14, vib: 22, sHiH: 30, sHiS: 28},
  {name: 'Urban Green', desc: 'Muted emerald shadows paired with crisp pavement gray', temp: -6, tint: -10, con: 20, clr: 20, sat: -18, sShH: 164, sShS: 26},
  {name: 'Street Retro', desc: 'Warm faded 1970s downtown Kodachrome grit', temp: 16, con: 16, bl: 12, fade: 14, sat: -12, grn: 28, rCurve: 0.03, bCurve: -0.04},
  {name: 'Asphalt', desc: 'Deep wet-tar blacks and bright specular road lines', con: 28, bl: -20, wh: 12, clr: 26, sat: -32, temp: -8},
  {name: 'City Mood', desc: 'Restrained rainy-day metropolitan melancholy', exp: -0.14, temp: -12, con: 18, hi: -22, sat: -28, clr: 18, vig: -24},
  {name: 'Urban Cinema', desc: 'Theatrical teal-and-sodium city framing', sample: SAMPLE_ASSETS.nightStreet, con: 24, hi: -18, sh: 12, sat: -12, sHiH: 38, sHiS: 26, sShH: 196, sShS: 32, vig: -22},
  {name: 'Downtown Blue', desc: 'Deep cobalt skyscraper reflections and sharp lines', temp: -20, con: 22, dhz: 18, clr: 22, shp: 20, hsl: {blue: {saturation: 20, luminance: -10}}},
  {name: 'Modern Noir', desc: 'Clean low-grain contemporary black and white street style', mono: true, con: 32, bl: -16, wh: 12, clr: 26, shp: 22, grn: 8},
  {name: 'Street Summer', desc: 'Sun-bleached warm concrete and vibrant street color', temp: 14, exp: 0.1, con: 16, hi: -16, sh: 18, vib: 22, clr: 14},
  {name: 'Night City', desc: 'Clean high-ISO night street visibility and crisp lights', sample: SAMPLE_ASSETS.nightStreet, exp: 0.08, temp: -10, con: 20, hi: -22, sh: 22, nr: 22, vib: 24},
  {name: 'Urban Classic', desc: 'Enduring 35mm documentary balance for everyday city life', con: 20, hi: -16, sh: 14, clr: 16, sat: -14, grn: 18, vig: -14},
];

// J. NIGHT & NEON — 30 FILTERS
const NIGHT_NEON_SPECS: FilterSeedSpec[] = [
  {name: 'Neon Purple', desc: 'Electric violet highlights with deep cobalt night shadows', temp: -14, tint: 24, con: 26, vib: 34, glow: 22, sHiH: 278, sHiS: 36, sShH: 228, sShS: 32},
  {name: 'Electric Blue', desc: 'Hyper-crisp cyan-blue night brilliance and sharp reflections', temp: -28, tint: -4, con: 26, vib: 32, clr: 20, sHiH: 196, sHiS: 34, sShH: 224, sShS: 36},
  {name: 'Cyber Night', desc: 'High-contrast violet and electric cyan urban sci-fi grade', temp: -18, tint: 18, con: 30, vib: 36, ca: 18, sHiH: 188, sHiS: 36, sShH: 282, sShS: 38},
  {name: 'Neon Pink', desc: 'Hot magenta signage accent over deep dark indigo', temp: -8, tint: 30, con: 26, vib: 32, glow: 24, sHiH: 324, sHiS: 38, sShH: 230, sShS: 28},
  {name: 'Night Lights', desc: 'Balanced city illumination preserving warm lamps and cool sky', con: 22, hi: -24, sh: 18, dhz: 14, vib: 24, glow: 16},
  {name: 'City Glow', desc: 'Soft atmospheric night haze around luminous storefronts', con: 18, hi: -16, sh: 16, glow: 38, vib: 22, sHiH: 36, sHiS: 22, sShH: 206, sShS: 24},
  {name: 'Electric Violet', desc: 'Focused ultraviolet shadow richness and crisp cyan edge', temp: -16, tint: 22, con: 24, bl: -12, vib: 28, wShH: 268, wShS: 38, wHiH: 192, wHiS: 26},
  {name: 'Neon Street', desc: 'Balanced cyan-orange rain street glow with crisp contrast', con: 26, hi: -20, sh: 16, vib: 30, sHiH: 28, sHiS: 28, sShH: 190, sShS: 34, glow: 18},
  {name: 'Midnight Neon', desc: 'Deep crushed midnight blacks making neon signage pop', exp: -0.14, temp: -16, tint: 12, con: 32, bl: -20, vib: 34, sHiH: 192, sHiS: 28, sShH: 264, sShS: 30},
  {name: 'Blue Night', desc: 'Pure sapphire after-hours balance neutralizing harsh yellow lamps', temp: -30, con: 22, hi: -20, sh: 14, sat: -8, vib: 18, sShH: 220, sShS: 30},
  {name: 'Purple Dreams', desc: 'Dreamy lavender-violet halation and soft midnight bloom', exp: -0.04, temp: -12, tint: 26, con: 14, glow: 36, sHiH: 288, sHiS: 32, sShH: 248, sShS: 30},
  {name: 'Neon City', desc: 'Energetic metropolitan magenta-cyan color push', con: 28, clr: 20, vib: 38, sat: 12, hsl: {aqua: {saturation: 30}, magenta: {saturation: 32}, blue: {hue: -10, saturation: 24}}},
  {name: 'Cyberpunk', desc: 'Chromatic neon split with anamorphic streak and deep shadows', temp: -16, tint: 16, con: 32, bl: -16, vib: 38, ca: 24, ana: 26, sHiH: 184, sHiS: 36, sShH: 294, sShS: 38},
  {name: 'Night Cinema', desc: 'Anamorphic teal night motion picture with soft tungsten bloom', temp: -14, con: 24, hi: -20, sh: 14, glow: 22, ana: 20, sHiH: 38, sHiS: 24, sShH: 196, sShS: 34},
  {name: 'Electric Sunset', desc: 'Dusk neon magenta-amber sky transition', temp: 12, tint: 24, con: 24, vib: 34, sHiH: 18, sHiS: 32, sShH: 274, sShS: 34, glow: 18},
  {name: 'Neon Rain', desc: 'Wet asphalt cyan-violet reflections with crisp specular highlights', temp: -20, tint: 10, con: 26, clr: 24, wh: 12, vib: 30, sHiH: 188, sHiS: 26, sShH: 256, sShS: 32},
  {name: 'Purple Night', desc: 'Deep plum shadows with muted clean bright highlights', exp: -0.1, temp: -12, tint: 20, con: 20, bl: -12, sat: -8, wShH: 278, wShS: 36},
  {name: 'Deep Night', desc: 'Clean noise-reduced darkness with subtle blue-black depth', exp: -0.22, temp: -18, con: 24, bl: -18, nr: 28, hi: -22, vig: -28},
  {name: 'Night Portrait', desc: 'Neon-lit close-up grade balancing skin against cool night', sample: SAMPLE_ASSETS.nightStreet, temp: -8, tint: 8, con: 18, hi: -20, sh: 16, nr: 22, glow: 16, sShH: 210, sShS: 28, hsl: {orange: {saturation: 6, luminance: 6}}},
  {name: 'City Lights', desc: 'Warm golden bokeh lamps contrasted against midnight navy', temp: 6, con: 22, hi: -18, sh: 14, vib: 26, glow: 24, sHiH: 40, sHiS: 30, sShH: 224, sShS: 28},
  {name: 'Neon Tokyo', desc: 'Iconic Shinjuku wet-alley cyan and lantern amber balance', con: 26, dhz: 16, hi: -22, sh: 18, vib: 32, glow: 20, hsl: {aqua: {hue: -4, saturation: 28}, orange: {hue: -4, saturation: 22}, red: {saturation: 18}}},
  {name: 'Dark Blue', desc: 'Somber marine midnight tone with minimal distraction', exp: -0.18, temp: -26, con: 22, sat: -20, bl: -14, sShH: 222, sShS: 34, vig: -24},
  {name: 'Pink Glow', desc: 'Diffused rose-neon radiance with dreamy dark midtones', temp: -4, tint: 26, con: 16, glow: 40, vib: 24, sHiH: 328, sHiS: 34, sShH: 242, sShS: 24},
  {name: 'Electric Dreams', desc: 'Prism-tinged violet-cyan night fantasy bloom', temp: -14, tint: 18, con: 20, glow: 34, leak: 'prism', leakInt: 26, vib: 30},
  {name: 'Night Drive', desc: 'Headlight halation and crimson tail-light street contrast', temp: -10, con: 28, bl: -16, glow: 26, ana: 22, hsl: {red: {saturation: 28}, aqua: {saturation: 22}}},
  {name: 'Midnight Purple', desc: 'Velvet indigo-violet shadows and restrained specular glow', exp: -0.16, temp: -14, tint: 22, con: 22, bl: -14, sat: -10, sShH: 268, sShS: 36, vig: -24},
  {name: 'Neon Romance', desc: 'Warm rose neon highlights blended with soft teal shadows', temp: 4, tint: 18, con: 16, sh: 16, glow: 28, sHiH: 336, sHiS: 28, sShH: 194, sShS: 28},
  {name: 'Blue Hour', desc: 'Clean twilight cobalt sky with noise-free shadow recovery', exp: 0.12, temp: -22, con: 16, sh: 26, hi: -22, nr: 24, vib: 20},
  {name: 'Night Film', desc: 'Cinestill-inspired tungsten 800 night film with red halation', temp: -18, tint: -2, con: 20, grn: 28, glow: 28, sHiH: 12, sHiS: 26, sShH: 198, sShS: 28},
  {name: 'Electric Noir', desc: 'Monochrome night grit with electric cyan highlight sheen', mono: false, sat: -82, con: 36, bl: -20, clr: 24, sHiH: 190, sHiS: 28, sShH: 256, sShS: 24, vig: -30},
];

// K. WARM & COOL COLOR STYLES — 30 FILTERS
const WARM_COOL_SPECS: FilterSeedSpec[] = [
  {name: 'Warm Amber', desc: 'Rich resin amber warmth across midtones and highlights', temp: 30, tint: 6, con: 16, vib: 18, sHiH: 38, sHiS: 32, sShH: 28, sShS: 14},
  {name: 'Honey', desc: 'Golden sweet-nectar tone with soft open shadows', temp: 24, tint: 4, exp: 0.08, con: 10, hi: -16, sh: 18, wMidH: 42, wMidS: 20},
  {name: 'Caramel', desc: 'Smooth toasted caramel midtones and creamy highlights', temp: 26, tint: 8, con: 14, bl: 8, fade: 10, sat: -8, wMidH: 32, wMidS: 24},
  {name: 'Cinnamon', desc: 'Spiced reddish-brown warmth with earthy depth', temp: 24, tint: 14, con: 18, sat: -10, hsl: {orange: {hue: -8, saturation: 18, luminance: -6}, red: {saturation: 12}}},
  {name: 'Chocolate', desc: 'Deep cocoa shadows and rich warm low-key contrast', exp: -0.1, temp: 18, tint: 6, con: 22, bl: -12, sat: -22, wShH: 24, wShS: 28},
  {name: 'Coffee', desc: 'Roasted espresso darks with warm latte highlights', sample: SAMPLE_ASSETS.artisanFood, exp: -0.06, temp: 20, tint: 4, con: 18, bl: 6, fade: 8, sat: -24, sHiH: 38, sHiS: 20, sShH: 26, sShS: 24},
  {name: 'Cocoa', desc: 'Soft matte brown warmth with delicate muted saturation', temp: 16, tint: 6, con: 8, bl: 16, fade: 18, sat: -26, wMidH: 26, wMidS: 20},
  {name: 'Sepia', desc: 'Classic archival warm sepia monochrome print', mono: false, sat: -88, con: 18, sHiH: 38, sHiS: 32, sShH: 28, sShS: 28, grn: 18},
  {name: 'Rustic', desc: 'Weathered warm timber and muted natural foliage', temp: 18, tint: 4, con: 16, clr: 18, sat: -18, hsl: {green: {hue: -24, saturation: -32}, orange: {saturation: 14}}},
  {name: 'Terracotta', desc: 'Sun-baked clay warmth with lifted warm shadows', temp: 28, tint: 12, con: 14, bl: 10, fade: 10, sat: -10, hsl: {orange: {hue: -10, saturation: 22, luminance: -4}, red: {hue: 6, saturation: 14}}},
  {name: 'Copper', desc: 'Metallic burnished copper highlights and cool slate shadows', temp: 22, tint: 8, con: 22, clr: 16, sHiH: 26, sHiS: 32, sShH: 206, sShS: 18},
  {name: 'Bronze', desc: 'Deep sunlit bronze warmth with rich shadow contrast', temp: 24, tint: 4, exp: -0.04, con: 20, bl: -8, sat: -12, wHiH: 36, wHiS: 26, wMidH: 30, wMidS: 18},
  {name: 'Cool Blue', desc: 'Clean crisp azure temperature shift for airy scenes', temp: -24, tint: 0, con: 14, hi: -14, sh: 14, vib: 14},
  {name: 'Arctic', desc: 'High-clarity polar white balance with icy blue shadows', temp: -30, tint: -2, exp: 0.12, con: 18, wh: 18, sat: -16, sShH: 204, sShS: 24},
  {name: 'Ice', desc: 'Bright crystalline cyan-white sheen and crisp edges', temp: -28, tint: -6, exp: 0.18, con: 14, wh: 20, clr: 16, sat: -18, sHiH: 196, sHiS: 20},
  {name: 'Glacier', desc: 'Deep glacial aqua midtones and crisp mountain detail', sample: SAMPLE_ASSETS.mountainSunset, temp: -24, tint: -8, con: 20, dhz: 18, clr: 20, sat: -10, hsl: {aqua: {saturation: 24}, blue: {hue: -6, saturation: 16}}},
  {name: 'Steel Blue', desc: 'Metallic desaturated blue-gray industrial balance', temp: -22, tint: -2, con: 22, clr: 22, sat: -32, sShH: 214, sShS: 26},
  {name: 'Ocean Cold', desc: 'Deep North Atlantic slate-blue shadows and crisp foam', sample: SAMPLE_ASSETS.coastalCliffs, temp: -26, con: 24, bl: -12, dhz: 16, sat: -18, sShH: 210, sShS: 30},
  {name: 'Silver Blue', desc: 'Luminous cool platinum-blue tint with soft contrast', temp: -18, exp: 0.08, con: 10, wh: 12, sat: -36, sHiH: 208, sHiS: 20},
  {name: 'Winter', desc: 'Crisp winter daylight with subdued warm tones', temp: -20, tint: 2, exp: 0.1, con: 16, wh: 16, sat: -20, hsl: {yellow: {saturation: -28}, green: {saturation: -24}}},
  {name: 'Polar', desc: 'Stark sub-zero clarity and cool cobalt contrast', temp: -34, con: 24, wh: 14, dhz: 18, sat: -22, clr: 18},
  {name: 'Frost', desc: 'Frosted matte pale-blue highlights and gentle mist', temp: -22, exp: 0.14, con: -8, bl: 16, fade: 18, sat: -24, glow: 16, sHiH: 202, sHiS: 18},
  {name: 'Slate', desc: 'Architectural cool charcoal-blue neutrality', temp: -16, con: 18, clr: 20, sat: -34, bl: -6, sShH: 216, sShS: 20},
  {name: 'Cool Gray', desc: 'Minimalist near-neutral cool stone palette', temp: -12, con: 12, sat: -44, clr: 14, hi: -12, sh: 12},
  {name: 'Blue Steel', desc: 'High-contrast dark steel shadows with icy highlights', exp: -0.08, temp: -24, con: 28, clr: 24, sat: -26, sHiH: 200, sHiS: 20, sShH: 220, sShS: 32},
  {name: 'Aqua', desc: 'Clean vibrant aqua-cyan shift for water and modern spaces', temp: -14, tint: -12, con: 14, vib: 22, hsl: {aqua: {saturation: 28, luminance: 6}, blue: {hue: -14, saturation: 16}}},
  {name: 'Turquoise', desc: 'Rich tropical turquoise pop balanced with neutral highlights', temp: -8, tint: -10, con: 16, vib: 24, sShH: 178, sShS: 24, hsl: {aqua: {hue: -8, saturation: 32}, blue: {hue: -18, saturation: 18}}},
  {name: 'Mint', desc: 'Fresh airy mint-tinted highlights and bright shadows', exp: 0.12, temp: -10, tint: -16, con: 4, sh: 20, sat: -12, sHiH: 160, sHiS: 22},
  {name: 'Sage', desc: 'Calm muted botanical sage-green balance', sample: SAMPLE_ASSETS.forestMist, temp: -4, tint: -10, con: 8, bl: 10, fade: 10, sat: -24, hsl: {green: {hue: -12, saturation: -22, luminance: 4}}},
  {name: 'Olive', desc: 'Warm earthy olive-green cast with rich organic shadows', sample: SAMPLE_ASSETS.forestMist, temp: 10, tint: -12, con: 16, sat: -20, sShH: 102, sShS: 22, hsl: {green: {hue: -24, saturation: -14, luminance: -10}}},
];

// L. FOOD & PRODUCT PHOTOGRAPHY — 25 FILTERS
const FOOD_PRODUCT_SPECS: FilterSeedSpec[] = [
  {name: 'Food Warmth', desc: 'Appetizing warm table light and rich crust textures', temp: 16, tint: 4, exp: 0.08, con: 14, hi: -14, sh: 18, tex: 16, vib: 18, shp: 18},
  {name: 'Restaurant', desc: 'Moody candlelight table ambiance with warm amber glow', exp: -0.08, temp: 20, tint: 6, con: 20, hi: -20, sh: 12, clr: 14, vig: -22, sHiH: 38, sHiS: 22},
  {name: 'Delicious', desc: 'Vibrant appetizing reds, warm browns, and crisp gloss', temp: 12, exp: 0.1, con: 16, tex: 18, vib: 26, hsl: {red: {saturation: 18}, orange: {saturation: 16}, green: {saturation: 14}}},
  {name: 'Fresh Food', desc: 'Bright daylight freshness for salads, herbs, and produce', temp: 2, tint: -2, exp: 0.16, con: 10, wh: 12, sh: 20, vib: 22, shp: 20, hsl: {green: {saturation: 20, luminance: 6}}},
  {name: 'Coffee Shop', desc: 'Warm roasted espresso shadows and matte wood midtones', exp: -0.06, temp: 18, tint: 4, con: 16, bl: 10, fade: 10, sat: -16, tex: 14, wShH: 26, wShS: 22, vig: -18},
  {name: 'Golden Food', desc: 'Sunlit bakery crust gold with soft luminous highlights', temp: 22, tint: 4, exp: 0.12, con: 12, hi: -16, sh: 18, vib: 20, sHiH: 42, sHiS: 22},
  {name: 'Bakery', desc: 'Warm floury matte highlights and comforting golden grain', temp: 18, tint: 6, exp: 0.1, con: 8, bl: 12, fade: 12, tex: 16, sat: -8, vib: 14, grn: 12},
  {name: 'Natural Food', desc: 'True-color natural window light with honest food textures', temp: 4, exp: 0.08, con: 10, hi: -16, sh: 18, tex: 12, shp: 16, vib: 12},
  {name: 'Food Editorial', desc: 'Cookbook-grade balanced shadow depth and muted linen whites', temp: 8, con: 16, hi: -20, sh: 14, sat: -12, tex: 18, shp: 22, vig: -14},
  {name: 'Dark Food', desc: 'Chiaroscuro dark-table culinary drama with crisp speculars', exp: -0.2, temp: 6, con: 26, sh: -14, bl: -18, tex: 22, clr: 18, sat: -14, vig: -30},
  {name: 'Bright Food', desc: 'High-key airy brunch photography with clean white ceramics', exp: 0.24, temp: 6, con: 6, wh: 18, hi: -14, sh: 26, vib: 16, shp: 16},
  {name: 'Product Studio', desc: 'Precision commercial white balance and razor edge acutance', sample: SAMPLE_ASSETS.modernInterior, exp: 0.1, con: 16, wh: 14, hi: -12, sh: 16, clr: 16, shp: 28},
  {name: 'Clean Product', desc: 'Pure neutral light box tone with zero color cast', sample: SAMPLE_ASSETS.modernInterior, exp: 0.16, con: 10, wh: 18, hi: -14, sh: 22, shp: 22, sat: -4},
  {name: 'Luxury Product', desc: 'Deep sculpted commercial shadows and subtle champagne highlights', exp: -0.08, con: 24, bl: -14, hi: -16, clr: 20, shp: 26, sat: -14, sHiH: 42, sHiS: 14, vig: -20},
  {name: 'Minimal Product', desc: 'Soft architectural neutrality with open shadows', sample: SAMPLE_ASSETS.modernInterior, exp: 0.12, con: 6, hi: -18, sh: 22, sat: -18, shp: 16},
  {name: 'Soft Studio', desc: 'Diffused softbox tonal rolloff for beauty and ceramics', sample: SAMPLE_ASSETS.modernInterior, exp: 0.14, con: -4, hi: -20, sh: 24, nr: 14, glow: 12, sat: -8},
  {name: 'Commercial', desc: 'Punchy catalog clarity with crisp micro-contrast', con: 20, hi: -12, sh: 14, clr: 22, tex: 16, shp: 26, vib: 18},
  {name: 'Glossy', desc: 'High-specular highlight pop for glass, cosmetics, and drinks', con: 26, wh: 20, bl: -12, clr: 20, shp: 24, vib: 20, dhz: 10},
  {name: 'Matte Product', desc: 'Smooth matte shadow lift for tactile modern packaging', sample: SAMPLE_ASSETS.modernInterior, con: 4, bl: 16, fade: 18, hi: -18, sat: -16, shp: 18},
  {name: 'Warm Commercial', desc: 'Inviting golden lifestyle product tone', temp: 14, exp: 0.08, con: 14, hi: -14, sh: 16, vib: 16, shp: 20},
  {name: 'Cool Commercial', desc: 'Crisp tech and industrial design cool studio balance', sample: SAMPLE_ASSETS.modernInterior, temp: -12, exp: 0.08, con: 16, wh: 14, clr: 18, shp: 24, sat: -10},
  {name: 'Fresh Green Food', desc: 'Herb-forward bright culinary grade highlighting crisp greens', temp: 2, tint: -6, exp: 0.12, con: 12, tex: 16, vib: 20, hsl: {green: {hue: 4, saturation: 24, luminance: 6}}},
  {name: 'Rustic Food', desc: 'Farmhouse oak warmth with rich earthy grain and depth', temp: 16, con: 18, hi: -18, sh: 12, tex: 22, clr: 16, sat: -14, grn: 16, vig: -18},
  {name: 'Gourmet', desc: 'Fine-dining rich contrast with jewel-toned depth', exp: -0.06, temp: 10, con: 22, hi: -18, bl: -10, tex: 20, vib: 16, shp: 22, vig: -20},
  {name: 'Editorial Food', desc: 'Kinfolk-inspired matte daylight food styling', temp: 6, con: 10, bl: 10, fade: 10, hi: -20, sh: 18, sat: -18, tex: 14, shp: 18},
];

// M. ARCHITECTURE & INTERIOR — 25 FILTERS
const ARCHITECTURE_SPECS: FilterSeedSpec[] = [
  {name: 'Architectural Clean', desc: 'Pure vertical neutrality and razor structural sharpness', exp: 0.08, con: 14, hi: -18, sh: 18, clr: 18, shp: 26, sat: -8},
  {name: 'Modern Interior', desc: 'Crisp daylight plaster whites and natural oak warmth', sample: SAMPLE_ASSETS.modernInterior, exp: 0.14, temp: 4, con: 10, hi: -18, sh: 22, wh: 12, sat: -10, shp: 18},
  {name: 'Warm Interior', desc: 'Inviting sunlit living space with golden timber highlights', sample: SAMPLE_ASSETS.modernInterior, exp: 0.1, temp: 16, tint: 3, con: 10, hi: -16, sh: 20, sat: -6, vib: 10},
  {name: 'Nordic', desc: 'Airy Scandinavian cool-white calm and muted organic wood', sample: SAMPLE_ASSETS.modernInterior, exp: 0.18, temp: -10, con: 6, hi: -20, sh: 26, wh: 14, sat: -24, clr: 10},
  {name: 'Minimal Space', desc: 'Calm low-saturation monochrome-adjacent gallery interior', sample: SAMPLE_ASSETS.modernInterior, exp: 0.16, con: 4, hi: -18, sh: 24, bl: 8, fade: 8, sat: -32},
  {name: 'Concrete Architecture', desc: 'Brutalist concrete micro-texture and muted slate sky', sample: SAMPLE_ASSETS.architecture, temp: -6, con: 22, clr: 32, tex: 24, sat: -34, shp: 24},
  {name: 'Golden Architecture', desc: 'Late-afternoon sunlight raking across stone facades', sample: SAMPLE_ASSETS.architecture, temp: 22, tint: 5, con: 18, hi: -18, sh: 14, clr: 18, sHiH: 40, sHiS: 24},
  {name: 'Cool Building', desc: 'Glass curtain-wall steel blue and crisp structural contrast', sample: SAMPLE_ASSETS.architecture, temp: -18, con: 20, dhz: 16, clr: 22, shp: 22, sat: -16},
  {name: 'Urban Geometry', desc: 'High-contrast graphic architectural lines and shadows', sample: SAMPLE_ASSETS.architecture, con: 30, bl: -14, wh: 14, clr: 28, dhz: 16, sat: -20, shp: 24},
  {name: 'Luxury Interior', desc: 'Warm travertine shadows and editorial tonal richness', sample: SAMPLE_ASSETS.modernInterior, exp: -0.02, temp: 10, con: 16, hi: -20, sh: 14, sat: -16, clr: 14, vig: -14},
  {name: 'Natural Wood', desc: 'Enhances honey oak and walnut grain while keeping neutral walls', sample: SAMPLE_ASSETS.modernInterior, temp: 10, exp: 0.08, con: 12, tex: 16, hsl: {orange: {hue: -2, saturation: 14, luminance: -4}, yellow: {saturation: -10}}},
  {name: 'Industrial Space', desc: 'Loft iron, raw brick, and high-clarity matte contrast', sample: SAMPLE_ASSETS.architecture, temp: -4, con: 22, clr: 28, tex: 22, bl: 8, fade: 8, sat: -26},
  {name: 'Modern White', desc: 'Bright gallery-white walls with delicate soft shadow detail', sample: SAMPLE_ASSETS.modernInterior, exp: 0.24, temp: -4, con: 6, wh: 20, hi: -16, sh: 26, sat: -18},
  {name: 'Neutral Architecture', desc: 'Color-true architectural documentation profile', sample: SAMPLE_ASSETS.architecture, exp: 0.04, con: 12, hi: -16, sh: 16, clr: 14, shp: 20, sat: -6},
  {name: 'Warm Concrete', desc: 'Limestone and warm brutalist sunlight balance', sample: SAMPLE_ASSETS.architecture, temp: 14, con: 16, clr: 24, tex: 18, sat: -24, hi: -16, sh: 14},
  {name: 'Blue Architecture', desc: 'Crisp twilight blue glass reflection profile', sample: SAMPLE_ASSETS.architecture, temp: -22, con: 20, dhz: 18, vib: 14, hsl: {blue: {saturation: 22, luminance: -8}}},
  {name: 'Editorial Interior', desc: 'Architectural Digest balanced shadow lift and muted palette', sample: SAMPLE_ASSETS.modernInterior, exp: 0.1, temp: 6, con: 12, hi: -20, sh: 20, sat: -16, shp: 18},
  {name: 'Bright Room', desc: 'Luminous window light recovery for airy real-estate spaces', sample: SAMPLE_ASSETS.modernInterior, exp: 0.28, con: 4, hi: -24, sh: 32, wh: 14, sat: -8},
  {name: 'Dark Interior', desc: 'Moody boutique-hotel atmosphere with sculptural shadows', sample: SAMPLE_ASSETS.modernInterior, exp: -0.18, temp: 6, con: 22, bl: -14, hi: -22, sat: -22, vig: -24},
  {name: 'Classic Architecture', desc: 'Balanced monumental stone contrast and warm neutral highlights', sample: SAMPLE_ASSETS.architecture, temp: 8, con: 18, hi: -18, sh: 14, clr: 18, sat: -14, shp: 20},
  {name: 'Vintage Building', desc: 'Historic stone facade tone with faded matte blacks and grain', sample: SAMPLE_ASSETS.architecture, temp: 14, con: 8, bl: 16, fade: 18, sat: -22, grn: 22, sHiH: 44, sHiS: 18},
  {name: 'City Geometry', desc: 'Ultra-crisp graphic contrast for modern skyline facades', sample: SAMPLE_ASSETS.architecture, temp: -8, con: 28, clr: 30, dhz: 20, sat: -24, shp: 26},
  {name: 'Soft Interior', desc: 'Gentle diffused daylight interior with low contrast', sample: SAMPLE_ASSETS.modernInterior, exp: 0.16, temp: 8, con: -8, hi: -20, sh: 26, glow: 14, sat: -14},
  {name: 'Architectural Film', desc: 'Large-format architectural film negative with subtle grain', sample: SAMPLE_ASSETS.architecture, temp: 4, con: 14, hi: -20, sh: 16, bl: 8, fade: 8, sat: -14, grn: 16},
  {name: 'Timeless Space', desc: 'Refined warm-neutral monochrome-leaning architectural calm', sample: SAMPLE_ASSETS.modernInterior, exp: 0.08, temp: 6, con: 12, hi: -18, sh: 18, sat: -28, clr: 12, shp: 16},
];

// N. TRAVEL & ADVENTURE — 25 FILTERS
const TRAVEL_SPECS: FilterSeedSpec[] = [
  {name: 'Travel Diary', desc: 'Authentic warm-daylight storyteller look with light grain', temp: 10, exp: 0.08, con: 12, hi: -18, sh: 18, vib: 18, grn: 14},
  {name: 'Adventure', desc: 'Rugged high-clarity outdoor contrast for trails and peaks', sample: SAMPLE_ASSETS.mountainSunset, con: 24, clr: 24, dhz: 18, hi: -22, sh: 18, vib: 20, shp: 18},
  {name: 'Tropical Travel', desc: 'Sunlit palm warmth and luminous turquoise shoreline', sample: SAMPLE_ASSETS.tropicalBeach, temp: 12, exp: 0.14, con: 14, vib: 28, hsl: {aqua: {hue: -8, saturation: 28}, blue: {hue: -10, saturation: 18}}},
  {name: 'Desert Trip', desc: 'Warm sand dunes, muted teal sky, and crisp sunlight', sample: SAMPLE_ASSETS.mountainSunset, temp: 28, tint: 6, con: 18, hi: -18, dhz: 14, hsl: {orange: {saturation: 18}, blue: {hue: -14, saturation: 12}}},
  {name: 'Mountain Trip', desc: 'Crisp highland blue air with sharp ridge texture', sample: SAMPLE_ASSETS.mountainSunset, temp: -10, con: 20, dhz: 22, clr: 22, hi: -20, sh: 16, vib: 16},
  {name: 'Beach Memories', desc: 'Warm nostalgic coastal fade with soft golden sand', sample: SAMPLE_ASSETS.tropicalBeach, temp: 18, exp: 0.12, con: 4, bl: 14, fade: 16, vib: 16, grn: 18, sHiH: 42, sHiS: 22},
  {name: 'European Summer', desc: 'Sun-drenched limestone streets and airy sapphire sky', sample: SAMPLE_ASSETS.architecture, temp: 14, exp: 0.14, con: 12, hi: -20, sh: 20, vib: 20, hsl: {yellow: {saturation: 14}, blue: {hue: -8, saturation: 18}}},
  {name: 'Mediterranean', desc: 'Crisp whitewashed sunlight paired with deep Aegean blue', sample: SAMPLE_ASSETS.tropicalBeach, temp: 6, exp: 0.14, con: 16, wh: 14, hi: -16, vib: 24, hsl: {blue: {hue: -4, saturation: 26, luminance: -6}, aqua: {saturation: 20}}},
  {name: 'Island Life', desc: 'Bright carefree tropical warmth and vibrant emerald-aqua', sample: SAMPLE_ASSETS.tropicalBeach, temp: 14, exp: 0.18, con: 10, sh: 22, vib: 28, glow: 14, hsl: {aqua: {saturation: 24}, green: {saturation: 18}}},
  {name: 'Road Trip', desc: 'Warm highway sunset film with lifted shadows and grain', temp: 20, tint: 6, con: 14, bl: 10, fade: 12, vib: 18, grn: 22, sHiH: 40, sHiS: 24},
  {name: 'Wanderlust', desc: 'Earthy muted greens paired with warm golden highlights', sample: SAMPLE_ASSETS.forestMist, temp: 14, con: 16, hi: -20, sh: 16, sat: -10, vib: 18, hsl: {green: {hue: -18, saturation: -26}}},
  {name: 'Travel Film', desc: '35mm vacation roll with rich sky blues and gentle grain', temp: 10, con: 14, hi: -18, sh: 14, bl: 8, fade: 10, vib: 16, grn: 24, bCurve: -0.02},
  {name: 'Summer Vacation', desc: 'High-energy bright daylight colors and crisp contrast', sample: SAMPLE_ASSETS.tropicalBeach, temp: 16, exp: 0.2, con: 14, hi: -14, sh: 20, vib: 26, sat: 6},
  {name: 'Explorer', desc: 'Deep weathered outdoor tones and dramatic atmospheric clarity', sample: SAMPLE_ASSETS.coastalCliffs, temp: -6, con: 24, clr: 26, dhz: 20, sat: -14, vig: -20},
  {name: 'Nature Travel', desc: 'Balanced woodland and coast vibrancy for national parks', sample: SAMPLE_ASSETS.forestMist, temp: 4, con: 16, hi: -18, sh: 18, clr: 16, vib: 22},
  {name: 'Golden Journey', desc: 'Warm horizon amber illuminating open-road adventures', sample: SAMPLE_ASSETS.mountainSunset, temp: 26, tint: 8, exp: 0.08, con: 14, hi: -20, sh: 16, glow: 16, sHiH: 38, sHiS: 28},
  {name: 'Ocean Travel', desc: 'Crisp sea-spray blues and bright sunlit coastal foam', sample: SAMPLE_ASSETS.coastalCliffs, temp: -12, exp: 0.1, con: 16, wh: 12, dhz: 14, vib: 20, hsl: {blue: {hue: -6, saturation: 20}, aqua: {saturation: 22}}},
  {name: 'City Travel', desc: 'Clean metropolitan postcard contrast with vibrant streets', sample: SAMPLE_ASSETS.architecture, temp: 2, con: 18, clr: 20, hi: -16, sh: 16, vib: 18, shp: 18},
  {name: 'Vintage Travel', desc: 'Retro 1970s passport-era faded amber print', temp: 22, con: -2, bl: 18, fade: 20, sat: -18, grn: 28, sHiH: 46, sHiS: 26},
  {name: 'Warm Memories', desc: 'Soft honeyed daylight with tender lifted shadow curve', temp: 18, tint: 6, exp: 0.1, con: -4, bl: 14, fade: 14, glow: 16, sat: -8, vib: 14},
  {name: 'Blue Horizon', desc: 'Expansive cool sea-and-sky clarity for wide panoramas', sample: SAMPLE_ASSETS.coastalCliffs, temp: -18, con: 18, dhz: 20, hi: -18, sh: 14, vib: 18, sHiH: 204, sHiS: 16},
  {name: 'Desert Gold', desc: 'Rich golden canyon warmth with crisp mineral shadows', sample: SAMPLE_ASSETS.mountainSunset, temp: 32, tint: 6, con: 20, clr: 18, hi: -20, bl: -8, vib: 18},
  {name: 'Wild Adventure', desc: 'Punchy dark-forest and cliffside expedition grade', sample: SAMPLE_ASSETS.forestMist, exp: -0.06, con: 26, clr: 28, dhz: 18, bl: -12, sat: -12, vib: 18, vig: -20},
  {name: 'Travel Cinema', desc: 'Widescreen teal-and-gold documentary film aesthetic', sample: SAMPLE_ASSETS.tropicalBeach, con: 20, hi: -20, sh: 14, sat: -8, vib: 20, sHiH: 38, sHiS: 26, sShH: 196, sShS: 28, vig: -18},
  {name: 'Paradise', desc: 'Radiant tropical sunlight, clear turquoise surf, and lush warmth', sample: SAMPLE_ASSETS.tropicalBeach, temp: 14, exp: 0.16, con: 14, hi: -16, sh: 20, vib: 32, glow: 14, hsl: {aqua: {hue: -10, saturation: 30}, yellow: {saturation: 16}}},
];

// O. CREATIVE & SPECIAL EFFECTS — 35 FILTERS
const CREATIVE_FX_SPECS: FilterSeedSpec[] = [
  {name: 'Dream Glow', desc: 'Soft luminous optical diffusion and pastel highlight veil', exp: 0.12, con: -8, glow: 52, clr: -14, vib: 12},
  {name: 'Halation', desc: 'Analog cinema red-orange highlight bleed around bright lights', con: 18, glow: 44, grn: 20, sHiH: 14, sHiS: 34, sShH: 204, sShS: 22},
  {name: 'Soft Bloom', desc: 'Airy pro-mist filter softness preserving clean color', exp: 0.14, con: -6, hi: -12, sh: 18, glow: 46, tex: -12},
  {name: 'Light Leak', desc: 'Warm analog amber film-door light burn', temp: 16, con: 10, bl: 10, fade: 12, grn: 20, leak: 'amber', leakInt: 50},
  {name: 'Prism', desc: 'Refractive cyan-rose optical prism light dispersion', con: 14, glow: 24, ca: 24, leak: 'prism', leakInt: 48, vib: 20},
  {name: 'Holographic', desc: 'Iridescent violet-cyan shimmer with chromatic edge split', temp: -12, tint: 18, con: 16, vib: 34, ca: 32, glow: 26, sHiH: 184, sHiS: 36, sShH: 292, sShS: 36},
  {name: 'Double Tone', desc: 'Bold cobalt-and-amber graphic dual-tone separation', con: 26, sat: -45, sHiH: 38, sHiS: 54, sShH: 214, sShS: 54},
  {name: 'Split Color', desc: 'Electric cyan highlights balanced against crimson shadows', con: 24, sat: -35, sHiH: 186, sHiS: 50, sShH: 346, sShS: 50},
  {name: 'Chromatic Dream', desc: 'Pronounced RGB lens dispersion with soft dreamy bloom', con: 10, glow: 34, ca: 46, vib: 22, sHiH: 274, sHiS: 20},
  {name: 'Infrared Inspired', desc: 'Surreal false-color crimson foliage and deep cobalt skies', temp: -10, tint: 24, con: 26, hsl: {green: {hue: -95, saturation: 45, luminance: 22}, yellow: {hue: -65, saturation: 35}, blue: {hue: 12, saturation: 25, luminance: -26}}},
  {name: 'Cross Process', desc: 'E-6 in C-41 chemical color shift with green-yellow highlights', temp: 14, tint: -16, con: 28, rCurve: 0.06, gCurve: 0.04, bCurve: -0.07, sHiH: 64, sHiS: 32, sShH: 208, sShS: 34},
  {name: 'Solarized', desc: 'Sabattier darkroom curve bend with metallic contrast', con: 38, sCurve: -0.1, rCurve: 0.08, gCurve: -0.06, bCurve: 0.07, sat: -20, clr: 24},
  {name: 'Duotone', desc: 'Editorial electric violet and deep charcoal duotone print', sat: -92, con: 28, sHiH: 268, sHiS: 58, sShH: 242, sShS: 44},
  {name: 'Tritone', desc: 'Three-band cyan highlight, violet midtone, and deep indigo shadow', sat: -75, con: 24, wHiH: 188, wHiS: 48, wMidH: 272, wMidS: 42, wShH: 226, wShS: 46},
  {name: 'Color Pop', desc: 'High-impact global vibrance with punchy midtone clarity', con: 24, clr: 20, vib: 52, sat: 24, dhz: 12},
  {name: 'Selective Color', desc: 'Isolates fiery reds and ambers while cooling surrounding hues', con: 22, sat: -48, hsl: {red: {saturation: 65}, orange: {saturation: 48}, green: {saturation: -80}, blue: {saturation: -70}}},
  {name: 'Retro Flash', desc: 'Direct 35mm point-and-shoot flash punch and crisp vignette', exp: 0.16, con: 26, hi: 10, sh: -12, wh: 18, grn: 26, vig: -34, temp: 8},
  {name: 'Analog Flash', desc: 'Cool xenon direct flash with sharp highlights and green shadow toe', exp: 0.14, temp: -8, tint: -6, con: 24, wh: 16, grn: 30, vig: -30, sShH: 158, sShS: 18},
  {name: 'Film Fade', desc: 'Extreme sun-washed matte black floor and soft muted color', con: -18, bl: 32, fade: 34, wh: -12, sat: -28, grn: 24},
  {name: 'Light Rays', desc: 'Radiant golden optical flare with luminous warm streaks', temp: 22, exp: 0.12, con: 8, glow: 34, leak: 'amber', leakInt: 38, ana: 24},
  {name: 'Soft Flare', desc: 'Gentle vintage edge burn with dreamy diffused bloom', temp: 16, exp: 0.1, con: -6, glow: 32, leak: 'vintage', leakInt: 36, fade: 12},
  {name: 'Lens Glow', desc: 'Classic soft-focus portrait glass with glowing bright edges', exp: 0.1, con: -4, glow: 48, blur: 16, tex: -10},
  {name: 'Dream Blur', desc: 'Radial shallow-focus portrait softness with ethereal bloom', exp: 0.08, con: -6, blur: 36, glow: 32, sat: -10},
  {name: 'Motion Dream', desc: 'Kinetic directional blur paired with cinematic glow', con: 14, motBlur: 28, glow: 24, sHiH: 38, sHiS: 18, sShH: 206, sShS: 20},
  {name: 'Crystal Light', desc: 'Sharp prismatic clarity with bright icy cyan sparkle', temp: -12, exp: 0.14, con: 20, wh: 18, clr: 24, shp: 26, ca: 16, glow: 20},
  {name: 'Rainbow Light', desc: 'Multi-hue prism leak with vivid chromatic vibrancy', exp: 0.1, con: 12, vib: 36, leak: 'prism', leakInt: 56, ca: 22, glow: 22},
  {name: 'Prism Glow', desc: 'Diffused spectrum bloom with lavender-cyan split', con: 8, glow: 42, leak: 'prism', leakInt: 40, sHiH: 194, sHiS: 24, sShH: 286, sShS: 24},
  {name: 'Neon Bloom', desc: 'Electric cyan-violet halation bursting around night highlights', con: 24, glow: 54, vib: 34, ana: 26, sHiH: 186, sHiS: 32, sShH: 274, sShS: 34},
  {name: 'VHS Inspired', desc: 'Analog tape chroma bleed, lifted shadows, and heavy scan grain', temp: -6, tint: 8, con: 12, bl: 18, fade: 22, ca: 42, grn: 48, texOv: 30, sat: -12},
  {name: 'Glitch Color', desc: 'Extreme RGB channel offset with punchy neon contrast', con: 30, ca: 62, vib: 32, sHiH: 180, sHiS: 30, sShH: 310, sShS: 34},
  {name: 'Experimental Film', desc: 'Bold crimson leak, shifted greens, and textured grain', temp: 10, tint: -10, con: 20, bl: 12, fade: 14, leak: 'crimson', leakInt: 42, grn: 34, hsl: {green: {hue: -40, saturation: 20}}},
  {name: 'Abstract Color', desc: 'Graphic hue rotation and stylized color-wheel saturation', con: 24, vib: 38, wHiH: 318, wHiS: 40, wMidH: 182, wMidS: 36, wShH: 256, wShS: 40},
  {name: 'Fantasy Light', desc: 'Enchanted golden-violet glow with soft dreamlike focus', exp: 0.14, temp: 10, tint: 14, con: -4, glow: 44, blur: 14, sHiH: 42, sHiS: 30, sShH: 268, sShS: 28},
  {name: 'Dreamscape', desc: 'Radial zoom energy with misty pastel halation', exp: 0.1, con: -4, radBlur: 24, glow: 34, fade: 12, sHiH: 200, sHiS: 24, sShH: 312, sShS: 20},
  {name: 'Creative Film', desc: 'Signature darkroom hybrid with halation, subtle prism, and grain', temp: 8, con: 16, bl: 10, fade: 12, glow: 26, leak: 'prism', leakInt: 24, ca: 14, grn: 26, sHiH: 38, sHiS: 22, sShH: 210, sShS: 24},
  {name: 'Cyanotype Print', desc: 'Prussian-blue iron-salt darkroom contact print', sat: -88, con: 24, bl: 8, fade: 10, sHiH: 204, sHiS: 48, sShH: 218, sShS: 58, texOv: 18},
  {name: 'Aerochrome Pine', desc: 'False-color botanical infrared shifting greens into ruby', temp: -4, tint: 28, con: 22, hsl: {green: {hue: -82, saturation: 55, luminance: 14}, yellow: {hue: -52, saturation: 42}}, vig: -16},
  {name: 'Bleach Silver', desc: 'Retained silver halide contrast with metallic muted color', con: 40, bl: -18, wh: 14, sat: -54, clr: 28, grn: 22},
  {name: 'Emerald Halation', desc: 'Forest-lit optical bloom with deep sage shadow bias', temp: -6, tint: -16, con: 14, glow: 38, sHiH: 142, sHiS: 26, sShH: 164, sShS: 34, grn: 16},
  {name: 'Amber Sunburst', desc: 'Warm optical edge burn with horizontal cinema streak', exp: 0.1, temp: 26, con: 12, leak: 'amber', leakInt: 46, ana: 20, glow: 28},
  {name: 'Velvet Duotone', desc: 'Deep moss-green shadows paired with warm ivory highlights', sat: -84, con: 22, sHiH: 48, sHiS: 30, sShH: 146, sShS: 46, fade: 8},
  {name: 'Orton Forest Glow', desc: 'Classic landscape soft-focus double-exposure luminance', exp: 0.12, con: 18, blur: 18, glow: 46, vib: 18, sh: 16},
  {name: 'Prism Edge', desc: 'Sharp peripheral chromatic separation with vivid highlights', con: 22, wh: 16, clr: 20, ca: 54, leak: 'prism', leakInt: 30},
  {name: 'Midnight Cobalt', desc: 'Rich sapphire shadow immersion with subtle silver grain', exp: -0.18, temp: -30, con: 26, sHiH: 206, sHiS: 22, sShH: 232, sShS: 48, grn: 20, vig: -26},
  {name: 'Darkroom Lith', desc: 'Warm infectious-development shadow split with paper weave', sat: -78, con: 34, bl: 10, fade: 14, sHiH: 34, sHiS: 38, sShH: 20, sShS: 26, grn: 36, texOv: 28},
];

export const OPTICAL_NEUTRAL_FILTER: PresetItem = {
  id: 'filter-none',
  categoryId: 'nature-landscape',
  subcategory: 'Green Nature',
  name: 'Original',
  collection: 'Nature & Landscape',
  description: 'Unfiltered native sensor readout',
  keywords: ['original', 'none', 'neutral', 'unfiltered', 'raw', 'native'],
  previewImageUrl: SAMPLE_ASSETS.forestHeroWebp,
  orderIndex: -1,
  params: {},
};

const RAW_UNIFIED_FILTERS: PresetItem[] = [
  ...buildCategoryFilters('nature-landscape', {}, NATURE_SPECS),
  ...buildCategoryFilters('sunlight-golden-hour', {}, SUNLIGHT_SPECS),
  ...buildCategoryFilters('cinematic-movie', {}, CINEMATIC_SPECS),
  ...buildCategoryFilters('vintage-analog-film', {}, VINTAGE_ANALOG_SPECS),
  ...buildCategoryFilters('portrait-skin', {}, PORTRAIT_SPECS),
  ...buildCategoryFilters('black-and-white', {}, BW_SPECS),
  ...buildCategoryFilters('warm-cool-styles', {}, WARM_COOL_SPECS),
  ...buildCategoryFilters('pastel-dreamy', {}, PASTEL_SPECS),
  ...buildCategoryFilters('moody-dark', {}, MOODY_SPECS),
  ...buildCategoryFilters('street-urban', {}, STREET_SPECS),
  ...buildCategoryFilters('night-neon', {}, NIGHT_NEON_SPECS),
  ...buildCategoryFilters('food-product', {}, FOOD_PRODUCT_SPECS),
  ...buildCategoryFilters('architecture-interior', {}, ARCHITECTURE_SPECS),
  ...buildCategoryFilters('travel-adventure', {}, TRAVEL_SPECS),
  ...buildCategoryFilters('creative-special-effects', {}, CREATIVE_FX_SPECS),
];

// Deterministic sequential catalog order & recency baseline (keeps all 500 IDs intact)
export const UNIFIED_FILTER_REGISTRY: PresetItem[] = RAW_UNIFIED_FILTERS.map((item, idx) => ({
  ...item,
  orderIndex: idx,
  createdAt: 1796000000000 + idx * 1000,
}));

export function getFilterById(id: string, customFilters: PresetItem[] = []): PresetItem | undefined {
  if (id === OPTICAL_NEUTRAL_FILTER.id) return OPTICAL_NEUTRAL_FILTER;
  return (
    customFilters.find((f) => f.id === id) ||
    UNIFIED_FILTER_REGISTRY.find((f) => f.id === id)
  );
}

export function validateFilterRegistry() {
  const idSet = new Set<string>();
  const sigSet = new Set<string>();
  const counts = new Map<string, number>();
  const subCountsByCat = new Map<string, Map<string, number>>();
  const nameRegistry = new Map<string, PresetItem[]>();
  let allHaveParameters = true;
  let uncategorizedCount = 0;

  for (const filter of UNIFIED_FILTER_REGISTRY) {
    idSet.add(filter.id);
    const sig = JSON.stringify(filter.params);
    sigSet.add(sig);

    if (!filter.categoryId || !filter.collection) {
      uncategorizedCount++;
    } else {
      counts.set(filter.categoryId, (counts.get(filter.categoryId) || 0) + 1);
      if (!subCountsByCat.has(filter.categoryId)) {
        subCountsByCat.set(filter.categoryId, new Map());
      }
      const subMap = subCountsByCat.get(filter.categoryId)!;
      const sub = filter.subcategory || 'General';
      subMap.set(sub, (subMap.get(sub) || 0) + 1);
    }

    const normName = filter.name.trim().toLowerCase();
    const list = nameRegistry.get(normName) || [];
    list.push(filter);
    nameRegistry.set(normName, list);

    if (!filter.params || Object.keys(filter.params).length === 0) {
      allHaveParameters = false;
    }
  }

  const totalFilters = UNIFIED_FILTER_REGISTRY.length;
  const duplicateIdCount = totalFilters - idSet.size;
  const duplicateSignatureCount = totalFilters - sigSet.size;

  const duplicateNameEntries = Array.from(nameRegistry.values())
    .filter((items) => items.length > 1)
    .map((items) => ({
      name: items[0].name,
      ids: items.map((i) => i.id),
      categories: items.map((i) => i.collection),
    }));

  let subcategoryCount = 0;
  const categoryBreakdown = Array.from(counts.entries()).map(([categoryId, count]) => {
    const sample = UNIFIED_FILTER_REGISTRY.find((f) => f.categoryId === categoryId)!;
    const subMap = subCountsByCat.get(categoryId) || new Map<string, number>();
    const subcategories = Array.from(subMap.entries())
      .map(([name, c]) => ({name, count: c}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    subcategoryCount += subcategories.length;
    return {
      categoryId: sample.categoryId,
      name: sample.collection,
      count,
      subcategories,
    };
  });

  return {
    totalFilters,
    categoryCount: counts.size,
    subcategoryCount,
    uncategorizedCount,
    categoryBreakdown,
    uniqueIdCount: idSet.size,
    duplicateIdCount,
    uniqueSignatureCount: sigSet.size,
    duplicateSignatureCount,
    duplicateNameEntries,
    allHaveParameters,
    valid:
      totalFilters >= 500 &&
      counts.size === 15 &&
      uncategorizedCount === 0 &&
      duplicateIdCount === 0 &&
      duplicateSignatureCount === 0 &&
      allHaveParameters,
  };
}
