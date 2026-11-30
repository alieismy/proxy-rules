"use strict";

// 历史 AI 单节点保护检查，对应提交 3074d5cd19373e6ef10bbca1114231f6aa79517c。
// 不属于当前版本门禁；当前入口为 node scripts/check.cjs，历史范围见 docs/ai-single-node-guard.md。

// 纯合成输入；不读取个人配置，不联网。实际核心行为由单独隔离验证覆盖。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const pin = {
  name: "US-Test", type: "vless", server: "192.0.2.1", port: 443,
  servername: "example.com", publicKey: "synthetic-public-key"
};
const node = {
  name: pin.name, type: pin.type, server: pin.server, port: pin.port,
  uuid: "00000000-0000-4000-8000-000000000001", tls: true, udp: true,
  servername: pin.servername, "reality-opts": { "public-key": pin.publicKey }
};
function evaluate(source, input) {
  const context = vm.createContext({ input: structuredClone(input) });
  return JSON.parse(vm.runInContext(`${source}\nJSON.stringify({out: main(input), original: rules})`,
    context, { timeout: 5000 }));
}
function ai(out) { return out["proxy-groups"].find(g => g.name === "AI"); }

for (const client of ["sparkle", "flclash"]) {
  const source = fs.readFileSync(path.join(root, "clients", client, "override.js"), "utf8");
  if (!source.includes("const AI_NODE_PIN = null;")) {
    throw new Error("历史 AI 保护检查不适用于当前恢复版本；请运行 node scripts/check.cjs。" +
      "历史范围见 docs/ai-single-node-guard.md（提交 3074d5c）。");
  }
  const bound = source.replace("const AI_NODE_PIN = null;", `const AI_NODE_PIN = ${JSON.stringify(pin)};`);
  assert.notEqual(bound, source);
  assert.deepEqual(ai(evaluate(source, { proxies: [node] }).out).proxies, ["REJECT"]);
  const input = { proxies: [node], tun: { enable: false }, "mixed-port": 7897,
    listeners: [{ name: "other", type: "http", listen: "127.0.0.1", port: 18400 }],
    "sub-rules": { existing: ["MATCH,DIRECT"] } };
  const { out, original } = evaluate(bound, input);
  assert.deepEqual(ai(out).proxies, [pin.name]);
  for (const key of ["use", "include-all", "include-all-proxies", "include-all-providers", "filter"])
    assert.equal(ai(out)[key], undefined, `${client}: AI must be explicit`);
  assert.equal(out.tun.enable, false);
  assert.equal(out.tun["strict-route"], true);
  assert.equal(out.ipv6, false);
  assert.equal(out.dns.ipv6, false);
  assert.deepEqual(out.proxies, input.proxies, `${client}: do not rewrite transport capabilities`);
  assert(!out.rules[0].includes("RULE-SET,"), `${client}: shared providers must not preempt ordinary exceptions`);
  assert.deepEqual(out.rules.slice(2), original.flatMap(rule => {
    if (!/,AI(,no-resolve)?$/.test(rule)) return [rule];
    return [rule, rule.replace(/,AI(,no-resolve)?$/, ",REJECT$1")];
  }), `${client}: preserve ordinary precedence and reject AI UDP fall-through in place`);
  assert.deepEqual(out["sub-rules"].existing, ["MATCH,DIRECT"]);
  assert.equal(out["mixed-port"], 7890);
  assert.deepEqual(out.listeners, input.listeners);
  assert.equal(evaluate(bound, { proxies: [node] }).out.listeners, undefined);
  assert(out.rules[0].startsWith("SUB-RULE,(OR,"));
  assert.equal(out.rules[1], out.rules[0].slice("SUB-RULE,(".length, -"),ai-protected".length) + ",REJECT",
    `${client}: reject must be in outer chain when sub-rule returns UDP-incompatible proxy`);
  const protectedRules = out["sub-rules"]["ai-protected"];
  assert.equal(protectedRules.at(-1), "MATCH,AI");
  assert(protectedRules.every(r => /,(AI|REJECT|REJECT-DROP)(,no-resolve)?$/.test(r)));
  assert(protectedRules.indexOf("DOMAIN,gateway.ai.cloudflare.com,AI") <
    protectedRules.indexOf("RULE-SET,reject_domainset,REJECT"), `${client}: preserve explicit allow`);
  assert(protectedRules.indexOf("RULE-SET,reject_domainset,REJECT") <
    protectedRules.indexOf("DOMAIN-SUFFIX,anthropic.com,AI"), `${client}: preserve original deny precedence`);
  const policy = out.dns["nameserver-policy"];
  const keys = Object.keys(policy);
  for (const key of ["+.claude.ai", "copilot.microsoft.com"])
    assert(keys.indexOf(key) < keys.indexOf("geosite:cn,private"), `${client}: AI DNS must win`);
  assert(!keys.some(key => key.startsWith("rule-set:")), "shared provider DNS must not become globally AI-only");
  assert.deepEqual(policy["+.claude.ai"], [
    "https://1.1.1.1/dns-query#AI&disable-ipv6=true", "https://8.8.8.8/dns-query#AI&disable-ipv6=true"
  ]);
  assert.deepEqual(policy["geosite:cn,private"], ["https://223.5.5.5/dns-query", "https://doh.pub/dns-query"]);
  assert(out.rules.includes("GEOSITE,CN,全局直连"));
  assert(out.rules.includes("DOMAIN-SUFFIX,oracle.com,DIRECT"));

  const cases = [
    {}, { proxies: [] }, { proxies: [{ ...node, name: "US-Other" }] },
    ...["server", "port", "type", "servername"].map(key => ({ proxies: [{ ...node,
      [key]: key === "port" ? 8443 : key === "type" ? "direct" : "different" }] })),
    { proxies: [{ ...node, tls: false }] },
    { proxies: [{ ...node, "reality-opts": { "public-key": "different" } }] },
    { proxies: [{ ...node, "dialer-proxy": "DIRECT" }] },
    { proxies: [node, { ...node, type: "direct" }] },
    { "proxy-providers": { sample: { type: "file", path: "./sample.yaml" } } }
  ];
  for (const fixture of cases) {
    const result = evaluate(bound, fixture).out;
    assert.deepEqual(ai(result).proxies, ["REJECT"]);
    assert.deepEqual(result.dns["nameserver-policy"]["+.claude.ai"], ["rcode://refused"]);
    assert(result.rules.includes("GEOSITE,CN,全局直连"));
    assert.equal(result["mixed-port"], 7890);
    assert.equal(result.listeners, undefined);
  }
  const noUDP = evaluate(bound, { proxies: [{ ...node, udp: false }] }).out;
  assert.equal(noUDP.proxies[0].udp, false);
  assert.deepEqual(ai(noUDP).proxies, [pin.name], "TCP remains available on trusted node");
  const unspecifiedUDP = structuredClone(node);
  delete unspecifiedUDP.udp;
  assert.equal(evaluate(bound, { proxies: [unspecifiedUDP] }).out.proxies[0].udp, undefined);
  const providers = { sample: { type: "file", path: "./sample.yaml" } };
  const coexist = evaluate(bound, { proxies: [node], "proxy-providers": providers }).out;
  assert.deepEqual(ai(coexist), ai(out), "unrelated providers must not disable or expand AI");
  assert.deepEqual(coexist["proxy-providers"], providers);
  assert.deepEqual(coexist.dns["nameserver-policy"], out.dns["nameserver-policy"]);
  const legacy = { name: "ai-only", type: "http", listen: "127.0.0.1", port: 18319, proxy: "AI" };
  const unrelated = { ...legacy, name: "other" };
  const migrated = evaluate(bound, { proxies: [node], listeners: [legacy, unrelated] }).out;
  assert.deepEqual(migrated.listeners, [unrelated], "remove only the legacy owned listener");
  assert.deepEqual(evaluate(bound, migrated).out, migrated, "generated configuration stays stable on reapplication");
  console.log(`PASS ${client}: bound/unbound identity, ${cases.length} rejection cases, DNS precedence, outer/in-place UDP guards, ordinary rule precedence, port 7890, provider coexistence, legacy listener removal`);
}
