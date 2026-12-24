import assert from "node:assert/strict";
import test from "node:test";
import worker from "../worker.mjs";

test("動画のバイト範囲を返し、範囲外のリクエストを拒否する", async () => {
  const env = { ASSETS: { fetch: async () => new Response("0123456789") } };
  const fetchRange = (range) => worker.fetch(new Request("https://sora-bebe.com/Portfolio-motion.mp4", {
    headers: { Range: range },
  }), env);

  const partial = await fetchRange("bytes=2-5");
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("Content-Range"), "bytes 2-5/10");
  assert.equal(await partial.text(), "2345");
  assert.equal(await (await fetchRange("bytes=-2")).text(), "89");
  assert.equal((await fetchRange("bytes=10-")).status, 416);
});
