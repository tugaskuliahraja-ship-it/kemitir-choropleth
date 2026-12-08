/* WebGIS Kemitir — versi internal. Memuat identitas dan koordinat rumah asli. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const classes=['Sangat Rendah','Rendah','Sedang','Tinggi','Sangat Tinggi'];
const colors=['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'];
const color=k=>colors[classes.findIndex(c=>c.toLowerCase()===String(k??'').trim().toLowerCase())]||'#cbd5e1';
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const rwLabel=k=>String(k??'').replace(/RW\s*0*(\d+)/i,(_,n)=>'RW '+n.padStart(2,'0'));
const rtLabel=k=>String(k??'').replace(/RW0*(\d+)_RT0*(\d+)/i,(_,r,t)=>'RT '+t.padStart(2,'0')+' · RW '+r.padStart(2,'0'));
let map=null, layers={}, data={}, stats=null, pending=null, fitted=false, base=null, opacity=.72, highlight=null, pointLayer=null, pointMode=null;
function status(s=''){$('map-status').textContent=s;}
function closeMenus(){for(const id of ['layer','legend']){$('popover-'+id).classList.add('hidden');$('btn-'+id+'-menu').classList.remove('active');$('btn-'+id+'-menu').setAttribute('aria-expanded','false');}}
function switchTab(target){
 document.querySelectorAll('.tab-btn').forEach(b=>{const on=b.dataset.target===target;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 document.querySelectorAll('.view-section').forEach(v=>v.classList.toggle('hidden',v.id!==target));
 $('map-nav-tools').classList.toggle('hidden',target!=='map-view');closeMenus();
 if(target==='map-view')requestAnimationFrame(()=>{if(!map){status('Pustaka peta belum tersedia. Periksa koneksi internet dan muat ulang halaman.');return;}map.invalidateSize();if(pending)applyRegion();else if(!fitted)resetExtent();});
}
window.openKemitirRegion=(rw='all',rt='all')=>{pending={rw,rt};switchTab('map-view');};
for(const b of document.querySelectorAll('.tab-btn'))b.addEventListener('click',()=>switchTab(b.dataset.target));
$('btn-to-map').addEventListener('click',()=>switchTab('map-view'));$('btn-to-method').addEventListener('click',()=>switchTab('method-view'));
for(const id of ['layer','legend']){$('btn-'+id+'-menu').setAttribute('aria-expanded','false');$('btn-'+id+'-menu').addEventListener('click',e=>{e.stopPropagation();const show=$('popover-'+id).classList.contains('hidden');closeMenus();if(show){$('popover-'+id).classList.remove('hidden');$('btn-'+id+'-menu').classList.add('active');$('btn-'+id+'-menu').setAttribute('aria-expanded','true');}});}
document.addEventListener('click',e=>{if(!e.target.closest('.dropdown-wrapper'))closeMenus();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();});
const read=async f=>{const r=await fetch('data/'+f,{cache:'no-store'});if(!r.ok)throw Error(f+' HTTP '+r.status);return r.json();};
function active(l){const target=l==='POINTS'?pointLayer:layers[l];return !!(map&&target&&map.hasLayer(target));}
function styleFor(f,l){
 const outline=l==='RW'&&active('RT')&&active('RW');
 return {fillColor:color(f.properties['Kelas ISE '+l]),color:outline?'#fbbf24':'#ffffff',weight:outline?3:l==='RW'?2.5:2,opacity:1,fillOpacity:outline?0:opacity,fill:!outline,dashArray:outline?'7 4':null};
}
function clearHighlight(){if(highlight){const {l,feature}=highlight;layers[l]?.resetStyle(feature);highlight=null;} }
const houseSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="#ef4444" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`;
// Legenda tunggal di menu atas. Menyesuaikan semua layer aktif.
function updateLegend(){
 const rt=active('RT'),rw=active('RW'),points=active('POINTS');
 let html='<span class="popover-heading">LEGENDA PETA</span>';
 if(rt||rw){
  const title=rt?'Stratifikasi tingkat RT':'Stratifikasi tingkat RW';
  html+=`<b>${title}</b><ul class="legend-list">${classes.map((c,i)=>`<li><span class="swatch" style="background:${colors[i]}"></span>${c}</li>`).join('')}</ul><p class="map-small-note">Kelas relatif wilayah; bukan status kemiskinan.</p>`;
 }
 if(rt&&rw)html+='<hr class="popover-divider"><ul class="legend-list"><li><span class="swatch" style="background:transparent;border:2px dashed #b45309"></span>Batas RW (garis kuning putus-putus pada peta)</li></ul><p class="map-small-note">Warna isian menunjukkan kelas RT. Nonaktifkan RT untuk melihat kelas RW.</p>';
 if(points){
  if(rt||rw)html+='<hr class="popover-divider">';
  html+=`<ul class="legend-list"><li><span class="house-legend-icon">${houseSvg}</span>Titik Sampel Rumah</li></ul>`;
  if(pointMode==='representative')html+='<p class="map-small-note">Titik representatif, bukan lokasi rumah sebenarnya.</p>';
 }
 if(!rt&&!rw&&!points)html+='<p class="map-small-note">Tidak ada layer data aktif.</p>';
 $('popover-legend').innerHTML=html;
}
function refreshLayers(){
 for(const l of ['RT','RW'])if(layers[l])layers[l].eachLayer(f=>layers[l].resetStyle(f));
 $('map-opacity').disabled=!(active('RT')||active('RW'));
 updateLegend();
}
// Checkbox independen: tidak mematikan layer lain.
function setLayer(l,on){
 const target=l==='POINTS'?pointLayer:layers[l];
 const id=l==='POINTS'?'toggle-points':'toggle-'+l.toLowerCase();
 if(!target){$(id).checked=false;return;}
 clearHighlight();map.closePopup();
 if(on&&!map.hasLayer(target))map.addLayer(target);
 if(!on&&map.hasLayer(target))map.removeLayer(target);
 $(id).checked=map.hasLayer(target);
 refreshLayers();
}
function resetExtent(){const target=layers.RT||layers.RW||pointLayer;if(!map||!target)return;clearHighlight();map.closePopup();$('search-input').value='';status();const bounds=target.getBounds();if(bounds.isValid()){map.fitBounds(bounds,{padding:[25,25],maxZoom:17});fitted=true;}}
function popup(p,l){
 const key=p['KODE '+l],s=l==='RT'?stats?.rt?.[key]:stats?.rw?.[key];const n=s?.n??null, pop=Number(p.JUMLAH_KK),cls=p['Kelas ISE '+l];
 const boxes=[['Jumlah KK',fmt(p.JUMLAH_KK)],['Sampel',fmt(n)],['Cakupan sampel',pop>0&&n!=null?fmt(n/pop*100,1)+'%':'—'],['Luas',fmt(p[l==='RT'?'LUAS Ha':'Luas_ha'],3)+' ha'],['ISE wilayah',fmt(p['ISE_'+l+'_X'],3)],['Kelas wilayah',cls]];
 const dist=s?.counts?'<div class="kp-distribution"><b>Distribusi strata sampel RW</b>'+classes.map((c,i)=>`<div class="kp-row"><span>${c}</span><strong>${s.counts[i]} KK</strong><span class="kp-track"><i style="width:${n?s.counts[i]/n*100:0}%;background:${colors[i]}"></i></span></div>`).join('')+'</div>':'<p class="kp-note">Distribusi rinci tersedia pada tingkat RW untuk menjaga kerahasiaan kelompok sampel kecil.</p>';
 return `<div class="kemitir-popup"><div class="kp-header"><div class="kp-badge-dot" style="background:${color(cls)}"></div><div><div class="kp-title">${esc(l==='RT'?rtLabel(key):rwLabel(key))}</div><div class="kp-subtitle">Desa Kemitir · ${esc(p.DUSUN)}</div></div></div><div class="kp-grid">${boxes.map(([a,b])=>`<div class="kp-box"><span class="kp-label">${esc(a)}</span><span class="kp-value">${esc(b)}</span></div>`).join('')}</div>${dist}<p class="kp-note">ISE wilayah menggunakan nilai asli hasil pengolahan. Jumlah sampel berdasarkan atribut wilayah pada data survei.</p></div>`;
}
function makeLayer(l){return L.geoJSON(data[l],{pane:l==='RT'?'rtPolygons':'rwPolygons',style:f=>styleFor(f,l),onEachFeature:(f,feature)=>{
 const p=f.properties;feature.bindTooltip(l==='RT'?rtLabel(p['KODE RT']):rwLabel(p['KODE RW']),{permanent:true,direction:'center',className:'rt-permanent-label'});
 feature.bindPopup(()=>popup(p,l),{className:'custom-leaflet-popup',maxWidth:340,minWidth:220});
 feature.on({mouseover:()=>feature.setStyle({color:'#fde047',weight:3.5,fillOpacity:l==='RW'&&active('RT')&&active('RW')?0:Math.min(1,opacity+.12)}),mouseout:()=>{if(highlight?.feature!==feature)layers[l].resetStyle(feature);},click:()=>{clearHighlight();highlight={l,feature};feature.setStyle({color:'#fde047',weight:4});}});
 }});}
function focus(features,l,open=true){if(!features.length)return false;clearHighlight();map.closePopup();const bounds=L.latLngBounds([]);for(const f of features)bounds.extend(f.getBounds());if(!bounds.isValid())return false;map.fitBounds(bounds,{padding:[50,50],maxZoom:17});fitted=true;if(features.length===1&&open){const f=features[0];highlight={l,feature:f};f.setStyle({color:'#fde047',weight:4});f.openPopup();}return true;}
function applyRegion(){if(!pending||!layers.RT||!layers.RW)return;const {rw,rt}=pending;pending=null;const l=rt!=='all'||rw==='all'?'RT':'RW';setLayer(l,true);$('search-input').value='';status();const fs=[];layers[l].eachLayer(f=>{const p=f.feature.properties;if(rt!=='all'?p['KODE RT']===rt:rw==='all'||p['KODE RW']===rw)fs.push(f);});focus(fs,l);}
function search(){if(!layers.RT||!layers.RW){status('Data wilayah belum siap.');return;}const q=$('search-input').value.trim().toUpperCase();if(!q){clearHighlight();map.closePopup();status();return;}const rt=q.match(/RT\s*0*(\d+)/),rw=q.match(/RW\s*0*(\d+)/);if(!rt&&!rw){status('Gunakan format RW 02 atau RT 03 RW 02.');return;}const r=rw?'RW'+rw[1].padStart(2,'0'):null,t=rt?'RT'+rt[1].padStart(2,'0'):null;const l=t?'RT':'RW';setLayer(l,true);const matches=[];layers[l].eachLayer(f=>{const p=f.feature.properties;if((!r||p['KODE RW']===r)&&(!t||String(p['KODE RT']).endsWith('_'+t)))matches.push(f);});if(!focus(matches,l))status('Wilayah tidak ditemukan. Periksa nomor RT/RW.');else status(matches.length>1?`${matches.length} wilayah ditemukan. Tambahkan nomor RW untuk mempersempit pencarian.`:'');}
function control(pos,create){const c=L.control({position:pos});c.onAdd=()=>{const el=create();L.DomEvent.disableClickPropagation(el);L.DomEvent.disableScrollPropagation(el);return el;};c.addTo(map);return c;}

// Pop-up identitas mengikuti desain awal (data asli untuk akses internal).
function pointPopup(p){
 const num=(v)=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))?'—':Number(v).toFixed(3);
 const format=(v,prefix)=>{const s=String(v??'');const m=s.match(new RegExp(prefix+'\\s*0*(\\d+)','i'))||s.match(/^0*(\d+)$/);return m?prefix+' '+m[1].padStart(2,'0'):(s||'—');};
  const boxes=[['ID Rumah',p.ID_RUMAH],['Pemilik',p.PEMILIK],['RT',format(p.RT,'RT')],['RW',format(p.RW,'RW')],['Dusun',p.DUSUN],['Easting (m)',num(p.EASTING)],['Northing (m)',num(p.NORTHING)]];
  return `<div class="kemitir-popup"><div class="kp-header"><div class="kp-badge-dot" style="background:#ef4444;"></div><div><div class="kp-title">Desa Kemitir</div><div class="kp-subtitle">Kec. Sumowono, Semarang</div></div></div><div class="kp-grid">${boxes.map(([label,value])=>`<div class="kp-box"${label==='Dusun'?' style="grid-column:span 2;"':''}><span class="kp-label">${esc(label)}</span><span class="kp-value"${label.endsWith('(m)')?' style="font-size:13.5px;"':''}>${esc(value)}</span></div>`).join('')}</div></div>`;
}
// Cari data asli dengan dua nama yang pernah digunakan, bukan titik representatif.
async function readOriginalPoints(){
 const required=['ID_RUMAH','PEMILIK','RT','RW','DUSUN','EASTING','NORTHING'];
 const errors=[];
 for(const file of ['Titik_Sample.geojson','Titik_Rumah_Asli.geojson']){
  try{
   const collection=await read(file);
   if(collection.mode==='representative')throw Error('berisi titik representatif, bukan data asli');
   if(collection.type!=='FeatureCollection'||!Array.isArray(collection.features)||!collection.features.length)throw Error('FeatureCollection kosong atau tidak sah');
   if(!collection.features.every(f=>f.geometry?.type==='Point'&&Array.isArray(f.geometry.coordinates)&&f.geometry.coordinates.length>=2&&f.geometry.coordinates.slice(0,2).every(Number.isFinite)&&Math.abs(f.geometry.coordinates[0])<=180&&Math.abs(f.geometry.coordinates[1])<=90&&required.every(k=>Object.prototype.hasOwnProperty.call(f.properties??{},k))))throw Error('koordinat atau atribut identitas rumah tidak lengkap');
   return collection;
  }catch(e){errors.push(file+': '+e.message);}
 }
 throw Error(errors.join(' | '));
}
async function initPoints(){
 const toggle=$('toggle-points'), note=$('point-layer-note');
 try{
  const collection=await readOriginalPoints();
  pointMode='original';
  if(!map.getPane('samplePoints'))map.createPane('samplePoints');
  map.getPane('samplePoints').style.zIndex=640;
  const houseIcon=L.divIcon({className:'house-marker-icon',iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-10],html:houseSvg});
  pointLayer=L.geoJSON(collection,{pointToLayer:(f,latlng)=>L.marker(latlng,{icon:houseIcon,pane:'samplePoints'}),onEachFeature:(f,m)=>m.bindPopup(()=>pointPopup(f.properties),{className:'custom-leaflet-popup',maxWidth:320,minWidth:220})});
  $('point-layer-label').textContent='Titik Sampel Rumah';
  note.textContent='';note.classList.add('hidden');
  $('method-point-note').textContent='Titik sampel menunjukkan lokasi rumah hasil survei dan informasi identitas untuk penggunaan internal.';
  $('method-data-note').textContent='Versi internal memuat lokasi dan identitas rumah hasil survei. Data individu tidak untuk dipublikasikan tanpa dasar yang sah dan perlindungan yang sesuai.';
  toggle.addEventListener('change',()=>setLayer('POINTS',toggle.checked));
  toggle.disabled=false;
  setLayer('POINTS',toggle.checked);
 }catch(e){
  console.error('Titik sampel:',e);note.classList.remove('hidden');
  note.textContent='Data rumah asli belum dapat dimuat. '+e.message;
  toggle.disabled=true;toggle.checked=false;refreshLayers();
 }
}

async function initMap(){
 if(typeof L==='undefined'){status('Leaflet tidak dapat dimuat. Periksa koneksi internet.');return;}
 map=L.map('map',{zoomControl:false}).setView([-7.21,110.28],15);map.createPane('rtPolygons');map.getPane('rtPolygons').style.zIndex=410;map.createPane('rwPolygons');map.getPane('rwPolygons').style.zIndex=420;L.control.zoom({position:'topright'}).addTo(map);L.control.scale({position:'bottomleft',imperial:false,metric:true}).addTo(map);
 const bases={satellite:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Tiles © Esri, Maxar, Earthstar Geographics',maxZoom:19}),street:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19})};
 function setBase(k){if(!bases[k])return;if(base)map.removeLayer(base);base=bases[k];base.addTo(map);base.bringToBack();}
 setBase('satellite');document.querySelectorAll('input[name="basemap"]').forEach(e=>e.addEventListener('change',()=>{if(e.checked)setBase(e.value);}));
 control('topright',()=>{const el=L.DomUtil.create('div','leaflet-bar');const button=(text,title,fn)=>{const b=document.createElement('button');b.type='button';b.className='map-tool';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;el.append(b);};button('⌂','Kembali ke seluruh desa',resetExtent);button('⛶','Layar penuh',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status('Layar penuh tidak didukung peramban ini.');}catch{status('Layar penuh tidak dapat diaktifkan.');}});return el;});
 control('topright',()=>{const el=L.DomUtil.create('div','map-north');el.setAttribute('aria-label','Arah utara');el.innerHTML='U<svg viewBox="0 0 25 36" aria-hidden="true"><path d="M12.5 2 L2 30 L12.5 24 L23 30 Z" fill="#0f172a"/><path d="M12.5 2 L12.5 24 L23 30 Z" fill="#94a3b8"/></svg>';return el;});
 updateLegend();
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>map.invalidateSize()));
 $('toggle-rt').addEventListener('change',()=>setLayer('RT',$('toggle-rt').checked));$('toggle-rw').addEventListener('change',()=>setLayer('RW',$('toggle-rw').checked));
 $('map-opacity').addEventListener('input',e=>{opacity=1-Number(e.target.value)/100;$('opacity-value').textContent=e.target.value+'%';refreshLayers();});
 $('search-input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search();}});
 $('search-input').addEventListener('input',()=>{if(!$('search-input').value.trim()){clearHighlight();map.closePopup();status();}});
 // Setiap sumber dimuat mandiri: kegagalan satu file tidak mematikan layer lainnya.
 const errors=[];
 const loadPolygon=async l=>{
  const file='Cloropleth_'+l+'.geojson';
  try{
   const collection=await read(file);
   if(collection.type!=='FeatureCollection'||!Array.isArray(collection.features)||!collection.features.length)throw Error('GeoJSON kosong atau tidak sah');
   data[l]=collection;layers[l]=makeLayer(l);
   const toggle=$('toggle-'+l.toLowerCase());toggle.disabled=false;
   setLayer(l,toggle.checked);
  }catch(e){console.error(file,e);errors.push(file+': '+e.message);$('toggle-'+l.toLowerCase()).checked=false;}
 };
 await Promise.all([
  loadPolygon('RT'),loadPolygon('RW'),initPoints(),
  read('Statistik_Publik.json').then(s=>{stats=s;}).catch(e=>{console.error('Statistik:',e);errors.push('Statistik_Publik.json: '+e.message);})
 ]);
 refreshLayers();
 if(!$('map-view').classList.contains('hidden')){map.invalidateSize();if(pending&&layers.RT&&layers.RW)applyRegion();else if(!fitted)resetExtent();}
 if(errors.length)status('Sebagian data belum dimuat: '+errors.join(' | '));

}
initMap();
})();
