import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
export function retireCommerce(db, filename) {
  if (
    !db
      .prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name='shop_products'",
      )
      .get()
  )
    return;
  if (filename === ":memory:")
    throw Error("Eski ticaret verileri önce dosya yedeğine alınmalıdır.");
  const directory = path.resolve(path.dirname(filename), "backups");
  mkdirSync(directory, { recursive: true });
  const backup = path.join(
    directory,
    "before-career-only-" + Date.now() + ".sqlite",
  );
  db.prepare("VACUUM INTO ?").run(backup);
  const copy = new DatabaseSync(backup, { readOnly: true });
  try {
    if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
      throw Error("Arşiv yedeği doğrulanamadı.");
  } finally {
    copy.close();
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const name of ["v_satis_ozeti", "v_siparisler", "v_urunler"])
      db.exec("DROP VIEW IF EXISTS " + name);
    for (const name of [
      "shop_cart",
      "shop_favorites",
      "shop_reviews",
      "shop_orders",
      "shop_products",
      "shop_categories",
      "shop_metadata",
    ])
      db.exec("DROP TABLE IF EXISTS " + name);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  console.log("Eski satış modülü kaldırıldı. Veri arşivi:", backup);
}
