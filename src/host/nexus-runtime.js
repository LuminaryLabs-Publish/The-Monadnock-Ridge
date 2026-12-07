// Source-grounded integration candidate. Actual installation and execution still required.
import {createEngine} from 'nexusengine';
import {createSpatialKit} from 'nexusengine/domains/spatial';
import {createWorldDomain} from 'nexusengine/domains/world';
import {createSceneKit} from 'nexusengine/domains/world/scene';
export function createNexusRuntime(documents,host){
 const scenes=documents.map(d=>({id:d.id,title:d.title,kind:d.kind,entry:`scenes/${d.id}.json`,descriptors:{productScene:d.id}}));
 const engine=createEngine({kits:[createSpatialKit(),createWorldDomain({childDomains:false}),createSceneKit({scenes,initialSceneId:scenes[0].id,hostBinding:host})]});
 if(typeof engine.n.scene?.loadScene!=='function')throw Error('Nexus scene lifecycle unavailable');
 return {engine,async enter(id,payload={}){return engine.n.scene.loadScene(id,{hostBinding:host,payload,reload:true});},tick(dt){engine.tick(dt);}};
}
