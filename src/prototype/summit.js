// Reference-based authored summit approximation, NOT a survey or real cycling route.
// NH State Parks: 3,165 ft. Local Y uses metres above the reference sea level.
export const SUMMIT_METERS=3165*.3048;
export const UPPER_ROCK_END=96;
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function exposure(x,s){return 1-smooth(UPPER_ROCK_END,192,s+Math.sin(x*.12)*12);}
export function summitRelief(x,s,d){
 const cross=Math.abs(d),along=Math.max(0,s),back=Math.max(0,-s);
 // Convex summit dome, steepening shoulders, gentle first metres at the crest.
 const descent=.19*along-1.65*(1-Math.exp(-along/12));
 const shoulder=1.6*(1-Math.exp(-cross*cross/180))+cross*cross/(cross+125)*.29;
 const rear=.15*back+back*back/(back+180)*.24;
 const ridge=exposure(x,s)*(.13*Math.sin(s*.30+x*.13)+.12*Math.sin(s*.47-x*.51));
 const folded=.38*Math.sin(x*.15+s*.11)*Math.min(1,cross/9);
 return SUMMIT_METERS-descent-shoulder-rear+ridge+folded;
}
export function rockKind(x,s,d){const exposed=exposure(x,s);const veins=Math.sin(x*.24+s*.095)+.32*Math.sin(x*.51-s*.16);if(exposed>.74||exposed>.25&&veins>-.18)return veins>.47?'quartzite':'schist';return Math.abs(d)>3.6?'forest-duff':veins>.76?'quartzite':'packed-dirt';}
