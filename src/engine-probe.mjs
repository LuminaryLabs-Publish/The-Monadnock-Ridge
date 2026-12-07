// Real engine probe, never substituted with a mock. Execute only against a verified checkout.
const {createEngine}=await import('nexusengine');
const {createTerrainKit}=await import('nexusengine/domains/world/terrain');
const {createRouteFieldKit}=await import('nexusengine/domains/world/navigation/route-field');
const {createSceneKit}=await import('nexusengine/domains/world/scene');
const engine=createEngine();engine.tick(1/60);
console.log(JSON.stringify({clock:engine.clock,paths:engine.n.paths(),availableFactories:[createTerrainKit,createRouteFieldKit,createSceneKit].every(f=>typeof f==='function')},null,2));
// Exercise the same scene adapter used by the playable practice prototype.
const {createNexusRuntime}=await import('./host/nexus-runtime.js');
const assert=(await import('node:assert/strict')).default;
const doc=JSON.parse((await import('node:fs')).readFileSync(new URL('../scenes/practice-descent.json',import.meta.url),'utf8'));
let mounts=0;const host={id:'probe',canLoad:s=>s.id===doc.id,async load(t){mounts++;return {mounted:true,sceneId:t.toSceneId};},async unload(){}};
const n=createNexusRuntime([doc],host);await n.enter(doc.id);n.tick(1/60);await n.enter(doc.id);assert.equal(mounts,2);assert.equal(n.engine.n.scene.getCurrentScene().id,doc.id);assert.ok(n.engine.clock.frame>=1);console.log('Practice NexusEngine scene load, tick and reload: PASS');
