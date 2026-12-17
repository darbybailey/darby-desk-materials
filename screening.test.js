const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parse,evaluate} = require('./screening.js');
const h = 'id,material,density_kg_m3,modulus_gpa,cost_per_kg,source\n';
const limits = {maxDensity:10,minModulus:3,maxCost:6};
test('UTF-8 BOM, line breaks, quotes and reordered TSV',()=>{
  assert.equal(parse('\uFEFF'+h+'01,"A, ""B""",5,3,4,"a\nb"')[0].source,'a\nb');
  assert.equal(parse('material\tid\tmodulus_gpa\tdensity_kg_m3\tcost_per_kg\tsource\nA\t01\t1\t2\t4\ts')[0].density_kg_m3,2);
});
test('invalid rows and thresholds stop the screen',()=>{
  for (const row of ['1,a,NaN,3,1,s','1,a,-1,3,2,s','1,a,1,3,1,s\n1,b,2,3,1,t','1,a,2,3,1,"s','1,a,1,3,1','1,a,Infinity,5,2,s']) assert.throws(()=>parse(h+row));
  assert.throws(()=>evaluate([],{...limits,maxCost:NaN}));
});
test('missing values, missing sources and known failures remain visible',()=>{
  const r = evaluate(parse(h+'1,A,,4,3,s\n2,B,3,5,2,\n3,C,11,,2,t\n4,D,10,3,6,s'),limits);
  assert.deepEqual(r.map(x=>x.status),['Incomplete','Incomplete','Outside','Eligible']);
  assert.deepEqual(r[2].missing,['modulus_gpa']);
});
test('ties and trade-offs remain on frontier, dominated candidate excluded',()=>{
  const r = evaluate(parse(h+'1,A,4,5,3,s\n2,B,5,5,3,t\n3,C,5,6,3,z\n4,D,4,5,3,s'),limits);
  assert.deepEqual(r.map(x=>x.frontier),[true,false,true,true]);
});
