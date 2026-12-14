import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { transcode } from "./transcode.ts";

const originalFetch = globalThis.fetch;
const originalMirakcUrl = process.env.MIRAKC_URL;
let fetchCalls: string[] = [];

beforeEach(() => {
  fetchCalls = [];
  globalThis.fetch = ((input: RequestInfo | URL) => {
    fetchCalls.push(String(input));
    return Promise.resolve(new Response("unexpected", { status: 500 }));
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalMirakcUrl === undefined) {
    delete process.env.MIRAKC_URL;
  } else {
    process.env.MIRAKC_URL = originalMirakcUrl;
  }
});

for (const value of [undefined, ""]) {
  test(`MIRAKC_URL が ${value === undefined ? "未設定" : "空"}なら 503 を text/plain で返す`, async () => {
    if (value === undefined) {
      delete process.env.MIRAKC_URL;
    } else {
      process.env.MIRAKC_URL = value;
    }
    const res = await transcode.request("/services/3273601024");
    assert.equal(res.status, 503);
    assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
    assert.equal(await res.text(), "MIRAKC_URL is not set");
    assert.deepEqual(fetchCalls, []);
  });
}

for (const id of ["abc", "..%2Fchannels%2FGR%2F27", "1.5", "Infinity", "9007199254740993"]) {
  test(`不正な id (${id}) は 400 を text/plain で返し、上流へ fetch しない`, async () => {
    process.env.MIRAKC_URL = "http://mirakc.invalid";
    const res = await transcode.request(`/services/${id}`);
    assert.equal(res.status, 400);
    assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
    assert.equal(await res.text(), "invalid service id");
    assert.deepEqual(fetchCalls, []);
  });
}

test("MIRAKC_URL 未設定と不正な id が重なるときは 503 を返す", async () => {
  delete process.env.MIRAKC_URL;
  const res = await transcode.request("/services/abc");
  assert.equal(res.status, 503);
});
