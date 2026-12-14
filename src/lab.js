let lesson=null,labTab=0,stepIndex=0;
data.explain??=true;data.density??=2;
const levels=['Nhẹ','Bình thường','Cao'];
function lab(){
 if(worker)stopRun();lesson=null;labTab=0;stepIndex=0;
 $('#pip .lab').innerHTML=`<div class="between"><small>${esc(labFrom)}</small><button class="link tiny" style="white-space:nowrap" onclick="sample()">Nạp ví dụ</button></div>
 <div class="teachOptions"><label class="explainSwitch"><input type="checkbox" id="explain" ${data.explain?'checked':''} onchange="toggleNotes(this.checked)">Giải thích</label><div id="density" class="labTabs">${levels.map((name,i)=>`<button onclick="density(${i+1})">${name}</button>`).join('')}</div></div>
 <div class="labTabs" id="labTabs"><button onclick="viewLab(0)">Soạn mã</button><button onclick="viewLab(1)">Chú thích</button><button onclick="viewLab(2)">Từng bước</button><button onclick="viewLab(3)">Chạy tay</button></div>
 <div id="codeEdit"><textarea class="mono" id="editor" aria-label="Mã C" spellcheck="false" autocapitalize="off" autocorrect="off" oninput="labCode=this.value;invalidateLab()">${esc(labCode)}</textarea><label for="stdin"><small>Dữ liệu vào · scanf, fgets, getchar</small></label><textarea spellcheck="false" class="mono" id="stdin" placeholder="Ví dụ 5 10" oninput="labIn=this.value;invalidateLab()">${esc(labIn)}</textarea></div>
  <div class="between"><b>Kết quả</b><small id="exitStatus"></small><button id="run" class="button button-fill" onclick="runC()">${icon('play_fill')} Chạy mã</button></div>
  <div id="fixPanel" hidden aria-live="polite"></div><pre id="stdout" class="code" role="status">Nhấn Chạy mã hoặc Ctrl + Enter.</pre>
 <div id="analysisPanel"></div><details class="small"><summary>Hướng dẫn · XCC / WebAssembly</summary>Kéo tiêu đề để di chuyển, kéo góc dưới bên phải để đổi kích thước. Chạy thử từ đề có thể thêm main, stdio.h và đổi nháy cong. Chương trình dùng tệp ảo, tự dừng sau 5 giây. Một số thư viện cũ như conio.h không có trên WebAssembly.<br>Chú thích giải thích cú pháp cả ở nhánh không chạy. Các bước được ghi từ bản sao có lệnh theo dõi. Trang chỉ hiện các bước khi đầu ra và mã thoát trùng bản gốc. Có thể thiếu bước với macro, biểu thức phức tạp, biến con trỏ hoặc thao tác mảng. Kết quả quan sát không chứng minh mã đúng chuẩn C.</details>`;
 viewLab(0);
}
function invalidateLab(){if(worker)stopRun();lesson=null;stepIndex=0;$('#exitStatus').textContent='';$('#stdout').textContent='Mã hoặc đầu vào đã đổi. Hãy chạy lại.';$('#analysisPanel').innerHTML='';clearFix();updateControls()}
function clearFix(){const panel=$('#fixPanel');panel.hidden=true;panel.replaceChildren();$('#stdout').hidden=false}
function focusFault(pos){
 const editor=$('#editor');editor.focus();editor.setSelectionRange(pos,pos);
 editor.scrollTop=Math.max(0,(labCode.slice(0,pos).split('\n').length-3)*parseFloat(getComputedStyle(editor).lineHeight));
 $('#pip .lab').scrollTop=0;
}
function applyFix(){
 const h=lesson?.hint,editor=$('#editor');if(!h?.verified||!h.patch||editor.value!==labCode)return;
 const {from,to,text}=h.patch,old=labCode;
 editor.setRangeText(text,from,to,'end');labCode=editor.value;invalidateLab();
 $('#stdout').textContent='Đã áp dụng. Nhấn Chạy mã để kiểm tra kết quả.';
 const undo=document.createElement('button');undo.className='link';undo.textContent='Hoàn tác';
 undo.onclick=()=>{editor.value=labCode=old;invalidateLab();focusFault(h.pos??0)};
 $('#fixPanel').hidden=false;$('#fixPanel').append(undo);focusFault(from+text.length);
}
function showFix(r){
 const h=r.hint;if(!h)return;
 const panel=$('#fixPanel');panel.hidden=false;$('#stdout').hidden=true;
 const line=h.target?labCode.split('\n')[h.target-1]:'';
 const column=h.target?h.pos-(labCode.lastIndexOf('\n',h.pos-1)+1):0;
 const source=h.target?`<pre class="code">${esc(line.slice(0,column))}<mark>${esc(line[column]||'▏')}</mark>${esc(line.slice(column+1))}</pre>`:'';
 panel.innerHTML=`<div class="fixCard"><strong>${esc(h.title)}</strong>
 ${h.target?`<button id="toFault" class="link">Đến dòng ${h.target} · cột ${column+1} ›</button>${source}`:''}
 <div>${esc(h.why)}</div><div><b>Cách sửa</b> · ${esc(h.how)}</div>
 ${h.example?`<small>${h.verified?'Gợi ý đã kiểm tra':'Ví dụ tham khảo'}</small><pre class="code">${esc(h.example)}</pre>`:''}
 ${h.verified?'<small>Bản gợi ý đã biên dịch được. Hãy chạy lại để kiểm tra kết quả.</small><button id="applyFix" class="button button-fill" onclick="applyFix()">Áp dụng gợi ý</button>':''}
 ${h.multiple?'<small>Hãy sửa lỗi này trước. Một lỗi có thể kéo theo nhiều thông báo.</small>':''}
 <details><summary>Thông báo gốc${h.reported?' · dòng '+h.reported:''}</summary><pre class="code">${esc(r.out)}</pre></details></div>`;
 if(h.target)$('#toFault').onclick=()=>focusFault(h.pos);
 const lab=$('#pip .lab');lab.scrollTop+=panel.getBoundingClientRect().top-lab.getBoundingClientRect().top-48;
}
function toggleNotes(on){data.explain=on;save();viewLab(on&&lesson?.notes?1:0);if(on&&lesson&&!lesson.notes)toast('Nhấn Chạy mã để ghi các bước.')}
function density(n){data.density=n;save();viewLab(labTab)}
function updateControls(){
 const on=data.explain;
 $('#density').hidden=!on;$('#labTabs').hidden=!on||!lesson?.notes;
 $('#density').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===data.density));
 $('#labTabs').querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===labTab);b.disabled=i>=2&&!lesson?.steps?.length});
}
const trimNote=(s,n=96)=>s.length>n?s.slice(0,n)+'…':s;
function describe(s){
 const value=s.value,label=s.label;
 switch(s.kind){
 case 'entry':return `Vào hàm ${label}.`;
 case 'param':return `Tham số ${label} nhận ${value}.`;
 case 'init':return `Khởi tạo ${label} = ${value}.`;
 case 'input':return `scanf đã đọc ${value} vào ${label}.`;
 case 'test':return `${label} kiểm tra ${s.expr} → ${comparison(s)}. ${change(s)} ${testAction(s)}`;
 case 'update':return `Cập nhật ${label} thành ${value} rồi kiểm tra lại điều kiện.`;
 case 'write':return s.old===undefined?`${label} nhận giá trị ${value}.`:`${label} thay đổi từ ${s.old} thành ${value}.`;
 case 'jump':return jumpAction(s);
 case 'return':return label==='main'?`main kết thúc với mã ${value}. Mã này không được in ra.`:`Hàm ${label} trả ${value} về nơi gọi.`;
 case 'leave':return `Gặp return trong ${label}.`;
 case 'print':return s.printed?`Đầu ra ghi thêm ${JSON.stringify(trimNote(s.printed,220))}.`:'Không ghi thêm ký tự nào.';
 default:return `${label} · ${s.expr}`;
 }
}
function lineNotes(line){return lesson?.notes?.[data.density-1]?.[line-1]||[]}
function listNotes(notes){return notes.map(n=>`<div class="noteLine ${n.startsWith('Cảnh báo')?'red':''}">${esc(n)}</div>`).join('')}
function renderAnnotated(){
 const lines=labCode.split('\n'), hits=lines.map(()=>[]);
 for(const [i,s] of (lesson.steps||[]).entries())hits[s.line-1]?.push({...s,index:i});
 return lines.map((str,i)=>{
  const notes=lineNotes(i+1),group=hits[i], samples=group.filter(s=>['write','update','init','input','return','param'].includes(s.kind));
  const byVar=new Map();for(let s of samples){let k=s.kind==='return'?'return '+s.label:s.label;if(!byVar.has(k))byVar.set(k,[]);byVar.get(k).push(s.value)}
  const summary=[...byVar].map(([name,vs])=>`${name} = ${vs.length>8?[...vs.slice(0,5),'…',...vs.slice(-2)].join(' → '):vs.join(' → ')}`);
  const tests=group.filter(s=>s.kind==='test');if(tests.length)summary.push(`Điều kiện đúng ${tests.filter(s=>s.value).length} lần, sai ${tests.filter(s=>!s.value).length} lần`);
  const prints=group.filter(s=>s.kind==='print');if(prints.length)summary.push(`In ${JSON.stringify(trimNote(prints.map(s=>s.printed).join(''),110))}`);
  return `<div class="annotated" id="note${i+1}"><div class="lineCode"><button title="Sửa dòng này" onclick="editLine(${i+1})">${i+1}</button><pre>${highlight(str)}</pre></div>${notes.length?`<div class="lineText">${listNotes(notes)}</div>`:''}${summary.length?`<div class="runtimeNote">${esc(summary.join(' · '))}</div>`:''}${group.length?`<button class="link tiny seeStep" onclick="showStep(${group[0].index})">Xem từ bước ${group[0].index+1} ›</button>`:''}</div>`;
 }).join('');
}
function editLine(line){viewLab(0);let ed=$('#editor'),lines=labCode.split('\n'),at=lines.slice(0,line-1).reduce((v,s)=>v+s.length+1,0);ed.focus();ed.setSelectionRange(at,at+lines[line-1].length);ed.scrollTop=Math.max(0,(line-2)*parseFloat(getComputedStyle(ed).lineHeight))}
function revealLine(n){viewLab(1);const node=$('#note'+n);if(node){node.classList.add('spotlight');$('#pip .lab').scrollTop+=node.getBoundingClientRect().top-$('#pip .lab').getBoundingClientRect().top-60}}
function showStep(index){stepIndex=Math.min(lesson.steps.length-1,Math.max(0,index));viewLab(2)}
function renderStep(){
 const a=lesson.steps,i=stepIndex,s=a[i],output=a.slice(0,i+1).map(e=>e.printed||'').join('');
 const selected=labCode.split('\n').slice(s.line-1,Math.min(s.end,s.line+3)).join('\n');
 return `<div class="walk"><div class="between"><button class="tool" onclick="showStep(${i-1})" ${i?'':'disabled'}>‹ Trước</button><b>${i+1} / ${a.length}</b><button class="tool" onclick="showStep(${i+1})" ${i+1<a.length?'':'disabled'}>Tiếp ›</button></div><input aria-label="Chọn bước" id="stepRange" type="range" min="1" max="${a.length}" value="${i+1}" onchange="showStep(+this.value-1)"><button class="link tiny" onclick="revealLine(${s.line})">Dòng ${s.line} · Xem trong mã ›</button><pre class="code">${highlight(selected)}</pre><div class="runtimeNote">${esc(describe(s))}</div><small>Đầu ra ghi nhận đến bước này</small><pre class="code partial">${esc(output||'Chưa ghi nhận ký tự nào')}</pre>${data.density===3?`<small>Lệnh đang xét</small><pre>${esc(s.expr)}</pre>`:''}${listNotes(lineNotes(s.line))}</div>`;
}
function explainResult(){
 const r=lesson,steps=r.steps||[];
  if(r.error)return '<div class="runtimeNote hot">Chương trình đã biên dịch nhưng bị gián đoạn khi chạy. Xem thông báo phía trên.</div>';
 if(!steps.length)return '';
 const writes=steps.filter(s=>s.kind==='print'),total=steps.map(s=>s.printed||'').join(''),clipped=r.count>steps.length;
 const output=total===r.out&&writes.length&&!clipped?`<b>Vì sao có kết quả này?</b><div>${writes.length} lần ghi đầu ra, theo thứ tự bên dưới. Chọn một phần để xem đúng bước in.</div><div class="chunks">${steps.map((s,i)=>s.kind==='print'?`<button onclick="showStep(${i})" class="chunk"><small>Dòng ${s.line}</small><code>${esc(JSON.stringify(trimNote(s.printed,80)))}</code></button>`:'').join('')}</div>`:r.out?'Kết quả trên được lấy từ lần chạy gốc. Chỉ các lệnh in được nhận diện mới có ghi chú.':'Không có dữ liệu in ra. Xem các bước để kiểm tra nhánh nào đã chạy.';
 return `<div class="summaryC">${output}${clipped?`<div class="hot">Đang hiện ${steps.length} bước đầu trong ${r.count} bước. Các giá trị theo dòng chỉ tính phần đã ghi.</div>`:''}</div>`;
}
function viewLab(n){
 labTab=data.explain&&lesson?.notes?n:0;updateControls();$('#codeEdit').hidden=labTab!==0;
 const panel=$('#analysisPanel');panel.innerHTML='';
 if(data.explain&&lesson){
  let msg=lesson.warning?`<div class="runtimeNote hot">${esc(lesson.warning)}</div>`:'';
  if(labTab===1){panel.innerHTML=msg+explainResult()+`<div class="between"><b>Mã có chú thích</b><button class="link tiny" onclick="viewLab(0)">Sửa mã</button></div><small>Chọn số dòng để sửa. Giá trị màu xanh lấy từ lần chạy theo dõi.</small>`+renderAnnotated()}
  else if(labTab===2)panel.innerHTML=renderStep();
  else if(labTab===3)panel.innerHTML=traceTable(lesson,true);
  else panel.innerHTML=msg;
 }
 $('#pip .lab').scrollTop=0;
}
function stopRun(msg='Đã dừng'){
 clearTimeout(timer);worker?.terminate();worker=null;labOut=msg;
 if($('#stdout')){$('#stdout').textContent=msg;$('#run').innerHTML=icon('play_fill')+' Chạy mã';$('#exitStatus').textContent=''}
}
function finishRun(r){
 stopRun((r.diagnostics||'')+r.out);lesson=r;stepIndex=0;
 $('#exitStatus').textContent=r.error?'Có lỗi':'Mã thoát '+r.status;
 if(!labOut)$('#stdout').textContent='(Không có đầu ra)';
 viewLab(1);
 if(r.hint)showFix(r);
 else if(!labTab)$('#pip .lab').scrollTop=$('#pip .lab').scrollHeight;
}
function runC(){
 if(worker){stopRun();lesson=null;viewLab(0);return}
 lesson=null;clearFix();viewLab(0);let original=null;
 const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
 try{
  worker=new Worker(url);const task=worker;$('#run').textContent='Dừng';$('#exitStatus').textContent='';$('#stdout').textContent='Đang biên dịch…';
  task.onmessage=({data:r})=>{
   if(worker!==task)return;
   if(r.original){original=r.original;$('#stdout').textContent=original.out;$('#exitStatus').textContent='Đang phân tích…';return}
   finishRun(r)
  };
  task.onerror=e=>{if(task===worker)original?finishRun({...original,warning:'Phân tích bị gián đoạn.'}):stopRun('Lỗi trình chạy · '+e.message)};
  task.postMessage({zip,code:labCode,input:labIn+(labIn&&!labIn.endsWith('\n')?'\n':''),explain:data.explain});
  timer=setTimeout(()=>original?finishRun({...original,warning:'Đã hết thời gian theo dõi. Kết quả trên lấy từ mã gốc.'}):stopRun('Đã dừng sau 5 giây. Kiểm tra xem vòng lặp có điểm dừng chưa.'),5000)
 }catch(e){stopRun(e.message)}finally{URL.revokeObjectURL(url)}
}
