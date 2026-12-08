/* Dashboard Overview: membaca GeoJSON yang sama dengan halaman Peta.
   Tidak mengubah data atau menghitung ulang kelas ISE. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const classes = ['Sangat Rendah','Rendah','Sedang','Tinggi','Sangat Tinggi'];
  const colors = ['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'];
  const params = [['SK_PEND','Pendidikan'],['SK_KERJA','Penghidupan'],['SK_HUNI','Kondisi hunian'],['SK_ASET','Kepemilikan aset'],['SK_INFRA','Infrastruktur dasar']];
  const state = {stats:null, rt:[], rw:[]};
  const format = (n,d=2) => n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
  const num = v => v == null || String(v).trim()==='' ? null : Number.isFinite(Number(v)) ? Number(v) : null;
  const classIndex = v => {const k=String(v??'').trim().toLowerCase();const short=['sr','r','s','t','st'].indexOf(k);return short>=0?short:classes.findIndex(c=>c.toLowerCase()===k);};
  const rwKey = v => {const m=String(v??'').match(/(?:RW\s*0*)?(\d+)/i);return m?'RW'+m[1].padStart(2,'0'):'';};
  const rwLabel = v => String(v).replace(/RW0*(\d+)/,'RW $1');
  const rtLabel = v => String(v).replace(/RW0*(\d+)_RT0*(\d+)/,'RT $2 · RW $1');
  const color = v => colors[classIndex(v)] || '#cbd5e1';
  const read = async file => {const r=await fetch(`data/${file}`);if(!r.ok)throw Error(`${file}: HTTP ${r.status}`);const j=await r.json();if(!Array.isArray(j.features))throw Error(`${file}: GeoJSON tidak valid`);return j.features;};
  const opt = (v,t) => {const e=document.createElement('option');e.value=v;e.textContent=t;return e;};
  const selected = () => ({rw:$('ov-rw').value,rt:$('ov-rt').value});
  const filteredRegion = (rw,rt) => state.rt.filter(f=>(rw==='all'||f.properties['KODE RW']===rw)&&(rt==='all'||f.properties['KODE RT']===rt));
  function populateRT(preferred='all') {
    const el=$('ov-rt'),rw=$('ov-rw').value;
    el.replaceChildren(opt('all','Seluruh RT'));
    state.rt.filter(f=>rw==='all'||f.properties['KODE RW']===rw).sort((a,b)=>a.properties['KODE RT'].localeCompare(b.properties['KODE RT'])).forEach(f=>{const k=f.properties['KODE RT'];el.append(opt(k,rtLabel(k)));});
    el.value=[...el.options].some(o=>o.value===preferred)?preferred:'all';
  }
  function setRegion(rw,rt='all') { $('ov-rw').value=rw;populateRT(rt);render(); }
  function bar(container,{label,value,ratio,fill='#2563eb',action,active=false,dot=false,title=''}) {
    const row=document.createElement(action?'button':'div');row.className='ov-bar-row';
    if(action){row.type='button';row.setAttribute('aria-pressed',String(active));row.addEventListener('click',action);}
    if(title)row.title=title;
    const head=document.createElement('span');head.className='ov-bar-head';
    const l=document.createElement('span');l.className='ov-bar-label';
    if(dot){const sw=document.createElement('i');sw.className='ov-dot';sw.style.background=fill;l.append(sw);}
    l.append(document.createTextNode(label));const val=document.createElement('strong');val.textContent=value;head.append(l,val);
    const track=document.createElement('span');track.className='ov-bar-track';track.setAttribute('aria-hidden','true');
    const f=document.createElement('span');f.className='ov-bar-fill';f.style.background=fill;f.style.width=`${Math.max(0,Math.min(100,ratio||0))}%`;track.append(f);row.append(head,track);container.append(row);
  }
  function empty(el,text){const p=document.createElement('p');p.className='ov-empty';p.textContent=text;el.append(p);}
  function preview(rw,rt){
    const svg=$('ov-preview');svg.replaceChildren();const ns='http://www.w3.org/2000/svg';
    const polys=f=>f.geometry?.type==='Polygon'?[f.geometry.coordinates]:f.geometry?.type==='MultiPolygon'?f.geometry.coordinates:[];
    const all=state.rt.flatMap(f=>polys(f).flatMap(p=>p.flatMap(r=>r)));
    if(!all.length)return;
    const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    const scale=Math.min(470/(xmax-xmin||1),250/(ymax-ymin||1));const ox=(520-(xmax-xmin)*scale)/2,oy=(300-(ymax-ymin)*scale)/2;
    const project=p=>[ox+(p[0]-xmin)*scale,oy+(ymax-p[1])*scale];
    const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e;};
    const labels=[];
    state.rt.forEach(f=>{
      const p=f.properties,key=p['KODE RT'],r=p['KODE RW'],cls=p['Kelas ISE RT'];
      const on=(rw==='all'||rw===r)&&(rt==='all'||rt===key);
      const d=polys(f).map(poly=>poly.map(ring=>ring.map((pt,i)=>`${i?'L':'M'}${project(pt).map(x=>x.toFixed(2)).join(' ')}`).join(' ')+' Z').join(' ')).join(' ');
      const path=el('path',{d,fill:color(cls),'fill-rule':'evenodd',opacity:on?1:.30,tabindex:0,role:'button','aria-label':`${rtLabel(key)}; ${cls}; ISE ${format(num(p.ISE_RT_X),3)}`});
      if(rt===key)path.classList.add('ov-selected');
      const title=el('title',{});title.textContent=`${rtLabel(key)} — ${cls} — ISE ${format(num(p.ISE_RT_X),3)}`;path.append(title);
      const click=()=>setRegion(r,rt===key?'all':key);path.addEventListener('click',click);path.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click();}});svg.append(path);
      // Label diletakkan pada bagian poligon terbesar; hanya wilayah terpilih atau semua pada tampilan awal.
      const outer=polys(f).map(p=>p[0]).sort((a,b)=>b.length-a.length)[0];
      if(outer?.length && on){const pts=outer.map(project),cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;const label=el('text',{x:cx,y:cy,'text-anchor':'middle'});label.textContent=key.replace('RW0','R').replace('_RT0','/');labels.push(label);}
    });labels.forEach(l=>svg.append(l));
  }
  function render(){
    const {rw,rt}=selected();
    const polys=filteredRegion(rw,rt);
    const regional=rt!=='all'?state.stats.rt[rt]:rw!=='all'?state.stats.rw[rw]:state.stats.village;
    const n=regional?.n??0, pop=polys.reduce((sum,f)=>sum+(num(f.properties.JUMLAH_KK)??0),0);
    const isRT=rt!=='all';
    const regionLabel=isRT?rtLabel(rt):rw!=='all'?rwLabel(rw):'Seluruh Desa Kemitir';
    $('ov-n').textContent=format(n,0);$('ov-n-note').textContent='Rumah tangga yang disurvei';
    $('ov-pop').textContent=format(pop,0);$('ov-coverage').textContent=pop?format(n/pop*100,2)+'%':'—';
    $('ov-mean-label').textContent=isRT?'ISE wilayah RT':'Rata-rata ISE sampel';
    $('ov-mean').textContent=format(isRT?num(polys[0]?.properties.ISE_RT_X):num(regional?.mean),3);
    $('ov-mean-note').textContent=isRT?'Nilai asli poligon RT':'Rata-rata sampel wilayah terpilih';
    $('ov-status').textContent=`${regionLabel} • ${polys.length} RT • ${n} sampel`;
    const dist=$('ov-distribution');dist.replaceChildren();
    if(regional?.counts){
      classes.forEach((c,i)=>{const v=regional.counts[i]??0,pct=n?v/n*100:0;bar(dist,{label:c,value:`${v} KK · ${format(pct,1)}%`,ratio:pct,fill:colors[i],dot:true});});
      const max=Math.max(...regional.counts),leaders=classes.filter((_,i)=>regional.counts[i]===max);
      $('ov-interpretation').textContent=n?`Pada ${regionLabel}, kelas ${leaders.join(' dan ').toLowerCase()} memiliki jumlah sampel terbanyak (${max} rumah tangga per kelas; ${format(max/n*100,1)}%). Distribusi ini menggambarkan sampel, bukan seluruh populasi.`:'Belum ada sampel di wilayah terpilih.';
    }else{empty(dist,'Rincian distribusi strata ditampilkan pada tingkat RW dan desa. Pilih RW atau seluruh desa untuk melihat grafik.');$('ov-interpretation').textContent='Informasi RT dibatasi pada ringkasan wilayah karena jumlah sampel relatif kecil.';}
    const comp=$('ov-comparison');comp.replaceChildren();const showRW=rw==='all'&&rt==='all';
    const regions=(showRW?state.rw:state.rt.filter(f=>rw==='all'||f.properties['KODE RW']===rw)).slice().sort((a,b)=>String(a.properties[showRW?'KODE RW':'KODE RT']).localeCompare(String(b.properties[showRW?'KODE RW':'KODE RT'])));
    $('ov-comparison-title').textContent=showRW?'Perbandingan ISE antar-RW':'Perbandingan ISE antar-RT';
    $('ov-comparison-note').textContent='Nilai asli poligon pada tingkat wilayah yang sama. Klik wilayah untuk melihat ringkasannya.';
    regions.forEach(f=>{const p=f.properties,k=p[showRW?'KODE RW':'KODE RT'],v=num(p[showRW?'ISE_RW_X':'ISE_RT_X']);bar(comp,{label:showRW?rwLabel(k):rtLabel(k),value:format(v,3),ratio:v===null?0:v/5*100,fill:color(p[showRW?'Kelas ISE RW':'Kelas ISE RT']),dot:true,active:showRW?rw===k:rt===k,action:()=>setRegion(p['KODE RW'],showRW?'all':k)});});
    const par=$('ov-parameters'),compare=$('ov-compare');par.replaceChildren();compare.disabled=isRT;
    if(isRT||!regional?.parameters){empty(par,'Profil parameter ditampilkan pada tingkat RW dan desa.');}
    else{
      const other=compare.value==='village'?state.stats.village:state.stats.rw[compare.value];
      if(other?.parameters){
        const key=document.createElement('div');key.className='ov-compare-key';
        for(const [name,c] of [[regionLabel,'#2563eb'],[compare.value==='village'?'Seluruh desa':rwLabel(compare.value),'#0d9488']]){const e=document.createElement('span'),i=document.createElement('i');i.className='ov-dot';i.style.background=c;e.append(i,document.createTextNode(name));key.append(e);}par.append(key);
      }
      params.forEach(([k,l])=>{const v=num(regional.parameters[k]);bar(par,{label:l,value:format(v,2),ratio:v===null?0:v/5*100});if(other?.parameters){const x=num(other.parameters[k]);bar(par,{label:'Pembanding',value:format(x,2),ratio:x===null?0:x/5*100,fill:'#0d9488'});}});
    }
    preview(rw,rt);
  }
  async function init(){
    try{
      const [stats,rt,rw]=await Promise.all([fetch('data/Statistik_Publik.json').then(r=>{if(!r.ok)throw Error('Statistik tidak tersedia');return r.json();}),read('Cloropleth_RT.geojson'),read('Cloropleth_RW.geojson')]);
      state.stats=stats;state.rt=rt;state.rw=rw;
      $('ov-compare').append(opt('village','Seluruh desa'));
      rw.slice().sort((a,b)=>a.properties['KODE RW'].localeCompare(b.properties['KODE RW'])).forEach(f=>{const k=f.properties['KODE RW'];$('ov-rw').append(opt(k,rwLabel(k)));$('ov-compare').append(opt(k,rwLabel(k)));});
      populateRT();const legend=$('ov-legend');classes.forEach((c,i)=>{const s=document.createElement('span'),dot=document.createElement('i');dot.className='ov-dot';dot.style.background=colors[i];s.append(dot,document.createTextNode(c));legend.append(s);});
      $('ov-rw').addEventListener('change',()=>{populateRT();render();});
      $('ov-rt').addEventListener('change',()=>{const k=$('ov-rt').value;if(k!=='all'&&$('ov-rw').value==='all'){setRegion(k.split('_')[0],k);}else render();});
      $('ov-compare').addEventListener('change',render);
      $('ov-reset').addEventListener('click',()=>{$('ov-compare').value='none';setRegion('all');});
      $('ov-open-region').addEventListener('click',()=>{const {rw,rt}=selected();window.openKemitirRegion(rw,rt);});
      render();
    }catch(err){console.error('Overview:',err);$('ov-status').classList.add('is-error');$('ov-status').textContent='Data Overview gagal dimuat. Buka folder proyek lengkap melalui Live Server.';}
  }
  init();
})();
