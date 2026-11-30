// Photorealistic images through the OpenAI Images API (or any compatible
// endpoint via OPENAI_BASE_URL). Called directly with fetch so new model ids
// work without an SDK update.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Outfit } from "../../lib/outfit/generator";
import {
  photoPrompt,
  readPhotoConfig,
  shouldPhotograph,
  usageFor,
  type PhotoConfig,
  type PhotoUsage,
} from "../../lib/outfit/photo-policy";

export class PhotoError extends Error {
  constructor(
    message: string,
    readonly modelMissing = false
  ) {
    super(message);
  }
}

const today = () => new Date().toISOString().slice(0, 10);

const readJson = async <T>(path: string, fallback: T): Promise<T> => {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return fallback;
  }
};

const writeJson = async (path: string, data: unknown) => {
  await writeFile(`${path}.tmp`, JSON.stringify(data, null, 2) + "\n");
  await rename(`${path}.tmp`, path);
};

const callImagesApi = async (
  config: PhotoConfig,
  model: string,
  prompt: string,
  apiKey: string
) => {
  const res = await fetch(`${config.baseUrl}/images/generations`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      n: 1,
      size: config.size,
      quality: config.quality,
      output_format: "jpeg",
    }),
    signal: AbortSignal.timeout(180_000),
  });
  const body = (await res.json().catch(() => ({}))) as {
    data?: { b64_json?: string; url?: string }[];
    error?: { message?: string; code?: string; param?: string };
  };
  if (!res.ok) {
    const msg = body.error?.message ?? `HTTP ${res.status}`;
    const missing =
      res.status === 404 ||
      body.error?.code === "model_not_found" ||
      (body.error?.param === "model" && res.status === 400) ||
      /model .*(does not exist|not found|not supported|deprecated|shut ?down)/i.test(
        msg
      );
    throw new PhotoError(`${model}: ${msg}`, missing);
  }
  const item = body.data?.[0];
  if (item?.b64_json) return Buffer.from(item.b64_json, "base64");
  if (item?.url) {
    const img = await fetch(item.url, { signal: AbortSignal.timeout(60_000) });
    return Buffer.from(await img.arrayBuffer());
  }
  throw new PhotoError(`${model}: Antwort enthielt kein Bild`);
};

/**
 * Keeps the counters (outfits seen, photos today) and the id -> photo map
 * that the gallery reads.
 */
export const createPhotographer = (outputDir: string, env = process.env) => {
  const config = readPhotoConfig(env);
  const dir = join(outputDir, "photos");
  const usagePath = join(outputDir, "photo-usage.json");
  const indexPath = join(outputDir, "photos.json");
  let outfitNumber = 0;
  let workingModel: string | undefined;

  const photograph = async (outfit: Outfit): Promise<string> => {
    const apiKey = env.OPENAI_API_KEY;
    if (!apiKey) throw new PhotoError("OPENAI_API_KEY fehlt");
    const prompt = photoPrompt(outfit.imagePrompt);
    const models = workingModel
      ? [workingModel, ...config.models.filter((m) => m !== workingModel)]
      : config.models;
    let lastError: unknown;
    for (const model of models) {
      try {
        const image = await callImagesApi(config, model, prompt, apiKey);
        workingModel = model;
        await mkdir(dir, { recursive: true });
        const file = `${outfit.id}.jpg`;
        await writeFile(join(dir, file), image);
        const usage = usageFor(
          await readJson<PhotoUsage | undefined>(usagePath, undefined),
          today()
        );
        await writeJson(usagePath, { ...usage, count: usage.count + 1 });
        const index = await readJson<
          Record<string, { file: string; model: string }>
        >(indexPath, {});
        index[outfit.id] = { file: `photos/${file}`, model };
        await writeJson(indexPath, index);
        return model;
      } catch (e) {
        lastError = e;
        if (!(e instanceof PhotoError && e.modelMissing)) throw e;
      }
    }
    throw lastError ?? new PhotoError("kein Bildmodell konfiguriert");
  };

  /** Count the outfit and photograph it if the policy says so. */
  const maybe = async (outfit: Outfit, requested = false) => {
    outfitNumber++;
    const usage = usageFor(
      await readJson<PhotoUsage | undefined>(usagePath, undefined),
      today()
    );
    const decision = shouldPhotograph({
      config,
      usage,
      outfitNumber,
      requested,
    });
    if (!decision.ok) return { made: false as const, reason: decision.reason };
    const model = await photograph(outfit);
    return { made: true as const, reason: decision.reason, model };
  };

  const photoIndex = () =>
    readJson<Record<string, { file: string; model: string }>>(indexPath, {});

  return { config, maybe, photoIndex };
};
