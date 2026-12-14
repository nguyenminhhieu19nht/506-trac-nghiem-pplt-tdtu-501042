"""Run from the project root after npm ci --prefix src."""
import argparse,base64,collections,json,re,subprocess,shutil,zipfile
from pathlib import Path
from html import escape
from supplement import extend
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--pdf',action='store_true',help='Regenerate study PDFs with Chrome before packaging')
args=parser.parse_args()
examples=dict(l.split(' ',1) for p in Path('src').glob('examples?.txt') for l in p.read_text(encoding='utf8').splitlines() if l)
assert len(examples)==506
L=['Có thể bỏ qua','Thấp','Trung bình','Cao','Đáng lưu tâm']
S=['1.1 · Nhập môn C','1.2 · Vòng lặp','1.3 · Hàm và con trỏ','2.1 · Mảng','2.2 · Chuỗi','2.3 · Tìm kiếm và sắp xếp','3.1 · Tệp và struct','3.2 · Đề Final','Tài liệu lý thuyết','Studocu · Trắc nghiệm C']
photos=['BCBCBBCDBB CBCABCCACC','A (01234) (5) (3) C (54321) B (012) A (10) A (012) (3) (54321) B (012) B A (6) (024) A (123) B (134) B (321) A (24) B (123) B A (123) C B (hi) D (6) C (3 lần)','CCBCACA CCB AABBB ABAAB BBACC BBADD CABB A BBBBB','B A B B C A B(3) B (15) D (0) B (30) C B (22) B C (2 3) (4)','BAAAC BACCD ABA BD CDDAC','ABBDBAABAAA']
keys=[re.findall(r'[A-D](?:\(3\))?|\([^)]*\)',t) for t in photos]
assert list(map(len,keys))==[20,40,40,20,20,11],keys
Q=json.loads(Path('src/raw.json').read_text(encoding='utf8'))
answers={9:Path('src/study.txt').read_text(encoding='utf8').splitlines()}
for line in Path('src/review.txt').read_text(encoding='utf8').splitlines():
 if line.startswith('@') and line[1:].isdigit():f=int(line[1:]);answers[f]=[]
 else:answers[f].append(line)
def seq(a):return ' '.join(map(str,a))
for n in range(12,16):
 a=[8,10,1,6,5];steps=[];sel=n<14;asc=n%2==0
 for i in range(4):
  if sel:
   k=(min if asc else max)(range(i,5),key=a.__getitem__);a[k],a[i]=a[i],a[k]
  else:
   for j in range(4-i):
    if (a[j]>a[j+1])==asc:a[j],a[j+1]=a[j+1],a[j]
  steps.append(seq(a))
 opts=['1 10 8 6 5','10 8 1 6 5','8 1 6 5 10','10 8 6 5 1'];assert opts[n-12]==steps[0]
 why=('Selection chọn số '+('nhỏ' if asc else 'lớn')+' nhất còn lại để đưa lên đầu phần chưa xếp.' if sel else 'Bubble quét trái sang phải. Đổi hai ô kề sai thứ tự để đẩy số '+('lớn' if asc else 'nhỏ')+' nhất còn lại về cuối đoạn.')
 answers[5].append('ABCD'[n-12]+'3 '+why+'\n'+'\n'.join('Lượt '+str(i+1)+'  →  '+s for i,s in enumerate(steps))+'|'+'|'.join(opts))
for n,target in enumerate([30,1,50,50,1,-2],16):
 a=[3,5,12,15,20,24,17,30,32,35] if n<19 else [8,10,1,6,5];hit=target in a;cnt=a.index(target)+1 if hit else len(a)
 steps=' → '.join(map(str,a[:cnt]));outcome=f'Tìm thấy ở chỉ số {cnt-1}' if hit else 'Không tìm thấy'
 opts=[f'{outcome} sau {cnt} lần so sánh',f'Tìm thấy ở chỉ số {cnt} sau {cnt+1} lần so sánh',f'Không tìm thấy sau {cnt-1} lần so sánh','Tìm thấy ngay ở chỉ số 0'];k=(n*3)%4;opts[0],opts[k]=opts[k],opts[0]
 answers[5].append('ABCD'[k]+'3 Mảng chưa sắp xếp ('+('24 đứng trước 17' if n<19 else '10 đứng trước 1')+'). Không thể loại nửa mảng một cách chắc chắn. Duyệt từ chỉ số 0 và dừng khi khớp hoặc hết mảng.\n'+steps+f'.\n{outcome} sau {cnt} lần so sánh.|'+'|'.join(opts))
counts=collections.Counter((r['f'],r['n']) for r in Q);seen=collections.Counter()
for q in Q:
 i,n,id=q['f'],q['n'],q['id'];j=int(id.split('-')[1]);o=q['o'];q['part']='';q['note']='';q['add']=not o
 if i in [3,6,2]:q['part']=({3:['Mảng 1 chiều','Mảng 2 chiều'],6:['Tập tin','Struct'],2:['Hàm','Con trỏ']})[i][j>20]
 if i==9:
  seen[n]+=1
  if counts[i,n]>1:q['part']='Bản '+str(seen[n])
  if j in [144,179,194]:o[-1],q['note']=o[-1].split('\n',1)
  if j in [23,108,129,141,183,189,190,193,199,225,229]:
   for t,s in enumerate(o):
    m=re.search(r'\[ c =| {2,}\(',s)
    if m:q['note']='Ghi cạnh '+chr(65+t)+' · '+s[m.start():].strip();o[t]=s[:m.start()].strip()
  if j==190:q['k']='C';q['method']='Chú thích đỏ'
  if j==198:q['k']='D';q['method']='In đậm'
  if j==10:o[0]='(a     b).'
 line=answers[i][j-1];head,why=line.split(' ',1);q['a']=head[:-1];q['l']=int(head[-1]);q['why']=why
 if not o:
  q['why'],*opts=why.split('|');o.extend(opts);assert len(o)==4,id
  if i==5:q['ask']='Sau lượt ngoài đầu tiên, mảng có thứ tự nào?'+(' Quét từ trái sang phải.' if n>13 else '') if n<=15 else 'Nếu tìm tuần tự từ trái sang phải, kết quả nào đúng?'
 assert all(c in 'ABCDE'[:len(o)]+'X' for c in q['a']) and all(o) and q['why'],id
 if i<6 and j<=len(keys[i]):
  src=keys[i][j-1];q['photo']='đáp án '+S[i];q['orig']=src
  if '(' in src:
   clean=lambda x:re.sub(r'\s|lần','',x.lower()).strip('()')
   assert clean(src[src.index('('):])==clean(o[ord(q['a'])-65]),(id,src,o)
   q['k']=q['a']
  else:q['k']=src
 q['example']=examples[id]
 q['why']=q['why'].replace('\\\\','\\')
 fixes={'2-17':'X','6-31':'ABCD','6-39':'AD','9-17':'AC','9-49':'AB','9-100':'X','9-146':'X','9-181':'B','9-198':'X','9-200':'AB','9-201':'X'}
 q['a']=fixes.get(id,q['a'])
 if id=='9-181':q['why']='B chính xác vì hai trường có thể cùng kiểu như hai tọa độ int. A không nên hiểu là các trường bắt buộc phải khác kiểu. Nguồn chọn C theo cách nói khái quát.'
 if id=='9-200':q['why']+=' Vì vậy nếu xét chặt chẽ thì cả A cũng có thể sai.'
 if id=='9-190':q['why']+=' Có lỗi trong mã không đồng nghĩa với việc máy chắc chắn báo lỗi.'
 if id=='9-140':q['why']+=" Ngoài ra, \\T không phải chuỗi thoát hợp lệ."
 if id=='9-67':q['why']=q['why'].replace('Kết quả không xác định','Hành vi không xác định')
 if id=='9-100':q['why']='Không có lựa chọn tương đương trong C17. gets bị loại khỏi chuẩn từ C11. '+q['why']
 if id=='9-201':q['why']='Thiếu kích thước kiểu và quy tắc căn chỉnh. '+q['why']
 if id=='6-39':q['why']+=' A đúng theo nghĩa hẹp của tham số kiểu struct. D bao quát cả hai cách chuyển dữ liệu.'
 if id=='6-31':q['why']+=' Vì vậy cả bốn lựa chọn đều có thể bảo vệ được.'
 if id=='7-13':q['why']+=' Dãy thực tế khác cả bốn phương án.'
 if id in ['0-9','0-10']:q['why']+=' Trong C17, const tạo đối tượng chỉ đọc, không mặc nhiên tạo biểu thức hằng nguyên.'
 if id=='0-18':q['why']='A dùng switch (x), nhãn case hằng nguyên và dấu hai chấm. Thân switch là một câu lệnh, thường là một khối trong ngoặc nhọn như ở đây. B, C, D dùng cú pháp giả mã.'
 if id=='1-40':q['example']='Máy in thử từng tờ và dừng ngay khi tờ thứ ba đạt chuẩn.'
 if id=='2-14':q['why']+=' Đồng thời phải sửa đầu hàm thành void swap(int *a, int *b) và đổi nội dung *a, *b qua một biến tạm.'
 if id=='3-20':q['ask']='Hãy tính giá trị biểu thức truyền vào printf. Giả sử đã dùng đúng định dạng %zu.'
 if id in ['3-14','3-20','3-32','4-13']:q['why']+=' Trên hệ thông dụng, dùng %d với size_t gây hành vi không xác định. Kết quả trên là giá trị biểu thức, mã nguyên văn không được bảo đảm in đúng số đó.'
 if id=='6-17':q['why']+=' Dùng fp chưa khởi tạo ở đây gây hành vi không xác định.'
 if id=='7-31':q['why']=q['why'].replace('Ghi 10 vào a rồi p trỏ ngay sau a.', 'Sau câu lệnh, a bằng 10 và p trỏ ngay sau a.')
 if id=='7-32':q['why']+=' Nếu malloc thất bại thì *p = 42 ngay trong func đã là hành vi không xác định.'
 if id=='9-23':
  q['note']=q['note'].replace('2b','2ᵇ');q['why']+=' Chỉ xét c=(a<<=b). Không viết thêm a=(a<<=b) như chú thích vì sửa a hai lần mà không có thứ tự bảo đảm trong C17.'
 if id=='9-26':q['why']=q['why'].replace('dùng 10u','khai báo unsigned int i = 10u')
 if id in ['9-30','9-186']:
  q['a']='AC';q['why']+=' A theo nghĩa thông thường. Nếu biến khác cũng là con trỏ cùng kiểu, p = q sao chép giá trị địa chỉ từ q. Theo nghĩa rộng đó, C cũng hợp lý.'
 if id=='9-33':
  o[0]=o[0].replace('10-38','10⁻³⁸').replace('1038','10³⁸');q['a']='X';q['why']=q['why'].replace('số mũ in phẳng và cận dưới chưa chuẩn','nhưng cận dưới chưa chuẩn')
 if id=='9-110':q['why']+=' Hiểu bước 5 là lấy số dư và “số đó” ở bước 3 là số dư vừa tính.'
 if id=='9-146':q['why']+=' rt và wt là phần mở rộng ngoài ISO C17.'
 if id in ['9-167','9-170','9-171']:q['why']+=' Chấm ý nghĩa chế độ mở. Cú pháp nguyên văn không phải lời gọi hợp lệ.'
 if id=='9-170':q['example']='Mở nhật ký bằng r+, lưu vị trí với ftell rồi dùng fseek với SEEK_SET để quay lại vị trí đó trước khi ghi.'
 if id=='9-171':q['why']+=' Ví dụ trên POSIX dùng int fd = open(tep1, O_WRONLY | O_TRUNC);.'
 if id=='9-179':q['note']='Tóm lược sơ đồ gốc với con trỏ giả định 2 byte.\nCách 1 lưu 1 KB dữ liệu và một liên kết 2 byte trong mỗi nút.\nCách 2 lưu hai con trỏ 2 byte trong mỗi nút và giữ khối dữ liệu 1 KB bên ngoài. Có thể hoán đổi hai con trỏ tới dữ liệu.'
 if id=='9-184':q['why']=q['why'].replace('trung bình thực 10/3','trung bình thực 10.0/3.0 ≈ 3,333')
 if id in ['9-208','9-209']:q['why']+=' Chính head lưu địa chỉ. *head là đối tượng nút đầu khi head trỏ đến nút đó.'
 q['diff']='' if not q['k'] or q['a']==q['k'] else ('Bổ sung lựa chọn' if set(q['k'])<set(q['a']) else 'Khác đáp án')
 if id in '0-20 2-8 3-14 3-20 3-26 3-28 3-32 4-8 4-13 4-17 6-40 7-28 7-29 7-30 7-32 9-10 9-20 9-23 9-26 9-46 9-84 9-88 9-110 9-113 9-134 9-157 9-167 9-170 9-171 9-189 9-192 9-237'.split():q['diff']='Cần điều kiện'
 if not q['k'] and (q['a']=='X' or len(q['a'])>1 or id in ['3-34','3-40']):q['diff']='Đề mơ hồ'
 if id=='3-7':q['note']='Ảnh ghi 7b(3). PDF không có lựa chọn B. Chấm theo kết quả 3 trong ngoặc.'
 if id=='1-36':q['note']='Ảnh ghi hi bằng chữ thường. Code in Hi, phân biệt hoa thường.';q['diff']='Cần điều kiện'
 if id=='9-174':q['why']+=' C sai vì sinhvien không phải biến có trường vaotruong.'
 if id=='9-10':q['note']='Phương án A bị trống giữa a và b ngay trong bản PDF.'
assert len(Q)==506 and sum(len(x) for x in answers.values())==506
print(collections.Counter(q['diff'] for q in Q),collections.Counter(q['l'] for q in Q),sum(bool(q['k']) for q in Q))
def text(p):return Path('src',p).read_text(encoding='utf8')
def b64(p):return base64.b64encode(Path('src',p).read_bytes()).decode()

data=dict(Q=Q,S=S,L=L,**json.loads(text('course.json')))
extend(data)
print('Tổng',len(Q),collections.Counter(q['diff'] for q in Q))
payload=json.dumps(data,ensure_ascii=False)
Path('src/ready.json').write_text(payload,encoding='utf8')
if args.pdf:
    from printdocs import main as print_pdfs
    print_pdfs()

subprocess.run([shutil.which('npm') or 'npm','run','build'],cwd='src',check=True)
licenses=['node_modules/framework7/LICENSE','node_modules/framework7-icons/LICENSE',
          'node_modules/fflate/LICENSE','node_modules/@bjorn3/browser_wasi_shim/LICENSE-MIT','xcc.LICENSE']
licenses.extend('node_modules/@lezer/'+lib+'/LICENSE' for lib in ['common','lr','highlight','cpp'])
html=text('app.html')
for marker,content in {
    '/*LABCSS*/':text('lab.css'), '/*LABJS*/':text('lab.js')+'\n'+text('walkthrough.js'),
    '/*F7*/':text('node_modules/framework7/framework7.min.css'),
    'ICON64':b64('node_modules/framework7-icons/fonts/Framework7Icons-Regular.woff2'),
    'ZIP64':b64('wcc.zip'), '/*WORKER*/':json.dumps(text('run.min.js')).replace('</','<\\/'),
    'LICENSES':escape('\n'.join(p+'\n'+text(p) for p in licenses)),
    '/*DATA*/':payload.replace('</','<\\/'),
}.items():
    assert html.count(marker)==1,marker
    html=html.replace(marker,content)

outdir=Path('OnThi')
outdir.mkdir(exist_ok=True)
(outdir/'PPLT.html').write_text(html,encoding='utf8',newline='\n')
with zipfile.ZipFile('PPLT-506.zip.tmp','w',compression=zipfile.ZIP_DEFLATED) as z:
    # Ignore checkout timestamps so identical inputs yield a stable download.
    for file in ['PPLT.html','OnNhanh.pdf','BaoCao-506.pdf','DoiChieu.pdf','DOC-TRUOC.txt']:
        path=Path('src/guide.txt') if file.endswith('.txt') else outdir/file
        info=zipfile.ZipInfo(file)
        info.create_system=3
        info.external_attr=0o100644 << 16
        z.writestr(info,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
Path('PPLT-506.zip.tmp').replace('PPLT-506.zip')
