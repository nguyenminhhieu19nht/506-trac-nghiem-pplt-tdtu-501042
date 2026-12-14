// Interpret XCC's first error. Offsets refer to the original textarea value.
const headers={
  'stdio.h':'printf fprintf sprintf snprintf putchar puts scanf fscanf sscanf getchar fgets fgetc fputs fopen fclose fseek ftell feof fread fwrite FILE EOF stdin stdout stderr',
  'stdlib.h':'malloc calloc realloc free atoi atof strtol exit rand srand qsort abs',
  'string.h':'strlen strcpy strncpy strcat strncat strcmp strncmp strchr strstr memcpy memset',
  'math.h':'sqrt pow sin cos tan floor ceil fabs round log exp fmod',
  'ctype.h':'isdigit isalpha isspace toupper tolower',
  'stdbool.h':'bool true false', 'stddef.h':'NULL size_t', 'limits.h':'INT_MAX INT_MIN UINT_MAX'
};
const headerFor=name=>Object.keys(headers).find(h=>headers[h].split(' ').includes(name));
const symbols={prinft:'printf',prinf:'printf',print:'printf',pritnf:'printf',scan:'scanf',scnaf:'scanf',scantf:'scanf',retrun:'return',retun:'return',whlie:'while',interger:'int',floar:'float',Printf:'printf',Scanf:'scanf'};

// Mask comments and literals without moving the caret. A brace in a string
// or a comment should never suggest closing a block.
function scan(code){
  const chars=code.split(''),stack=[];
  let quote='',comment='',start=-1,extra=-1,smart=-1;
  const pairs={')':'(',']':'[','}':'{'};
  for(let i=0;i<code.length;i++){
    const ch=code[i],next=code[i+1];
    if(ch==='\n'){if(comment==='//')comment='';continue}
    if(comment){
      chars[i]=' ';
      if(comment==='/*'&&ch==='*'&&next==='/'){chars[++i]=' ';comment=''}
    }else if(quote){
      if(ch==='\\'&&next){chars[i]=' ';i++;if(next!=='\n')chars[i]=' '}
      else if(ch===quote)quote='';else chars[i]=' ';
    }else if(ch==='/'&&(next==='/'||next==='*')){
      start=i;comment=ch+next;chars[i]=' ';chars[++i]=' ';
    }else if(ch==='"'||ch==="'"){quote=ch;start=i}
    else if(/[“”‘’]/.test(ch)&&smart<0)smart=i;
    else if('([{'.includes(ch))stack.push({ch,i});
    else if(pairs[ch]){
      if(stack.at(-1)?.ch===pairs[ch])stack.pop();else if(extra<0)extra=i;
    }
  }
  return {masked:chars.join(''),stack,extra,smart,quote,comment,start};
}

export function diagnose(code,raw){
  const lines=code.split('\n'),starts=[0];
  for(let i=0;i<lines.length-1;i++)starts.push(starts[i]+lines[i].length+1);
  const messages=[...raw.matchAll(/^main\.c\((\d+)\):[ \t]*([^\n]+)/gm)].filter(m=>!/^warning:|^note:/i.test(m[2]));
  const first=messages[0],msg=first?.[2]||'';
  const reported=first?Math.min(lines.length,Math.max(1,Number(first[1]))):null;
  const line=lines[(reported||1)-1],base=starts[(reported||1)-1];
  const caret=first?raw.slice(first.index).split('\n')[2]?.indexOf('^')??-1:-1;
  const col=Math.max(0,Math.min(line.length,caret));
  const at=base+col;
  const state=scan(code),clean=state.masked;
  const name=msg.match(/`([^'`]+)['`]/)?.[1]||'';
  const patch=(from,to,text)=>({from,to,text});
  function hint(title,why,how,example='',pos=reported?at:null,fix=null){
    const target=pos==null?null:code.slice(0,pos).split('\n').length;
    return {title,why,how,example,reported,target,pos,patch:fix,multiple:messages.length>1};
  }
  if(!code.trim()||/Unresolved: env\.__main/.test(raw))return hint('Chưa có hàm main để bắt đầu chạy',
    'Trình chạy cần một chương trình C có điểm bắt đầu.', 'Đặt các lệnh cần chạy trong main. Nếu đã viết hàm riêng, gọi hàm đó từ main.',
    'int main(void) {\n    return 0;\n}',code.length);
  const file=raw.match(/^Cannot open file: [<"]([^>"\n]+)/m)?.[1];
  if(file){
    const i=lines.findIndex(s=>/^\s*#\s*include/.test(s)&&s.includes(file));
    const pos=i<0?null:starts[i]+lines[i].indexOf(file);
    const right=({__proto__:null,'stido.h':'stdio.h','studio.h':'stdio.h','stdio':'stdio.h','stdlib':'stdlib.h','math':'math.h','string':'string.h'})[file];
    if(file==='conio.h')return hint('Trình chạy này không có conio.h','Đây là thư viện riêng của một số môi trường C cũ.', 'Bỏ dòng include này và các lệnh như clrscr(). Nếu cần đọc một ký tự, dùng getchar() với stdio.h.','',pos);
    return hint(`Không tìm thấy ${file}`,'Tên tệp có thể bị gõ nhầm hoặc thư viện chưa có trong trình chạy.',right?`Thử đổi tên thành ${right}.`:'Kiểm tra tên, đuôi .h và chữ hoa, chữ thường. Tệp trên máy riêng không tự xuất hiện trong trình chạy.',right?`#include <${right}>`:'',pos,right&&pos!=null?patch(pos,pos+file.length,right):null);
  }
  const unresolved=raw.match(/^Unresolved: env\.(\w+)/m)?.[1];
  if(unresolved)return hint(`Thiếu phần định nghĩa của ${unresolved}`,'Trình chạy thấy tên nhưng chưa tìm được phần cài đặt để ghép vào chương trình.','Kiểm tra chính tả, thêm định nghĩa hàm nếu bạn mới viết nguyên mẫu, hoặc kiểm tra thư viện cần dùng.','',clean.indexOf(unresolved)>=0?clean.indexOf(unresolved):null);
  if(state.smart>=0&&(!first||state.smart<=base+line.length))return hint('Có dấu nháy cong trong mã','Sao chép từ tài liệu có thể làm dấu nháy thẳng biến thành nháy cong.','Dùng dấu nháy thẳng cho chuỗi và ký tự.',`printf("Xin chao");\nchar c = 'A';`,state.smart);
  if(/not closed/i.test(msg)){
    if(/comment/i.test(msg))return hint('Chưa đóng chú thích','Phần bắt đầu bằng /* sẽ kéo dài đến khi gặp */.','Đặt */ ngay cuối phần muốn chú thích.','/* Ghi chú */',state.comment==='/*'?state.start:at);
    const string=/string/i.test(msg);
    return hint(string?'Chuỗi còn thiếu dấu nháy kép':'Ký tự còn thiếu dấu nháy đơn','Dấu nháy mở và đóng phải cùng loại.','Kiểm tra cuối phần văn bản. Dùng \\n nếu muốn in xuống dòng.',string?'printf("Xin chao\\n");':"char c = 'A';",state.quote?state.start:at);
  }
  if(/undeclared/.test(msg)&&name){
    const header=headerFor(name);
    const replacement=Object.hasOwn(symbols,name)?symbols[name]:null;
    const pos=clean.startsWith(name,at)?at:base+Math.max(0,line.indexOf(name));
    if(header&&!clean.slice(0,pos).includes('<'+header+'>')){
      const include=`#include <${header}>`;
      return hint(`Chưa khai báo ${name}`,`Trình biên dịch gặp ${name} trước khi biết tên này. Thư viện ${header} có sẵn khai báo cần dùng.`, 'Thêm dòng sau ở đầu chương trình.',include,pos,patch(0,0,include+'\n'));
    }
    if(replacement&&clean.startsWith(name,pos)){
      const h=headerFor(replacement),prefix=h&&!code.includes('<'+h+'>')?`#include <${h}>\n`:'';
      return hint(`Có thể bạn định viết ${replacement}`,`Trình biên dịch chưa biết tên “${name}”. C phân biệt chữ hoa và chữ thường.`,`Đổi ${name} thành ${replacement}.`+(prefix?' Thêm tệp tiêu đề ở đầu chương trình.':''),prefix+line.slice(0,pos-base)+replacement+line.slice(pos-base+name.length),pos,prefix?patch(0,pos+name.length,prefix+code.slice(0,pos)+replacement):patch(pos,pos+name.length,replacement));
    }
    return hint(`Chưa nhận ra tên “${name}”`,'Tên này chưa được khai báo ở nơi bạn đang dùng. Một biến tạo trong cặp { } chỉ dùng được trong phạm vi của nó.', 'Kiểm tra cách viết và chữ hoa, chữ thường. Nếu đây là biến mới, khai báo đúng kiểu trước khi dùng. Nếu là hàm, kiểm tra nguyên mẫu và thư viện.',/^[A-Za-z_]\w*$/.test(name)&&!/^\s*\(/.test(code.slice(pos+name.length))?`int ${name} = 0;  // Ví dụ nếu cần số nguyên`:'',pos);
  }
  if(/already defined/.test(msg))return hint(`Tên “${name}” đã được định nghĩa`, 'Hai định nghĩa trùng tên trong cùng phạm vi làm trình biên dịch không biết dùng định nghĩa nào.', /function/.test(msg)?'Chỉ giữ một định nghĩa hàm có tên này.':'Nếu chỉ muốn đổi giá trị của biến, bỏ kiểu ở lần gán sau. Nếu là biến khác, đặt tên khác.','int n = 1;\nn = 2;');
  const arity=msg.match(/function `([^']+)' expect (\d+) arguments?, but (\d+)/);
  if(arity)return hint(`Hàm ${arity[1]} cần ${arity[2]} đối số`,`Lần gọi này đang truyền ${arity[3]} đối số.`, 'So lại với khai báo hàm. Đặt đúng số giá trị trong ngoặc, phân cách bằng dấu phẩy.',`int tong(int a, int b);\nint k = tong(2, 3);`);
  if(name===';'&&/expected/.test(msg)){
    const left=clean.slice(0,at).trimEnd(),pos=left.length;
    const start=left.lastIndexOf('\n')+1;
    const inFor=/\bfor\s*\([^)]*$/.test(left.slice(-300));
    if(inFor)return hint('Kiểm tra hai dấu ; trong for','Vòng for có ba phần gồm khởi tạo, điều kiện và cập nhật.','Dùng hai dấu ; để ngăn ba phần, kể cả khi bỏ trống một phần.','for (int i = 0; i < 5; i++) { }',pos,patch(pos,pos,';'));
    if(pos&&caret>=0&&!/[;{]$/.test(left))return hint('Có thể thiếu dấu ; cuối câu lệnh',
      pos<base?'Máy đọc sang dòng tiếp theo mới nhận ra lệnh trước chưa kết thúc.':'Máy đang chờ dấu ; trước khi đọc tiếp.',
      'Thử thêm ; ngay sau phần lệnh được đánh dấu.',code.slice(start,pos)+';',pos,patch(pos,pos,';'));
  }
  if(/expected/.test(msg)&&name==='}'&&state.stack.some(s=>s.ch==='{')){
    const opening=state.stack.findLast(s=>s.ch==='{');
    return hint('Có khối lệnh chưa đóng','Dấu { ở dòng được đánh dấu chưa có dấu } đi cùng.','Kiểm tra xem khối nên kết thúc ở đâu. Nếu thiếu dấu cuối chương trình, thêm } ở dòng cuối.','',opening.i,patch(code.length,code.length,'\n}'));
  }
  if(/expected/.test(msg)&&(/`\)|`\]/.test(msg)||(/type expected/.test(msg)&&/main\s*\(/.test(line)))){
    const closing=name===']'?']':')';
    const comma=name===','&&!/[;{}]/.test(line[col]||';');
    const token=comma?',':closing;
    return hint(comma?'Kiểm tra dấu phẩy giữa các đối số':`Có thể thiếu dấu ${closing}`,comma?'Máy gặp một giá trị mới khi vẫn đang đọc đối số trước.':`Máy đang chờ dấu ${closing} để khép phần vừa mở.`,comma?'Tách các đối số bằng dấu phẩy và đóng ngoặc sau đối số cuối.':`Kiểm tra cặp ngoặc ở đây và thử thêm ${closing} trước ký hiệu được đánh dấu.`,comma?'printf("%d", n);':closing===']'?'int a[3];':'if (n > 0) { n--; }',at,caret<0?null:patch(at,at,token));
  }
  if(state.extra>=0&&state.extra<=base+line.length&&/unexpected|expected/.test(msg))return hint('Kiểm tra dấu ngoặc đóng',`Dấu ${code[state.extra]} chưa khớp với ngoặc mở trước đó.`,'Đếm từng cặp ngoặc. Nếu đã đóng đủ, bỏ dấu thừa.','',state.extra,patch(state.extra,state.extra+1,''));
  if(/expression expected/.test(msg)){
    const invalid=clean.slice(base,base+line.length).match(/===|!==|=>|=</);
    if(invalid){const pos=base+invalid.index,token=({'===':'==','!==':'!=','=>':'>=','=<':'<='})[invalid[0]];
      return hint('Kiểm tra toán tử so sánh',`C không viết phép so sánh bằng ${invalid[0]}.`,`Thử dùng ${token}.`,'',pos,patch(pos,pos+invalid[0].length,token))}
    if(/^else\b/.test(clean.slice(at)))return hint('else chưa ghép được với if','Có thể có một lệnh hoặc dấu ; thừa sau khối if.', 'Đặt else ngay sau lệnh hoặc khối của if tương ứng.','if (x > 0) { x--; } else { x++; }');
    return hint('Thiếu giá trị hoặc biểu thức','Trình biên dịch đang chờ một giá trị, tên biến hoặc phép tính.','Kiểm tra ngay trước vị trí được đánh dấu, nhất là sau dấu = hoặc toán tử ở cuối lệnh.','int n = 5;\nint m = n + 1;');
  }
  const rules=[
    [/outside of loop/,'Lệnh đặt ngoài vòng lặp',name==='break'?'Đặt break trong vòng lặp hoặc switch.':'Đặt continue trong thân for, while hoặc do…while.'],
    [/outside of .*switch/,'Nhãn chưa nằm trong switch','Đặt case hoặc default trong khối của switch.','switch (n) { case 1: break; }'],
    [/void function.*return/,'Hàm void đang trả về giá trị','Với hàm void, dùng return; để thoát. Nếu cần trả về một số nguyên, đổi kiểu hàm thành int.','int main(void) { return 0; }'],
    [/return.*required a value/,'Thiếu giá trị trả về','Thêm giá trị cùng kiểu với kiểu trả về của hàm.','int main(void) { return 0; }'],
    [/cannot call except function/,'Bạn đang gọi một đối tượng như hàm','Kiểm tra tên đứng trước dấu (. Nếu định nhân hai biểu thức, hãy viết dấu *.','int y = n * (n + 1);'],
    [/excess elements/,'Danh sách khởi tạo có quá nhiều phần tử','Đếm lại số ô và số giá trị. Tăng kích thước hoặc bớt giá trị.','int a[3] = {1, 2, 3};'],
    [/array or pointer required/,'Không thể dùng chỉ số ở đây','Kiểm tra biến trước [ ]. Cần một mảng hoặc con trỏ phù hợp.','int a[3] = {1, 2, 3};\nint x = a[0];'],
    [/cannot assign to array/i,'Không thể gán cả mảng bằng dấu = sau khi khai báo','Đặt giá trị ngay khi khai báo hoặc gán từng phần tử.','char s[] = "Hello";'],
    [/cannot assign/i,'Vế trái không nhận được giá trị','Đặt biến có thể sửa bên trái dấu =. Khi so sánh bằng nhau, dùng ==.','int x = 5;\nif (x == 5) { x = 6; }'],
    [/cannot dereference/,'Dấu * cần một con trỏ','Kiểm tra kiểu của biểu thức sau dấu *. Nếu đã có giá trị số, không cần đọc qua con trỏ.','int x = 5;\nint *p = &x;\nint y = *p;'],
    [/non struct|non pointer|exist in the struct/,'Kiểm tra cách truy cập trường','Xem lại tên trường. Dùng dấu . cho biến struct và -> cho con trỏ trỏ tới struct.','struct Point { int x; };\nstruct Point a = {1}, *p = &a;\na.x = 2;\np->x = 3;'],
    [/int type expected/,'Phép toán cần số nguyên','Kiểm tra kiểu hai vế. Phép % chỉ dùng cho số nguyên. Với số thực, xem hàm fmod trong math.h.','int du = 7 % 2;'],
    [/number type expected/,'Phép toán cần giá trị số','Kiểm tra xem có dùng nhầm địa chỉ hoặc tên mảng ở chỗ cần một con số không.'],
    [/type expected/,'Thiếu hoặc sai tên kiểu','Kiểm tra kiểu trước tên biến và trước từng tham số của hàm.','int tong(int a, int b) { return a + b; }'],
    [/not found/,'Không tìm thấy tên đích','Kiểm tra cách viết tên và nhãn đích của goto trong cùng hàm.']
  ];
  const rule=rules.find(([pattern])=>pattern.test(msg));
  if(rule)return hint(rule[1],rule[2],'Sửa dòng được đánh dấu rồi chạy lại.',rule[3]);
  return hint('Chưa xác định chắc nguyên nhân',reported?'Trình biên dịch dừng khi đọc đến vị trí này. Lỗi có thể bắt đầu từ dòng trước.':'Trình biên dịch chưa cung cấp vị trí rõ ràng.', 'Kiểm tra cú pháp, dấu ; và cặp ngoặc ở lệnh gần nhất. Mở thông báo gốc để xem thêm.');
}
