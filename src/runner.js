import {WASI,File,OpenFile,PreopenDirectory,ConsoleStdout,Directory} from '@bjorn3/browser_wasi_shim';
import {unzipSync} from 'fflate';
import {instrument} from './instrument.js';
import {teach} from './teaching.js';
import {diagnose} from './diagnostics.js';
async function execute(files,code,input,observe,compileOnly=false){
  const enc=new TextEncoder(),dec=new TextDecoder(),root=new Map(),work=new Map();
 let out='',stage='Biên dịch',diagnostics='';
 function write(bytes){out+=dec.decode(bytes,{stream:true});if(out.length>20000)throw Error('Dừng vì in quá 20.000 ký tự. Hãy kiểm tra điều kiện lặp.')}
 async function run(bytes,args,stdin){
  const wasi=new WASI(args,[],[new OpenFile(new File(enc.encode(stdin))),new ConsoleStdout(write),new ConsoleStdout(write),new PreopenDirectory('.',work),new PreopenDirectory('/',root)],{debug:false});
  const imports={wasi_snapshot_preview1:wasi.wasiImport};
  if(observe&&stage==='Thực thi')imports.pplt={event:(id,value)=>{observe(id,value,out);return 0}};
  const {instance}=await WebAssembly.instantiate(bytes,imports);
  return wasi.start(instance)
 }
 try{
  for(const [path,data] of Object.entries(files)){
   if(path.endsWith('/'))continue;
   const dirs=path.split('/'),name=dirs.pop();let at=root;
   for(const dir of dirs){if(!at.has(dir))at.set(dir,new Directory(new Map()));at=at.get(dir).contents}
   at.set(name,new File(data))
  }
  root.set('tmp',new Directory(new Map()));work.set('main.c',new File(enc.encode(code+'\n')));
  let status=await run(files['usr/bin/cc'],['/usr/bin/cc','-o','test.wasm','main.c'],'');
   if(status||!work.has('test.wasm'))throw Error('Không thể tạo chương trình. Kiểm tra lỗi bên trên.');
   if(compileOnly)return {compiled:true,diagnostics:out};
  diagnostics=out;out='';stage='Thực thi';status=await run(work.get('test.wasm').data,['test.wasm'],input);
  return {out:out+dec.decode(),status,diagnostics};
 }catch(e){return {out:out.slice(0,3000)+'\n'+stage+' · '+e.message,error:true,stage,diagnostics}}
}
self.onmessage=async ({data:{zip,code,input,explain}})=>{
 const files=unzipSync(Uint8Array.from(atob(zip),c=>c.charCodeAt(0)));
  const original=await execute(files,code,input);
  if(original.error&&original.stage==='Biên dịch'){
    try{
      const hint=diagnose(code,original.out);
      original.hint=hint;
      postMessage({original});
      if(hint.patch){
        const {from,to,text}=hint.patch;
        const revised=code.slice(0,from)+text+code.slice(to);
        const trial=await execute(files,revised,'',null,true);
        hint.verified=!!trial.compiled&&!trial.diagnostics.trim();
      }
    }catch{original.warning='Chưa phân tích được vị trí lỗi. Xem thông báo gốc bên dưới.'}
    postMessage(original);return;
  }
 if(!explain){postMessage(original);return}
 postMessage({original});
 try{
  if(code.length>30000||code.split('\n').length>900)throw Error('size');
  original.notes=[1,2,3].map(level=>teach(code,level));
 }catch{postMessage({...original,warning:'Không phân tích được mã này. Hãy thử một đoạn ngắn hơn, tối đa 900 dòng và 30.000 ký tự.'});return}
 if(original.error){postMessage(original);return}
 postMessage({original});
 let warning='';
 try{
   const probe=instrument(code),steps=[];let count=0,offset=0;const previous=new Map(),after=new Map(),operand=new Map();
  const trace=await execute(files,probe.code,input,(id,value,output)=>{
   const s=probe.sites[id];if(!s)throw Error('event');
    if(s.kind==='before'){previous.set(s.label,value);return}
    if(s.kind==='after'){after.set(s.label,value);return}
    if(s.kind==='operand'){operand.set(s.label,value);return}
   ++count;
    if(count<=800){
     const step={...s,value};
     if(s.kind==='print'){step.printed=output.slice(offset);offset=output.length}
     if(s.previous!==undefined){step.old=previous.get(s.previous);previous.delete(s.previous)}
     if(s.variable)Object.assign(step,{old:previous.get(id),after:after.get(id),rhs:operand.get(id)});
     steps.push(step)
    }
  });
  if(trace.error||!count)warning='Không ghi được các bước với cấu trúc này. Bạn vẫn có thể xem chú thích từng dòng.';
  else if(trace.out!==original.out||trace.status!==original.status)warning='Lần chạy có theo dõi cho kết quả khác lần chạy gốc. Đã ẩn các bước để tránh giải thích sai. Hãy kiểm tra việc dùng địa chỉ, dữ liệu chưa khởi tạo và thứ tự tăng biến.';
  else {postMessage({...original,steps,count});return}
 }catch{warning='Cấu trúc này chưa hỗ trợ theo dõi từng bước. Hãy xem chú thích trên mã.'}
 postMessage({...original,warning});
}
