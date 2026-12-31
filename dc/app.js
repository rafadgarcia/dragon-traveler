const sets={
attack:['Attack','dragon_hunter','Dragon Hunter aumenta o ataque em 10% por peça.'],
speed:['Attack Speed','night_owl','Night Owl aumenta a velocidade de ataque em 13% por par.'],
crit:['Critical Damage','paladins','Paladin’s aumenta o dano crítico em 18% por par.'],
haste:['Haste','arcane','Arcane concede 10 pontos de aceleração por par.'],
mana:['Overdrive Energy','arcane','Arcane concede 10 de aceleração por par. Tome of Stars e Starlight Magisterium aumentam a vida em 15% e reduzem em 1 o custo do Overdrive.','tome_of_stars starlight_magisterium'],
block:['Block','valiant','Valiant dá 200 de bloqueio por par. Gate of Truth e Truth Seeker’s Emblem aumentam as duas defesas em 24% e reduzem a duração de efeitos negativos em 24%.','gate_of_truth truth_seekers_emblem'],
life:['Health','flamelords','Flamelord’s aumenta a vida em 10% por peça. Spirit Turtle Talisman dá 40% de vida e reduz o ataque em 16%.','flamelords_sword spirit_turtle_talisman'],
guard:['Block + Mana','valiant','Valiant dá 200 de bloqueio por par. Mana’s Tide e Mana’s Tear dão 20% de vida e 1 ponto inicial de Overdrive.','manas_tide manas_tear','Alternativa da conta'],
heal:['Healing + Chaos','pious','Pious aumenta a cura em 16% por par. Chaos aumenta o ataque e a duração dos efeitos positivos em 24%.','sword_of_the_overlord overlords_proof','Alternativa da conta'],
power:['Attack + Impact','dragon_hunter','Dragon Hunter e Dragonblood Seal aumentam o ataque em 10% por peça. Ship Slayer dá 40% de ataque em troca de 16% de velocidade de ataque.','ship_slayer dragonblood_seal'],
chaos:['Attack + Chaos','dragon_hunter','Dragon Hunter aumenta o ataque em 10% por peça. Chaos aumenta o ataque e a duração dos efeitos positivos em 24%.','sword_of_the_overlord overlords_proof','Alternativa da conta']
};
const roster={kurumi:['Archer','speed','crit','chaos'],tohka:['Warrior','attack','haste','mana'],kotori:['Guardian','block','life'],aibell:['Mage','attack'],oberonnie:['Guardian','life','guard'],vivienne:['Priest','power','heal']};
const ids=Object.keys(roster),types=['Headgear','Chestplate','Bracers','Boots','Weapon','Accessory'];
function gear(s){
 const [,prefix,,pair]=sets[s];
 return types.slice(0,4).map(t=>Object.keys(data).find(k=>k.startsWith(prefix+'_')&&data[k][1]===t)).concat((pair||'last_whisper eagle_warrior_portrait').split(' '));
}
const img=k=>'data:image/webp;base64,'+data[k][3],pic=h=>media[heroes[h].pic],root=document.querySelector('main');
function tags(h){return heroes[h].tags.map(f=>'<em class="'+f.split('-')[1].split('_')[0]+'"><img src="'+media[f]+'">'+f.slice(9,-5).replace('_',' ')+'</em>').join(' ')}
function profile(h){
 const a=heroes[h],back=portable?'':'Drops.html';
 document.title=a.name+' • Shinobu';
 root.innerHTML='<nav><a href="'+back+'#cards">← Personagens</a><a href="'+back+'#plan">Planejador</a><a href="'+back+'#inventario">Inventário</a></nav><div class="hero" style="--art:url('+media[a.art]+')"><img src="'+pic(h)+'"><div><small>'+roster[h][0]+'</small><h1>'+a.name+'</h1><p>'+a.title+'</p>'+tags(h)+'</div></div><h2>Equipamentos</h2><div class="duo">'+roster[h].slice(1).map(s=>{
 const [name,,desc,pair,source]=sets[s];
 return '<section><small>'+(h==='aibell'?'Projeção • sem recomendação publicada':source||'Dragon Companion')+'</small><h3>'+name+'</h3><p>'+desc+(pair?'':' Last Whisper dá 20% de ataque e ignora 12% das defesas. Eagle Warrior Portrait dá 12 de aceleração e 20% de dano de Overdrive.')+'</p><div class="six">'+gear(s).map(k=>'<a class="tile" target="_blank" rel="noopener" href="https://www.dragoncompanion.com/database/gear.html#gear-'+k+'"><img src="'+img(k)+'">'+data[k][0]+'</a>').join('')+'</div><a class="action" href="'+back+'#add/'+h+'/'+s+'">Usar '+name+' no plano →</a></section>'
 }).join('')+'</div><div class="duo">'+['Subclasses indicadas','Noble Phantasms'].map((title,i)=>'<section><h3>'+title+'</h3><div class="six">'+(a.extras.filter(([f])=>f.startsWith(i?'noble':'subclass')).map(([f,n])=>'<div class="tile"><img src="'+media[f]+'">'+n+'</div>').join('')||'A confirmar')+'</div></section>').join('')+'</div><footer>Imagens e ficha de <a href="'+a.url+'">Dragon Companion · '+a.name+'</a></footer>';
}
const hosted=location.protocol==='http:'&&!portable;
let pending=false,writing=false,failed=false;
function notice(text){
 msg=text;
 for(const id of ['status','disk'])if(el(id))el(id).textContent=text;
 if(el('retry'))el('retry').hidden=!failed
}
function save(){
 state.date=Date.now();
 if(hosted){pending=true;flush();return}
 try{localStorage.setItem(key,JSON.stringify(state));notice('Salvo apenas neste navegador.')}catch{notice('Salve uma cópia para manter as alterações.')}
}
async function flush(){
 if(writing)return;
 writing=true;failed=false;
 notice('Salvando em disco…');
 try{
  while(pending){
   pending=false;
   const r=await fetch('/api/inventario',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(state),keepalive:true});
   if(!r.ok)throw Error(String(r.status));
   state.revision=(await r.json()).revision;
  }
  notice('Salvo em inventario.json · '+new Date().toLocaleTimeString('pt-BR'));
 }catch(e){
  pending=true;failed=true;
  notice(e.message==='409'?'Outra aba alterou o JSON. Mudanças não salvas. Recarregue para usar a versão do disco.':'Falha ao salvar. Verifique se o servidor está aberto.');
 }finally{writing=false}
}
function diskBar(){
 root.insertAdjacentHTML('beforeend','<div class="disk"><span id="disk"></span> '+(hosted?'<button id="retry" hidden>Tentar salvar novamente</button>':'<button id="transfer">Transferir para o servidor local</button>')+'</div>');
 notice(msg||'Arquivo local · alterações ficam neste navegador.');
 root.onclick=e=>{if(e.target.id==='retry')flush();if(e.target.id==='transfer')location.href='http://127.0.0.1:8765/Drops.html#transfer/'+encodeURIComponent(JSON.stringify(state))}
}
async function start(){
 if(person)return profile(person);
 if(hosted){
  try{
   const r=await fetch('/api/inventario',{cache:'no-store'});
   if(!r.ok)throw Error();
   state=await r.json();
   msg='Salvamento automático · inventario.json';
  }catch{
   root.innerHTML='<h2>Não consegui ler inventario.json</h2><p>Confira o arquivo e abra Iniciar.bat antes de tentar de novo.</p><button onclick="location.reload()">Recarregar</button>';return
  }
 }
 function render(){
  if(hosted&&location.hash.startsWith('#transfer/')){
   const raw=location.hash.slice(10);
   history.replaceState(null,'','#inventario');
   try{
    const x=JSON.parse(decodeURIComponent(raw));
    if(!x.items||!x.plan||!ids.every(h=>x.plan[h]===null||roster[h].slice(1).includes(x.plan[h]))||
       !Object.entries(x.items).every(([k,v])=>Object.hasOwn(data,k)&&Number.isSafeInteger(v)&&v>=0&&v<=999999))throw Error();
    const count=obj=>Object.values(obj.items).reduce((a,b)=>a+b,0);
    if(confirm('Importar '+count(x)+' peças e o plano deste navegador? Isso substitui o estoque atual de '+count(state)+' peças no JSON. A versão anterior ficará no backup.')){
     state.items=x.items;state.plan=Object.fromEntries(ids.map(h=>[h,x.plan[h]]));state.reserve=!!x.reserve;save()
    }
   }catch{alert('Não foi possível importar os dados. O estoque foi mantido.')}
  }
  home()
 }
 window.onhashchange=render;
 window.onpageshow=e=>{if(e.persisted&&!pending&&!writing)location.reload()};
 if(hosted){
  window.onbeforeunload=e=>{if(writing||pending){e.preventDefault();e.returnValue=''}};
  document.addEventListener('click',async e=>{
   const link=e.target.closest('a[href]');
   if(!link||link.target||link.hash||!writing)return;
   e.preventDefault();
   while(writing)await new Promise(resolve=>setTimeout(resolve,30));
   if(!pending)location.href=link.href;
  });
 }
 render()
}

let state=structuredClone(seed);
if(!hosted)try{let old=JSON.parse(localStorage.getItem(key));if(old&&old.date>seed.date)state=old}catch{}
function completeStock(){for(const [k,n] of Object.entries({typhons_wrath:2,rangers_gloves:2,sages_gloves:1,quenched_armor:2,sages_crown:2}))state.items[k]??=n}
completeStock();
state.plan??=Object.fromEntries(ids.map(h=>[h,roster[h][1]]));
state.reserve??=false;
let mode=0,q='',category='',msg='';
function home(){
 document.title='Shinobu • Equipamentos';
 const [,h,s]=location.hash.split('/');
 if(location.hash.startsWith('#add/')&&ids.includes(h)&&roster[h].slice(1).includes(s)){
 state.plan[h]=s;save();mode=0;q=category='';location.replace('#plan');return}
 if(portable&&location.hash.startsWith('#hero/')&&ids.includes(h))return profile(h);
 let inv=location.hash==='#inventario',cards=!inv&&location.hash!=='#plan';
 root.innerHTML='<small>SHINOBU　 /　 PERUN 4</small><nav><a class="'+(cards?'on':'')+'" href="#cards">Personagens</a><a class="'+(!cards&&!inv?'on':'')+'" href="#plan">Planejador</a><a class="'+(inv?'on':'')+'" href="#inventario">Inventário</a></nav><h1>'+(inv?'Inventário':cards?'Personagens':'Planejador de inventário')+'</h1>';
 diskBar();
 if(inv)return inventory();
 if(cards){
 root.innerHTML+='<p>Abra um perfil para comparar conjuntos, subclasses e relíquias.</p><div class="cards">'+ids.map(h=>'<a class="card" href="'+(portable?'#hero/'+h:h+'.html')+'"><img src="'+pic(h)+'"><b>'+heroes[h].name+'</b><aside>'+roster[h][0]+'</aside>'+tags(h)+'<span class=profilelink>Ver perfil →</span></a>').join('')+'</div><footer>Imagens e fichas do <a href="https://www.dragoncompanion.com/">Dragon Companion</a></footer>';return}
 root.innerHTML+='<p>Marque quem você quer equipar e escolha um conjunto por personagem. As quantidades incluem peças livres e equipadas.</p><nav><button id="all">Selecionar todos</button><button id="none">Desmarcar todos</button></nav><div class="grid">'+ids.map(h=>'<article><a href="'+(portable?'#hero/'+h:h+'.html')+'"><img class="face" src="'+pic(h)+'" alt="Perfil de '+heroes[h].name+'"><span class=profilelink>Ver perfil →</span></a><div><label><input type="checkbox" id="c'+h+'" '+(state.plan[h]?'checked':'')+'> '+heroes[h].name+'</label><select aria-label="Set de '+h+'" id="s'+h+'">'+roster[h].slice(1).map(s=>'<option value="'+s+'" '+(state.plan[h]===s?'selected':'')+'>'+sets[s][0]+(h==='aibell'?' (projeção)':'')+'</option>').join('')+'</select></div></article>').join('')+'</div><label><input type="checkbox" id="reserve" '+(state.reserve?'checked':'')+'> Adicionar um kit Dragon Hunter de reserva (4 peças)</label><section id="summary"></section><nav id="filters">'+['Plano completo','Faltando','Completos','Todo o estoque'].map((n,i)=>'<button data-mode="'+i+'">'+n+'</button>').join('')+'</nav><nav><select id="cat" aria-label="Categoria"><option value="">Todas as categorias</option>'+Object.entries(slots).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select><input type="search" id="search" placeholder="Buscar item ou personagem"><button id="download">Salvar cópia HTML</button></nav><div id="list"></div><footer>Use + e − para ajustar o estoque. <span id="status"></span> A cópia HTML inclui perfis, plano e estoque.</footer>';
 function changed(){save();draw()}
 for(let h of ids){
 let c=el('c'+h),sel=el('s'+h);
 c.onchange=()=>{state.plan[h]=c.checked?sel.value:null;changed()};
 sel.onchange=()=>{c.checked=true;c.onchange()}
 }
 for(let id of ['all','none'])el(id).onclick=()=>{for(let h of ids){el('c'+h).checked=id==='all';state.plan[h]=id==='all'?el('s'+h).value:null}changed()};
 el('reserve').onchange=e=>{state.reserve=e.target.checked;changed()};
 el('cat').value=category;el('search').value=q;
 el('cat').onchange=e=>{category=e.target.value;draw()};
 el('search').oninput=e=>{q=e.target.value;draw()};
 el('filters').onclick=e=>{if(e.target.dataset.mode){mode=+e.target.dataset.mode;draw()}};
 el('list').onclick=e=>{const {k,d}=e.target.dataset;if(k){state.items[k]=Math.max(0,(state.items[k]||0)+Number(d));changed()}};
 el('download').onclick=download;draw()
}
function draw(){
 const need={};
 for(let h of ids)if(state.plan[h])for(let k of gear(state.plan[h]))(need[k]??=[]).push(heroes[h].name.split(' ')[0]);
 if(state.reserve)for(let k of gear('attack').slice(0,4))(need[k]??=[]).push('Reserva');
 let total=0,left=0;
 let rows=Object.entries(data).map(([k,[name,type]])=>{
 let users=need[k]||[],goal=users.length,have=state.items[k]||0,missing=Math.max(0,goal-have);
 total+=goal;left+=missing;return {k,name,type,goal,have,missing,users:users.join(' · ')}});
 el('summary').innerHTML='<b>'+ids.filter(h=>state.plan[h]).length+' personagens　 /　 '+Object.keys(need).length+' itens diferentes</b><span>'+ (total-left)+' de '+total+' peças disponíveis　<strong>'+(left?'Faltam '+left:total?'Plano completo':'Selecione um personagem')+'</strong></span><progress max="'+(total||1)+'" value="'+(total-left)+'"></progress>';
 el('status').textContent=msg;
 [...el('filters').children].forEach((b,i)=>b.className=i===mode?'on':'');
 let html='';
 for(let t of types){
 if(category&&category!==t)continue;
 let group=rows.filter(r=>r.type===t&&(mode===3||r.goal&&(mode===0||(mode===1?r.missing:!r.missing)))&&(r.name+' '+r.users).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>b.missing-a.missing);
 if(!group.length)continue;
 html+='<h2>'+slots[t]+'</h2><div class="grid">'+group.map(({k,name,goal,have,missing,users})=>'<article><img src="'+img(k)+'"><div><a target="_blank" rel="noopener" href="https://www.dragoncompanion.com/database/gear.html#gear-'+k+'">'+name+'</a><aside>'+users+'</aside><aside>Tenho '+have+' / Meta '+goal+'</aside><strong class="'+(missing?'':'ok')+'">'+(missing?(missing===1?'Falta 1':'Faltam '+missing):goal?'Completo':'Fora do plano')+'</strong></div><button data-k="'+k+'" data-d="-1" aria-label="Remover '+name+'">−</button><button data-k="'+k+'" data-d="1" aria-label="Adicionar '+name+'">+</button></article>').join('')+'</div>'
 }
 el('list').innerHTML=html||'<p>Nenhum item neste filtro.</p>'
}
function download(){
 const doc=document.documentElement.cloneNode(true);doc.querySelector('main').innerHTML='';
 const src=doc.querySelector('script');src.textContent=src.textContent.replace(/,seed=.*?,key='/,',seed='+JSON.stringify(state)+",key='").replace('portable=false','portable=true');
 let a=document.createElement('a');a.download='Drops-Shinobu.html';a.href=URL.createObjectURL(new Blob(['<!doctype html>'+doc.outerHTML],{type:'text/html'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
start();
function inventory(){
 const keys=Object.keys(data);
 const clean=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'');
 const options=Object.entries(slots).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
 root.innerHTML+=`<p>Equipamentos livres e equipados, com cópias SSR e UR somadas.</p>
 <nav><input id="findGear" type="search" aria-label="Pesquisar inventário" placeholder="Buscar item, conjunto ou bônus"><select id="gearSlot" aria-label="Categoria"><option value="">Todas as categorias</option>${options}</select><button id="clearGear">Limpar filtros</button><button class="on" id="addGear">+ Adicionar item</button></nav>
 <div id="counts" aria-live="polite"></div><div id="owned"></div>
 <dialog id="catalog"><nav><b>Adicionar item</b><button id="closeGear">Fechar</button></nav><input type="search" id="lookup" placeholder="Pesquisar no catálogo" aria-label="Pesquisar no catálogo"><div id="choices"></div></dialog>
 <footer><button id="download">Salvar cópia HTML</button> <span id="status"></span> Ícones e bônus do <a href="https://www.dragoncompanion.com/database/gear.html">Dragon Companion</a>.</footer>`;
 function matches(k,q){
 const [name,t,bonus,,set]=data[k];
 return clean([name,t,slots[t],bonus,set].join(' ')).includes(clean(q.trim()))
 }
 function item(k,add=false){
 const [name,t]=data[k],n=state.items[k]||0;
 return `<article><img src="${img(k)}" alt=""><div><a href="https://www.dragoncompanion.com/database/gear.html#gear-${k}" target="_blank" rel="noopener">${name}</a><aside>${slots[t]}</aside></div>${add?'':'<button data-change="-1" data-item="'+k+'" aria-label="Remover '+name+'">−</button>'}<strong>×${n}</strong><button data-change="1" data-item="${k}" aria-label="Adicionar ${name}">+</button></article>`
 }
 function refresh(){
 const owned=keys.filter(k=>state.items[k]>0),visible=owned.filter(k=>(!el('gearSlot').value||data[k][1]===el('gearSlot').value)&&matches(k,el('findGear').value));
 const sum=a=>a.reduce((n,k)=>n+state.items[k],0),groups=new Map();
 for(const k of visible){const set=data[k][4];if(!groups.has(set))groups.set(set,[]);groups.get(set).push(k)}
 el('counts').innerHTML=`<b>${sum(visible)} peças · ${visible.length} itens diferentes</b>　${visible.length===owned.length?'':'Estoque total de '+sum(owned)+' peças'}`;
 el('owned').innerHTML=[...groups].map(([name,a])=>{
 const [,,bonus,,,size]=data[a[0]];
 return `<section><h2>${name} <i>· ×${sum(a)}</i></h2><p>Bônus com ${size} ${size===1?'peça':'peças'} · ${bonus}</p><div class="grid">${a.map(k=>item(k)).join('')}</div></section>`
 }).join('')||'<p>'+(owned.length?'Nenhum item encontrado. Tente outro nome ou limpe os filtros.':'Inventário vazio. Use Adicionar item para registrar um drop.')+'</p>';
 el('status').textContent=msg;
 }
 function catalog(){el('choices').innerHTML=keys.filter(k=>matches(k,el('lookup').value)).map(k=>item(k,true)).join('')||'<p>Nenhum item encontrado.</p>'}
 function change(e){
 const {item:k,change:d}=e.target.dataset;if(!k)return;
 state.items[k]=Math.max(0,(state.items[k]||0)+Number(d));save();refresh();
 if(el('catalog').open){e.target.previousElementSibling.textContent='×'+state.items[k]}
 }
 el('owned').onclick=el('choices').onclick=change;
 el('findGear').oninput=el('gearSlot').onchange=refresh;
 el('clearGear').onclick=()=>{el('findGear').value=el('gearSlot').value='';refresh()};
 el('addGear').onclick=()=>{el('lookup').value='';catalog();el('catalog').showModal();el('lookup').focus()};
 el('closeGear').onclick=()=>el('catalog').close();
 el('lookup').oninput=catalog;el('download').onclick=download;refresh()
}
