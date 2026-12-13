// The compiler and the exercises share one renderer. Only audited, bounded
// programs are run when a student opens a question's walkthrough.
const runnable=new Set(`0-14
1-2 1-3 1-4 1-5 1-6 1-8 1-10 1-12 1-13 1-14 1-16 1-19 1-20 1-22 1-23 1-24 1-26 1-28 1-29 1-30 1-33 1-36 1-38 1-40
2-8 2-12 2-14 2-16 2-18 2-20 2-32 2-34 2-36 2-38 2-39
3-4 3-7 3-9 3-11 3-13 3-15 3-16 3-19 3-25 3-29 3-31 3-35 3-36 3-37 3-39
4-6 4-11 4-17 4-19 5-7 5-9 5-10 6-12 6-32 6-35 6-37 6-38
7-1 7-2 7-4 7-5 7-6 7-7 7-8 7-9 7-10 7-11 7-12 7-13 7-14 7-15 7-17 7-18 7-19 7-20 7-23 7-24 7-27 7-28 7-29 7-30 7-33 7-36 7-37 7-39 7-40
9-24 9-38 9-39 9-40 9-45 9-51 9-53 9-56 9-60 9-77 9-80 9-81 9-82 9-85 9-89 9-92 9-102 9-122 9-123 9-124 9-134 9-136
10-1 10-2 10-4 10-6 10-7 10-8 10-9 10-10 10-13 10-14 10-16 10-22 10-24 10-25 10-26 10-30`.split(/\s+/));

function comparison(s){
 const verdict=s.value?'Đúng':'Sai';
 if(!s.variable)return verdict;
 const tail=s.other?s.tail.replace(/\w+$/,String(s.rhs)):s.tail;
 return `${s.pre?s.after:s.old} ${tail||''} → ${verdict}`;
}
function change(s){
 if(!s.variable)return '';
 return s.post||s.pre?`${s.variable} = ${s.old} → ${s.after}`:`${s.variable} = ${s.old}`;
}
function testAction(s){
 if(s.label==='if')return s.value?'Vào nhánh if.':'Bỏ qua nhánh if.';
 if(s.label==='do…while')return s.value?'Quay lại đầu do.':'Kết thúc do…while.';
 return s.value?'Vào thân vòng lặp.':`Thoát ${s.label}.`;
}
function jumpAction(s){
 const loop=s.loops?.filter(l=>l.type!=='switch').at(-1)?.type;
 if(s.label==='break')return `Thoát ${s.loops?.at(-1)?.type||'khối gần nhất'} ngay. Bỏ qua phần còn lại của lượt này.`;
 if(s.label==='continue')return 'Bỏ phần còn lại. '+(loop==='for'?'Cập nhật for rồi xét lại điều kiện.':'Kiểm tra lại điều kiện.');
 return 'Chuyển đến nhãn đích.';
}
function grid(headers,rows,caption){
 return `<div class="traceGrid" role="region" aria-label="${esc(caption)}" tabindex="0"><table><caption>${esc(caption)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(({cells,tone='',step})=>`<tr class="${tone}">${cells.map((v,i)=>`<td data-title="${esc(headers[i])}">${i===0&&step!=null?`<button class="link" onclick="showStep(${step})">${esc(v)} ›</button>`:esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function traceTip(text){return `<div class="traceTip">${esc(text)}</div>`}
function traceTable(result,interactive=false){
 const {steps,count,out}=result;
 const rows=[], rounds=new Map();
 const tips=new Set();
 // Loop IDs are source offsets. Opening a parent iteration resets its children.
 const loopIds=new Set(steps.flatMap(s=>s.loops.map(l=>l.id)));
 function resetChildren(id){for(const child of loopIds)if(child>id)rounds.delete(child)}
 let nestedCalls=false;
 for(const [i,s] of steps.entries()){
  if(s.kind==='entry'&&s.label!=='main')nestedCalls=true;
  const path=s.loops.filter(l=>l.type!=='switch'), inner=path.at(-1);
  const check=s.kind==='test', control=check&&s.label!=='if';
  if(control&&inner&&inner.type!=='do'&&s.value){
   rounds.set(inner.id,(rounds.get(inner.id)||0)+1);resetChildren(inner.id);
  }
  const where=path.map(l=>{
   const n=rounds.get(l.id)??(l.type==='do'?1:0);
   if(l===inner&&control&&l.type!=='do'&&!s.value)return `${l.type} · dừng`;
   return l.type+(nestedCalls?'':` ${n}`);
  }).join(' › ');
  if(control&&inner){
   if(!s.value)rounds.delete(inner.id);
   else if(inner.type==='do'){rounds.set(inner.id,(rounds.get(inner.id)||1)+1);resetChildren(inner.id)}
  }
  if(s.kind==='jump'&&s.label==='break')rounds.delete(s.loops.at(-1)?.id);
  if(s.post)tips.add(`${s.variable}${s.post} dùng giá trị cũ để xét điều kiện. Trước khi đi tiếp, ${s.variable} đã ${s.post==='++'?'tăng':'giảm'} một đơn vị, kể cả khi điều kiện sai.`);
  if(s.pre)tips.add(`${s.pre}${s.variable} thay đổi ${s.variable} trước rồi dùng giá trị mới để kiểm tra.`);
  if(s.label==='do…while')tips.add('do chạy thân trước. Chỉ khi đi đến cuối vòng mới xét có quay lại đầu do hay không.');
  let action=check?testAction(s):describe(s), detail=check?comparison(s):'';
  if(check&&s.variable)detail+='\n'+change(s);
  if(s.kind==='write'||s.kind==='update'||s.kind==='init'||s.kind==='param'||s.kind==='input'){
   detail=`${s.label} = ${s.old===undefined?'':s.old+' → '}${s.value}`;
   action=({init:'Giá trị tại khai báo hoặc đầu vòng.',param:'Nhận đối số.',input:'Đọc dữ liệu.',write:'Ghi giá trị mới.',update:'Cập nhật trước lượt tiếp.'})[s.kind];
  }
  if(s.kind==='print'){detail=s.printed?JSON.stringify(trimNote(s.printed,160)):'∅';action='In thêm vào kết quả.'}
  if(s.kind==='step'||s.kind==='decl')action=s.label;
  if(s.kind==='return')detail=`Trả về ${s.value}`;
  rows.push({step:interactive?i:null,tone:s.kind==='print'?'printed':s.kind==='jump'?'jumped':check&&!s.value?'failed':'',
   cells:[`${i+1} · Dòng ${s.line}`+(where?'\n'+where:''),check?`${s.label} (${s.expr})`:s.expr,detail||'—',action]});
 }
 const clipped=count>steps.length;
 return `<section class="tracePanel"><h3>Bảng chạy tay từng bước</h3>${[...tips].map(traceTip).join('')}
 <small>${interactive?'Chạm số bước để xem lệnh trong mã. ':''}Mỗi dòng ghi một thao tác quan sát được. ${clipped?`Chỉ hiện ${steps.length} bước đầu trên ${count}.`:''}</small>
 ${grid(['Bước · Vòng','Lệnh','Giá trị / Kết quả','Hành động'],rows,'Thứ tự thực hiện')}
 <div class="traceEnd">${out?'Đầu ra của bản chạy':'Chương trình không in ký tự nào.'} ${out?`<code>${esc(trimNote(out,500))}</code>`:''}</div></section>`;
}

function final13(){
 const rows=[
  ['do 1 · j = 0','0 < 2 đúng → j = 1','0 == 1 sai','0 → 1','In 1'],
  ['do 1','1 < 2 đúng → j = 2','1 == 1 đúng','1 → 2','break thoát while bên trong. Không in 2.'],
  ['Cuối do 1','—','2 < 3 đúng','2','Quay lại do. Chỉ j đặt về 0.'],
  ['do 2 · j = 0','0 < 2 đúng → j = 1','2 == 1 sai','2 → 3','In 3. Chưa đến cuối do.'],
  ['do 2','1 < 2 đúng → j = 2','3 == 1 sai','3 → 4','In 4'],
  ['do 2','2 < 2 sai → j = 3','Không xét if','4','Thoát while bên trong.'],
  ['Cuối do 2','—','4 < 3 sai','4','Dừng. Đã in 1 3 4.'],
 ];
 return traceTip('i++ và j++ đưa giá trị cũ vào phép so sánh. Khi biết kết quả đúng hay sai, biến đã tăng 1 trước khi đi tiếp.')+
 grid(['Vòng','while (j++ < 2)','if hoặc cuối do','i','Hành động'],rows.map(cells=>({cells,tone:cells[4].startsWith('In')?'printed':cells[4].startsWith('break')?'jumped':''})),'Ban đầu i = 0, j = 0')+
 traceTip('Vì sao vẫn in 4 khi i đã bằng 3? Lúc đó máy còn ở trong while và chỉ kiểm tra j. Phải ra khỏi while mới kiểm tra i < 3.');
}

// Exercises where running the original would hide the important part of the question.
const paperSteps={
 '10-12':[['Khởi tạo','a[0] = 2, a[1] = 4. Điền 0 vào a[2], a[3], a[4].'],['Đọc ô','Chỉ số 3 là ô thứ tư. a[3] bằng 0.'],['Đo con trỏ','Đề dùng 8 byte cho cả p1 và p2. Kiểu char hay double mô tả đối tượng ở đích.'],['So máy chạy thử','Trên WebAssembly 32-bit cả hai rộng 4 byte. Vì thế máy in 0 4 4.']],
 '10-19':[['a + 1','Sang hàng thứ hai gồm 4, 5, 6.'],['*(a + 1) + 2','Đi tới cột có chỉ số 2. Đọc ô này được 6.'],['p = &a[0][0]','p thuộc hàng đầu. Chỉ p + 0, p + 1, p + 2 trỏ vào các ô trong hàng.'],['p + 3','Có thể tạo địa chỉ ngay sau hàng. Không được đọc qua địa chỉ ấy.'],['p + 4','Vượt giới hạn ngay khi cộng. C17 không bảo đảm cả dòng in.'],['Cách sửa','Dùng a[1][1] để lấy 5. Bản đã sửa in 6 5.']],
 '10-23':[['Vẽ mảng','s1 gồm T | D | T | U | \\0.'],['strlen','Dừng trước \\0, đếm được 4.'],['sizeof','Tính cả ô \\0, được 5 byte.'],['Đoạn 2','s2 trỏ tới chuỗi viết trực tiếp trong mã. Lệnh ghi s2[0] gây hành vi không xác định.'],['Thử sửa','Khai báo char s2[] = "TDTU" để tạo bản sao. Bây giờ có thể đổi chữ đầu thành t.']],
 '10-27':[['Khoảng 0…7','mid = 0 + 7/2 = 3. So 12 với 23.'],['12 < 23','Loại các chỉ số 0 đến 3, còn 4…7.'],['Khoảng 4…7','mid = 4 + 3/2 = 5. a[5] = 23.'],['Dừng','Đã kiểm tra hai ô, tìm thấy ở chỉ số 5.']],
 '10-28':[['Ban đầu','29 10 14 37 13'],['Lượt 1','Số nhỏ nhất là 10. Đổi với 29 → 10 29 14 37 13.'],['Lượt 2','Giữ 10. Số nhỏ nhất còn lại là 13. Đổi với 29 → 10 13 14 37 29.']],
 '7-21':[['Ban đầu','x = 10. Có ba đối số đều ghi lại x.'],['Kiểm tra thứ tự','Dấu phẩy giữa các đối số không buộc ba lần tăng diễn ra theo thứ tự nào.'],['Dừng','Các lần ghi cùng x không có thứ tự bảo đảm. Không lập dãy số đầu ra.']],
 '7-22':[['Tách ký hiệu','a+++a được đọc thành a++ rồi dấu + rồi a.'],['Vế trái','a++ dùng giá trị cũ và có tác dụng phụ là ghi lại a.'],['Vế phải','a đọc chính biến vừa nêu. Dấu + không quy định thứ tự đọc và ghi giữa hai vế.'],['Dừng','Không thể chọn 10 hay 11 theo C17.']],
 '7-31':[['Trước lệnh','a = 5, p trỏ tới a.'],['*p++ = 10','Ghi 10 vào a qua địa chỉ cũ. Sau câu lệnh p trỏ ngay sau a.'],['printf','Đọc *p ở vị trí đó là hành vi không xác định. Không thể khẳng định chương trình in được cả số 10.']],
 '7-32':[['Kiểm tra khai báo','Thiếu <stdlib.h> cho malloc. C17 yêu cầu trình dịch chẩn đoán.'],['Nếu đã thêm thư viện','ptr ban đầu bằng NULL. Tham số p nhận bản sao giá trị đó.'],['Gọi malloc','Nếu thành công, chỉ p nhận địa chỉ mới. Nếu thất bại, *p = 42 đã sai.'],['Về main','ptr vẫn bằng NULL. Đọc *ptr gây hành vi không xác định.']],
 '3-34':[['Hàng đầu','arr[0] có hai ô chứa 1 và 2. p trỏ tới ô đầu.'],['p + 2','Vị trí ngay sau hàng, không được đọc.'],['p + 3','Vượt giới hạn hàng. Muốn đọc 4, dùng arr[1][1].']],
 '3-40':[['Hàng đầu','p trỏ vào hàng gồm 1, 2, 3.'],['p + 3','Đây đã là vị trí ngay sau hàng.'],['p + 4 và p + 5','Cả hai phép cộng đều vượt giới hạn của hàng.'],['Cách sửa','Dùng arr[1][1] và arr[1][2] để đọc 5 và 6.']],
 '4-16':[['Đích','str1 có 5 chữ và một ô kết thúc, tổng cộng 6 ô.'],['Cần thêm','World có 5 chữ. Chuỗi sau khi nối cần 5 + 5 + 1 = 11 ô.'],['Dừng','Chỉ có 6 ô nên strcat ghi vượt mảng. Không thể khẳng định in HelloWorld.']],
 '9-29':[['Tính trước','2 + 4 = 6.'],['So sánh','6 > 2 đúng, 4 < 2 sai.'],['Ghép bằng &&','Muốn đúng phải đúng cả hai. Kết quả là 0.']],
};

function studyRule(q){
 const text=q.t;
 if(/\bscanf\s*\(/.test(text))return 'Ghép lần lượt từng dấu % với địa chỉ nhận dữ liệu. Kiểm tra kiểu của ô nhớ trước khi điền giá trị.';
 if(/\bsizeof\b/.test(text))return 'Khoanh đối tượng trong sizeof. Phân biệt kích thước của cả mảng, của một phần tử và của biến con trỏ.';
 if(/\bstrlen\b|chuỗi|xâu/i.test(text))return 'Vẽ từng ký tự vào một ô. Đánh dấu riêng ô kết thúc \\0 trước khi đếm hoặc sửa chuỗi.';
 if(/\bstruct\b/.test(text))return 'Xác định tên kiểu, tên biến và từng trường. Với biến dùng dấu chấm, với con trỏ đến struct dùng ->.';
 if(/\b(?:FILE|fopen|fclose|fread|fwrite|fgetc|feof)\b/.test(text))return 'Xác định tệp được mở để đọc hay ghi. Kiểm tra mở tệp thành công rồi mới xét thao tác kế tiếp.';
 if(/con trỏ|\bNULL\b/i.test(text))return 'Vẽ mũi tên từ con trỏ đến đối tượng. Đổi địa chỉ và đổi giá trị trong ô được trỏ tới là hai thao tác khác nhau.';
 if(/mảng/i.test(text))return 'Đánh số từ 0. Với n phần tử, chỉ số cuối dùng để đọc là n − 1.';
 if(/\b(?:while|for|continue|break)\b/.test(text))return 'Khoanh thân vòng lặp. Đánh dấu vị trí kiểm tra điều kiện và lệnh làm thay đổi biến đếm.';
 if(/\b(?:printf|fprintf)\b|định dạng/i.test(text))return 'Đối chiếu kiểu dữ liệu với ký hiệu sau dấu %. Phân biệt giá trị của biểu thức với cách hiển thị nó.';
 return '';
}

function reasoning(q){
 const correct=q.a==='X'?'X · '+X:[...q.a].map(c=>c+' · '+q.o[letters.indexOf(c)]).join('\n');
 const rows=[];
 const add=(label,value,tone='')=>rows.push({cells:[label,value],tone});
 if(q.id==='7-13')return final13();
 if(paperSteps[q.id]){
  for(const [label,detail] of paperSteps[q.id])add(label,detail);
 }else if(q.add&&(q.f===5||q.f===11)){
  const lines=q.why.split('\n');
  add('Cách làm',lines.shift());
  if(q.n<=15){
   add('Ban đầu',q.t.split('\n')[0].split('nguyên ').at(-1));
   lines.forEach((line,i)=>add('Lượt '+(i+1),line.split('→').at(-1).trim(),i===0?'printed':''));
  }else{
   const target=q.t.match(/-?\d+\s*$/)?.[0].trim();
   lines[0].replace(/\.$/,'').split(' → ').forEach((v,i)=>add(`Ô ${i}`,`${v} == ${target} → `+(v===target?'Đúng, dừng tại đây.':'Sai.')));
   add('Kết quả',lines[1]);
  }
 }else if(['1-9','1-15','1-18','7-16','10-11','9-46','9-84'].includes(q.id)){
  if(q.id==='7-16'||q.id==='10-11'){
   const n=q.id==='7-16'?5:3;
   for(let i=n;i>=0;i--)add(`Lượt ${n-i+1}`,`${i} ≥ 0 đúng. In ${i}. Sau i--, i = ${i?i-1:'UINT_MAX (giá trị lớn nhất)'}.`);
   add('Lượt tiếp','UINT_MAX ≥ 0 vẫn đúng. Vòng lại tiếp tục.','jumped');
  }else if(q.id==='1-15'){
   for(let i=1;i<=3;i++)add('Lượt '+i,'0 < 5 đúng. In 0. Không có lệnh đổi i nên i vẫn là 0.');
  }else if(q.f===1){for(let i=1;i<=3;i++)add('Lượt '+i,'Điều kiện luôn đúng. In Infinite rồi xuống dòng. Quay lại đầu vòng.')}
  add('Điểm dừng',q.why,'jumped');
 }else{
  const code=getCode(q)[1];
  const negative=/\bSAI\b|không (?:đúng|hợp lệ|thuộc)|ngoại trừ/i.test(q.t.split('\n')[0]);
  if(negative)add('Đọc yêu cầu','Đề hỏi trường hợp sai hoặc ngoại lệ. Đánh dấu các phương án thỏa quy tắc để còn lại ngoại lệ.');
  const rule=studyRule(q);if(rule)add('Cách đọc',rule);
  if(code&&q.a==='X')add('Kiểm tra trước khi tính','Đọc lần lượt các lệnh. Khi một thao tác không có kết quả được bảo đảm, dừng suy luận về đầu ra.');
  const pieces=q.why.split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9])/u).filter(Boolean);
  pieces.forEach((piece,i)=>add(`Bước ${i+1}`,piece));
  if(!code||pieces.length<2)add('Áp dụng',q.example);
  if(!code&&q.a!=='X'&&q.o.some(o=>/cả [AB]|tất cả/i.test(o)))add('Đối chiếu','Đọc từng ý trong lựa chọn tổng hợp. Chỉ cần một ý sai thì không thể chọn cả nhóm.');
  if(q.note&&q.diff)add('Đối chiếu',q.note,'jumped');
 }
 add('Chọn',correct,'printed');
 return grid(['Bước','Cách suy luận'],rows,'Đọc từ trên xuống');
}

const traceCache=new Map();
function walkthrough(q){
 const label=runnable.has(q.id)||q.add||paperSteps[q.id]||q.id==='10-11'||q.id==='7-16'?'Bảng chạy tay từng bước':'Bảng suy luận từng bước';
 return `<details class="guideSteps" data-id="${q.id}" ontoggle="openGuide(this)" ${q.id==='7-13'?'open':''}><summary>${label}</summary><div class="guideBody"></div></details>`;
}
function openGuide(el){
 if(!el.open||!el.isConnected)return;
 const q=byId.get(el.dataset.id),body=el.querySelector('.guideBody');
 if(body.childElementCount)return;
 if(q.id==='7-13'||!runnable.has(q.id)){body.innerHTML=reasoning(q);return}
 if(traceCache.has(q.id)){body.innerHTML=traceCache.get(q.id);return}
 body.textContent='Đang dò từng bước trên thiết bị…';
 const {code,hint}=programFor(q);
 let task,timeout;
 function complete(r){
  clearTimeout(timeout);task?.terminate();
  if(!r?.steps?.length){body.innerHTML=traceTip('Không ghi được lần chạy này. Xem cách suy luận từ đề bên dưới.')+reasoning(q);return}
  const html=(hint?traceTip(hint):'')+'<small>Số dòng theo bản Chạy thử, có thể đã thêm thư viện và main.</small>'+traceTable(r);
  if(traceCache.size>=8)traceCache.delete(traceCache.keys().next().value);
  traceCache.set(q.id,html);body.innerHTML=html;
 }
 const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
 try{
  task=new Worker(url);
  task.onmessage=({data:r})=>{if(!r.original)complete(r)};
  task.onerror=()=>complete();timeout=setTimeout(()=>complete(),5000);
  task.postMessage({code,zip,input:'',explain:true});
 }catch{complete()}finally{URL.revokeObjectURL(url)}
}
