// When the agent orders a photorealistic image. Photos cost money per image,
// so the default is one every few outfits plus a hard daily cap.

export type PhotoConfig = {
  enabled: boolean;
  every: number; // photograph every n-th outfit from the feeder (0 = only on request)
  dailyLimit: number;
  models: string[]; // tried in order; the next one is used if a model is unknown
  quality: "low" | "medium" | "high" | "auto";
  size: string; // e.g. 1024x1536 (portrait)
  baseUrl: string;
};

export type PhotoUsage = { date: string; count: number };

const int = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) && n >= 0
    ? Math.floor(n)
    : fallback;
};

export const readPhotoConfig = (
  env: Record<string, string | undefined>
): PhotoConfig => {
  const quality = env.OUTFIT_PHOTO_QUALITY;
  return {
    enabled: !!env.OPENAI_API_KEY && env.OUTFIT_PHOTOS !== "off",
    every: int(env.OUTFIT_PHOTO_EVERY, 10),
    dailyLimit: int(env.OUTFIT_PHOTO_DAILY_LIMIT, 40),
    models: (env.OUTFIT_IMAGE_MODELS ?? "gpt-image-2,gpt-image-1.5")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
    quality:
      quality === "low" || quality === "high" || quality === "auto"
        ? quality
        : "medium",
    size: /^\d+x\d+$/.test(env.OUTFIT_PHOTO_SIZE ?? "")
      ? env.OUTFIT_PHOTO_SIZE!
      : "1024x1536",
    baseUrl: (env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(
      /\/$/,
      ""
    ),
  };
};

export const usageFor = (usage: PhotoUsage | undefined, today: string) =>
  usage && usage.date === today ? usage : { date: today, count: 0 };

/** Decide for one outfit. `requested` = a person or agent asked explicitly. */
export const shouldPhotograph = (input: {
  config: PhotoConfig;
  usage: PhotoUsage;
  outfitNumber: number; // running count of outfits made by this process
  requested?: boolean;
}): { ok: boolean; reason: string } => {
  const { config, usage, outfitNumber, requested } = input;
  if (!config.enabled)
    return {
      ok: false,
      reason: "Fotos aus (kein OPENAI_API_KEY oder OUTFIT_PHOTOS=off)",
    };
  if (usage.count >= config.dailyLimit)
    return {
      ok: false,
      reason: `Tageslimit von ${config.dailyLimit} Fotos erreicht`,
    };
  if (requested) return { ok: true, reason: "angefordert" };
  if (config.every > 0 && outfitNumber % config.every === 0)
    return { ok: true, reason: `jedes ${config.every}. Outfit` };
  return { ok: false, reason: "nicht an der Reihe" };
};

/** Prompt tuned for a photo: the outfit prompt plus photographic direction. */
export const photoPrompt = (outfitPrompt: string) =>
  `${outfitPrompt} Photorealistic product photography, true-to-life fabric texture and stitching, accurate colours matching the given hex codes, soft even studio light, top-down flat lay on a neutral surface, garments neatly arranged, sharp focus, no mannequin, no people, no text, no brand logos.`;
