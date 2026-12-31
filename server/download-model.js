import { getExtractor, MODEL } from "./ai.js";
console.log(`${MODEL} indiriliyor ve yerel çıkarım doğrulanıyor…`);
try {
  const pipe = await getExtractor();
  const output = await pipe("Kullanıcı deneyimi ve ürün tasarımı", {
    pooling: "mean",
    normalize: true,
  });
  console.log(`Model hazır. Vektör boyutu: ${output.data.length}`);
} catch (e) {
  console.error("Model hazırlanamadı:", e.message);
  process.exitCode = 1;
}
