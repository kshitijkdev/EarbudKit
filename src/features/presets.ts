export type Preset = { name: string; bands: number[] };
export const factory: Preset[] = Object.entries({
  Acoustic: [1, 0, 1, 2, 1],
  Rock: [3, 1, -1, 2, 3],
  'Hip-Hop': [4, 2, 0, 1, 2],
  Electronic: [4, 1, -1, 1, 4],
  Jazz: [2, 0, 1, 2, 2],
  Classical: [1, 0, 0, 1, 2],
  Podcast: [-3, -1, 2, 3, 0],
  Cinema: [3, 1, 1, 2, 1],
  Gaming: [-1, 0, 2, 3, 2],
  'Deep Bass': [5, 3, 0, 0, 0],
  'Speech Clarity': [-4, -2, 2, 4, 1],
  Night: [-3, -1, 1, 0, -3],
  'Lo-Fi': [2, 2, 0, -2, -4],
}).map(([name, values]) => ({ name, bands: values.map((v) => 100 * v) }));

export function decode(text: string): Preset[] {
  if (text.length > 100000) throw Error('Too large');
  const data = JSON.parse(text);
  if (
    data.version !== 1 ||
    !Array.isArray(data.presets) ||
    !data.presets.length ||
    data.presets.length > 500
  )
    throw Error('Invalid library');
  return data.presets.map(({ name, bands }: Preset) => {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 48 ||
      !Array.isArray(bands) ||
      bands.length !== 5 ||
      !bands.every((v) => Number.isInteger(v) && Math.abs(v) <= 1500)
    )
      throw Error('Invalid preset');
    return { name: name.trim(), bands };
  });
}
