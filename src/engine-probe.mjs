// Real engine probe, never substituted with a mock. Execute only against a verified checkout.
const {createEngine}=await import('nexusengine');
const {createTerrainKit}=await import('nexusengine/domains/world/terrain');
const {createRouteFieldKit}=await import('nexusengine/domains/world/navigation/route-field');
const {createSceneKit}=await import('nexusengine/domains/world/scene');
const engine=createEngine();engine.tick(1/60);
console.log(JSON.stringify({clock:engine.clock,paths:engine.n.paths(),availableFactories:[createTerrainKit,createRouteFieldKit,createSceneKit].every(f=>typeof f==='function')},null,2));
