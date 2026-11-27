const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const filename = path.resolve('services/client.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
const m = new Module(filename, module); m.filename = filename; m.paths = module.paths; m._compile(compiled, filename);
const { createApi, validateConnection, matchesSchema, loadStoreOptions, ApiError } = m.exports;
const contract = require('../services/openapi.json');
const config = { baseUrl: 'http://10.73.82.116:8085', siteId: '01234', userId: 'test-user' };
// These generated fixtures are test-only, never imported by application screens.
function fixture(schema) {
  if (schema.$ref) return fixture(contract.components.schemas[schema.$ref.split('/').pop()]);
  if (schema.anyOf) return fixture(schema.anyOf[0]);
  if (schema.enum) return schema.enum[0];
  if ('const' in schema) return schema.const;
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties || {}).map(([k,s]) => [k,fixture(s)]));
  if (schema.type === 'array') return [fixture(schema.items)];
  if (schema.type === 'integer' || schema.type === 'number') return 1;
  if (schema.type === 'boolean') return true;
  if (schema.type === 'null') return null;
  return schema.format === 'uuid' ? 'bc205c84-562d-4d21-9811-aadfb153105a' : 'contract-test';
}
const cases = [
  ['health','get','/health',[]], ['readiness','get','/health/ready',[]],
  ['store','get','/api/v1/store',[]], ['stores','get','/api/v1/stores',[]], ['network','get','/api/v1/network',[]],
  ['devices','get','/api/v1/devices',[]], ['deviceList','get','/api/v1/devices/{device_type}',['pos']],
  ['incidents','get','/api/v1/incidents',[]], ['incident','get','/api/v1/incidents/{number}',['INC00001234']],
  ['appointments','get','/api/v1/appointments',[]], ['alerts','get','/api/v1/alerts',[]], ['actions','get','/api/v1/actions',[]],
  ['respond','post','/api/v1/actions/{action_id}/responses',['bc205c84-562d-4d21-9811-aadfb153105a',{clientRequestId:'73dbd982-7519-481d-9851-95f726207883',answerYesNo:false}]],
  ['updateResponse','patch','/api/v1/actions/{action_id}/responses',['bc205c84-562d-4d21-9811-aadfb153105a',{responseText:'Device damaged'}]],
  ['notifications','get','/api/v1/notifications',[50]], ['unread','get','/api/v1/notifications/unread-count',[]],
  ['readAll','post','/api/v1/notifications/read-all',[]], ['read','post','/api/v1/notifications/{notification_id}/read',['bc205c84-562d-4d21-9811-aadfb153105a']],
  ['publish','post','/api/v1/portal/notifications',[{category:'updates',title:'Contract test',description:'Test only',targetSiteCodes:['01234']}]],
  ['withdraw','post','/api/v1/portal/notifications/{notification_id}/withdraw',['bc205c84-562d-4d21-9811-aadfb153105a']],
  ['delivery','get','/api/v1/portal/notifications/{notification_id}/delivery',['bc205c84-562d-4d21-9811-aadfb153105a']],
];
for (const [name, method, route, args] of cases) test(`${name}: deployed method, URL, headers and response contract`, async () => {
  const op = contract.paths[route][method]; const code = Object.keys(op.responses).find(c => /^2/.test(c) && op.responses[c].content);
  const data = fixture(op.responses[code].content['application/json'].schema);
  let called = false;
  const api = createApi(config, async (url, init) => {
    called = true;
    assert.equal(init.method, method.toUpperCase());
    const expectedPath = route.replace(/\{[^}]+\}/g, encodeURIComponent(args[0]));
    assert.equal(url, config.baseUrl + expectedPath + (name === 'notifications' ? '?limit=50' : ''));
    const needsSite = op.parameters?.some(p => p.name === 'X-Site-Id');
    assert.equal(init.headers['X-Site-Id'], needsSite ? '01234' : undefined);
    assert.equal(init.headers['X-User'], 'test-user');
    const body = name === 'respond' || name === 'updateResponse' ? args[1] : name === 'publish' ? args[0] : undefined;
    assert.deepEqual(init.body ? JSON.parse(init.body) : undefined, body);
    return new Response(JSON.stringify(data), { status: Number(code) });
  });
  assert.deepEqual(await api[name](...args),data); assert(called);
});
test('every deployed operation has a client method', () => assert.equal(cases.length, Object.values(contract.paths).reduce((n,p) => n+Object.keys(p).length,0)));
test('default connection uses store ID 01234 when no environment value is set', () => {
  const configuredSiteId = process.env.EXPO_PUBLIC_SITE_ID;
  delete process.env.EXPO_PUBLIC_SITE_ID;
  try {
    const isolated = new Module(filename, module); isolated.filename = filename; isolated.paths = module.paths; isolated._compile(compiled, filename);
    assert.equal(isolated.exports.initialConnection.siteId, '01234');
  } finally {
    if (configuredSiteId === undefined) delete process.env.EXPO_PUBLIC_SITE_ID;
    else process.env.EXPO_PUBLIC_SITE_ID = configuredSiteId;
  }
});
test('invalid store blocks request before transport', async () => { await assert.rejects(createApi({...config,siteId:'1234'},()=>{throw Error('Transport should not run');}).store(), /five digits/); });
test('store list is available without a selected site header', async () => {
  const api = createApi({...config,siteId:''}, async (_url, init) => {
    assert.equal(init.headers['X-Site-Id'], undefined);
    return new Response(JSON.stringify([]));
  });
  assert.deepEqual(await api.stores(), []);
});
test('missing deployed stores route explains that the API must restart', async () => {
  await assert.rejects(
    createApi(config, async () => new Response('{"detail":"Not Found"}', {status:404})).stores(),
    /stores-list route loaded yet\. Restart the API service/,
  );
});
test('store options use the directory when the endpoint is available', async () => {
  const stores = [{siteCode:'54321',name:'Test Store',city:'Test City',region:'Test Region'}];
  const options = await loadStoreOptions({
    stores: async () => stores,
    store: async () => { throw Error('Should not request only the current store'); },
  });
  assert.deepEqual(options, {stores,hasStoreDirectory:true});
});
test('store options fall back to the real selected store while API list route is missing', async () => {
  const current = {siteCode:'01234',name:'Chennai Anna Nagar',city:'Chennai',region:'India',timezone:'Asia/Kolkata',timezoneAbbreviation:'IST',localTime:'2026-10-26T10:00:00+05:30',isOpenNow:true};
  const options = await loadStoreOptions({
    stores: async () => { throw new ApiError('Not found',404); },
    store: async () => current,
  });
  assert.deepEqual(options, {
    stores:[{siteCode:'01234',name:'Chennai Anna Nagar',city:'Chennai',region:'India'}],
    hasStoreDirectory:false,
  });
});
test('store options do not hide errors other than a missing list route', async () => {
  const unavailable = new ApiError('Service unavailable',503);
  await assert.rejects(loadStoreOptions({
    stores: async () => { throw unavailable; },
    store: async () => { throw Error('Should not hide list failures'); },
  }), error => error === unavailable);
});
test('changing the selected store updates subsequent site headers', async () => {
  let siteHeader;
  const api = createApi(config, async (_url, init) => {
    siteHeader = init.headers['X-Site-Id'];
    return new Response(JSON.stringify(fixture(contract.paths['/api/v1/store'].get.responses['200'].content['application/json'].schema)));
  });
  api.selectStore('54321');
  await api.store();
  assert.equal(siteHeader, '54321');
  assert.throws(() => api.selectStore('5432'), /five digits/);
});
test('malformed origin rejected',()=>assert.throws(()=>validateConnection({...config,baseUrl:'http://server/docs'}),/origin/));
test('reject invalid response rather than return samples',async()=>{await assert.rejects(createApi(config,async()=>new Response('{"wrong":true}')).store(),/contract/);});
test('HTTP errors retain status and structured details',async()=>{await assert.rejects(createApi(config,async()=>new Response('{"detail":"not found"}',{status:404})).store(), e=>e.status===404&&e.details.detail==='not found');});
test('HTML errors from a server or proxy are actionable',async()=>{await assert.rejects(createApi(config,async()=>new Response('<html>Bad Gateway</html>',{status:502})).store(),/non-JSON/);});
test('network errors do not supply fallback records',async()=>{await assert.rejects(createApi(config,async()=>{throw Error('offline');}).devices(),/offline/);});
test('request timeout aborts the transport',async()=>{const keepAlive=setTimeout(()=>{},100);try{await assert.rejects(createApi(config,(_url,init)=>new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')))),5).store(),/timed out/);}finally{clearTimeout(keepAlive);}});
test('repeat action request preserves body and accepts 200 replay',async()=>{const bodies=[];const schema=contract.paths['/api/v1/actions/{action_id}/responses'].post.responses['201'].content['application/json'].schema; const api=createApi(config,async(_,init)=>{bodies.push(init.body);return new Response(JSON.stringify(fixture(schema)),{status:bodies.length===1?201:200});}); const body=cases.find(x=>x[0]==='respond')[3][1];await api.respond('action-id',body);await api.respond('action-id',body);assert.equal(bodies[0],bodies[1]);});
test('arrays reject malformed rows; nullable fields accepted',()=>{assert(matchesSchema(null,{anyOf:[{type:'string'},{type:'null'}]}));assert(!matchesSchema([{}],{type:'array',items:{$ref:'#/components/schemas/DeviceTile'}}));});
