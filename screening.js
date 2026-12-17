'use strict';
/* Input and screening are pure functions. The HTML report uses the same units as the import. */
const Screening = (() => {
  const columns = ['id','material','density_kg_m3','modulus_gpa','cost_per_kg','source'];
  const axes = columns.slice(2,5);
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length > 1000000) throw Error('Use a text file up to one million characters.');
    const text = raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const separator = text.split('\n',1)[0].includes('\t') ? '\t' : ',';
    const data = [];
    let row = [], field = '', state = 'open';
    for (let i = 0; i <= text.length; i++) {
      const c = i === text.length ? '\n' : text[i];
      if (state === 'quote') {
        if (c !== '"') field += c;
        else if (text[i+1] === '"') {field += '"';i++;}
        else state = 'closed';
      } else if (c === separator || c === '\n') {
        row.push(field.trim());
        if (row.length > 6) throw Error('Expected six columns. Quote fields containing commas.');
        state = 'open';field = '';
        if (c === '\n') {
          if (row.length !== 1 || row[0]) data.push(row);
          if (data.length > 501) throw Error('Use at most 500 measurement rows.');
          row = [];
        }
      } else if (state === 'closed') throw Error('Unexpected character after a closing quote.');
      else if (c === '"') {
        if (field) throw Error('Quote the whole field or double a quote inside a quoted field.');
        state = 'quote';
      } else field += c;
    }
    if (state === 'quote') throw Error('Unclosed quoted field.');
    const headers = data.shift() || [];
    if (!columns.every(k => headers.includes(k))) throw Error('Use these six headers in any order: '+columns.join(', '));
    if (!data.length) throw Error('Add at least one measurement row.');
    const seen = new Set();
    return data.map((cells,i) => {
      const fail = message => {throw Error('Record '+(i+1)+' — '+message);};
      if (cells.length !== 6) fail('Add six fields. Leave unknown values blank.');
      const r = Object.fromEntries(headers.map((k,j) => [k,cells[j]]));
      if (!r.id || seen.has(r.id) || !r.material) fail('Use a unique ID and include a material name.');
      seen.add(r.id);
      for (const axis of axes) {
        const value = r[axis];
        if (!value) {r[axis] = null;continue;}
        const n = Number(value);
        if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) ||
            !Number.isFinite(n) || n <= 0) fail(axis+' must be a positive number or blank.');
        r[axis] = n;
      }
      return r;
    });
  }
  function evaluate(rows,limits) {
    if (!['maxDensity','minModulus','maxCost'].every(k=>Number.isFinite(limits[k]) && limits[k] > 0))
      throw Error('Set all three limits to positive numbers.');
    const results = rows.map(row => {
      const reasons = [];
      if (row.density_kg_m3 > limits.maxDensity) reasons.push('Too dense');
      if (row.modulus_gpa !== null && row.modulus_gpa < limits.minModulus) reasons.push('Low modulus');
      if (row.cost_per_kg > limits.maxCost) reasons.push('Over budget');
      const missing = [...axes,'source'].filter(k => row[k] === null || !row[k]);
      const status = reasons.length ? 'Outside' : missing.length ? 'Incomplete' : 'Eligible';
      return {...row,status,missing,reasons,frontier:false};
    });
    const eligible = results.filter(r=>r.status === 'Eligible');
    for (const r of eligible) {
      r.frontier = !eligible.some(s=>s.density_kg_m3 <= r.density_kg_m3 &&
        s.cost_per_kg <= r.cost_per_kg && s.modulus_gpa >= r.modulus_gpa &&
        (s.density_kg_m3 < r.density_kg_m3 || s.cost_per_kg < r.cost_per_kg ||
         s.modulus_gpa > r.modulus_gpa));
    }
    return results;
  }
  return {parse,evaluate};
})();
if (typeof module !== 'undefined') module.exports = Screening;
