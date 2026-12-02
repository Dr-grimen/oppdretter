(() => {
'use strict';
const $ = id => document.getElementById(id);
const D = JSON.parse($('d').textContent);
const locations = D.lokalitetar || [], events = D.hendingar || [];
let vessels = D.fartoy || [];
const byId = new Map(locations.map(l => [l.n,l]));
const colors = {over:'#c35d56',near:'#c59a45',ok:'#338e70',unknown:'#8d9fa2',other:'#a3b2b7'};
const names = {over:'Ved/over grensa',near:'Nær grensa',ok:'Under grensa',unknown:'Ingen rapport',other:'Ikkje laksefisk'};
const eventNames = {over_grensa:'Ved/over lusegrensa',luseauke:'Lusetal stig',behandling:'Behandling',behandlingsklynge:'Behandlingsklynge',sjukdom_paavist:'Sjukdom påvist',sjukdom_avslutta:'Sjukdom avslutta',ny_soknad:'Søknad',soknad_avgjort:'Søknad avgjort'};
const nav = [['kart','Kystoversikt','map'],['fjord','Min fjord','heart'],['anlegg','Anleggsregister','grid'],['fartoy','Fartøy','boat'],['hendingar','Hendingar','activity'],['bransje','Bransjen','news'],['kjelder','Datakjelder','source']];
const segments = {alle:'Alle hendingar',avlusing:'Avlusing og helse',bronnbat:'Brønnbåt',not:'Not og utstyr',fortoying:'Fortøying',for:'Fôr',service:'Service'};
const paths = {map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16M15 5v16"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',boat:'<path d="m3 13 9-3 9 3-3 5H6l-3-5ZM7 11V5h10v6M12 5V2M3 21c2 0 3-2 5-2s2 2 4 2 2-2 4-2 3 2 5 2"/>',activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',source:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',heart:'<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 3 11 8 15 5-4 13-10 8-15Z"/>',alert:'<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17v1"/>',temp:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 8v10"/>'};
paths.news='<path d="M4 5h11a1 1 0 0 1 1 1v12H5a1 1 0 0 1-1-1z"/><path d="M16 9h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3"/><path d="M7 8h5M7 11h5M7 14h3"/>';
function icon(k){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(paths[k]||paths.grid)+'</svg>';}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
/* «MØRE OG ROMSDAL» vart «Møre Og Romsdal», og «MOWI ASA» vart «Mowi Asa».
   Smaaord er sma inni eit namn men store forst, og selskapsformene er store. */
function title(s){return String(s||'').toLocaleLowerCase('nb-NO')
  .replace(/(^|[\s-])\p{L}/gu,c=>c.toLocaleUpperCase('nb-NO'))
  .replace(/(?!^)\b(Og|I|P\u00e5|For|Med|Til|Av|Ved|Mot)\b/g,m=>m.toLocaleLowerCase('nb-NO'))
  .replace(/\b(As|Asa|Ans|Da|Sa|Ba)\b/g,m=>m.toLocaleUpperCase('nb-NO'))
  /* 82 anlegg har romartal: «KJEHOLMEN II» vart «Kjeholmen Ii». Berre former
     som ikkje er norske ord star her — «Vi» og «Di» er haldne utanfor.
     V og X er alt store, og i dette registeret tyder V oftast Vest, ikkje 5. */
  .replace(/\b(Ii|Iii|Iv|Ix|Vii|Viii)\b/g,m=>m.toLocaleUpperCase('nb-NO'))
  /* Einsleg I er tvetydig: romartal sist i namnet («Sauaneset I», 24 stk),
     men preposisjon inni det («Badeparken i Drobak», 3 stk). Plasseringa
     skil dei. Eg gjorde alle sma i dag og laga «Sauaneset i». */
  .replace(/(\s)i$/,'$1I');}
const healthNames={PANKREASSYKDOM:'Pankreassjukdom (PD)','INFEKSIØS_LAKSEANEMI':'Infeksiøs lakseanemi (ILA)',BAKTERIELL_NYRESYKE:'Bakteriell nyresjuke',FRANCISELLOSE:'Francisellose',SYSTEMISK_INFEKSJON_MED_FLAVOBACTERIUM_PSYCHROPHILUM:'Infeksjon med Flavobacterium psychrophilum',MEKANISK_BEHANDLING:'Mekanisk behandling',TERMISK_BEHANDLING:'Termisk behandling',FERSKVANNSBEHANDLING:'Ferskvassbehandling',FORBEHANDLING:'Fôrbehandling',BADEBEHANDLING:'Badebehandling',ANNEN_BEHANDLING:'Anna behandling',PD_SAV2:'SAV2',PD_SAV3:'SAV3'};
function healthLabel(s){return healthNames[s]||title(String(s||'').replaceAll('_',' '));}
function hasPDorILA(s){return /^(PD|ILA|PANKREASSYKDOM|INFEKSIØS_LAKSEANEMI)/.test(s.type||'')||/^PD_/.test(s.subtype||'');}
function num(n,d=0){return typeof n==='number'&&Number.isFinite(n)?n.toLocaleString('nb-NO',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';}
function parseTime(t){if(typeof t==='number')return Number.isFinite(t)?t:NaN;if(!t)return NaN;return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/.test(t)?t:t+'Z');}
function date(t,clock=false){const d=new Date(parseTime(/^\d{4}-\d{2}-\d{2}$/.test(t)?t+'T12:00:00Z':t));return Number.isFinite(+d)?d.toLocaleString('nb-NO',{day:'2-digit',month:'short',...(clock?{hour:'2-digit',minute:'2-digit'}:{year:'numeric'}),timeZone:'Europe/Oslo'}):'Ukjent tidspunkt';}
function age(t){const mins=Math.max(0,(Date.now()-parseTime(t))/60000);return !Number.isFinite(mins)?'ukjend alder':mins<2?'under 2 min sidan':mins<60?Math.floor(mins)+' min sidan':mins<1440?Math.floor(mins/60)+' t sidan':Math.floor(mins/1440)+' døgn sidan';}
function load(key,def){try{return JSON.parse(localStorage.getItem(key))??def;}catch{return def;}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch{toast('Nettlesaren kan ikkje lagre favorittane. Dei verkar til du lukkar sida.');}}
const saved=load('oppdretter.mine',[]), savedRegion=load('oppdretter.po',null);
/* 80 hendingar er 20 000 px pa telefon, altsa 25 skjermar for ein nar
   «Vis fleire»-knappen. Pa smal skjerm viser vi faerre om gongen. */
function sidelengd(){return window.innerWidth<=720?20:80;}
const FYLKESORDEN=['AGDER','ROGALAND','VESTLAND','M\u00d8RE OG ROMSDAL','TR\u00d8NDELAG','NORDLAND','TROMS','FINNMARK'];
const S={bransje:'nytt',velkomstFylke:null,velkomstKommune:null,view:'fjord',fjordAnchor:load('oppdretter.fjord',null),fjordMap:false,fjordAll:false,fjordHealth:'all',supplierCategory:'all',region:Number.isInteger(savedRegion)&&D.po.some(p=>p.id===savedRegion)?savedRegion:null,q:'',filter:'all',favorite:Array.isArray(saved)?[...new Set(saved.filter(n=>Number.isInteger(n)))]:[],selected:null,boat:null,base:'kart',layers:{sites:true,boats:false,areas:false,pd:true,ila:true,pdarea:false,bwDisease:true,ila10km:false},radius:20,limit:sidelengd(),eventType:'all',segment:'alle',boatType:'approved',center:null};
let map=null,tile=null,siteLayer=null,boatLayer=null,areaLayer=null,zoneLayer=null,ringLayer=null,resize=null,timer=null,toastTimer=null;
let sourceWarning='',fetchingAIS=false,lastAISFetch=0,aisRefreshed=false;
function state(l){if(l.lf===false)return 'other';if(l.gr==null)return 'unknown';if(l.lus==null||!Number.isFinite(l.lus))return 'unknown';if(l.lus>=l.gr)return 'over';if(l.lus>=l.gr*.6)return 'near';return 'ok';}
function distance(a,b){const r=Math.PI/180,x=(b.la-a.la)*r,y=(b.lo-a.lo)*r,z=Math.sin(x/2)**2+Math.cos(a.la*r)*Math.cos(b.la*r)*Math.sin(y/2)**2;return 6371*2*Math.atan2(Math.sqrt(z),Math.sqrt(1-z));}
// Blåskjell, tare og torsk har ikkje lakselus. Blir dei talde som naboar,
// ser «11 av 41 naboar med tal» kunstig lågt ut og dei fyller lista øvst.
// Min fjord filtrerte alt på lf!==false; anleggspanelet gjorde det ikkje.
function neighbors(l){return locations.filter(x=>x.n!==l.n&&x.lf!==false).map(x=>({l:x,d:distance(l,x)})).filter(x=>x.d<=S.radius).sort((a,b)=>a.d-b.d);}
function basicMatch(l){return (!S.fjordMap||distance(fjordAnchor(),l)<=S.radius)&&(S.region===null||l.po===S.region)&&(!S.q||[l.nm,l.s,l.km,l.n].join(' ').toLowerCase().includes(S.q.toLowerCase()));}
function filteredSites(){return locations.filter(l=>basicMatch(l)&&(S.filter==='all'||S.filter==='favorites'&&S.favorite.includes(l.n)||S.filter==='redarea'&&D.po.some(p=>p.id===l.po&&p.st==='rød')||S.filter==='disease'&&(l.so?.length||l.bwSjukdom?.length||l.sjukdom?.some(hasPDorILA))||S.filter===state(l)));}
function filteredBoats(){return vessels.filter(f=>{
 if(S.boatType==='approved'&&f.g!=='godkjend')return false;if(S.boatType==='near'&&!f.ved)return false;
 if(S.q&&![f.nm,f.m,f.ks,f.de].join(' ').toLowerCase().includes(S.q.toLowerCase()))return false;
 if(S.region!==null){const local=locations.filter(l=>l.po===S.region);if(!local.some(l=>distance(l,f)<=30))return false;}
 return true;
}).sort((a,b)=>(b.g==='godkjend')-(a.g==='godkjend')||String(a.nm).localeCompare(String(b.nm),'nb'));}
function filteredEvents(){return events.filter(e=>{
 if(S.region!==null&&e.produksjonsomrade!==S.region)return false;
 if(S.eventType!=='all'&&!(S.eventType==='lus'?['over_grensa','luseauke']:S.eventType==='behandling'?['behandling','behandlingsklynge']:S.eventType==='sjukdom'?['sjukdom_paavist','sjukdom_avslutta']:['ny_soknad','soknad_avgjort']).includes(e.type))return false;
 if(S.segment!=='alle'&&!e.rel?.[S.segment])return false;
 if(S.filter==='favorites'&&!S.favorite.includes(e.lokalitetsnr))return false;
 if(S.filter==='over'&&e.type!=='over_grensa')return false;
 if(S.filter==='unknown'&&(!byId.has(e.lokalitetsnr)||state(byId.get(e.lokalitetsnr))!=='unknown'))return false;
 return !S.q||[e.tittel,e.detalj,e.selskap,e.lokalitetsnr].join(' ').toLowerCase().includes(S.q.toLowerCase());
 }).sort((a,b)=>S.segment!=='alle'?(b.rel[S.segment][0]*(b.fersk??1)-a.rel[S.segment][0]*(a.fersk??1)):(b.alvor-a.alvor)||String(b.dato).localeCompare(a.dato));}
function toast(t,knapp){const e=$('toast');e.innerHTML=esc(t)+(knapp?' <button class="toast-action">'+esc(knapp.tekst)+'</button>':'');e.hidden=false;clearTimeout(toastTimer);const kb=e.querySelector('.toast-action');if(kb)kb.onclick=knapp.handling;/* Ei melding med knapp skal sta til brukaren svarar. */if(!knapp)toastTimer=setTimeout(()=>e.hidden=true,4200);}
function row(k,v){return '<div class="data-row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';}
function link(url,label){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';}
function empty(t,p){return '<div class="empty">'+icon('map')+'<b>'+esc(t)+'</b><p>'+esc(p)+'</p><button class="button" data-action="reset">Nullstill filter</button></div>';}
function siteRow(l,extra){return '<button class="site-row" data-site="'+l.n+'"><span class="dot '+state(l)+'"></span><span class="site-info"><b>'+esc(title(l.nm))+'</b><small>'+esc(extra||title(l.km)+' · '+title(l.s))+'</small></span><span class="site-value '+state(l)+'">'+num(l.lus,2)+'</span><span class="arrow">›</span></button>';}
function drawNav(){const buttons=nav.map(([v,n,i])=>'<button data-view="'+v+'" class="nav-item '+(S.view===v?'active':'')+'" '+(S.view===v?'aria-current="page"':'')+'>'+icon(i)+'<span>'+n+'</span></button>').join('');$('navigation').innerHTML=buttons;$('mobile-nav').innerHTML=nav.map(([v,n,i])=>'<button data-view="'+v+'" class="'+(S.view===v?'active':'')+'" '+(S.view===v?'aria-current="page"':'')+'>'+icon(i)+'<span>'+({kart:'Kart',fjord:'Min fjord',anlegg:'Anlegg',fartoy:'Fartøy',hendingar:'Hendingar',bransje:'Bransjen',kjelder:'Kjelder'}[v])+'</span></button>').join('');$('fav-count').textContent=S.favorite.length;$('favorites').innerHTML=S.favorite.length?S.favorite.map(n=>'<button class="favorite-link" data-site="'+n+'"><span>'+esc(title(byId.get(n)?.nm)||'Anlegg '+n+' (ikkje i registeret)')+'</span></button>').join(''):'<p class="fav-empty">Trykk på stjerna ved eit anlegg for å samle favorittane dine her.</p>';}
function drawMetrics(){const ls=(S.view==='kart'||S.view==='anlegg')?filteredSites():locations.filter(l=>S.region===null||l.po===S.region),reported=ls.filter(l=>l.lus!=null),over=reported.filter(l=>state(l)==='over'),missing=ls.filter(l=>state(l)==='unknown');
 const bs=vessels.filter(f=>f.g==='godkjend'&&(S.region===null||ls.some(l=>distance(l,f)<30)));
 const metrics=[['Anlegg i utvalet',num(ls.length),'Registrerte lokalitetar','grid',''],['Luserapportar',num(reported.length),`Veke ${D.veke.uke} · ${num(missing.length)} laksefiskanlegg utan tal`,'activity',''],['Ved/over lusegrensa',num(over.length),`av ${num(reported.length)} med lusetal`,'alert','red'],['Godkjende brønnbåtar',D.aisFeila?'—':num(bs.length),D.aisFeila?'AIS-kjelda svara ikkje':'Posisjonar: '+age(D.aisTid),'boat','']];
 $('metrics').innerHTML=metrics.map(([label,value,bottom,i,c])=>'<div class="metric '+c+'"><div class="metric-label">'+label+icon(i)+'</div><div class="metric-value">'+value+(label==='Ved/over lusegrensa'?' <small>anlegg</small>':'')+'</div><div class="metric-bottom">'+(c?'<span class="dot over"></span>':'')+esc(bottom)+'</div></div>').join('');}
function drawNotice(){const stale=Date.now()-parseTime(D.bygd)>36*3600000;const missing=S.favorite.filter(n=>!byId.has(n));let messages=[];if(!navigator.onLine)messages.push('Du er utan nett. Viser sist lagra data frå '+date(D.bygd,true)+'. Kartfliser kan mangle.');else if(stale)messages.push('Dataa er gamle: siste publisering var '+date(D.bygd,true)+'. Oppdatering er forseinka.');if(sourceWarning)messages.push(sourceWarning);if(missing.length)messages.push(missing.length+' favorittanlegg er ikkje i det siste registeret. Det betyr ikkje at dei har null hendingar.');/* Ei delvis kjelde kan brukaren ikkje gjere noko med, og eit gult felt overst
   kvar dag laerer han berre a oversja gule felt. Berre heilt feila kjelder
   er verdt eit varsel; resten star pa Datakjelder. */
const failed=Object.entries(D.kjelder||{}).filter(([,s])=>s.status==='feila');if(failed.length)messages.push(failed.length===1?'Éi datakjelde kunne ikkje hentast. Sjå datastatus.':failed.length+' datakjelder kunne ikkje hentast. Sjå datastatus.');$('notice').innerHTML=messages.map(t=>'<div class="banner">'+esc(t)+'<button data-view="kjelder">Datastatus ↗</button></div>').join('');$('update-badge').textContent=(stale?'Sist henta ':'Oppdatert ')+age(D.bygd);$('update-badge').classList.toggle('stale',stale);}
function drawHeader(){drawNav();drawMetrics();drawNotice();const item=nav.find(n=>n[0]===S.view);
 /* Fore du har valt anlegg gir «Min fjord \u2014 leverandorar for omradet ditt»
    inga meining. Da er dette ein velkomst, ikkje ei side om fjorden din. */
 const nyBrukar=S.view==='fjord'&&!harValtAnlegg()&&!S.favorite.some(n=>byId.has(n));
 $('page-title').textContent=nyBrukar?'Velkomen':item[1];
 $('breadcrumb').textContent=nyBrukar?'Kom i gang':item[1];
 if(nyBrukar){$('eyebrow').textContent='OPPDRETTER \u00b7 OPNE DATA OM NORSK HAVBRUK';}
$('page-description').textContent=nyBrukar?'Lusetal, sjukdom og b\u00e5ttrafikk for anlegget ditt og naboane.':{kart:'Anlegga, fiskehelsa og trafikken. På same kart.',anlegg:'Alle lokalitetane. Tala som betyr noko.',fartoy:'Brønnbåtar og fartøy rundt anlegga.',hendingar:'Endringar i fiskehelse, behandlingar og søknader.',fjord:'Lusetal hos naboane. Leverandørar for området ditt.',kjelder:'Kvar tala kjem frå. Og kva dei kan fortelje.'}[S.view];
 $('region').innerHTML='<option value="">Heile Noreg</option>'+[...D.po].sort((a,b)=>a.id-b.id).map(p=>'<option value="'+p.id+'" '+(S.region===p.id?'selected':'')+'>PO '+p.id+' · '+esc(p.nm)+'</option>').join('');
 const chips=S.view==='fartoy'?[['all','Alle fartøy'],['approved','Godkjende brønnbåtar'],['near','Nær anlegg']]:S.view==='hendingar'?[['all','Alle'],['lus','Lakselus'],['behandling','Behandling'],['sjukdom','Sjukdom'],['soknad','Søknader']]:[['all','Alle anlegg'],['over','Ved/over grensa'],['disease','PD / ILA'],['redarea','Raude område'],['favorites','★ Mine anlegg'],['unknown','Utan lusetal']];
 $('quick-filters').innerHTML=['kjelder','bransje'].includes(S.view)?'':chips.map(([k,n])=>'<button class="chip '+((S.view==='fartoy'?S.boatType:S.view==='hendingar'?S.eventType:S.filter)===k?'active':'')+'" data-filter="'+k+'" aria-pressed="'+((S.view==='fartoy'?S.boatType:S.view==='hendingar'?S.eventType:S.filter)===k)+'">'+n+'</button>').join('');
 $('active-search').hidden=!S.q;$('active-search').innerHTML='Søkefilter: <b>'+esc(S.q)+'</b><button data-action="clear-search">Fjern ×</button>';
 $('result-count').textContent=['kjelder','bransje'].includes(S.view)?'':(S.view==='fartoy'?filteredBoats().length:S.view==='hendingar'?filteredEvents().length:filteredSites().length)+' treff';
 document.querySelector('.filterbar').hidden=['kjelder','fjord','bransje'].includes(S.view);$('metrics').hidden=['fjord','bransje'].includes(S.view);if(S.view==='fjord')$('active-search').hidden=true;if(S.fjordMap){$('active-search').hidden=false;$('active-search').innerHTML='Nærområde: <b>'+esc(title(fjordAnchor().nm))+' · '+S.radius+' km</b><button data-view="fjord">Til Min fjord →</button>';}
}
/* «Cannot read properties of undefined (reading 'clearRect')» i Leaflet _redraw:
   canvas-renderaren hadde ei teikning i ko som kom etter map.remove(). Tom
   laga og slepp referansane FOR kartet blir fjerna. */
function rememberMap(){if(map){S.center={lat:map.getCenter().lat,lng:map.getCenter().lng,zoom:map.getZoom()};if(resize){resize.disconnect();resize=null;}for(const lag of [siteLayer,boatLayer,areaLayer,zoneLayer,ringLayer]){try{lag&&lag.clearLayers();}catch{}}siteLayer=boatLayer=areaLayer=zoneLayer=ringLayer=null;/* Canvas-renderaren i Leaflet har ei teikning i ko via requestAnimationFrame.
   map.remove() stoppar ikkje den koen, sa ho kjem etter at lerretet er borte
   og feilar pa ctx.save(). Vi avlyser henne sjolve for vi fjernar kartet. */
try{
 const renderarar=new Set();
 if(map._renderer)renderarar.add(map._renderer);
 map.eachLayer(l=>{if(l._renderer)renderarar.add(l._renderer);});
 for(const r of renderarar){
  if(r._redrawRequest)L.Util.cancelAnimFrame(r._redrawRequest);
  r._redrawRequest=null;
  r._redrawBounds=null;
 }
}catch{}
map.stop();map.remove();map=null;tile=null;}}
function draw(){rememberMap();drawHeader();if(S.view==='kart'||S.view==='fartoy')drawMap();else if(S.view==='fjord')drawFjord();else if(S.view==='anlegg')drawTable();else if(S.view==='hendingar')drawEvents();else if(S.view==='bransje')drawBransje();else drawSources();}
function go(view){clearTimeout(timer);if(!nav.some(n=>n[0]===view))return;S.view=view;S.fjordMap=false;S.limit=sidelengd();S.bransje=S.bransje||'nytt';S.q='';$('search').value='';S.filter='all';S.selected=null;S.boat=null;/* pushState, ikkje replaceState: utan ei ny oppforing hadde tilbake-   knappen ingen stad a ga, og kasta brukaren ut av appen. */if(location.hash!=='#'+view)history.pushState(null,'','#'+view);draw();window.scrollTo({top:0,behavior:'instant'});}
// Overskrifta sa «NORSKEKYSTEN» sjølv når kartet var zooma inn på éin fjord.
function mapCaption(){
  if(S.region!==null) return 'PRODUKSJONSOMRÅDE '+S.region;
  const z=map?map.getZoom():5;
  if(z>=11) return 'NÆROMRÅDE';
  if(z>=8) return 'DEL AV KYSTEN';
  return 'HEILE KYSTEN';
}
function mapHtml(){return '<div class="map-card"><div class="map-toolbar"><h2>'+icon('map')+' Anlegg og fartøy</h2><span class="caption">'+(mapCaption())+'</span></div><div class="map-stage"><div id="map" aria-label="Kart over oppdrettsanlegg og fartøy"></div><div class="map-floating">'+[['kart','Kart'],['sjokart','Sjøkart'],['enkelt','Område']].map(([k,n])=>'<button data-base="'+k+'" class="'+(S.base===k?'active':'')+'" aria-pressed="'+(S.base===k)+'">'+n+'</button>').join('')+'</div><div class="map-controls"><button data-zoom="in" aria-label="Zoom inn">+</button><button data-zoom="out" aria-label="Zoom ut">−</button><button data-zoom="fit" aria-label="Vis alle treff" title="Vis alle treff">⌖</button></div><div class="map-layers"><h3>KARTLAG</h3>'+[['sites','Anlegg og lusetal'],['boats','Fartøysposisjonar'],['areas','Trafikklysområde'],['pd','PD-kontrollsoner'],['ila','ILA-kontrollsoner'],['pdarea','Nasjonale PD-område'],['bwDisease','PD / ILA på anlegg'],['ila10km','ILA 10 km-ringar']].map(([k,n])=>'<label><input type="checkbox" data-layer="'+k+'" '+(S.layers[k]?'checked':'')+'>'+n+'</label>').join('')+'<small>AIS: '+esc(age(D.aisTid))+'<br>'+(aisRefreshed?'Oppdatert i denne økta':'Dagleg stillbilete')+'</small></div></div><div class="map-legend">'+[['over','Ved/over grensa'],['near','Nær grensa'],['ok','Under grensa'],['unknown','Utan tal'],['boat','Fartøy'],['pd','PD-sone'],['ila','ILA-sone'],['bw','PD/ILA-registrering']].map(([k,n])=>'<span><i class="dot '+k+'"></i>'+n+'</span>').join('')+'</div><p class="map-footnote">Lusetal: veke '+D.veke.uke+', '+D.veke.aar+'. Fartøy kan ha flytta seg. Kartet er ikkje eit navigasjonsverktøy.</p>'+'<p id="ila-ring-note" class="map-footnote" '+(S.layers.ila10km?'':'hidden')+'>ILA 10 km-ringar: '+esc((D.ila10kmGeo||[]).length?[...new Set(D.ila10kmGeo.map(z=>'veke '+z.uke+'/'+z.aar))].join(', '):'ikkje tilgjengelege')+'. BarentsWatch sitt eige ringlag, skilt frå formelle kontrollsoner.</p>'+'<p id="traffic-light-note" class="map-footnote" '+(S.layers.areas||S.base==='enkelt'?'':'hidden')+'>Trafikklys 2026–27: raudt = nedjustering, gult = uendra, grønt = mogleg vekst. Fargane gjeld områda, ikkje diagnosen på kvart anlegg.</p>'+'</div>';}
// På heile kysten druknar 910 blå fartøysprikkar helsa til 1 383 anlegg,
// og fiskehelsa er heile poenget med Kystoversikt. Fartøy har si eiga fane,
// og laget kan slåast på manuelt i Kartlag.
function drawMap(){if(S.view==='fartoy'){S.layers.boats=true;}else if(!S.boatsValt){S.layers.boats=false;}$('content').innerHTML='<div class="map-layout">'+mapHtml()+'<aside class="inspector" id="inspector" aria-label="Detaljar"></aside></div>';drawInspector();if(!window.L){$('map').innerHTML='<div class="map-error"><h3>Kartet kunne ikkje lastast</h3><p>Anleggsregisteret og hendingane er framleis tilgjengelege.</p><button class="button" data-view="anlegg">Opne anleggsregisteret</button></div>';return;}
 // Følgjer du eit anlegg, opnar kartet der. Gjer du ikkje det, opnar det på
// HEILE kysten — før opna det på Bergensområdet utan å seie kvifor, og ein
// ny brukar hadde ingen måte å vite at det fanst anlegg nord for Stadt.
 const start=S.center||(S.favorite.some(n=>byId.has(n))?{lat:byId.get(S.favorite.find(n=>byId.has(n))).la,lng:byId.get(S.favorite.find(n=>byId.has(n))).lo,zoom:10}:{lat:65.2,lng:13.0,zoom:5});
 map=L.map('map',{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,zoomControl:false,minZoom:4,maxZoom:18,preferCanvas:true,center:[start.lat,start.lng],zoom:start.zoom,maxBounds:[[53,-12],[82,42]],maxBoundsViscosity:.5});
 siteLayer=L.layerGroup().addTo(map);boatLayer=L.layerGroup().addTo(map);areaLayer=L.layerGroup().addTo(map);zoneLayer=L.layerGroup().addTo(map);ringLayer=L.layerGroup().addTo(map);setBase();drawMapLayers();map.on('zoomend',()=>{drawMapLayers();const c=document.querySelector('.map-toolbar .caption');if(c)c.textContent=mapCaption();});map.on('moveend',()=>{const c=document.querySelector('.map-toolbar .caption');if(c)c.textContent=mapCaption();});if(S.region!==null&&!S.center)fitMap();resize=new ResizeObserver(()=>map?.invalidateSize());resize.observe($('map'));requestAnimationFrame(()=>map?.invalidateSize());}
function setBase(){if(!map)return;if(tile){map.removeLayer(tile);tile=null;}if(S.base==='enkelt'){drawMapLayers();return;}let errors=0;const base=S.base==='sjokart'?'sjokartraster':'topograatone';tile=L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/'+base+'/default/webmercator/{z}/{y}/{x}.png',{maxZoom:18,attribution:'Kartverket · NLOD 2.0'}).addTo(map);tile.on('tileerror',()=>{if(++errors===8){toast('Kartbakgrunnen svarar ikkje. Punkta og detaljane verkar framleis. Vel «Område» ved behov.');}});tile.bringToBack();}
function drawMapLayers(){if(!map)return;if($('ila-ring-note'))$('ila-ring-note').hidden=!S.layers.ila10km;if($('traffic-light-note'))$('traffic-light-note').hidden=!(S.layers.areas||S.base==='enkelt');siteLayer.clearLayers();boatLayer.clearLayers();areaLayer.clearLayers();zoneLayer.clearLayers();ringLayer.clearLayers();if(S.layers.areas||S.base==='enkelt')D.po.forEach(p=>L.polygon(p.p.map(poly=>poly.map(r=>r.map(c=>[c[1],c[0]]))),{color:p.st==='rød'?'#c45a55':p.st==='gul'?'#bd953c':'#419379',weight:1.2,fillColor:p.st==='rød'?'#da8374':p.st==='gul'?'#e0c674':'#9bc9b4',fillOpacity:S.base==='enkelt'?.28:.1,interactive:true}).addTo(areaLayer).bindTooltip('PO '+p.id+' · '+esc(p.nm)+' · '+esc(p.st),{sticky:true}));
 (D.sonerGeo||[]).forEach(z=>{const pd=z.type.startsWith('PD');if(!(pd?S.layers.pd:S.layers.ila))return;L.geoJSON(z.geometry,{style:{color:pd?'#4189bc':'#9b69a5',fillColor:pd?'#599ed0':'#a57db0',weight:1.4,fillOpacity:.1,dashArray:z.type.includes('overvaking')?'5 5':null}}).addTo(zoneLayer).bindTooltip(esc(z.type)+(z.forskrift?' · '+esc(z.forskrift):''),{sticky:true});});
 (D.pdSonerGeo||[]).forEach(z=>{if(!S.layers.pdarea)return;const surveillance=z.id==='surveillance';L.geoJSON(z.geometry,{style:{color:surveillance?'#577cad':'#287fa5',weight:1.5,fillColor:surveillance?'#9bb5d6':'#6fafd0',fillOpacity:.08,dashArray:'7 6'}}).addTo(zoneLayer).bindTooltip(surveillance?'Nasjonalt PD-overvakingsområde':'Nasjonal PD-sone',{sticky:true});});
 (D.ila10kmGeo||[]).forEach(z=>{if(!S.layers.ila10km)return;L.geoJSON(z.geometry,{style:{color:'#ac7f36',weight:1.5,dashArray:'3 5',fillOpacity:.04}}).addTo(zoneLayer).bindTooltip('ILA 10 km-ring · '+esc(z.namn||'Anlegg '+z.nr)+' · veke '+z.uke+'/'+z.aar+' · BarentsWatch, ikkje ei formell vernesone',{sticky:true});});
 const visible=filteredSites();if(S.layers.bwDisease)visible.filter(l=>l.bwSjukdom?.length).forEach(l=>{const untomt=l.bwSjukdom.some(s=>s.status!=='tomt'),ila=l.bwSjukdom.some(s=>s.type==='ILA');L.circleMarker([l.la,l.lo],{radius:map.getZoom()<7?8:map.getZoom()<10?11:14,color:untomt?(ila?'#9565a3':'#387fa9'):'#929a94',weight:2,fill:false,dashArray:untomt?null:'3 3'}).addTo(zoneLayer).bindTooltip(esc(title(l.nm))+' · '+l.bwSjukdom.map(s=>esc(s.type+' '+bwStatus(s))).join(' · ')+' · BarentsWatch',{direction:'top'}).on('click',()=>selectSite(l.n,false));});if(S.layers.sites)visible.slice().sort((a,b)=>(state(a)==='over')-(state(b)==='over')).forEach(l=>{const st=state(l),selected=S.selected===l.n;const radius=map.getZoom()<7?4:map.getZoom()<10?6:8;L.circleMarker([l.la,l.lo],{radius:selected?radius+3:radius,fillColor:colors[st],fillOpacity:st==='unknown'||st==='other'?.7:.95,color:selected?'#183d32':'#fff',weight:selected?2.5:1.7}).addTo(siteLayer).bindTooltip(esc(title(l.nm))+' · '+(l.lus==null?esc(names[st]):num(l.lus,2)+' holus/fisk'),{direction:'top'}).on('click',()=>selectSite(l.n,false));});
 if(S.layers.boats)filteredBoats().forEach(f=>{if(!Number.isFinite(f.la)||!Number.isFinite(f.lo))return;const heading=Number.isFinite(f.ku)?f.ku:0;const marker=L.marker([f.la,f.lo],{icon:L.divIcon({className:'vessel-marker',html:'<div class="vessel-shape '+(f.g==='godkjend'?'':'unverified')+' '+(S.boat===f.m?'selected':'')+'" style="transform:rotate('+heading+'deg)"></div>',iconSize:[18,22],iconAnchor:[9,11]}),keyboard:true,title:f.nm||'Fartøy '+f.m});marker.addTo(boatLayer).bindTooltip(esc(title(f.nm)||'MMSI '+f.m)+' · '+esc(age(f.t)),{direction:'top'}).on('click',()=>selectBoat(f.m,false));});
 const l=S.fjordMap?fjordAnchor():byId.get(S.selected);if(l)L.circle([l.la,l.lo],{radius:S.radius*1000,color:'#559984',fillOpacity:.025,weight:1,dashArray:'5 7',interactive:false}).addTo(ringLayer);
}
function fitMap(){if(!map)return;const points=S.view==='fartoy'?filteredBoats():filteredSites();if(points.length)map.fitBounds(points.map(l=>[l.la,l.lo]),{padding:[35,40],maxZoom:11});else map.setView([64,12],5);}
function selectSite(n,pan=true){clearTimeout(timer);const l=byId.get(n);if(!l){toast('Dette anlegget er ikkje i det siste registeret.');return;}S.q='';$('search').value='';S.filter='all';if(S.region!==null&&l.po!==S.region){S.region=null;save('oppdretter.po',null);}S.selected=n;S.boat=null;history.replaceState(null,'','#anlegg/'+n);if(S.view!=='kart'&&S.view!=='fartoy'){S.view='kart';S.center={lat:l.la,lng:l.lo,zoom:11};draw();}else{drawHeader();drawInspector();drawMapLayers();if(pan)map?.setView([l.la,l.lo],11);}
 if(window.innerWidth<=720)$('inspector')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function selectBoat(m,pan=true){clearTimeout(timer);const f=vessels.find(x=>x.m===m);if(!f)return;S.boat=m;S.selected=null;history.replaceState(null,'','#fartoy/'+m);if(S.view!=='kart'&&S.view!=='fartoy'){S.view='fartoy';S.center={lat:f.la,lng:f.lo,zoom:11};draw();}else{drawInspector();drawMapLayers();if(pan)map?.setView([f.la,f.lo],11);}if(innerWidth<=720)$('inspector')?.scrollIntoView({behavior:'smooth',block:'start'});}
function drawInspector(){if(!$('inspector'))return;const l=byId.get(S.selected),f=vessels.find(x=>x.m===S.boat);$('inspector').innerHTML=l?siteDetail(l):f?boatDetail(f):S.view==='fartoy'?boatOverview():overview();}
function overview(){const list=filteredSites(),reports=list.filter(l=>l.lus!=null),over=reports.filter(l=>state(l)==='over').sort((a,b)=>b.lus/b.gr-a.lus/a.gr),mine=list.filter(l=>S.favorite.includes(l.n));return '<div class="inspector-top"><div class="section-label">HELSE I FJORDEN</div><h2>Nærmare anlegga.</h2><p class="sub">Vel ein prikk i kartet for å sjå heile biletet.</p><div class="intro-tip">Lusetal hos naboane, behandlingar og båttrafikk — samla rundt kvart anlegg.</div></div><div class="inspector-section"><div class="section-heading"><h3>Ved/over lusegrensa</h3><span class="count-badge">'+over.length+'</span></div><p class="small-copy">Veke '+D.veke.uke+' · '+reports.length+' rapporterte anlegg i utvalet.</p>'+over.slice(0,5).map(l=>siteRow(l)).join('')+(over.length?'':'<p class="small-copy">Ingen registrerte treff. Manglande rapportar er ikkje med i vurderinga.</p>')+'</div><div class="inspector-section"><div class="section-heading"><h3>'+(mine.length?'Dine anlegg':'Utforsk nærområdet')+'</h3><span>20 km radius</span></div>'+(mine.length?mine.slice(0,4):list.filter(l=>[11492,13008].includes(l.n)).slice(0,2)).map(l=>siteRow(l)).join('')+'<button class="button full" data-view="anlegg">Sjå alle anlegga →</button></div><div class="inspector-section"><p class="small-copy">Tala er rapporterte av oppdrettarane. Manglande rapport tyder ukjent. Generelle grenser kan ha lokale unntak.</p></div>';}
function chart(l){const hist=l.hist||[],vals=hist.filter(x=>typeof x==='number'&&Number.isFinite(x));if(!vals.length)return '<p class="small-copy">Ingen lusehistorikk i denne perioden.</p>';const W=260,H=76,max=Math.max(.1,...vals,...(l.grh||[l.gr]).filter(x=>Number.isFinite(x)))*1.25,step=W/Math.max(1,hist.length-1);let d='',open=false;hist.forEach((v,i)=>{if(v==null){open=false;return;}d+=(open?'L':'M')+(i*step).toFixed(1)+','+(H-v/max*H).toFixed(1);open=true;});let gr='';(l.grh||hist.map(()=>l.gr)).forEach((v,i)=>{if(!Number.isFinite(v))return;const y=(H-v/max*H).toFixed(1);gr+=(i?'L':'M')+Math.max(0,(i-.5)*step).toFixed(1)+','+y+'L'+Math.min(W,(i+.5)*step).toFixed(1)+','+y;});return '<svg class="chart" viewBox="-4 -4 268 88" role="img" aria-label="Lusetal dei siste '+hist.length+' vekene. Brot i linja betyr manglande rapport."><path d="M0 20H260M0 45H260M0 75H260" stroke="#edf2ed" fill="none"/><path d="'+gr+'" stroke="#c17c70" stroke-dasharray="4 4" fill="none"/><path d="'+d+'" stroke="#348770" stroke-width="2.5" fill="none"/>'+hist.map((v,i)=>v==null?'':'<circle cx="'+(i*step).toFixed(1)+'" cy="'+(H-v/max*H).toFixed(1)+'" r="3" fill="#348770"><title>Veke '+D.veker[i]?.uke+': '+num(v,2)+'</title></circle>').join('')+'</svg><div class="chart-labels"><span>Veke '+D.veker[0]?.uke+'</span><span>Veke '+D.veke.uke+'</span></div><div class="chart-caption"><span><i></i>Holus per fisk</span><span><i class="limit"></i>Generell grense</span></div>';}
/* Nabolista viste anlegg utan tal forst, sa det forste ein sag var strekar.
   No: dei med tal forst og hogaste lusetal overst, resten bak ein knapp. */
function naboListe(ns){
 const medTal=ns.filter(x=>x.l.lus!=null).sort((a,b)=>b.l.lus-a.l.lus);
 const utanTal=ns.filter(x=>x.l.lus==null);
 const rad=x=>siteRow(x.l,num(x.d,1)+' km \u00b7 '+title(x.l.s));
 const synleg=medTal.slice(0,6).map(rad).join('');
 const resten=medTal.slice(6).concat(utanTal);
 if(!resten.length) return synleg;
 return synleg+'<div id="naboMeir" hidden>'+resten.map(rad).join('')+'</div>'+'<button class="button soft full" data-action="nabo-meir">Vis '+resten.length+' til, '+utanTal.length+' utan tal</button>';
}
function siteDetail(l){const area=D.po.find(p=>p.id===l.po);const st=state(l),r=l.rapport,ns=neighbors(l),reports=ns.filter(x=>x.l.lus!=null),mean=reports.length?reports.reduce((s,x)=>s+x.l.lus,0)/reports.length:null,boats=vessels.filter(f=>f.ved?.n===l.n);const treatments=r?.behandlingar||[];return '<div class="inspector-top"><button class="close-detail" data-action="close-detail"><span>← Til oversikta</span><span>×</span></button><div class="section-label">LOKALITET '+l.n+' · PO '+(l.po??'—')+'</div><h2>'+esc(title(l.nm))+'</h2><p class="sub">'+esc(title(l.s))+' · '+esc(title(l.km))+'</p><div class="detail-actions"><button class="button soft full" data-favorite="'+l.n+'">'+(S.favorite.includes(l.n)?'★ Følgjer anlegget':'☆ Følg anlegget')+'</button><button class="button" data-action="share" title="Kopier lenke til dette anlegget" aria-label="Kopier lenke til dette anlegget">↗</button></div></div><div class="inspector-section"><div class="section-heading"><h3>Lakselus</h3><span class="status-pill '+st+'">'+names[st]+'</span></div><div class="detail-number '+st+'">'+num(l.lus,2)+' <small>vaksne holus / fisk</small></div><div class="report-caption">Veke '+D.veke.uke+', '+D.veke.aar+' · generell grense '+num(l.gr,2)+'</div><div class="detail-grid"><div class="detail-cell"><span>Sjøtemperatur</span><b>'+num(r?.temperatur,1)+(r?.temperatur!=null?' °C':'')+'</b></div><div class="detail-cell"><span>Fisk registrert</span><b>'+(l.fisk===true?'Ja':l.fisk===false?'Nei':'Ukjent')+'</b></div><div class="detail-cell"><span>Bevegelege lus / fisk</span><b>'+num(r?.bevegelege,2)+'</b></div><div class="detail-cell"><span>Fastsitjande / fisk</span><b>'+num(r?.fastsitjande,2)+'</b></div></div>'+(l.fiskTid?'<p class="small-copy" style="margin-top:10px">Fiskestatus rapportert '+date(l.fiskTid)+'.</p>':'')+(r?'<p class="small-copy" style="margin-top:10px">Rapportert '+date(r.t,true)+'.</p>':'<p class="small-copy" style="margin-top:10px">Ingen detaljrapport for denne veka.</p>')+'</div><div class="inspector-section"><div class="section-heading"><h3>Utvikling over tid</h3><span>'+D.veker.length+' veker</span></div>'+chart(l)+'</div><div class="inspector-section"><div class="section-heading"><h3>I sjøen rundt deg</h3><div class="radius-buttons">'+[10,20,30,50].map(k=>'<button data-radius="'+k+'" class="'+(S.radius===k?'active':'')+'">'+k+' km</button>').join('')+'</div></div><div class="neighbor-summary"><b>'+num(mean,2)+'</b> holus/fisk i snitt · '+reports.length+' av '+ns.length+' laksefiskanlegg i nærleiken har tal. '+reports.filter(x=>state(x.l)==='over').length+' ved/over si grense.</div>'+naboListe(ns)+'<p class="small-copy">Luftlinjeavstand. Snittet er uvekta og er ikkje ei utrekning av smittepress.</p></div><div class="inspector-section"><div class="section-heading"><h3>Behandlingar</h3><span>Veke '+D.veke.uke+'</span></div>'+(treatments.length?treatments.map(t=>'<p class="small-copy">'+esc(healthLabel(t.metode||t.type))+(t.merder?' · '+esc(t.merder)+' merder':'')+'</p>').join(''):'<p class="small-copy">'+(r?'Ingen behandling registrert i denne rapporten.':'Ukjent — inga rapportering denne veka.')+'</p>')+(r?.resistensmistankar?row('Registrerte resistensmistankar',r.resistensmistankar):'')+'</div>'+cleanerDetail(l)+diseaseDetail(l)+bwDiseaseDetail(l)+'<div class="inspector-section"><div class="section-heading"><h3>Sjukdomssoner</h3></div>'+(l.so?.length?l.so.map(z=>'<div class="status-pill over">'+esc(z.t)+'</div><p class="small-copy">'+esc(z.f||'')+'</p>').join(''):'<p class="small-copy">'+(D.kjelder?.soner?.status==='feila'?'Sonedata er ikkje tilgjengelege.':'Ingen sonetreff i det innlesne kartgrunnlaget. Dette er ikkje ei friskmelding.')+'</p>')+'</div><div class="inspector-section"><div class="section-heading"><h3>Fartøy nær anlegget</h3><span>AIS-stillbilete</span></div>'+(boats.length?boats.map(f=>'<button class="site-row" data-boat="'+f.m+'"><span class="dot boat"></span><span class="site-info"><b>'+esc(title(f.nm))+'</b><small>'+f.ved.d+' m · '+esc(age(f.t))+'</small></span><span>›</span></button>').join(''):'<p class="small-copy">Ingen registrerte treff i stillbiletet. Små båtar kan mangle AIS.</p>')+'<p class="small-copy">Nærleik åleine stadfestar ikkje besøk eller aktivitet ved anlegget.</p></div><div class="inspector-section"><h3>Om lokaliteten</h3>'+row('Nasjonalt PD-område',l.pdOmrade==='pd'?'PD-sone':l.pdOmrade==='surveillance'?'Overvakingsområde':D.kjelder?.pdsoner?.status==='feila'?'Ukjent':'Ingen treff')+row('Trafikklys i PO '+(l.po??'—'),area?.st?({rød:'Raudt',gul:'Gult','grønn':'Grønt'}[area.st]||area.st):'Ukjent')+row('Løyvehavar',title(l.s))+row('Kommune',title(l.km))+row('Fylke',title(l.f))+row('Tillaten biomasse',l.k!=null?num(l.k)+' tonn':'Ukjent')+row('Artar',(l.ar||[]).join(', '))+row('Posisjon',num(l.la,4)+'° N, '+num(l.lo,4)+'° E')+'<p class="small-copy">Nasjonale PD-område er ikkje stadfesting på sjukdom ved anlegget. Trafikklysfargen gjeld påverknaden frå lakselus på vill laksefisk i produksjonsområdet. Han er ikkje PD-/ILA-status. Tillaten biomasse er ei kapasitetsgrense, ikkje mengda fisk i sjøen.</p><div class="detail-actions">'+link('https://www.barentswatch.no/fiskehelse/locality/'+l.n,'Anlegget i BarentsWatch')+'</div></div>';}
function diseaseDetail(l){const cases=l.sjukdom||[];return '<div class="inspector-section"><div class="section-heading"><h3>Sjukdomsrapportar</h3><span>'+cases.length+' i kjelda</span></div>'+(cases.length?cases.slice().sort((a,b)=>String(b.paavist||b.varsla).localeCompare(String(a.paavist||a.varsla))).slice(0,6).map(s=>'<div style="margin:10px 0"><span class="status-pill '+(s.avslutta?'unknown':'near')+'">'+esc(healthLabel(s.type))+(s.subtype?' · '+esc(healthLabel(s.subtype)):'')+'</span>'+row('Varsla',s.varsla?date(s.varsla):'Ikkje oppgitt')+row('Påvist',s.paavist?date(s.paavist):'Ikkje oppgitt')+row('Avslutta',s.avslutta?date(s.avslutta):'Ingen sluttdato i kjelda')+'</div>').join(''):'<p class="small-copy">'+(D.kjelder?.sjukdom?.status==='feila'?'Sjukdomskjelda kunne ikkje hentast.':'Ingen sjukdomsrapportar i det innlesne datagrunnlaget.')+'</p>')+'<p class="small-copy">Historikk frå Mattilsynet. Manglande sluttdato er ikkje åleine stadfesting på aktiv sjukdom. Ei sone betyr ikkje at alle anlegg i området har diagnosen.</p></div>';}
function cleanerDetail(l){const r=l.rensefisk;if(!r)return '<div class="inspector-section"><h3>Rensefisk</h3><p class="small-copy">Ingen tilgjengeleg månadsrapport i datagrunnlaget.</p></div>';return '<div class="inspector-section"><div class="section-heading"><h3>Rensefisk</h3><span>'+r.manad+'/'+r.aar+'</span></div>'+row('Artar',(r.artar||[]).map(title).join(', ')||'Ukjent')+row('Behaldning ved førre månadsslutt',num(r.behaldningForrigeManad))+row('Nye utsett i rapportmånaden',num(r.utsettNye))+row('Flytta inn / ut',num(r.flyttaInn)+' / '+num(r.flyttaUt))+row('Sjølvdøde / avliva',num(r.selvdode)+' / '+num(r.avliva))+row('Tap, ukjend årsak',num(r.tapUkjent))+'<p class="small-copy">Rapportert '+date(r.t)+'. Behaldninga gjeld slutten av månaden før rapportmånaden.</p></div>';}
function boatOverview(){const b=filteredBoats();return '<div class="inspector-top"><div class="section-label">MARITIM TRAFIKK</div><h2>Fartøy langs kysten</h2><p class="sub">'+num(b.length)+' fartøy i utvalet · '+esc(age(D.aisTid))+'</p><div class="intro-tip">Siste innlesne posisjonar. Båtane kan ha flytta seg sidan '+date(D.aisTid,true)+'. Nye AIS-meldingar oppdaterer berre fartøya som har meldt seg i siste halvminutt.</div><button class="button full" style="margin-top:12px" data-action="refresh-ais" '+(fetchingAIS?'disabled':'')+'>'+(fetchingAIS?'Hentar posisjonar …':'↻ Hent siste AIS-meldingar')+'</button></div><div class="inspector-section"><div class="section-heading"><h3>Fartøysliste</h3><span>'+b.length+' treff</span></div>'+(D.aisFeila?'<p class="small-copy">AIS-kjelda kunne ikkje hentast ved publisering.</p>':'')+b.slice(0,60).map(f=>'<button class="site-row" data-boat="'+f.m+'"><span class="dot boat"></span><span class="site-info"><b>'+esc(title(f.nm)||'MMSI '+f.m)+'</b><small>'+(f.g==='godkjend'?'Godkjend for levande fisk':esc(f.ty||'Type ikkje stadfesta'))+' · '+esc(age(f.t))+'</small></span><span class="site-value">'+num(f.fa,1)+'<small> kn</small></span></button>').join('')+(b.length>60?'<p class="small-copy">Viser 60 av '+b.length+'. Bruk søket for å finne eit fartøy.</p>':'')+(b.length?'':'<p class="small-copy">Ingen fartøy passar filteret. Dette seier ingenting om båtar utan AIS.</p>')+'</div>';}
function boatDetail(f){return '<div class="inspector-top"><button class="close-detail" data-action="close-detail"><span>← Til fartøyslista</span><span>×</span></button><div class="section-label">FARTØY · MMSI '+f.m+'</div><h2>'+esc(title(f.nm)||'Ukjent namn')+'</h2><p class="sub">'+esc(f.ty||'Fartøytype ikkje stadfesta')+'</p><div class="detail-actions"><span class="status-pill '+(f.g==='godkjend'?'':'unknown')+'">'+(f.g==='godkjend'?'Godkjend for levande fisk':'Type / godkjenning ikkje stadfesta')+'</span></div></div><div class="inspector-section"><div class="section-heading"><h3>Siste registrerte posisjon</h3></div><div class="detail-number">'+num(f.fa,1)+' <small>knop</small></div><p class="report-caption">'+date(f.t,true)+' · '+age(f.t)+'</p><div class="detail-grid"><div class="detail-cell"><span>Kurs over grunn</span><b>'+num(f.ku)+(f.ku!=null?'°':'')+'</b></div><div class="detail-cell"><span>Lengd</span><b>'+num(f.le,1)+(f.le!=null?' m':'')+'</b></div></div>'+row('Destinasjon (AIS)',f.de||'Ikkje oppgitt')+row('Kallesignal',f.ks||'Ukjent')+row('Breidd',f.br!=null?num(f.br,1)+' m':'Ukjent')+row('Posisjon',num(f.la,4)+'° N, '+num(f.lo,4)+'° E')+'<p class="small-copy">AIS-opplysningar er melde av fartøyet og kan innehalde feil. Posisjonen er eit stillbilete.</p></div>'+(f.ved?'<div class="inspector-section"><h3>Registrert nær anlegg</h3><button class="site-row" data-site="'+f.ved.n+'"><span class="site-info"><b>'+esc(title(f.ved.nm))+'</b><small>'+f.ved.d+' meter ved posisjonstidspunktet</small></span><span>›</span></button><p class="small-copy">Kort avstand og låg fart er ikkje dokumentasjon på besøk, behandling eller lasting.</p></div>':'')+(f.gk?'<div class="inspector-section"><h3>Mattilsynet sitt transportregister</h3>'+row('Verksemd',title(f.gk.v))+row('Godkjent til',f.gk.til||'Sjå registeret')+'<p class="small-copy">Kopla med kallesignal. Godkjenninga seier ikkje kva oppdrag båten utfører no.</p></div>':'')+'<div class="inspector-section"><h3>Opne i kjelda</h3><div class="detail-actions">'+link('https://nais.kystverket.no/','Kystverket NAIS')+'</div><div class="detail-actions">'+link('https://www.marinetraffic.com/en/ais/details/ships/mmsi:'+f.m,'MarineTraffic')+'</div><p class="small-copy" style="margin-top:12px">MarineTraffic er ei ekstern teneste. Data i Oppdretter kjem frå Kystverket.</p></div>';}
const supplierCategories={all:'Alle tenester',bronnbat:'Brønnbåt',avlusing:'Avlusing',service:'Service',not:'Not',fortoying:'Fortøying',for:'Fôr',utstyr:'Utstyr'};
/* Storevikholmen var hardkoda som utgangspunkt for ALLE. Det er eitt bestemt
   anlegg i Fitjar, og ein brukar i Finnmark har ingenting der a gjere.
   No: anlegget du har valt, eller eit du folgjer. Elles ingenting — og
   drawFjord ber deg velje. */
/* Ein oppdrettar har eitt sporsmal: korleis star det til hos meg og naboane.
   Har han valt anlegg, startar appen der. Har han ikkje, spor vi forst. */
function harValtAnlegg(){return S.fjordAnchor!==null&&byId.has(S.fjordAnchor);}
function fjordAnchor(){return byId.get(S.fjordAnchor)||byId.get(S.favorite.find(n=>byId.has(n)))||null;}
function fjordSummary(){return window.OppdretterFjord.summarize(locations,fjordAnchor()?.n,S.radius,D.veker);}
function chooseFjord(n){if(!byId.has(n))return;S.fjordAnchor=n;S.q='';$('search').value='';S.fjordAll=false;save('oppdretter.fjord',n);go('fjord');}
function showFjordMap(){const l=fjordAnchor();if(!l)return;clearTimeout(timer);S.view='kart';S.fjordMap=true;S.region=null;S.q='';$('search').value='';S.filter='all';S.selected=l.n;S.boat=null;S.layers.sites=true;S.center={lat:l.la,lng:l.lo,zoom:10};history.replaceState(null,'','#kart');draw();fitMap();window.scrollTo({top:0,behavior:'instant'});}
function fjordChart(trend){
 const valid=trend.filter(t=>t.mean!==null);
 if(!valid.length)return '<p class="small-copy">Ingen rapporterte tal å teikne i desse vekene.</p>';
 const max=Math.max(.5,...valid.map(t=>t.mean))*1.15, w=560, h=120;
 const points=trend.map((t,i)=>t.mean===null?null:[18+i*(w-36)/Math.max(1,trend.length-1),h-12-(t.mean/max)*(h-24)]);
 let path='',started=false;
 points.forEach(p=>{if(!p){started=false;return;}path+=(started?' L':' M')+p[0]+' '+p[1];started=true;});
 return '<svg class="fjord-chart" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Gjennomsnittleg rapportert lusetal hos naboane, med hol når tal manglar"><path d="M18 108H542" stroke="#e5ece8"/><path d="'+path+'" fill="none" stroke="#277e6a" stroke-width="3"/>'+points.map((p,i)=>p?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#277e6a"><title>Veke '+trend[i].uke+': '+num(trend[i].mean,2)+' holus/fisk · '+trend[i].reported+' av '+trend[i].total+' anlegg</title></circle>':'').join('')+'</svg><div class="chart-labels"><span>Veke '+trend[0].uke+'</span><span>Veke '+trend.at(-1).uke+'</span></div><details class="fjord-coverage"><summary>Rapportdekning for kvar veke</summary>'+trend.map(t=>row('Veke '+t.uke+', '+t.aar,num(t.mean,2)+' holus/fisk · '+t.reported+'/'+t.total+' anlegg')).join('')+'</details>';
}
/* Leverandorkorta var 3 786 av 6 463 px pa telefon, altsa 59 % av sida, og
   la mellom brukaren og nabotala han kom for. Dei star framleis her, men
   samanfalda bak ei linje. */
function leverandorBolk(a){
 const kort=supplierCards(a);
 if(!kort) return '';
 const tal=(kort.match(/class="supplier-card"/g)||[]).length;
 const stad=a&&a.f?title(a.f):'omr\u00e5det';
 return '<section class="fjord-panel leverandorar"><button class="leverandor-topp" data-action="leverandor-opne" aria-expanded="false" aria-controls="leverandorInnhald">'+
  '<span><b>Leverand\u00f8rar for '+esc(stad)+'</b>'+(tal?' <span class="count-badge">'+tal+'</span>':'')+'</span>'+
  '<span class="leverandor-pil" aria-hidden="true">\u203a</span></button>'+
  '<div id="leverandorInnhald" hidden>'+kort+'</div></section>';
}
function supplierCards(anchor){
 const matching=window.OppdretterFjord.suppliers(D.leverandorar||[],anchor.f,S.supplierCategory);
 return '<section class="fjord-suppliers" aria-label="Leverandørar"><div class="fjord-section-heading"><div><span class="section-label">FOLKA OG TENESTENE RUNDT DRIFTA</span><h2>Leverandørar for '+esc(title(anchor.f)||'området')+'</h2><p>Dokumentert lokal tilknyting eller dekningsområde. Leverandørane under er ikkje knytte til bestemte anlegg.</p></div><span class="count-badge">'+matching.length+' treff</span></div><div class="supplier-filters" role="group" aria-label="Vel type leverandør">'+Object.entries(supplierCategories).map(([k,n])=>'<button class="chip '+(S.supplierCategory===k?'active':'')+'" aria-pressed="'+(S.supplierCategory===k)+'" data-supplier-category="'+k+'">'+n+'</button>').join('')+'</div><div class="supplier-grid">'+(matching.length?matching.map(s=>'<article class="supplier-card"><div class="supplier-monogram" aria-hidden="true">'+esc(s.namn.slice(0,1))+'</div><h3>'+esc(s.namn)+'</h3><div class="supplier-tags">'+s.kategoriar.map(k=>'<span>'+esc(supplierCategories[k]||k)+'</span>').join('')+'</div><p>'+esc(s.omtale)+'</p><p class="supplier-area">◎ '+esc(s.dekningTekst)+'</p><div class="supplier-links">'+link(s.url,'Nettside / kontakt')+link(s.kjeldeUrl,'Kjelde')+'</div><small>Kontrollert '+date(s.kontrollert)+'</small></article>').join(''):'<div class="empty"><b>Ingen dokumenterte treff i dette utvalet</b><p>Prøv ein annan tenestetype. Lista er eit kontrollert utval og dekkjer ikkje alle leverandørar.</p></div>')+'</div><p class="small-copy supplier-disclaimer">Leverandørlista er eit redaksjonelt utval frå selskapa sine eigne nettsider. Avstandsringen avgrensar anlegga, medan leverandørar blir valde etter opplyst geografi. Kapasitet, pris og oppdrag må avklarast direkte med leverandøren.</p></section>';
}
function drawFjord(){
 const f=fjordSummary();
 if(!f){
  /* Forste moete med appen. Ein oppdrettar har eitt sporsmal, og han skal
     sleppe a leite etter det i eit nasjonalt kart med 1 383 prikkar. */
  const query=S.q.trim().toLowerCase();
  const treff=query?locations.filter(l=>l.lf!==false&&[l.nm,l.n,l.km,l.s].join(' ').toLowerCase().includes(query))
    /* «St» gav Nakkestad og Kokelv for Stokkvika. Namn som BYRJAR pa soket forst. */
    .sort((a,b)=>{const pa=String(a.nm).toLowerCase().startsWith(query),pb=String(b.nm).toLowerCase().startsWith(query);
      return pa!==pb?(pa?-1:1):String(a.nm).localeCompare(b.nm,'nb');}).slice(0,10):[];
  /* Forst viste vi dei storste anlegga i landet. For ein pa Vestlandet var
     det Karlsoy, Froya og Senja — rein stoy. Sa viste vi 12 anlegg i valt
     produksjonsomrade, men omrade 3 har 153 og Storevikholmen er nr. 123
     alfabetisk: Sondre ville ikkje funne sitt eige anlegg.
     No: fylke -> kommune. Fylke fordi KVART anlegg har eit — produksjons-
     omradet manglar for anlegget som ligg 150 km til havs, utanfor alle
     dei 13 omrada, og det anlegget var difor umogleg a finne — fordi
     det er 8 knappar og
     ikkje 13, og fordi lusegrensa til vanleg folgjer fylket. Storste
     fylke+kommune er 36 anlegg, som er ei liste ein kan lesa. */
  const valtFylke=S.velkomstFylke, valtKommune=S.velkomstKommune;
  const iFylket=valtFylke?locations.filter(l=>l.lf!==false&&l.f===valtFylke):[];
  const kommunar=[...new Set(iFylket.map(l=>l.km).filter(Boolean))]
    .sort((x,y)=>String(x).localeCompare(y,'nb'));
  const iKommunen=valtKommune
    ? iFylket.filter(l=>l.km===valtKommune).sort((x,y)=>String(x.nm).localeCompare(y.nm,'nb'))
    : [];
  const fylke=[...new Set(locations.filter(l=>l.lf!==false).map(l=>l.f).filter(Boolean))]
    /* Sor til nord, slik kysten ligg. Eit fylke eg ikkje kjenner (dei blir
       delte og slegne saman) hamnar bakerst i staden for a forsvinne. */
    .sort((x,y)=>{const a=FYLKESORDEN.indexOf(x),b=FYLKESORDEN.indexOf(y);
      return (a<0?99:a)-(b<0?99:b)||String(x).localeCompare(y,'nb');});
  const rad=l=>'<button class="site-row" data-fjord-anchor="'+l.n+'"><span class="site-info"><b>'+
    esc(title(l.nm))+'</b><small>'+esc(title(l.km))+' \u00b7 '+esc(title(l.s))+'</small></span><span>Vel \u2192</span></button>';
  $('content').innerHTML='<section class="velkomst">'+
    '<div class="velkomst-topp">'+
      '<span class="section-label">LUSETAL FR\u00c5 MATTILSYNET \u00b7 VEKE '+D.veke.uke+'</span>'+
      '<h2>Kva anlegg driv du?</h2>'+
      '<p>Vel anlegget ditt \u00e9in gong. D\u00e5 ser du ditt eige lusetal, kva naboane ligg p\u00e5, '+
      'og kven som er over grensa \u2014 kvar gong du opnar appen.</p>'+
    '</div>'+
    '<label class="fjord-sok"><span aria-hidden="true">\u2315</span>'+
      '<input type="search" id="fjordSok" placeholder="Skriv namnet p\u00e5 anlegget\u2026" '+
      'autocomplete="off" aria-label="S\u00f8k etter anlegget ditt" value="'+esc(S.q)+'"></label>'+
    (query
      ? (treff.length?treff.map(rad).join(''):'<p class="small-copy">Fann ingen anlegg som heiter <b>'+esc(S.q.trim())+'</b>. '+
        'Pr\u00f8v kommunen, selskapet eller lokalitetsnummeret i staden.</p>')
      : (valtFylke==null
        ? '<div class="section-label velkomst-skilje">ELLER VEL FYLKET DITT</div>'+
          '<div class="velkomst-val">'+fylke.map(f=>
            '<button data-velkomst-fylke="'+esc(f)+'">'+esc(title(f))+' <i>'+
            locations.filter(l=>l.lf!==false&&l.f===f).length+'</i></button>').join('')+'</div>'
        : /* Nar eit fylke er valt, skal dei sju andre ut av vegen. Elles la
             forste anlegg 824 px nede pa ein 812 px skjerm, og det sag ut som
             om ingenting skjedde. */
          '<div class="velkomst-valt"><span><b>'+esc(title(valtFylke))+'</b>'+
          (valtKommune?' \u00b7 '+esc(title(valtKommune)):'')+'</span>'+
          /* Hadde ein valt kommune, fanst berre «Byt fylke», og ein matte
             byrje heilt pa nytt for a sja nabokommunen. */
          '<span class="velkomst-byt">'+
          (valtKommune?'<button data-velkomst-kommune="">Byt kommune</button>':'')+
          '<button data-velkomst-fylke="">Byt fylke</button></span></div>'+
          (valtKommune==null
            ? '<div class="section-label velkomst-skilje">VEL KOMMUNE ('+iFylket.length+' anlegg)</div>'+
              '<div class="velkomst-val">'+kommunar.map(k=>
                '<button data-velkomst-kommune="'+esc(k)+'">'+esc(title(k))+' <i>'+
                iFylket.filter(l=>l.km===k).length+'</i></button>').join('')+'</div>'
            : (iKommunen.length?iKommunen.map(rad).join('')
                :'<p class="small-copy">Ingen laksefiskanlegg her.</p>'))))+
    '<p class="small-copy velkomst-botn">Du kan byte anlegg n\u00e5r som helst. '+
    'Vil du heller sj\u00e5 heile kysten, finn du <b>Kart</b> nedst p\u00e5 skjermen.</p>'+
    '</section>';
  const sf=document.getElementById('fjordSok');
  if(sf){sf.oninput=e=>{S.q=e.target.value;clearTimeout(timer);
    timer=setTimeout(()=>{drawFjord();document.getElementById('fjordSok')?.focus();},200);};}
  return;
 }
 const a=f.anchor, query=S.q.trim().toLowerCase();
 const matches=query?locations.filter(l=>[l.nm,l.n,l.km,l.s].join(' ').toLowerCase().includes(query)):[];
 const searchResults=query?'<section class="fjord-search-panel"><h2>Vel nytt utgangspunkt</h2>'+(matches.length?matches.slice(0,10).map(l=>'<button class="site-row" data-fjord-anchor="'+l.n+'"><span class="site-info"><b>'+esc(title(l.nm))+'</b><small>'+esc(title(l.km))+' · '+l.n+'</small></span><span>Vel →</span></button>').join(''):'<p>Ingen anlegg passar søket.</p>')+(matches.length>10?'<p class="small-copy">Viser 10 av '+matches.length+' treff. Skriv meir for å avgrense.</p>':'')+'</section>':'';
 const shown=f.neighbors.filter(x=>S.fjordHealth==='all'||S.fjordHealth==='over'&&state(x.l)==='over'||S.fjordHealth==='unknown'&&x.l.lus==null);
 const bwCount=f.neighbors.filter(x=>x.l.bwSjukdom?.length).length;const bwAvailable=D.kjelder?.bwSjukdom&&D.kjelder.bwSjukdom.status!=='feila';
 $('content').innerHTML=searchResults+`<section class="fjord-hero"><div><div class="section-label">DITT ANLEGG</div><h2>${esc(title(a.nm))}</h2><p>${esc(title(a.km))} · ${esc(title(a.f))} · lokalitet ${a.n}</p><details class="fjord-byt"><summary>Byt anlegg</summary><select id="fjord-anchor" aria-label="Vel anlegget i fjorden din">${locations.filter(l=>l.lf!==false).slice().sort((a,b)=>String(a.nm).localeCompare(b.nm,'nb')).map(l=>'<option value="'+l.n+'" '+(l.n===a.n?'selected':'')+'>'+esc(title(l.nm))+' · '+esc(title(l.km))+' · '+l.n+'</option>').join('')}</select><p class="small-copy">Du kan også finne anlegg med søket øvst. Valet blir lagra på denne eininga.</p></details></div><div class="fjord-home"><span>Ditt lusetal · veke ${D.veke.uke}</span>${a.lus==null?`<div class="fjord-home-ingen">Ingen rapport for veke ${D.veke.uke}</div>`:`<div class="fjord-home-number">${num(a.lus,2)}<small>vaksne holus per fisk</small></div><span class="status-pill ${state(a)}">${names[state(a)]}</span>`}<div class="fjord-home-naboar"><div><b>${num(f.mean,2)}</b><span>snitt hos ${f.reported} naboar</span></div><div class="${f.over?'over':''}"><b>${f.over}</b><span>over si grense</span></div></div>${f.over?`<p class="fjord-home-varsel">${f.over===1?'1 nabo ligg':`${f.over} naboar ligg`} over lusegrensa denne veka. Dei ligg øverst i lista nedanfor.</p>`:''}<button class="button" data-site="${a.n}">Opne anleggskort →</button></div></section><div class="metrics fjord-metrics"><div class="metric"><span class="metric-label">Utan lusetal</span><div class="metric-value">${f.total-f.reported}</div><div class="metric-bottom">Ukjent betyr ikkje null</div></div></div><p class="fjord-scope-note">«Min fjord» viser eit nærområde rundt anlegget ditt. Ringen følgjer ikkje fjordgrenser eller havstraumar. Snittet gjeld naboanlegga, er uvekta og er ikkje eit mål på smittepress. Anlegg utan fisk kan mangle rapport.</p><div class="fjord-health-grid"><section class="fjord-panel"><div class="section-heading"><h2>Luseutvikling hos naboane</h2><span>${D.veker.length} veker</span></div>${fjordChart(f.trend)}<p class="small-copy">Utvalet av rapporterande anlegg kan endre seg mellom vekene.</p></section></div><section class="fjord-panel fjord-neighbors"><div class="fjord-section-heading"><div><h2>Anlegga rundt deg</h2><p>Laksefisk · innan ${S.radius} km · mest lus først</p></div><div class="supplier-filters">${[['all','Alle'],['over','Ved/over grensa'],['unknown','Utan tal']].map(([k,n])=>'<button class="chip '+(S.fjordHealth===k?'active':'')+'" aria-pressed="'+(S.fjordHealth===k)+'" data-fjord-health="'+k+'">'+n+'</button>').join('')}</div></div><div class="fjord-neighbor-list">${shown.slice(0,S.fjordAll?shown.length:12).map(x=>'<button class="fjord-neighbor" data-site="'+x.l.n+'"><span class="dot '+state(x.l)+'"></span><span class="site-info"><b>'+esc(title(x.l.nm))+'</b><small>'+esc(title(x.l.s))+' · '+num(x.d,1)+' km</small></span><span class="fjord-neighbor-value '+state(x.l)+'"><b>'+num(x.l.lus,2)+'</b><small>'+names[state(x.l)]+'</small></span><span>›</span></button>').join('')||'<p class="small-copy">Ingen anlegg i dette utvalet.</p>'}</div>${shown.length>12&&!S.fjordAll?'<button class="button full" data-action="fjord-more">Vis alle '+shown.length+' naboanlegg</button>':''}</section><section class="fjord-panel"><div class="section-heading"><h2>PD og ILA i nærområdet</h2><span>BarentsWatch</span></div><p class="small-copy">${bwAvailable?(D.kjelder.bwSjukdom.status==='delvis'?'Minst ':'')+bwCount+' naboanlegg har registreringar i dei innlesne sjukdomslaga.':'Sjukdomslaga er ikkje tilgjengelege no. Status er ukjend.'}</p>${f.neighbors.filter(x=>x.l.bwSjukdom?.length).slice(0,4).map(x=>siteRow(x.l,x.l.bwSjukdom.map(s=>s.type+' · '+bwStatus(s)).join(', '))).join('')}<p class="small-copy">Mistanke, påvist og registrert tømming er ulike stadium. Sjå datoane på anleggskortet. Ingen treff er ikkje ei friskmelding.</p><button class="button full" data-action="fjord-map">Sjå anlegga og sonene →</button></section><div class="fjord-radius"><div><b>Kor langt rundt anlegget?</b><p>Vel 10, 20, 30 eller 50 km i luftlinje.</p></div><div class="radius-buttons">${[10,20,30,50].map(k=>'<button data-fjord-radius="'+k+'" aria-pressed="'+(S.radius===k)+'" class="'+(S.radius===k?'active':'')+'">'+k+' km</button>').join('')}</div><button class="button soft" data-action="fjord-map">${icon('map')} Vis nabolaget i kart</button></div>`+leverandorBolk(a);
}
function bwStatus(s){return {mistanke:'Mistanke',paavist:'Påvist',tomt:'Tømt registrert',registrert:'Registrert – status uavklart'}[s.status]||'Status uavklart';}
function bwDiseaseDetail(l){const cases=l.bwSjukdom||[],source=D.kjelder?.bwSjukdom;return '<div class="inspector-section"><div class="section-heading"><h3>BarentsWatch · PD / ILA</h3><span>'+cases.length+' registreringar</span></div>'+(cases.length?cases.map(s=>'<div class="bw-case"><span class="status-pill '+(s.status==='tomt'?'unknown':s.status==='paavist'?'over':'near')+'">'+esc(s.type)+(s.subtype?' · '+esc(s.subtype):'')+' · '+esc(bwStatus(s))+'</span>'+row('Mistanke',s.mistanke?date(s.mistanke):'Ikkje oppgitt')+row('Påvist',s.paavist?date(s.paavist):'Ikkje oppgitt')+row('Tømt',s.tomt?date(s.tomt):'Ingen tømmingsdato')+'</div>').join(''):'<p class="small-copy">'+(!source||source.status==='feila'?'BarentsWatch sine sjukdomsregistreringar er ikkje tilgjengelege.':'Ingen registreringar i dei innlesne sjukdomslaga.')+'</p>')+(l.ila10km?.length?row('Treff i ILA 10 km-ringar',l.ila10km.length+' · eige kartlag'):'')+'<p class="small-copy">Eige kartgrunnlag frå BarentsWatch / Veterinærinstituttet. Siste registrerte stadium er vist med dato. Tømt er ikkje det same som avslutta sak eller friskmelding.</p>'+link('https://www.barentswatch.no/fiskehelse/locality/'+l.n,'Opne dette anlegget i BarentsWatch')+'</div>';}
function bwAccessHtml(){return '<section class="bw-access"><div><span class="section-label">BARENTSWATCH I OPPDRETTER</span><h2>Kva er tilgjengeleg her?</h2><p>Opne kartdata er kopla inn. Lusetal, behandlingar og fleire driftsdata blir henta direkte frå dei offentlege primærkjeldene.</p></div><div class="bw-access-grid"><article><b>Tilgjengeleg utan konto</b><p>PD-område, PD/ILA-kontrollsoner, sjukdomsregistreringar på anlegg og ILA 10 km-ringar når kjeldene svarar. Kjeldestatus og tidspunkt står under.</p></article><article><b>Full BarentsWatch-tilgang er ikkje kopla til</b><p>Lengre historikk, rømming, miljøundersøkingar, AkvaInfo og detaljert fartøyhistorikk krev registrert tilgang. Desse dataa er ikkje henta inn i denne utgåva.</p>'+link('https://www.barentswatch.no/minside/','BarentsWatch Min side')+'</article></div><div class="bw-access-links">'+link('https://www.barentswatch.no/fiskehelse/','Fiskehelse')+link('https://www.barentswatch.no/akvainfo/','AkvaInfo')+link('https://www.barentswatch.no/artikler/apnedata/','Oversikt over BarentsWatch-data')+'</div></section>';}

function drawTable(){const ls=filteredSites().sort((a,b)=>(S.favorite.includes(b.n)-S.favorite.includes(a.n))||String(a.nm).localeCompare(b.nm,'nb'));$('content').innerHTML=!ls.length?empty('Ingen anlegg passar utvalet','Prøv eit anna område eller fjern søkefilteret.'):'<section class="content-card"><div class="content-card-heading"><div><h2>'+num(ls.length)+' anlegg, éi oversikt</h2><p>Lusetal gjeld veke '+D.veke.uke+', '+D.veke.aar+'. Stjerna lagrar favorittar på denne eininga.</p></div><button class="button" data-action="export">↓ Last ned CSV</button></div><div class="table-wrap"><table><thead><tr><th>Følg</th><th>Anlegg / løyvehavar</th><th>Område</th><th>Holus / fisk</th><th>Grense</th><th>Status</th><th>Fisk</th></tr></thead><tbody>'+ls.slice(0,S.limit).map(l=>'<tr><td><button class="star-button '+(S.favorite.includes(l.n)?'on':'')+'" data-favorite="'+l.n+'" aria-label="'+(S.favorite.includes(l.n)?'Slutt å følgje ':'Følg ')+esc(title(l.nm))+'" aria-pressed="'+S.favorite.includes(l.n)+'">'+(S.favorite.includes(l.n)?'★':'☆')+'</button></td><td><button class="table-button" data-site="'+l.n+'"><b>'+esc(title(l.nm))+'</b><small>'+esc(title(l.s))+'</small></button></td><td>'+esc(title(l.km))+'<small>PO '+(l.po??'—')+' · '+l.n+'</small></td><td class="number '+state(l)+'">'+num(l.lus,2)+'<small class="mobile-status">'+names[state(l)]+'</small></td><td>'+num(l.gr,2)+'</td><td><span class="status-pill '+state(l)+'">'+names[state(l)]+'</span></td><td>'+(l.fisk===true?'Ja':l.fisk===false?'Nei':'Ukjent')+'</td></tr>').join('')+'</tbody></table></div><div class="pagination">Viser '+Math.min(S.limit,ls.length)+' av '+ls.length+(ls.length>S.limit?' · <button class="button" data-action="more">Vis fleire</button>':'')+'</div></section>';}
function drawEvents(){const es=filteredEvents();$('content').innerHTML='<div class="content-card-heading" style="padding:0 0 17px;border:0"><div><h2>'+es.length+' registrerte hendingar</h2><p>Hendingar i appen. Ingen meldingar blir sende utanfor appen.</p></div><label class="region-select"><select id="segment" aria-label="Relevans for leverandør">'+Object.entries(segments).map(([k,v])=>'<option value="'+k+'" '+(S.segment===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+(es.length?'<div class="event-grid">'+es.slice(0,S.limit).map(e=>'<article class="event-card"><header><span class="status-pill '+(e.alvor>=3?'over':e.alvor===2?'near':'')+'">'+esc(eventNames[e.type]||e.type)+'</span><time>'+date(e.dato+'T12:00:00Z')+'</time></header><h3>'+esc(e.tittel)+'</h3><p>'+esc(e.detalj)+'</p>'+(S.segment!=='alle'&&e.rel?.[S.segment]?'<div class="event-note">Vurdert relevans: '+esc(D.kvifor[e.rel[S.segment][1]])+'</div>':'')+'<footer><span>'+esc(title(e.selskap)||'Produksjonsområde '+e.produksjonsomrade)+'</span>'+(byId.has(e.lokalitetsnr)?'<button data-site="'+e.lokalitetsnr+'">Sjå anlegg ↗</button>':'<span>PO '+(e.produksjonsomrade??'—')+'</span>')+'</footer></article>').join('')+'</div>'+(es.length>S.limit?'<div class="pagination"><button class="button" data-action="more">Vis fleire hendingar</button></div>':''):empty('Ingen hendingar passar filteret','Vel eit anna område eller ein annan kategori.'));
}
/* Bransjen: nyhende og ledige jobbar. Begge er ferskvare som blir henta
   ved kvart bygg — nyhenda frå RSS, jobbane frå NAV sitt stillingssøk. */
function bransjeTabs(){
  const t=[['nytt','Nyhende',(D.nytt||[]).length],['jobb','Ledige jobbar',(D.jobbar||[]).length]];
  return '<div class="bransje-tabs">'+t.map(([k,n,c])=>
    '<button data-bransje="'+k+'" class="'+(S.bransje===k?'active':'')+'" aria-pressed="'+(S.bransje===k)+'">'+
    n+' <span>'+c+'</span></button>').join('')+'</div>';
}
function nyttHtml(){
  const saker=D.nytt||[];
  if(!saker.length) return '<p class="small-copy">Vi fekk ikkje henta nyhende ved siste oppdatering.</p>';
  const kjelder=[...new Set(saker.map(n=>n.kjelde))];
  return '<div class="kjeldelinje">'+kjelder.map(k=>'<span class="kjeldemerke">'+esc(k)+'</span>').join('')+'</div>'+
    '<div class="nytt-liste">'+saker.map(n=>
      '<a class="nytt-kort" href="'+esc(n.lenke)+'" target="_blank" rel="noopener noreferrer">'+
        '<div class="nytt-topp"><span class="kjeldemerke">'+esc(n.kjelde)+'</span><span class="nytt-alder">'+age(n.dato)+'</span></div>'+
        '<h3>'+esc(n.tittel)+'</h3>'+
        (n.utdrag?'<p>'+esc(n.utdrag)+'</p>':'')+
      '</a>').join('')+'</div>';
}
function jobbHtml(){
  const jobbar=D.jobbar||[];
  if(!jobbar.length) return '<p class="small-copy">Ingen ledige havbruksstillingar i NAV si liste no.</p>';
  const mine=new Set(S.favorite.map(n=>(byId.get(n)?.s||'').toUpperCase()).filter(Boolean));
  return '<p class="small-copy">Frå NAV sitt stillingsregister. Filtrert til havbruk: '+
      'anten eit havbruksord i tittelen, eller ein arbeidsgivar frå Akvakulturregisteret.</p>'+
    '<div class="jobb-liste">'+jobbar.map(j=>{
      const hosMeg=[...mine].some(m=>m.length>5&&j.arbeidsgivar.toUpperCase().includes(m));
      return '<a class="jobb-kort'+(hosMeg?' mitt':'')+'" href="'+esc(j.lenke)+'" target="_blank" rel="noopener noreferrer">'+
        '<div class="jobb-hovud">'+(hosMeg?'<span class="mitt-merke">Der du følgjer</span>':'')+
          '<h3>'+esc(j.tittel)+'</h3></div>'+
        '<div class="jobb-meta"><b>'+esc(title(j.arbeidsgivar))+'</b>'+
          (j.stad?'<span>'+esc(title(j.stad))+'</span>':'')+
          (j.frist?'<span>Frist '+date(j.frist)+'</span>':'')+
          '<span>Lyst ut '+age(j.publisert)+'</span></div>'+
      '</a>';
    }).join('')+'</div>';
}
function drawBransje(){
  $('content').innerHTML='<div class="bransje">'+bransjeTabs()+
    '<div class="bransje-innhald">'+(S.bransje==='jobb'?jobbHtml():nyttHtml())+'</div>'+
    '<p class="small-copy bransje-botn">Nyhenda kjem frå iLaks, Kyst.no og Sjømat Norge sine opne straumar. '+
    'Stillingane frå NAV. Vi viser overskrift og lenke — sakene ligg hos kjelda.</p></div>';
  document.querySelectorAll('[data-bransje]').forEach(b=>{
    b.onclick=()=>{S.bransje=b.dataset.bransje;drawBransje();};
  });
}

function drawSources(){const sources=[['ila10km','BarentsWatch · ILA 10 km-ringar','Eige ringlag frå BarentsWatch. Gjeld oppgitt veke i kartet og er skilt frå formelle kontrollsoner.','https://www.barentswatch.no/veiledning/fiskehelse-forklaring-og-bruksanvisning/'],['bwPd','BarentsWatch · PD-registreringar','Status og datoar for PD i det offentlege sjukdomslaget.','https://www.barentswatch.no/fiskehelse/'],['bwIla','BarentsWatch · ILA-registreringar','Status og datoar for ILA i det offentlege sjukdomslaget.','https://www.barentswatch.no/fiskehelse/'],['bwSjukdom','BarentsWatch · PD/ILA ved anlegg','Registreringar med mistanke, påvist sjukdom og tømmingsdato, frå Veterinærinstituttet via BarentsWatch.','https://www.barentswatch.no/fiskehelse/'],['biomasse','Fiskeridirektoratet · fisk i sjø','Siste publiserte opplysning om fisk på lokaliteten. Viser rapportdato; dette er ikkje talet på fisk eller faktisk biomasse.','https://www.fiskeridir.no/akvakultur'],['skipsregister','Kystverket · fartøysopplysningar','Skipsnamn, kallesignal, fartøytype og dimensjonar. Registeropplysningar kan mangle sjølv om AIS-posisjonen er tilgjengeleg.','https://kystdatahuset.no/'],['lakselus','Mattilsynet · lakselus','Vekesrapportar med vaksne holus, bevegelege lus, fastsitjande lus, sjøtemperatur og behandlingar.','https://www.mattilsynet.no/om-mattilsynet/api/deling-av-offentlige-data-via-api-innen-akvakultur-omradet'],['rensefisk','Mattilsynet · rensefisk','Månadsrapportar om artar, utsett, flytting og tap. Behaldninga gjeld slutten av førre månad.','https://www.mattilsynet.no/om-mattilsynet/api/deling-av-offentlige-data-via-api-innen-akvakultur-omradet'],['register','Fiskeridirektoratet · anlegg','Registrerte lokalitetar, løyvehavarar, artar og tillaten kapasitet. Kapasitet er ikkje faktisk biomasse.','https://www.fiskeridir.no/akvakultur/registre-og-skjema/akvakulturregisteret'],['ais','Kystverket · fartøysposisjonar','AIS-posisjonar frå Kystdatahuset. Publisert dagleg som stillbilete. Fartøy under dekningsgrensene og båtar utan AIS manglar.','https://kystdatahuset.no/'],['pdsoner','BarentsWatch · nasjonale PD-område','Den nasjonale PD-sona og overvakingsområdet. Desse områda gjeld førebyggjande reglar; dei er ikkje eit kart over diagnostiserte anlegg.','https://www.barentswatch.no/fiskehelse/'],['soner','BarentsWatch · sjukdomssoner','ILA- og PD-soner frå det offentlege kartgrunnlaget. Karttreff er avhengige av kjelda og er ikkje ei friskmelding.','https://www.barentswatch.no/fiskehelse/'],['bronnbatregister','Mattilsynet · fisketransport','Godkjende transporteiningar for levande fisk, kopla mot AIS med kallesignal.','https://www.mattilsynet.no/fisk-og-akvakultur/bronnbat-og-annen-transport/veileder-for-transportorer-av-akvakulturdyr'],['sjukdom','Mattilsynet · sjukdom','Registrerte sjukdomssaker. Datoen for ei sak og tidspunktet for innlesing er ulike ting.','https://www.mattilsynet.no/om-mattilsynet/api/deling-av-offentlige-data-via-api-innen-akvakultur-omradet'],['soknader','Fiskeridirektoratet · søknader','Offentlege opplysningar om akvakultursøknader. Ikkje alle saksdokument eller interne opplysningar er offentlege.','https://www.fiskeridir.no/akvakultur']];
 $('content').innerHTML=bwAccessHtml()+'<div class="banner info">Sist publisert '+date(D.bygd,true)+'. Rapportveke '+D.veke.uke+'/'+D.veke.aar+'. Dagleg oppdatering i skya, også når datamaskina er avslått.</div><div class="source-grid">'+sources.map(([key,name,description,url])=>{const s=D.kjelder?.[key];const status=s?.status||'ukjend';return '<article class="source-card"><span class="status-pill '+(status==='feila'?'over':status==='delvis'?'near':status==='ukjend'?'unknown':'')+'">'+({ok:'Henta',delvis:'Delvis tilgjengeleg',feila:'Kunne ikkje hentast',ukjend:'Status ikkje oppgitt'}[status]||status)+'</span><h2>'+name+'</h2><p>'+description+'</p>'+row(['register','soner','pdsoner','bwSjukdom','bwPd','bwIla','ila10km'].includes(key)?'Snapshotdato':'Henta',s?.henta?date(s.henta,!['register','soner','pdsoner','bwSjukdom','bwPd','bwIla','ila10km'].includes(key)):'Ikkje oppgitt')+(s?.dataTid?row('Datatid',date(s.dataTid,true)):'')+(s?.tal!=null?row('Oppføringar',num(s.tal)):'')+(s?.melding?'<p>'+esc(s.melding)+'</p>':'')+link(url,'Opne kjelda')+'</article>';}).join('')+'<article class="source-card"><h2>Dette er ikkje med</h2><p>Oppdretter bruker offentleg tilgjengelege data, og inneheld ikkje alle data Mattilsynet har. Tilsynsdokument, unntak, faktisk biomasse og driftsopplysningar kan vere avgrensa eller krevje innsyn.</p><p>MarineTraffic sitt kommersielle datatilbod er ikkje integrert. Gratisalternativet her er AIS frå Kystverket. Ingen betalingsløysing eller betalt API er lagt til.</p></article><article class="source-card"><h2>Rett bruk av tala</h2><p>Lusetal er eigenrapporterte. Rapportfristen er tysdag i påfølgjande veke, og rapportar kan rettast seinare. Appen viser siste rapportveke etter fristen. Ingen rapport tyder ukjent.</p><p>«Nær grensa» er appen sin indikator frå 60 % av den generelle grensa. Generelle lusegrenser er ikkje ei automatisk vurdering av lovbrot. Lokale vilkår og dispensasjonar kan gjelde. Nærleik mellom fartøy og anlegg stadfestar ikkje aktivitet.</p>'+link('https://www.barentswatch.no/artikler/api-vilkar/','BarentsWatch sine vilkår')+'<p>Kjelder: Mattilsynet, Fiskeridirektoratet, Kystverket og BarentsWatch / Veterinærinstituttet. Mattilsynet: NLOD 2.0. Kystdatahuset: NLOD 1.0. Data levert av BarentsWatch. Favorittane blir berre lagra i denne nettlesaren.</p></article><article class="source-card"><h2>Regelverk på veg</h2><p>Lusegrensa i appen følgjer FOR-2012-12-05-1140 § 8, uendra sidan 6. mars 2017: under 0,5 vaksne holus i snitt per fisk, og under 0,2 i veke 16–21 frå Trøndelag og sørover, veke 21–26 i Nordland, Troms og Finnmark. <b>Ingen ny lusegrense er vedteken.</b></p><p><b>Lusekvoter.</b> Havbruksmeldinga (Meld. St. 24, 2024–2025) foreslo å byte ut trafikklyssystemet med omsetjelege kvotar for luseutslepp. Stortinget vedtok det ikkje, men bad regjeringa greie ut fleire modellar, sende dei på høyring og forankre nytt regelverk i Stortinget før iverksetjing. Eit naturfagleg råd frå 29. juni 2026 foreslår at kvoten blir målt som samla tal vaksne holus i anlegga, og at dei 13 produksjonsområda blir delte i 28 reguleringsområde, med eit miljømål om at lakselus åleine ikkje skal stå for meir enn 10 % dødsrate hos villaks.</p><p><b>Ny dyrevelferdsforskrift.</b> Mattilsynet samlar velferdsreglane for akvakultur i éi forskrift, etter planen i kraft januar 2027. Ho gjeld anlegg, transport og slakteri, ikkje lusegrensa. At ho er vedteken er ikkje stadfesta her.</p><p>Appen reknar etter forskrifta som gjeld no. Blir grensa endra, endrar appen seg same dag — men ikkje før endringa står i Lovdata.</p>'+link('https://lovdata.no/dokument/SF/forskrift/2012-12-05-1140','Luseforskrifta § 8 på Lovdata')+'</article></div>';
}
function toggleFavorite(n){S.favorite=S.favorite.includes(n)?S.favorite.filter(x=>x!==n):[...S.favorite,n];save('oppdretter.mine',S.favorite);drawNav();if(S.view==='anlegg')drawTable();else{drawInspector();if(S.filter==='favorites')drawMapLayers();}toast(S.favorite.includes(n)?'Anlegget er lagt til i favorittane dine.':'Anlegget er fjerna frå favorittane.');}
function exportCsv(){const cell=v=>'"'+String(v??'').replace(/^[\t\r\n =+@-]/,"'$&").replaceAll('"','""')+'"';const rows=[['Lokalitetsnr','Namn','Selskap','Kommune','PO','Rapportaar','Rapportveke','Vaksne holus','Generell grense','Fisk registrert','Sist henta'],...filteredSites().map(l=>[l.n,l.nm,l.s,l.km,l.po,D.veke.aar,D.veke.uke,l.lus,l.gr,l.fisk===true?'ja':l.fisk===false?'nei':'ukjent',D.bygd])];const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='oppdretter-veke-'+D.veke.uke+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Utvalet er lasta ned som CSV.');}
async function refreshAIS(){
 if(fetchingAIS)return;
 if(Date.now()-lastAISFetch<120000){toast('Vent to minutt mellom oppdateringar av AIS.');return;}
 if(!navigator.onLine){toast('Du er utan nett. Beheld dei sist innlesne posisjonane.');return;}
 fetchingAIS=true;lastAISFetch=Date.now();drawInspector();
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
 try{
  const response=await fetch('https://kystdatahuset.no/ws/api/ais/realtime/geojson?'+new URLSearchParams({timeStamp:new Date(Date.now()-30000).toISOString()}),{signal:controller.signal,cache:'no-store',credentials:'omit'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const body=await response.json();
  if(body.success===false||!Array.isArray(body.features)||!body.features.length)throw new Error('Tomt eller ugyldig AIS-svar');
  const known=new Map(vessels.map(f=>[f.m,f]));let updated=0;const now=Date.now();
  for(const feature of body.features){
   const pr=feature?.properties||{},m=Number(pr.mmsi),old=known.get(m);if(!old)continue;
   const coords=feature.geometry?.coordinates;
   if(!Array.isArray(coords)||!coords.length)continue;
   const p=Array.isArray(coords[0])?coords[coords.length-1]:coords;
   const [lo,la]=p;if(!Number.isFinite(lo)||!Number.isFinite(la)||Math.abs(lo)>180||Math.abs(la)>90)continue;
   const t=parseTime(String(pr.date_time_utc||''));if(!Number.isFinite(t)||t>now+60000||now-t>30*60000||t<parseTime(old.t))continue;
   const speed=typeof pr.speed==='number'||typeof pr.speed==='string'&&pr.speed.trim()?Number(pr.speed):null,course=typeof pr.cog==='number'||typeof pr.cog==='string'&&pr.cog.trim()?Number(pr.cog):null;
   const fresh={...old,la,lo,t:new Date(t).toISOString(),fa:Number.isFinite(speed)&&speed>=0&&speed<102.3?speed:null,ku:Number.isFinite(course)&&course>=0&&course<360?course:null,de:typeof pr.destination==='string'?pr.destination:old.de,ved:null};
   if(fresh.fa!==null&&fresh.fa<=2){let nearest=null;for(const l of locations){if(Math.abs(l.la-la)>.01||Math.abs(l.lo-lo)>.05)continue;const km=distance(fresh,l);if(km<=.5&&(!nearest||km<nearest.km))nearest={l,km};}if(nearest)fresh.ved={n:nearest.l.n,nm:nearest.l.nm,d:Math.round(nearest.km*1000)};}
   known.set(m,fresh);updated++;
  }
  if(!updated)throw new Error('Ingen nyare posisjonar for kjende fartøy');
  vessels=[...known.values()];D.aisTid=vessels.map(f=>f.t).sort((a,b)=>parseTime(b)-parseTime(a))[0];aisRefreshed=true;sourceWarning=updated+' kjende fartøy fekk fersk AIS. Andre posisjonar er frå førre innlesing; sjå tidspunktet på kvar båt.';
  toast(updated+' fartøysposisjonar oppdaterte.');
 }catch{sourceWarning='Kystdatahuset kunne ikkje levere ferske posisjonar no. Dei førre posisjonane er bevarte med opphavlege tidsstempel.';toast('Kunne ikkje oppdatere AIS. Beheld førre stillbilete.');}
 finally{clearTimeout(timeout);fetchingAIS=false;draw();}
}
function reset(){S.fjordMap=false;S.q='';$('search').value='';S.region=null;S.filter='all';S.eventType='all';S.boatType='approved';S.limit=sidelengd();S.selected=null;S.boat=null;save('oppdretter.po',null);draw();fitMap();}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if('velkomstFylke' in b.dataset){S.velkomstFylke=b.dataset.velkomstFylke||null;S.velkomstKommune=null;drawFjord();return;}
 if('velkomstKommune' in b.dataset){S.velkomstKommune=b.dataset.velkomstKommune||null;drawFjord();return;}
 if(b.dataset.fjordAnchor){chooseFjord(Number(b.dataset.fjordAnchor));return;}if(b.dataset.fjordRadius){S.radius=Number(b.dataset.fjordRadius);S.fjordAll=false;drawFjord();return;}if(b.dataset.supplierCategory){S.supplierCategory=b.dataset.supplierCategory;drawFjord();return;}if(b.dataset.fjordHealth){S.fjordHealth=b.dataset.fjordHealth;drawFjord();return;}if(b.dataset.view){go(b.dataset.view);return;}if(b.dataset.site){selectSite(Number(b.dataset.site));return;}if(b.dataset.boat){selectBoat(Number(b.dataset.boat));return;}if(b.dataset.favorite){toggleFavorite(Number(b.dataset.favorite));return;}if(b.dataset.filter){if(b.dataset.filter==='redarea')S.layers.areas=true;if(b.dataset.filter==='disease'){S.layers.pd=true;S.layers.ila=true;}if(S.view==='fartoy')S.boatType=b.dataset.filter;else if(S.view==='hendingar')S.eventType=b.dataset.filter;else S.filter=b.dataset.filter;S.selected=null;S.boat=null;S.limit=sidelengd();draw();return;}if(b.dataset.base){S.base=b.dataset.base;setBase();drawMapLayers();document.querySelectorAll('[data-base]').forEach(x=>{x.classList.toggle('active',x.dataset.base===S.base);x.setAttribute('aria-pressed',String(x.dataset.base===S.base));});return;}if(b.dataset.zoom){if(b.dataset.zoom==='in')map?.zoomIn();if(b.dataset.zoom==='out')map?.zoomOut();if(b.dataset.zoom==='fit')fitMap();return;}if(b.dataset.radius){S.radius=Number(b.dataset.radius);drawHeader();drawInspector();drawMapLayers();return;}switch(b.dataset.action){case 'fjord-map':showFjordMap();break;case 'fjord-more':S.fjordAll=true;drawFjord();break;case 'leverandor-opne':{const d=document.getElementById('leverandorInnhald');if(d){d.hidden=!d.hidden;b.setAttribute('aria-expanded',String(!d.hidden));b.classList.toggle('open',!d.hidden);}break;}case 'nabo-meir':{const d=document.getElementById('naboMeir');if(d){d.hidden=false;b.remove();}break;}case 'sources':go('kjelder');break;case 'reload':window.location.reload();break;case 'reset':reset();break;case 'clear-search':S.q='';$('search').value='';draw();break;case 'close-detail':S.selected=null;S.boat=null;history.replaceState(null,'','#'+S.view);drawInspector();drawMapLayers();break;case 'more':S.limit+=sidelengd();S.view==='anlegg'?drawTable():drawEvents();break;case 'export':exportCsv();break;case 'refresh-ais':await refreshAIS();break;case 'share':{const url=new URL(location.href);url.hash='anlegg/'+S.selected;try{await navigator.clipboard.writeText(url.href);toast('Lenka til anlegget er kopiert.');}catch{history.replaceState(null,'',url.href);toast('Lenka ligg no i adresselinja og kan delast.');}break;}}});
document.addEventListener('change',e=>{if(e.target.id==='fjord-anchor'){chooseFjord(Number(e.target.value));return;}if(e.target.id==='region'){S.fjordMap=false;S.region=e.target.value?Number(e.target.value):null;save('oppdretter.po',S.region);S.selected=null;S.boat=null;S.limit=sidelengd();draw();fitMap();}if(e.target.dataset.layer){S.layers[e.target.dataset.layer]=e.target.checked;if(e.target.dataset.layer==='boats')S.boatsValt=e.target.checked;drawMapLayers();}if(e.target.id==='segment'){S.segment=e.target.value;drawEvents();}});
$('search').addEventListener('input',e=>{clearTimeout(timer);const q=e.target.value;timer=setTimeout(()=>{S.q=q.trim();S.limit=sidelengd();S.selected=null;S.boat=null;draw();if(S.q&&S.view!=='fjord')fitMap();},220);});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();$('search').focus();}if(e.key==='Escape'){S.selected=null;S.boat=null;drawInspector();drawMapLayers();}});
window.addEventListener('online',drawNotice);window.addEventListener('offline',drawNotice);/* Lukk og opne appen er ikkje noko ein ber folk gjere. Gi dei ein knapp. */
window.addEventListener('oppdretter:update',()=>toast('Ei ny utgåve er klar.',{tekst:'Oppdater',handling:()=>(window.oppdretterOppdater||(()=>location.reload()))()}));
let opneVedLasting=null,ukjentAnlegg=null;
/* Ei lenkje til eit anlegg ma alltid vinne over startvisinga. Da eg gjorde
   Min fjord til start, sette #anlegg/<nr> framleis berre S.selected, og
   fjorden vann. Lenkjer til anlegg slutta a virke same dag. */
const hash=location.hash.slice(1);if(hash.startsWith('anlegg/')){const l=byId.get(Number(hash.split('/')[1]));if(l){S.view='kart';S.selected=l.n;S.center={lat:l.la,lng:l.lo,zoom:11};opneVedLasting=l.n;}
 /* Eit lokalitetsnummer som ikkje finst gav Min fjord utan eit ord. */
 else{ukjentAnlegg=Number(hash.split('/')[1]);}}else if(hash.startsWith('fartoy/')){const f=vessels.find(f=>f.m===Number(hash.split('/')[1]));if(f){S.view='fartoy';S.boat=f.m;S.center={lat:f.la,lng:f.lo,zoom:11};}}else if(nav.some(n=>n[0]===hash))S.view=hash;
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();go('kart');});
/* Appen bytte adresse ved kvart fanebyte, men lytta aldri pa at adressa
   endra seg. To ting var difor i stykke pa telefon: ei delt lenkje gjorde
   ingenting dersom appen alt var open, og tilbake-knappen gjekk rett ut av
   appen i staden for til forrige fane. Her tolkar vi adressa pa nytt. */
window.addEventListener('hashchange',()=>{
  /* Fyrste tilbake-trykket forer til inga adresse i det heile, ikkje til ei
     fane. Utan dette stod visinga att pa Hendingar medan adressa var tom,
     og brukaren opplevde at tilbake ikkje gjorde noko. Tom adresse er
     startvisinga, som er den same som S.view er sett til ved oppstart. */
  const h=location.hash.slice(1)||'fjord';
  if(h.startsWith('anlegg/')){const n=Number(h.split('/')[1]);
    if(byId.has(n)){selectSite(n);return;}
    toast('Fann ikkje anlegg '+n+'. Det kan vere nedlagt eller teke ut av registeret.');return;}
  if(h.startsWith('fartoy/')){const m=Number(h.split('/')[1]);
    if(vessels.some(f=>f.m===m)){selectBoat(m);return;}
    toast('Fann ikkje fartoy '+m+'.');return;}
  /* go() skriv adressa sjolv. Hadde vi kalla han her, ville han skrive same
     adresse om att og om att medan brukaren held tilbake-knappen inne. */
  if(nav.some(n=>n[0]===h)&&h!==S.view){S.view=h;S.selected=null;S.boat=null;
    S.q='';$('search').value='';S.filter='all';S.limit=sidelengd();
    draw();window.scrollTo({top:0,behavior:'instant'});}
});
draw();
/* Pa telefon ligg detaljpanelet 1220 px nede og skjermen er 812 px hog.
   Ei lenkje til eit anlegg skal vise anlegget, ikkje framsida. */
/* Kartet kallar invalidateSize og fitBounds etter teikning, og det rullar
   sida tilbake til toppen. Difor to forsok: eitt med ein gong og eitt etter
   at kartet har sett seg. */
if(ukjentAnlegg!==null)setTimeout(()=>toast('Fann ikkje anlegg '+ukjentAnlegg+'. Det kan vere nedlagt eller teke ut av registeret.'),600);
if(opneVedLasting!==null&&window.innerWidth<=720){
 const rullTilPanel=()=>{const e=document.getElementById('inspector');
  if(e)window.scrollTo({top:window.scrollY+e.getBoundingClientRect().top-8,behavior:'instant'});};
 requestAnimationFrame(rullTilPanel);
 setTimeout(rullTilPanel,450);
}
setInterval(()=>{drawNotice();if(S.view==='kart'||S.view==='fartoy')drawMetrics();},60000);
})();
