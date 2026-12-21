const {test} = require("node:test");
const assert = require("node:assert/strict");
const {once} = require("node:events");
const {makeServer} = require("../server");

async function fixture(t, config) {
  const server = makeServer(config).listen(0,"127.0.0.1");
  await once(server,"listening");
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  return { get: path => fetch(origin+path), chat: (message, from = origin) => fetch(origin+"/api/chat", {
    method:"POST", headers:{origin:from,"content-type":"application/json"}, body:JSON.stringify({message})
  }) };
}
test("keyless home and availability work without provider calls", async t => {
  const f = await fixture(t, {respond:()=>assert.fail("Provider must not be called")});
  const home = await f.get("/");
  assert.equal(home.status,200);
  assert.doesNotMatch(await home.text(),/local-live\.js/);
  assert.equal((await f.get("/local-live.js")).status,404);
  assert.deepEqual(await (await f.get("/api/status")).json(),{liveAvailable:false});
  assert.equal((await f.chat("sample only")).status,503);
});
test("configured route checks origin and rejects oversized input before contacting a provider", async t => {
  const f = await fixture(t,{key:"test-placeholder",model:"gemini-example",respond:()=>assert.fail("Provider must not be called")});
  assert.match(await (await f.get("/")).text(),/local-live\.js/);
  assert.equal((await f.get("/local-live.js")).status,200);
  assert.equal((await f.chat("sample","http://localhost:9999")).status,403);
  assert.equal((await f.chat("a".repeat(4001))).status,400);
});
test("configured route sends only the current prompt and handles a provider error with a local stub", async t => {
  let requests = 0;
  const f = await fixture(t,{key:"test-placeholder",model:"gemini-example",respond: async (url, options) => {
    requests++;
    assert.match(url,/gemini-example:generateContent$/);
    assert.deepEqual(JSON.parse(options.body).contents,[{parts:[{text:"hello"}]}]);
    if(requests === 2) throw new Error("Not surfaced to client");
    return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:"Example response"}]}}]})};
  }});
  assert.deepEqual(await (await f.chat("hello")).json(),{reply:"Example response"});
  const r=await f.chat("hello");
  assert.equal(r.status,502);
  assert.equal((await r.json()).error,"Live chat temporarily unavailable.");
  assert.equal(requests,2);
});
