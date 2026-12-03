const {readFileSync}=require('node:fs'), {join}=require('node:path');
const vm=require('node:vm'), assert=require('node:assert/strict'), {test}=require('node:test');
const tick=()=>new Promise(r=>setImmediate(r));
function backend(){
  let state={revision:0,planchas:[]};
  const users=new Set();
  return {users,api:async (user,action,body)=>{
    users.add(user);
    if(action==='huerto_plano_get') return structuredClone(state);
    assert.equal(action,'huerto_plano_set');
    if(state.revision!==body.revision) throw Object.assign(new Error('Conflict'),{status:409});
    state=structuredClone({revision:state.revision+1,planchas:body.planchas});
    return structuredClone(state);
  }};
}
function mobile(file, server, name, legacy=[]){
  const html=readFileSync(join(__dirname,'..',file),'utf8');
  const els=new Map(), storage=new Map([['nv_parcelles',JSON.stringify(legacy)]]);
  const el=id=>{if(!els.has(id))els.set(id,{value:'',textContent:'',innerHTML:'',style:{},classList:{add(){},contains(){return true;}}});return els.get(id);};
  const ctx=vm.createContext({api:(a,b)=>server.api(name,a,b),
    sessionStorage:{getItem:k=>k==='nv_token'?name:null},localStorage:{getItem:k=>storage.get(k)},
    document:{getElementById:el,addEventListener(){}},window:{addEventListener(){}},
    setInterval(){},confirm(){return true;},closeModal(){}});
  vm.runInContext(html.slice(html.indexOf('const FAMILIAS ='),html.indexOf('function getHuertoContext()'))+
    '\nObject.assign(globalThis,{rows:()=>parcelles,refreshHuerto,openModalHuerto,editParcelle,saveParcelle,archiveParcelle,importHuertoLegacy,syncVisibleHuerto});',ctx);
  const fill=(code,crop,next='') => Object.entries({pNom:code,pCultivo:crop,pFamille:'vide',pDate:'',pStatut:'',pNotes:'',pSuivante:next,pDateSuivante:''}).forEach(([k,v])=>el(k).value=v);
  return {ctx,el,fill,storage};
}
for(const file of ['index.html','public_html/index.html']){
 test(file+' : codes, visibilité et conflits entre deux comptes',async()=>{
   const server=backend(), a=mobile(file,server,'africa'), b=mobile(file,server,'angel');
   await a.ctx.refreshHuerto();
   a.ctx.openModalHuerto(); a.fill('01.1','Test'); a.ctx.saveParcelle();
   assert.match(a.el('huertoMessageModal').textContent,/jardin\.planche/);
   a.fill('1.1','Habas','Tomates'); a.ctx.saveParcelle(); await tick();
   await b.ctx.refreshHuerto();
   assert.equal(b.ctx.rows()[0].nom,'1.1');
   assert.match(b.el('huertoGrid').innerHTML,/En place : Habas/);
   assert.match(b.el('huertoGrid').innerHTML,/Prévu : Tomates/);
   b.ctx.openModalHuerto(); b.fill('1.1','Test'); b.ctx.saveParcelle();
   assert.match(b.el('huertoMessageModal').textContent,/existe déjà/);
   b.ctx.openModalHuerto(); b.fill('2.1','Ajos'); b.ctx.saveParcelle(); await tick();
   a.ctx.syncVisibleHuerto(); await tick(); assert.equal(a.ctx.rows().length,2);
   a.ctx.editParcelle('1.1'); b.ctx.editParcelle('1.1');
   a.fill('1.1','Guisantes','Tomates'); b.fill('1.1','Cebollas');
   a.ctx.saveParcelle(); await tick(); b.ctx.saveParcelle(); await tick();
   assert.match(b.el('huertoMessageModal').textContent,/Rien n’a été écrasé/);
   assert.equal(b.el('pCultivo').value,'Cebollas'); assert.equal(b.ctx.rows()[0].cultivo,'Guisantes');
   b.ctx.editParcelle('1.1'); b.ctx.archiveParcelle(); await tick(); await a.ctx.refreshHuerto();
   assert.equal(a.ctx.rows()[0].nom,'1.1');assert.equal(a.ctx.rows()[0].cultivo,'');
   assert.equal(a.ctx.rows()[0].culture_suivante,'Tomates');assert.equal(a.ctx.rows()[0].historique[0].cultivo,'Guisantes');
   assert.deepEqual(server.users,new Set(['africa','angel']));
 });
 test(file+' : migration locale sans effacer la source',async()=>{
   const legacy=[{nom:'Arriba 03',cultivo:'Puerros',historique:[{saison:'2025 S1',cultivo:'Habas',famille:'vide'}]}];
   const a=mobile(file,backend(),'africa',legacy);
   await a.ctx.refreshHuerto();assert.equal(a.ctx.rows().length,0);
   a.ctx.importHuertoLegacy(0);a.fill('3.1','Puerros');a.ctx.saveParcelle();await tick();
   assert.equal(a.ctx.rows()[0].nom,'3.1');assert.equal(a.ctx.rows()[0].historique[0].cultivo,'Habas');
   assert.equal(a.storage.get('nv_parcelles'),JSON.stringify(legacy));
 });
}
