'use strict';
const el = id => document.getElementById(id);
const example = `id,material,density_kg_m3,modulus_gpa,cost_per_kg,source
M01,Porous glass A,930,14,21,Example 01
M02,Ceramic tile B,1860,29,14,Example 02
M03,Glass panel C,1370,9,23,Example 03
M04,Stone D,2590,38,7,Example 04
M05,Porous tile E,670,4,9,Example 05
M06,Glass tile F,1710,19,,Example 06
M07,Ceramic panel G,1250,18,12,Example 07
M08,Panel H,1160,22,31,Example 08`;
let rows, report, origin, version = 0;
function accept(text) {
  if (new TextEncoder().encode(text).length > 1000000) throw Error('File exceeds 1 MB.');
  rows = Screening.parse(text);
  origin = text.trim() === example ? 'Synthetic example' : 'User table · verify source details';
  el('origin').textContent = origin;
  el('panel').open = false;
  el('filter').value = 'All';
  el('error').textContent = '';
  refresh();
}
function chart(records, limits) {
  const svg = el('plot');
  svg.replaceChildren();
  function add(name,attrs,text,parent=svg) {
    const n = document.createElementNS(svg.namespaceURI,name);
    Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));
    if (text) n.textContent = text;
    parent.append(n);
    return n;
  }
  const valid = records.filter(r=>r.density_kg_m3 && r.modulus_gpa);
  const width = Math.max(limits.maxDensity,...valid.map(r=>r.density_kg_m3));
  const height = Math.max(limits.minModulus,...valid.map(r=>r.modulus_gpa));
  const x = n => 79 + n/width*507;
  const y = n => 213 - n/height*182;
  add('rect',{x:79,y:31,width:x(limits.maxDensity)-79,height:y(limits.minModulus)-31,fill:'#e0f4ee'});
  const label = n=>Number(n.toPrecision(3)).toString();
  for (let j=0;j<=4;j++) {
    const a = width*(j/4), b = height*(j/4);
    add('path',{d:'M'+x(a)+' 31V213 M79 '+y(b)+'H586',stroke:'#c6d4dc'});
    add('text',{x:x(a),y:232,'text-anchor':'middle'},label(a));
    add('text',{x:70,y:y(b)+4,'text-anchor':'end'},label(b));
  }
  add('text',{x:79,y:19},'Modulus (GPa)');
  add('text',{x:330,y:258,'text-anchor':'middle'},'Density (kg/m³)');
  for (const r of valid) {
    const a = x(r.density_kg_m3), b = y(r.modulus_gpa);
    const n = r.frontier ? add('path',{d:'M'+a+' '+(b-8)+'l8 8-8 8-8-8Z',fill:'#006757'}) :
      r.status === 'Eligible' ? add('circle',{cx:a,cy:b,r:5,fill:'#205381'}) :
      add('path',{d:'M'+(a-5)+' '+(b-5)+'l10 10m0-10l-10 10',stroke:'#9f4828','stroke-width':3});
    add('title',{},r.id+' · '+r.material+' · '+r.status,n);
  }
  el('plotnote').textContent = 'Shading covers density and modulus limits only. '+(records.length-valid.length)+' samples lack a plotted value. Points may overlap.';
}
function table() {
  const filter = el('filter').value;
  const visible = report ? report.results.filter(r=>filter==='All'||(filter==='Frontier'?r.frontier:r.status===filter)) : [];
  const body = el('records'); body.replaceChildren();
  for (const r of visible) {
    const tr = body.insertRow();
    if (r.frontier) tr.className = 'front';
    const notes = [...r.reasons,...r.missing.map(k=>'Missing '+k)];
    for (const item of [r.id+' · '+r.material,r.density_kg_m3,r.modulus_gpa,r.cost_per_kg,
      r.frontier?'◆ Frontier':r.status,notes.join(' · ')||'Within limits',r.source||'—'])
      tr.insertCell().textContent = item ?? '—';
  }
  el('foot').textContent = visible.length+' rows shown. Chart and export always use the full table.';
}
function refresh() {
  const limits = {maxDensity:el('density').valueAsNumber,minModulus:el('modulus').valueAsNumber,maxCost:el('cost').valueAsNumber};
  try {
    const results = Screening.evaluate(rows,limits);
    report = {origin,limits,results};
    el('validation').textContent = '';
    el('count').textContent = results.filter(r=>r.status==='Eligible').length+' of '+rows.length+' eligible · '+results.filter(r=>r.frontier).length+' on frontier';
    chart(results,limits);
  } catch(e) {
    report = null;
    el('validation').textContent = e.message;
    for (const id of ['plot','count','plotnote']) el(id).replaceChildren();
  }
  el('save').disabled = !report;
  table();
}
function reset() {
  version++;
  el('file').value = '';
  el('limits').reset();
  el('raw').value = example;
  accept(example);
}
el('sample').onclick = reset;
el('load').onclick = () => {el('panel').open = true;el('raw').focus();el('raw').select();};
el('limits').onsubmit = e=>e.preventDefault();
el('limits').oninput = refresh;
el('filter').onchange = table;
el('raw').oninput = () => {version++;el('error').textContent = '';};
el('file').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  const current = ++version;
  try {
    if (f.size>1000000) throw Error('File exceeds 1 MB.');
    const text = new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
    if (current===version) {el('raw').value=text;el('error').textContent='';}
  } catch(err) {
    if (current===version) el('error').textContent = err.message+' Previous table retained.';
  }
};
el('apply').onclick = () => {
  version++;
  try {accept(el('raw').value);}
  catch(err) {el('error').textContent = err.message+' Previous screen retained.';}
};
el('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = 'material-screen.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
reset();
