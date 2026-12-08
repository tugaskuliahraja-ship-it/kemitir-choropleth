/* WebGIS Kemitir — peta publik. Hanya membaca poligon dan statistik wilayah. */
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
let map=null, layers={}, data={}, stats=null, level='RT', pending=null, fitted=false, base=null, opacity=.72, highlight=null, legendEl=null;
function status(s=''){$('map-status').textContent=s;}
function closeMenus(){for(const id of ['layer','legend']){$('popover-'+id).classList.add('hidden');$('btn-'+id+'-menu').classList.remove('active');$('btn-'+id+'-menu').setAttribute('aria-expanded','false');}}
function switchTab(target){
 document.querySelectorAll('.tab-btn').forEach(b=>{const on=b.dataset.target===target;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 document.querySelectorAll('.view-section').forEach(v=>v.classList.toggle('hidden',v.id!==target));
 $('map-nav-tools').classList.toggle('hidden',target!=='map-view');closeMenus();
 if(target==='map-view')requestAnimationFrame(()=>{if(!map){status('Pustaka peta belum tersedia. Periksa koneksi internet dan muat ulang halaman.');return;}map.invalidateSize();if(pending)applyRegion();else if(!fitted&&layers.RT)resetExtent();});
}
window.openKemitirRegion=(rw='all',rt='all')=>{pending={rw,rt};switchTab('map-view');};
for(const b of document.querySelectorAll('.tab-btn'))b.addEventListener('click',()=>switchTab(b.dataset.target));
$('btn-to-map').addEventListener('click',()=>switchTab('map-view'));$('btn-to-method').addEventListener('click',()=>switchTab('method-view'));
for(const id of ['layer','legend']){$('btn-'+id+'-menu').setAttribute('aria-expanded','false');$('btn-'+id+'-menu').addEventListener('click',e=>{e.stopPropagation();const show=$('popover-'+id).classList.contains('hidden');closeMenus();if(show){$('popover-'+id).classList.remove('hidden');$('btn-'+id+'-menu').classList.add('active');$('btn-'+id+'-menu').setAttribute('aria-expanded','true');}});}
document.addEventListener('click',e=>{if(!e.target.closest('.dropdown-wrapper'))closeMenus();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();});
const read=async f=>{const r=await fetch('data/'+f);if(!r.ok)throw Error(f+' HTTP '+r.status);return r.json();};
function styleFor(f,l){return {fillColor:color(f.properties['Kelas ISE '+l]),color:'#ffffff',weight:l==='RW'?2.5:2,opacity:1,fillOpacity:opacity};}
function clearHighlight(){if(highlight){const {l,feature}=highlight;layers[l]?.resetStyle(feature);highlight=null;} }
function updateLegend(){if(legendEl)legendEl.innerHTML='<b>Stratifikasi tingkat '+level+'</b>'+classes.map((c,i)=>`<div><i style="background:${colors[i]}"></i>${c}</div>`).join('')+'<small>Kelas relatif wilayah; bukan status kemiskinan.</small>';}
function setLevel(l){if(!layers[l])return;clearHighlight();map.closePopup();level=l;for(const k of ['RT','RW'])if(layers[k]){if(k===l)map.addLayer(layers[k]);else map.removeLayer(layers[k]);}$('toggle-rt').checked=l==='RT';$('toggle-rw').checked=l==='RW';updateLegend();}
function resetExtent(){if(!map||!layers.RT)return;clearHighlight();map.closePopup();$('search-input').value='';status();map.fitBounds(layers.RT.getBounds(),{padding:[25,25],maxZoom:17});fitted=true;}
function popup(p,l){
 const key=p['KODE '+l],s=l==='RT'?stats?.rt[key]:stats?.rw[key];const n=s?.n??0, pop=Number(p.JUMLAH_KK),cls=p['Kelas ISE '+l];
 const boxes=[['Jumlah KK',fmt(p.JUMLAH_KK)],['Sampel',fmt(n)],['Cakupan sampel',pop>0?fmt(n/pop*100,1)+'%':'—'],['Luas',fmt(p[l==='RT'?'LUAS Ha':'Luas_ha'],3)+' ha'],['ISE wilayah',fmt(p['ISE_'+l+'_X'],3)],['Kelas wilayah',cls]];
 const dist=s?.counts?'<div class="kp-distribution"><b>Distribusi strata sampel RW</b>'+classes.map((c,i)=>`<div class="kp-row"><span>${c}</span><strong>${s.counts[i]} KK</strong><span class="kp-track"><i style="width:${n?s.counts[i]/n*100:0}%;background:${colors[i]}"></i></span></div>`).join('')+'</div>':'<p class="kp-note">Distribusi rinci tersedia pada tingkat RW untuk menjaga kerahasiaan kelompok sampel kecil.</p>';
 return `<div class="kemitir-popup"><div class="kp-header"><div class="kp-badge-dot" style="background:${color(cls)}"></div><div><div class="kp-title">${esc(l==='RT'?rtLabel(key):rwLabel(key))}</div><div class="kp-subtitle">Desa Kemitir · ${esc(p.DUSUN)}</div></div></div><div class="kp-grid">${boxes.map(([a,b])=>`<div class="kp-box"><span class="kp-label">${esc(a)}</span><span class="kp-value">${esc(b)}</span></div>`).join('')}</div>${dist}<p class="kp-note">ISE wilayah menggunakan nilai asli hasil pengolahan. Jumlah sampel berdasarkan atribut wilayah pada data survei.</p></div>`;
}
function makeLayer(l){return L.geoJSON(data[l],{style:f=>styleFor(f,l),onEachFeature:(f,feature)=>{
 const p=f.properties;feature.bindTooltip(l==='RT'?rtLabel(p['KODE RT']):rwLabel(p['KODE RW']),{permanent:true,direction:'center',className:'rt-permanent-label'});
 feature.bindPopup(()=>popup(p,l),{className:'custom-leaflet-popup',maxWidth:340,minWidth:220});
 feature.on({mouseover:()=>feature.setStyle({color:'#fde047',weight:3.5,fillOpacity:Math.min(1,opacity+.12)}),mouseout:()=>{if(highlight?.feature!==feature)layers[l].resetStyle(feature);},click:()=>{clearHighlight();highlight={l,feature};feature.setStyle({color:'#fde047',weight:4});}});
 }});}
function focus(features,open=true){if(!features.length)return false;clearHighlight();map.closePopup();const bounds=L.latLngBounds([]);for(const f of features)bounds.extend(f.getBounds());if(!bounds.isValid())return false;map.fitBounds(bounds,{padding:[50,50],maxZoom:17});fitted=true;if(features.length===1&&open){const f=features[0];highlight={l:level,feature:f};f.setStyle({color:'#fde047',weight:4});f.openPopup();}return true;}
function applyRegion(){if(!pending||!layers.RT||!layers.RW)return;const {rw,rt}=pending;pending=null;const l=rt!=='all'||rw==='all'?'RT':'RW';setLevel(l);$('search-input').value='';status();const fs=[];layers[l].eachLayer(f=>{const p=f.feature.properties;if(rt!=='all'?p['KODE RT']===rt:rw==='all'||p['KODE RW']===rw)fs.push(f);});focus(fs);}
function search(){if(!layers.RT||!layers.RW){status('Data wilayah belum siap.');return;}const q=$('search-input').value.trim().toUpperCase();if(!q){clearHighlight();map.closePopup();status();return;}const rt=q.match(/RT\s*0*(\d+)/),rw=q.match(/RW\s*0*(\d+)/);if(!rt&&!rw){status('Gunakan format RW 02 atau RT 03 RW 02.');return;}const r=rw?'RW'+rw[1].padStart(2,'0'):null,t=rt?'RT'+rt[1].padStart(2,'0'):null;const l=t?'RT':'RW';setLevel(l);const matches=[];layers[l].eachLayer(f=>{const p=f.feature.properties;if((!r||p['KODE RW']===r)&&(!t||String(p['KODE RT']).endsWith('_'+t)))matches.push(f);});if(!focus(matches))status('Wilayah tidak ditemukan. Periksa nomor RT/RW.');else status(matches.length>1?`${matches.length} wilayah ditemukan. Tambahkan nomor RW untuk mempersempit pencarian.`:'');}
function control(pos,create){const c=L.control({position:pos});c.onAdd=()=>{const el=create();L.DomEvent.disableClickPropagation(el);L.DomEvent.disableScrollPropagation(el);return el;};c.addTo(map);return c;}
async function initMap(){
 if(typeof L==='undefined'){status('Leaflet tidak dapat dimuat. Periksa koneksi internet.');return;}
 map=L.map('map',{zoomControl:false}).setView([-7.21,110.28],15);L.control.zoom({position:'topright'}).addTo(map);L.control.scale({position:'bottomleft',imperial:false,metric:true}).addTo(map);
 const bases={satellite:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Tiles © Esri, Maxar, Earthstar Geographics',maxZoom:19}),street:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}),light:L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{attribution:'© OpenStreetMap contributors © CARTO',subdomains:'abcd',maxZoom:19})};
 function setBase(k){if(!bases[k])return;if(base)map.removeLayer(base);base=bases[k];base.addTo(map);base.bringToBack();}
 setBase('satellite');document.querySelectorAll('input[name="basemap"]').forEach(e=>e.addEventListener('change',()=>{if(e.checked)setBase(e.value);}));
 control('topright',()=>{const el=L.DomUtil.create('div','leaflet-bar');const button=(text,title,fn)=>{const b=document.createElement('button');b.type='button';b.className='map-tool';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;el.append(b);};button('⌂','Kembali ke seluruh desa',resetExtent);button('⛶','Layar penuh',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('map-view').requestFullscreen)await $('map-view').requestFullscreen();else status('Layar penuh tidak didukung peramban ini.');}catch{status('Layar penuh tidak dapat diaktifkan.');}});return el;});
 control('topright',()=>{const el=L.DomUtil.create('div','map-north');el.setAttribute('aria-label','Arah utara');el.innerHTML='U<svg viewBox="0 0 25 36" aria-hidden="true"><path d="M12.5 2 L2 30 L12.5 24 L23 30 Z" fill="#0f172a"/><path d="M12.5 2 L12.5 24 L23 30 Z" fill="#94a3b8"/></svg>';return el;});
 control('bottomright',()=>{legendEl=L.DomUtil.create('div','map-legend-fixed');updateLegend();return legendEl;});
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>map.invalidateSize()));
 $('toggle-rt').addEventListener('change',()=>{if($('toggle-rt').checked)setLevel('RT');});$('toggle-rw').addEventListener('change',()=>{if($('toggle-rw').checked)setLevel('RW');});
 $('map-opacity').addEventListener('input',e=>{opacity=1-Number(e.target.value)/100;$('opacity-value').textContent=e.target.value+'%';for(const l of Object.keys(layers))layers[l].eachLayer(f=>f.setStyle({fillOpacity:opacity}));});
 $('search-input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search();}});
 $('search-input').addEventListener('input',()=>{if(!$('search-input').value.trim()){clearHighlight();map.closePopup();status();}});
 try{[data.RT,data.RW,stats]=await Promise.all([read('Cloropleth_RT.geojson'),read('Cloropleth_RW.geojson'),read('Statistik_Publik.json')]);layers.RT=makeLayer('RT');layers.RW=makeLayer('RW');setLevel('RT');if(!$('map-view').classList.contains('hidden')){map.invalidateSize();pending?applyRegion():resetExtent();}}catch(e){console.error('Peta:',e);status('Data peta gagal dimuat. Pastikan folder data lengkap dan jalankan melalui Live Server.');}
}
initMap();
})();
