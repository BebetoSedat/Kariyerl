import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

test("db:export komutu bağımsız süreçte tamamlanır ve kariyer şemasını yazar", () => {
  const project = process.cwd();
  const directory = mkdtempSync(path.join(tmpdir(), "kariyerly-cli-"));
  try {
    const config = JSON.parse(
      readFileSync(path.join(project, "package.json"), "utf8"),
    );
    const cli = config.scripts["db:export"].slice("node ".length);
    const result = spawnSync(process.execPath, [path.resolve(project, cli)], {
      cwd: directory,
      encoding: "utf8",
      timeout: 20000,
    });
    assert.equal(result.status, 0, result.stderr);
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(
        readFileSync(path.join(directory, "veritabani/kariyerly.sql"), "utf8"),
      );
      assert.equal(
        db.prepare("SELECT COUNT(*) AS n FROM v_ilanlar").get().n,
        0,
      );
    } finally {
      db.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
