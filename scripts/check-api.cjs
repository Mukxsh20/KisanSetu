const assert = require('node:assert/strict');
const spec = require('../server/src/openapi');
const methods = ['get', 'post', 'patch', 'delete', 'put'];
let count = 0;
for (const [path, item] of Object.entries(spec.paths)) {
  for (const method of methods.filter((m) => item[m])) {
    const route = item[method];
    assert.ok(route.summary && route.responses, path);
    for (const token of path.matchAll(/\{([^}]+)\}/g)) {
      assert.ok(
        route.parameters.some((p) => p.name === token[1] && p.in === 'path' && p.required),
        path,
      );
    }
    count++;
  }
}
assert.ok(count >= 35);
console.log(count, 'documented operations');
