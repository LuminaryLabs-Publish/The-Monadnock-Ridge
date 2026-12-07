import {createEngine} from 'nexusengine/engine';
import {createSpatialKit} from 'nexusengine/domains/spatial/contracts';
import {createWorldDomain} from 'nexusengine/domains/world/runtime';
import {createSceneKit} from 'nexusengine/domains/world/scene';
import {createSimulationKit} from 'nexusengine/domains/simulation/runtime';
import {createSimulationPhysicsContractKit} from 'nexusengine/domains/simulation/physics';
export function createNexusRuntime(documents,host,{physicsProvider=null}={}){
 const scenes=documents.map(d=>({id:d.id,title:d.title,kind:d.kind,entry:`scenes/${d.id}.json`,descriptors:{productScene:d.id}}));
 const kits=[createSpatialKit(),createWorldDomain({childDomains:false}),createSceneKit({scenes,initialSceneId:scenes[0].id,hostBinding:host})];
 if(physicsProvider)kits.push(createSimulationKit({resolution:true}),createSimulationPhysicsContractKit());
 const engine=createEngine({kits});
 if(typeof engine.n.scene?.loadScene!=='function')throw Error('Nexus scene lifecycle unavailable');
 const physics=physicsProvider?engine.n.physicsContract:null;
 if(physicsProvider){
  if(!physics?.setProvider||!engine.n.simulation?.registerObservationSource)throw Error('Nexus simulation physics contract unavailable');
  physics.setProvider(physicsProvider);
  engine.n.simulation.registerObservationSource({id:'ride-physics',order:100,observe({tick}){return {id:`${tick.tickId}:ride-physics`,type:'physics.frame',source:'ride-physics',value:physics.step(tick)};}});
  engine.n.simulation.setResolutionPolicy({id:'ride-contact-policy',version:1,resolve({observations}){const frame=observations.find(o=>o.type==='physics.frame')?.value;const active=(frame?.contacts??[]).filter(c=>!c.ended);return {outcome:active.some(c=>c.tags?.includes('fatal'))?'fatal-contact':active.length?'recoverable-contact':'continue',accepted:{contacts:frame?.contacts??[]}};}});
 }
 return {engine,physics,async enter(id,payload={}){return engine.n.scene.loadScene(id,{hostBinding:host,payload,reload:true});},tick(dt){engine.tick(dt);}};
}
