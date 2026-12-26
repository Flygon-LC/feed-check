export function parse(text){
 if(typeof text!=='string'||text.length>5_000_000)throw Error('Use a CSV or TSV under 5 MB.');
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const delim=text.split('\n',1)[0].includes('\t')?'\t':',';
 let q=false, closed=false, cell='',row=[],rows=[];
 for(let i=0;i<=text.length;i++){
  const c=text[i]??'\n';
  if(q){
   if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{q=false;closed=true}}
   else cell+=c;
  }else if(c===delim||c==='\n'){
   if(row.length>=120)throw Error('Keep at most 120 columns per record.');
   row.push(cell.trim()); cell='';closed=false;
   if(c==='\n'){
    if(row.some(Boolean)) rows.push(row);row=[];
    if(rows.length>10001)throw Error('Check at most 10,000 items at once.');
   }
  }else if(c==='"'&&!cell&&!closed){q=true}
  else if(closed||c==='"')throw Error('Check quoted text near record '+(rows.length+1)+'.');
  else cell+=c;
 }
 if(q)throw Error('A quoted value is missing its closing quote.');
 if(rows.length<2)throw Error('Add a header and at least one product.');
 const headers=rows.shift().map(h=>h.toLowerCase().replace(/^g:/,'').replace(/\s+/g,'_'));
 if(headers.some(h=>!h)||new Set(headers).size!==headers.length)throw Error('Give every column a unique name.');
 const missing=['id','title','description','link','image_link','price','availability'].filter(x=>!headers.includes(x));
 if(missing.length)throw Error('Missing columns: '+missing.join(', ')+'.');
 return rows.map((r,i)=>{
  if(r.length!==headers.length)throw Error('Record '+(i+2)+' has '+r.length+' columns. Expected '+headers.length+'.');
  return Object.fromEntries(headers.map((h,j)=>[h,r[j]]));
 });
}
function url(value){
 try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!/\s/.test(value)}catch{return false}
}
const stock = v=>v.toLowerCase().replace(/[ -]+/g,'_');
export function audit(text){
 const rows=parse(text),ids=new Map(),seen=new Map(),notes=[],bad=new Set(),warn=new Set();
 const note=(i,field,reason,level='Fix')=>{notes.push({record:i+2,id:(rows[i].id||'Missing ID').slice(0,90),level,field,reason});(level==='Fix'?bad:warn).add(i)};
 for(const r of rows)ids.set(r.id,(ids.get(r.id)||0)+1);
 for(const [i,r] of rows.entries()){
  if(!r.id)note(i,'id','Assign a stable identifier.');
  else if(ids.get(r.id)>1)note(i,'id','Use a unique ID for every variant.');
  if(!r.title)note(i,'title','Add a product title.');
  else if(r.title.length>150)note(i,'title','Shorten the Google title to 150 characters.','Review');
  if(!r.description)note(i,'description','Describe the actual product.');
  for(const k of ['link','image_link']){
   if(!url(r[k]))note(i,k,'Use an absolute product or image URL.');
   else if(!r[k].toLowerCase().startsWith('https:'))note(i,k,'Use HTTPS before publishing.','Review');
  }
  if(!/^\d+(?:\.\d{1,2})? USD$/.test(r.price)||!(parseFloat(r.price)>0)||!Number.isFinite(parseFloat(r.price)))note(i,'price','Use a positive price such as 24.00 USD.');
  if(r.sale_price&&(!/^\d+(?:\.\d{1,2})? USD$/.test(r.sale_price)||!(parseFloat(r.sale_price)>0&&parseFloat(r.sale_price)<parseFloat(r.price))))note(i,'sale_price','Set a sale price below the regular price in USD.');
  if(!['in_stock','out_of_stock','preorder','pre_order','backorder'].includes(stock(r.availability)))note(i,'availability','Provide in_stock, out_of_stock, preorder or backorder.');
  if((r.color||r.size)&&!r.item_group_id)note(i,'item_group_id','Group related sizes or colors if these are variants.','Review');
  if(r.item_group_id&&r.link){
   const k=JSON.stringify([r.item_group_id,r.link]);
   if(seen.has(k))note(i,'link','Also used by record '+seen.get(k)+'. Confirm the correct option opens.','Review');
   else seen.set(k,i+2);
  }
 }
 return {count:rows.length,clean:rows.filter((_,i)=>!bad.has(i)&&!warn.has(i)).length,fix:bad.size,review:[...warn].filter(i=>!bad.has(i)).length,inStock:rows.filter(r=>stock(r.availability)==='in_stock').length,notes};
}
export function issuesCSV(notes){
 const quote=x=>'"'+String(x).replace(/^[\s\uFEFF]*[=+\-@]/,s=>"'"+s).replaceAll('"','""')+'"';
 return ['Record,ID,Status,Field,Action',...notes.map(n=>[n.record,n.id,n.level,n.field,n.reason].map(quote).join(','))].join('\r\n');
}
