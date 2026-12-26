import {audit,issuesCSV} from './audit.mjs';
const el=id=>document.getElementById(id),form=el('file'),report=el('report'),save=el('save'),restore=el('restore'),error=el('error');
const create=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const example="id,title,description,price,availability,link,image_link,color,size,item_group_id\ntee-oak-s,Oak shirt,Lightweight cotton tee,27.00 USD,in_stock,https://shop.example/oak?size=s,https://shop.example/oak.jpg,Oak,S,oak\ntee-oak-m,Oak shirt,Lightweight cotton tee,27.00 USD,in_stock,https://shop.example/oak?size=m,https://shop.example/oak.jpg,Oak,M,oak\ntee-oak-l,Oak shirt,Lightweight cotton tee,27.00 USD,out_of_stock,https://shop.example/oak?size=m,https://shop.example/oak.jpg,Oak,L,oak\nmug-1,Brush mug,\"Ceramic, glazed\",18.00 USD,in_stock,https://shop.example/mug,/mug.jpg,,,\nhat-navy,Navy cap,Cotton hat,24.00 USD,in_stock,https://shop.example/hat,https://shop.example/hat.jpg,,,\ntote,Market tote,Cotton canvas,28,in_stock,https://shop.example/tote,https://shop.example/tote.jpg,,,";
let current,rev=0;
function change(fn){
 if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&document.visibilityState==='visible')document.startViewTransition(fn);else fn();
}
function show(name,r,msg=''){
 current=r;el('name').textContent=name;error.hidden=!msg;error.textContent=msg;save.disabled=!r?.notes.length;
 restore.hidden=name==='Example catalog';report.replaceChildren();if(!r)return;
 const stats=create('div','','stats');
 for(const [value,text] of [[r.count,'Products'],[r.clean,'No flags'],[r.review,'Review'],[r.fix,'Fix']]){
 const block=create('div','');block.append(create('strong',String(value)),text);stats.append(block)}
 const items=create('div','','items');
 const addRows=(slice)=>{
  for(const n of slice){
   const row=create('div','','row');row.append(create('b','Row '+n.record),create('span',n.id),create('span',n.level,n.level.toLowerCase()),create('span',n.field+' · '+n.reason));items.append(row);
  }
 };
 addRows(r.notes.slice(0,25));
 if(r.notes.length>25){
  const cap=Math.min(100,r.notes.length);
  const btn=create('button','Show '+cap+' of '+r.notes.length+' issues','more');btn.type='button';
  btn.onclick=()=>{btn.remove();addRows(r.notes.slice(25,cap));if(r.notes.length>100)items.append(create('p','Showing the first 100 issues. Export fixes CSV for all '+r.notes.length+'.'))};
  items.append(btn);
 }
 if(!r.notes.length)items.append(create('p','No issues in these checks. Review the images and landing pages before publishing.'));
 report.append(stats,items);
}
show('Example catalog',audit(example));
restore.onclick=()=>{const n=++rev;change(()=>{if(n===rev)show('Example catalog',audit(example))})};
form.onchange=async()=>{
 const f=form.files[0];if(!f)return;
 const n=++rev;form.value='';save.disabled=true;
 let pending=false;const spin=setTimeout(()=>{pending=true;change(()=>{if(pending&&n===rev)report.replaceChildren(create('div','','pending'))})},140);
 try{
 if(f.size>5e6)throw Error('Use a CSV or TSV under 5 MB.');
 const data=await f.text();const result=audit(data);change(()=>{if(n===rev)show(f.name,result)});
 }catch(e){change(()=>{if(n===rev)show('Check your file',null,e.message)})}
 finally{clearTimeout(spin);pending=false}
};
save.onclick=()=>{if(!current)return;const a=create('a','');a.href=URL.createObjectURL(new Blob([issuesCSV(current.notes)],{type:'text/csv'}));a.download='catalog-fixes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
