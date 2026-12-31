import path from "node:path";
export const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
let extractorPromise;
let status = "idle";
const cache = new Map();
export const aiStatus = () => ({
  status,
  model: MODEL,
  engine: "Transformers.js · ONNX",
  privacy: "Çıkarım bu bilgisayarda yapılır.",
});
export async function getExtractor() {
  if (!extractorPromise) {
    status = "loading";
    extractorPromise = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.cacheDir = path.resolve(".cache/models");
      const pipe = await pipeline("feature-extraction", MODEL, {
        dtype: "q8",
        device: "cpu",
      });
      status = "ready";
      return pipe;
    })().catch((error) => {
      extractorPromise = undefined;
      status = "error";
      throw error;
    });
  }
  return extractorPromise;
}
export function cosine(a, b) {
  let dot = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
async function embed(text) {
  if (cache.has(text)) return cache.get(text);
  const pipe = await getExtractor();
  const result = await pipe(text, { pooling: "mean", normalize: true });
  const vector = Array.from(result.data);
  if (cache.size > 300) cache.clear();
  cache.set(text, vector);
  return vector;
}
export async function matchJobs(profile, jobs) {
  const vector = await embed(
    `${profile.title}. ${profile.bio}. Yetenekler: ${profile.skills.join(", ")}.`,
  );
  const results = [];
  for (const job of jobs) {
    const v = await embed(
      `${job.title}. ${job.description} Yetenekler: ${job.skills.join(", ")}.`,
    );
    const similarity = cosine(vector, v);
    const common = job.skills.filter((s) =>
      profile.skills.some(
        (p) => p.toLocaleLowerCase("tr") === s.toLocaleLowerCase("tr"),
      ),
    );
    results.push({
      jobId: job.id,
      score: Math.round(Math.max(0, Math.min(1, similarity)) * 100),
      common,
      missing: job.skills.filter((s) => !common.includes(s)),
    });
  }
  return {
    model: MODEL,
    generatedAt: new Date().toISOString(),
    results: results.sort((a, b) => b.score - a.score),
    note: "Skor, profil ve ilan metinlerinin semantik benzerliğidir; işe alınma olasılığı değildir.",
  };
}
