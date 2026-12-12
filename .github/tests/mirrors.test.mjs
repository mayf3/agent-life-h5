import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const game = new URL("agent-life/", root);

function dataFiles(base) {
  const data = new URL("data/", base);
  return readdirSync(data, { recursive: true })
    .filter((path) => statSync(new URL(path, data)).isFile())
    .map((path) => "data/" + path).sort();
}

// 大厅和游戏页不同，两份 engine.js 的打字节奏也不同。只核对共享资源。
test("根目录规则测试使用的规则和数据与游戏页保持一致，图标同步", () => {
  const files = dataFiles(root);
  assert.deepEqual(dataFiles(game), files);
  for (const path of ["rules.js", "icon.svg", ...files]) {
    const original = readFileSync(new URL(path, root));
    const copy = readFileSync(new URL(path, game));
    assert.ok(original.equals(copy), `${path} 与 agent-life/${path} 不一致`);
  }
});
