import type { ImageModelOption } from './api';

export type ModelCatalogCategory = 'image' | 'text' | 'other';
export type ModelCatalogFilter = 'all' | ModelCatalogCategory;
export type ModelCatalogEntry = ImageModelOption & { label?: string; category: ModelCatalogCategory };

export const MODEL_CATALOG_FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'image', label: '生图' },
  { id: 'text', label: '文本' },
  { id: 'other', label: '其他' },
] as const;

const IMAGE_MODEL_NAME = /image|imagine|imagen|dall-e|dalle|flux|stable-diffusion|sdxl|sd3|midjourney|recraft|ideogram|seedream|seededit|cogview|wanx|kolors|hidream|photon|banana/i;
const TEXT_MODEL_NAME = /gpt|gemini|claude|grok|qwen|deepseek|llama|mistral|glm|chat|doubao|\bo[134](?:-|\s|$)/i;
const OTHER_MODEL_NAME = /\b(?:embedding\w*|embed|rerank\w*|moderation|whisper|speech|tts|audio|realtime|transcri\w*|video|veo|sora|lyria)\b/i;

export function isNovelAiImageModel(name: string): boolean {
  return /\bnovelai[-_ ]?v[45](?=$|[.\s_-])/i.test(name);
}

export function modelCatalogCategory(
  id: string,
  label?: string,
  outputModalities: readonly string[] = [],
  supportedMethods: readonly string[] = [],
): ModelCatalogCategory {
  if (outputModalities.length) {
    const modalities = outputModalities.map((modality) => modality.toLowerCase());
    if (modalities.includes('image')) return 'image';
    if (modalities.includes('text')) return 'text';
    return 'other';
  }

  const name = `${id} ${label || ''}`;
  if (OTHER_MODEL_NAME.test(name)) return 'other';
  if (IMAGE_MODEL_NAME.test(name) || isNovelAiImageModel(name) || supportedMethods.includes('predict')) return 'image';
  if (TEXT_MODEL_NAME.test(name) || supportedMethods.includes('generateContent')) return 'text';
  return 'other';
}

export function filterModelCatalog<T extends { id: string; label?: string; category?: ModelCatalogCategory }>(
  entries: readonly T[],
  query: string,
  category: ModelCatalogFilter,
): T[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (category !== 'all' && (entry.category ?? modelCatalogCategory(entry.id, entry.label)) !== category) return false;
    const searchText = `${entry.id} ${entry.label || ''}`.toLowerCase();
    return words.every((word) => searchText.includes(word));
  });
}
