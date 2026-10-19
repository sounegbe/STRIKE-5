export class ChargeInput {
 constructor(now=()=>performance.now()){this.now=now;this.held=new Map();}
 begin(id,action,seat=0){if(this.held.has(id))return false;this.held.set(id,{action,seat,at:this.now()});return true;}
 power(held){return Math.max(0,Math.min(1,(this.now()-held.at)/1200));}
 release(id){const held=this.held.get(id);if(!held)return null;this.held.delete(id);return {...held,charge:this.power(held)};}
 strongest(){let result=null;for(const held of this.held.values()){const charge=this.power(held);if(!result||charge>result.charge)result={...held,charge};}return result;}
 clear(){this.held.clear();}
}
