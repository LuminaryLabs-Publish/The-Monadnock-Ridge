import {readJSON} from './host/asset-loader.js';
const canvas=document.querySelector('canvas'),notice=document.querySelector('[role=status]');
try{const world=await readJSON('assets/world/world-import-contract.json');if(world.runtime_eligible===true){await import('./measured-main.js');}else{const {bootPractice}=await import('./prototype/run.js');await bootPractice(canvas,notice);}}catch(e){notice.hidden=false;notice.textContent=String(e?.message??e);}
