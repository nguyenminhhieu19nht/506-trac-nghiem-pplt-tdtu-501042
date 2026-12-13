import {parser} from '@lezer/cpp';

// Insert observation points in a second, isolated copy. Do not evaluate C expressions in JS.
export function instrument(code){
  const tree=parser.parse(code), sites=[], edits=[], starts=[0];
  for(let i=0;i<code.length;i++)if(code[i]==='\n')starts.push(i+1);
  const line=at=>{let lo=0,hi=starts.length;while(lo+1<hi){let mid=(lo+hi)>>1;if(starts[mid]<=at)lo=mid;else hi=mid}return lo+1};
  const source=n=>code.slice(n.from,n.to),kids=n=>{let out=[];for(let c=n.firstChild;c;c=c.nextSibling)if(!/Comment/.test(c.name))out.push(c);return out};
  const insert=(at,value)=>edits.push([at,at,value]);
  const loops=[];
  const site=(n,kind,label,expr=source(n))=>sites.push({line:line(n.from),end:line(n.to-1),kind,label,expr:expr.trim().slice(0,210),loops:[...loops]})-1;
  const log=(id,val='0')=>`__pplt_event(${id}, (double)(${val}))`;
  const marker=(n,kind,label,expr)=>log(site(n,kind,label,expr))+';';
  const scopes=[];
  function lookup(name){for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(name))return scopes[i].get(name)}
  const idRE=/^[A-Za-z_]\w*$/;
  function declare(n){
    const items=kids(n), simple=/^\s*(?:(?:const|static|signed|unsigned|auto|register)\s+)*(?:int|char|float|double|short|long|_Bool|unsigned|signed)\b/.test(source(n))&&!/\b(?:volatile|_Atomic|long\s+long|typedef)\b/.test(source(n));
    let checks=[];
    for(const item of items){
      const target=item.name==='InitDeclarator'?item.firstChild:item;
      if(!target||!['Identifier','PointerDeclarator','ArrayDeclarator'].includes(target.name))continue;
      let name=source(target).match(/[A-Za-z_]\w*/)?.[0];if(!name)continue;
      const numeric=simple&&target.name==='Identifier';
      scopes.at(-1).set(name,numeric);
      if(numeric&&(item.name==='InitDeclarator'||n.name==='ParameterDeclaration'))checks.push(log(site(item,n.name==='ParameterDeclaration'?'param':'init',name),name));
    }
    return checks;
  }
  function changed(text){
    // Read a scalar only after an unconditional write, never an arbitrary pointer or subexpression.
    let name=text.trim().match(/^(?:\+\+|--)?\s*([A-Za-z_]\w*)/)?.[1];
    if(!name||!lookup(name))return '';
    if(/^(?:\+\+|--)\s*\w+\s*;?$/.test(text.trim())||/^\s*\w+\s*(?:\+\+|--)\s*;?$/.test(text))return name;
    if(/^\s*\w+\s*(?:[+\-*/%&|^]|<<|>>)?=(?!=)/.test(text))return name;
    return '';
  }
  function watch(n,kind='write'){
    let v=changed(source(n));if(!v)return '';
    const id=site(n,kind,v);
    if(kind==='write'&&/^\s*(?:(?:\+\+|--)\s*\w+|\w+\s*(?:\+\+|--|[+\-*/%]=\s*\w+))\s*;\s*$/.test(source(n))){
      sites[id].previous=id;insert(n.from,log(site(n,'before',id),v)+';');
    }
    return log(id,v);
  }
  function observeScan(n){
    const text=source(n),m=text.match(/^scanf\s*\(\s*"((?:%d\s*)+)"\s*,\s*([^)]*)\)$/);
    if(!m)return;
    const names=m[2].split(',').map(s=>s.trim());
    if(names.length>6||names.length!==m[1].match(/%d/g).length||names.some(s=>!/^&\s*\w+$/.test(s)||!lookup(s.slice(1).trim())))return;
    const events=names.map((s,i)=>{let name=s.slice(1).trim();return `(__pplt_rc>${i}?${log(site(n,'input',name),name)}:0)`});
    edits.push([n.from,n.to,`(__pplt_rc=(${text}),${events.join(',')},__pplt_rc)`]);
  }
  function scans(n){if(n.name==='CallExpression'&&source(n.firstChild)==='scanf')observeScan(n);else for(const c of kids(n))scans(c)}
  function condition(n,label){
    const id=site(n,'test',label);
    // Only observe an unconditional, known scalar operand. The comma operator
    // sequences both snapshots around ONE evaluation, even for a false test.
    const match=source(n).trim().match(/^(?:(\+\+|--)\s*)?([a-zA-Z_]\w*)\s*(\+\+|--)?\s*((?:%\s*\d+\s*)?(?:<=|>=|==|!=|<|>)\s*(?:-?\d+|[a-zA-Z_]\w*))?$/);
    if(match&&lookup(match[2])&&!(match[1]&&match[3])){
      const [,pre,v,post,tail]=match;
      const rhs=tail?.match(/[a-zA-Z_]\w*$/)?.[0];
      const other=rhs&&lookup(rhs)&&rhs!==v?rhs:null;
      const before=log(site(n,'before',id),v);
      const second=other?log(site(n,'operand',id),other)+',':'';
      const after=site(n,'after',id);
      Object.assign(sites[id],{variable:v,pre,post,tail,other});
      insert(n.from,`(${before},${second}__pplt_bool=!!(`);
      insert(n.to,`),${log(after,v)},__pplt_test(${id},__pplt_bool))`);
      return;
    }
    insert(n.from,`__pplt_test(${id}, !!(`);scans(n);insert(n.to,'))');
  }
  function walk(n,fn,wrapped=false){
    if(!n)return;
    const parts=kids(n),type=n.name;
    if(type==='CompoundStatement'){
      scopes.push(new Map());for(const c of parts)walk(c,fn);scopes.pop();return;
    }
    if(type==='Declaration'){
      const values=declare(n);insert(n.to,values.length?values.join(';')+';':marker(n,'decl','Khai báo'));return;
    }
    if(type==='ForStatement'){
      const open=parts.find(c=>c.name==='('),close=parts.find(c=>c.name===')'),body=parts.at(-1);
      if(!open||!close||!body)throw Error('for');
      const fields=parts.filter(c=>c.from>=open.to&&c.to<=close.from);
      let separators=[];
      for(let i=open.to;i<close.from;i++)if(code[i]===';'&&!fields.some(c=>i>=c.from&&i<c.to&&c.name!=='Declaration'))separators.push(i);
      if(separators.length!==2)throw Error('for');
      const [left,right]=separators,init=fields.find(c=>c.from<left),test=fields.find(c=>c.from>left&&c.from<right),update=fields.find(c=>c.from>right);
      scopes.push(new Map());let initEvents=[];
      if(init){
        if(init.name==='Declaration')initEvents=declare(init);
        else {let w=watch(init,'init');if(w)initEvents=[w]}
        if(!initEvents.length)initEvents.push(log(site(init,'decl','Khởi tạo vòng lặp')));
        // Move the initializer into its own block, preserving the lifetime of the for variable.
        if(/\b(?:goto|case|default)\b/.test(source(n)))throw Error('labels');
        insert(n.from,'{'+source(init)+(init.name==='Declaration'?'':';')+initEvents.join(';')+';');
        edits.push([init.from,init.to,init.name==='Declaration'?';':'']);
      }
      loops.push({id:n.from,type:'for'});
      if(test)condition(test,'for');else insert(right,`__pplt_test(${site({from:left,to:right},'test','for','1')},1)`);
      if(update){let w=watch(update,'update');insert(update.to,','+(w||log(site(update,'step','Cập nhật for'))))}
      walk(body,fn,true);loops.pop();if(init)insert(n.to,'}');scopes.pop();return;
    }
    if(['WhileStatement','IfStatement','DoStatement'].includes(type)){
      const clause=parts.find(c=>c.name==='ConditionClause'||c.name==='ParenthesizedExpression');if(!clause)throw Error('condition');
      if(type!=='IfStatement')loops.push({id:n.from,type:type==='DoStatement'?'do':'while'});
      const expr={from:clause.from+1,to:clause.to-1,firstChild:clause.firstChild};condition(expr,type==='IfStatement'?'if':type==='DoStatement'?'do…while':'while');
      for(const c of parts)if(c.name.endsWith('Statement'))walk(c,fn,true);
      if(type!=='IfStatement')loops.pop();return;
    }
    if(type==='SwitchStatement'){
      loops.push({id:n.from,type:'switch'});
      insert(n.from,'{'+marker(n,'step','Xét switch',source(parts[1])));walk(parts.at(-1),fn);insert(n.to,'}');loops.pop();return;
    }
    if(type==='CaseStatement'||type==='LabeledStatement'){
      const colon=source(n).indexOf(':');if(colon<0)return;
      insert(n.from+colon+1,marker(n,'step','Đến nhãn',source(n).slice(0,colon+1)));
      for(const c of parts)if(c.name.endsWith('Statement')||c.name==='Declaration')walk(c,fn);return;
    }
    if(!['ExpressionStatement','ReturnStatement','ContinueStatement','BreakStatement','GotoStatement'].includes(type))return;
    if(wrapped)insert(n.from,'{');
    if(type==='ExpressionStatement'){
      let text=source(n).trim(),w=watch(n),io=/^(?:printf|puts|putchar)\s*\(/.test(text);
      if(!w&&!io)insert(n.from,marker(n,'step',text===';'?'Thân rỗng':/^scanf\s*\(/.test(text)?'Đọc dữ liệu':'Thực hiện'));
      scans(n);
      if(io)insert(n.to,'fflush(stdout);'+marker(n,'print','In ra'));
      else if(w)insert(n.to,w+';');
    }else if(type==='ReturnStatement'){
      const val=source(n).replace(/^return\b/,'').replace(/;$/,'').trim();
      if(fn.integer&&val){const id=site(n,'return',fn.name,val);edits.push([n.from,n.to,`return __pplt_return(${id},(${val}));`])}
      else insert(n.from,marker(n,'leave',fn.name));
    }else insert(n.from,marker(n,'jump',source(parts[0])));
    if(wrapped)insert(n.to,'}');
  }
  if(code.length>30000||starts.length>900||/\b__pplt_|^\s*#\s*(?:if|else|elif|line|undef)|\b(?:setjmp|longjmp)\b/m.test(code))throw Error('unsupported');
  tree.iterate({enter(n){if(n.type.isError)throw Error('parse')}});
  for(const def of kids(tree.topNode)){
    if(def.name!=='FunctionDefinition')continue;
    const decl=def.getChild('FunctionDeclarator'),body=def.getChild('CompoundStatement');if(!decl||!body)continue;
    const name=source(decl.firstChild);if(!idRE.test(name))continue;
    const integer=/^\s*(?:static\s+)?int\s*$/.test(code.slice(def.from,decl.from));
    scopes.push(new Map());let entry=marker(decl,'entry',name);
    for(const p of decl.getChild('ParameterList')?.getChildren('ParameterDeclaration')||[]){for(const v of declare(p))entry+=v+';'}
    insert(body.from+1,entry);walk(body,{name,integer});scopes.pop();
  }
  if(!sites.some(s=>s.kind==='entry'&&s.label==='main')||sites.length>1500)throw Error('unsupported');
  const header=`#include <stdio.h>
__attribute__((import_module("pplt"),import_name("event"))) int __pplt_event(int,double);
static int __pplt_rc;
static int __pplt_bool;
static int __pplt_test(int id,int v){ __pplt_event(id,(double)v);return v; }
static int __pplt_return(int id,int v){ __pplt_event(id,(double)v);return v; }
`;
  let result=header,pos=0;
  for(const [start,end,text] of edits.sort((a,b)=>a[0]-b[0])){
    if(start<pos)throw Error('overlap');result+=code.slice(pos,start)+text;pos=end;
  }
  return {code:result+code.slice(pos),sites};
}
