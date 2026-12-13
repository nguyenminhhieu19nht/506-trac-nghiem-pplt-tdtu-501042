"""In ba tài liệu ôn thi từ src/ready.json bằng Chrome."""

import json
import re
from collections import Counter
from html import escape as esc
from pathlib import Path
from unicodedata import normalize

from playwright.sync_api import sync_playwright


SRC = Path(__file__).resolve().parent
OUTPUT = SRC.parent / 'OnThi'
CREDIT = 'Tạo bởi Nguyễn Minh Hiếu - Hệ thống Thông tin · Astra 6.3 High hân hạnh đồng hành cùng chương trình'
LEGEND = ('Nhiều chữ cái ghi các lựa chọn được chấp nhận. '
          '<b>X</b> nghĩa là không có đáp án hoàn toàn đúng hoặc đề thiếu dữ kiện.')

# Mã theo thứ tự trong từng nguồn. Số câu in trên PDF có thể trùng hoặc nhảy số.
PRACTICE = {
    3: ('Dò bước nhảy, thân rỗng, continue và vòng lồng nhau.', '0-17 1-3 1-4 1-24 7-6 7-10'),
    4: ('Vẽ ô nhớ, phân biệt đổi địa chỉ với đổi giá trị. Kiểm tra biên.', '2-36 2-38 2-39 3-11 3-15 3-17'),
    1: ('Xác định kiểu trước khi tính và ghép định dạng.', '0-7 9-11 9-21 9-29'),
    2: ('Đối chiếu khai báo, lời gọi và bản sao tham số.', '2-5 2-14 2-16 2-19'),
    7: ('Đếm cả byte kết thúc khi tính chỗ chứa chuỗi.', '4-5 4-8 4-10 4-14'),
    9: ('Kiểm tra thứ tự đầu vào và mô phỏng một lượt.', '5-6 5-10 5-12 5-14'),
    5: ('Chốt số cột và kích thước một hàng.', '3-22 3-26 3-32'),
    6: ('Chọn chế độ mở và kiểm tra kết quả đọc.', '6-7 6-13 6-16'),
    8: ('Đánh dấu điểm dừng rồi lần ngược giá trị trả về.', '2-18'),
    10: ('Xét kiểu của vế trái trước khi chọn dấu truy cập.', '6-25 6-37 6-40'),
}

CSS = r'''
@page {
  size:A4; margin:16mm 15mm 16mm;
  font: 8.4pt "Segoe UI",sans-serif; color:#536379;
  @top-left {content:"501042    /    PHƯƠNG PHÁP LẬP TRÌNH"; font-weight:700; color:#0065ca; letter-spacing:.6pt}
  @top-right {content:"__TITLE__"}
  @bottom-left {content:"__CREDIT__"; font-size:7.4pt}
  @bottom-right {content:counter(page) "   /   " counter(pages); font-weight:700}
}
* {box-sizing:border-box; print-color-adjust:exact; -webkit-print-color-adjust:exact}
body {margin:0; width:179mm; color:#19283f; font:10.6pt/1.38 "Segoe UI",Arial,sans-serif; overflow-wrap:anywhere}
h1,h2,h3,p {margin:0}
h1,h2,h3,.head,.meta {break-after:avoid}
h1 {font-size:26pt; line-height:1.16; letter-spacing:-.8pt; margin:1.5mm 0 3mm}
h2 {font-size:15.5pt; letter-spacing:-.35pt; margin:5mm 0 2mm}
h3 {font-size:13.5pt; letter-spacing:-.2pt; margin:0 0 1.5mm}
a,.eyebrow,.qid,.label {color:#005fbd; font-weight:700; text-decoration:none}
.eyebrow {font-size:9pt; letter-spacing:1pt; text-transform:uppercase}
.new {break-before:page}
.intro,.tip,.result,.code {border-radius:3mm; padding:3mm 4mm; background:#eff6ff}
.muted,.meta {color:#4a5c75}
.small,.meta {font-size:9.3pt}
.stats {display:flex; gap:2mm; margin:3mm 0}
.tile {flex:1; border-radius:3mm; padding:2.6mm; font-size:9pt; font-weight:600}
.tile b {display:block; font-size:19pt; line-height:1.15}
.l0 {color:#46566a; background:#eef1f5}
.l1 {color:#006a60; background:#e3f7f4}
.l2 {color:#5543af; background:#f1efff}
.l3 {color:#005db6; background:#e6f2ff}
.l4 {color:#964006; background:#fff1df}
.tag {border-radius:8mm; padding:.6mm 2.3mm; font-size:9pt; font-weight:700; white-space:nowrap}
table {width:100%; border-collapse:collapse; font-size:9.6pt; line-height:1.29}
th {background:#f2f4f9; color:#41526c; font-size:9pt}
th,td {text-align:left; padding:1.6mm 2mm; border-bottom:.25mm solid #dfe6ef}
tr,.tip,article,.result,.option,.stats,.intro {break-inside:avoid}
.topics td:first-child {width:39%}
.topics td:nth-child(2) {width:20%}
.refs {display:block; margin-top:.7mm; font-weight:600; color:#005fbd}
.refs span,.refs a {white-space:nowrap}
.filename {display:block; font-size:8.6pt; color:#576881; margin-top:.6mm}
.sources td:not(:first-child),.sources th:not(:first-child) {text-align:center; width:7.8%; padding:1mm}
.sources td:first-child {padding:2mm}
.head {display:flex; align-items:center; gap:2mm; margin-bottom:1mm}
.head strong {font-size:12.5pt}
.qid {margin-left:auto; font-size:10pt; white-space:nowrap}
.meta {margin-bottom:2mm}
article {margin:0 0 4mm; border-top:.55mm solid #b9d9ff; padding:2.6mm 0 0}
.review article {border-color:#d3ceff}
.split {break-inside:auto}
.keep {white-space:pre-wrap; tab-size:4; orphans:2; widows:2}
.stem {font-size:10.9pt; font-weight:600}
code,.code {font-family:Consolas,"Courier New",monospace; color:#134c82; font-weight:normal; font-size:.96em}
.code {background:#f2f5f9; font-size:10pt; line-height:1.22; padding:2mm 3mm; margin:1.6mm 0}
.options {margin:1.6mm 0 2mm; font-size:10.2pt}
.cols {display:grid; gap:.4mm 4mm; grid-template-columns:repeat(2,minmax(0,1fr))}
.option {padding:.45mm 1mm .45mm 6.5mm}
.option b {display:inline-block; color:#455ba8; width:5.5mm; margin-left:-5.5mm}
.result {padding:2.3mm 3mm; background:#edf8f3; color:#123f35; font-size:10.2pt}
.result b {color:#006547}
.example {margin-top:1.3mm; padding-left:3mm; color:#354961; font-size:10pt}
.note {font-size:9.1pt; margin-top:1.5mm; color:#755224; background:#fff6e9; padding:2mm 3mm; border-radius:2mm}
.review .result {background:#f0f4ff; color:#203453}
.review .result b {color:#3e389d}
.compare {margin-bottom:1mm}
.quick {font-size:11.3pt; line-height:1.43}
.tip {padding:3.2mm 4.3mm; margin-top:3.5mm; background:#f4f6fa}
.tip:first-of-type {background:#edf5ff}
.tip h3 {color:#0059b8}
.tip .refs {font-size:9.7pt; margin-top:2mm}
.tip .code {background:white; padding:2mm 3mm; font-size:10.6pt}
.check {margin-top:4mm; padding:3mm 4mm; border-left:1mm solid #0d9864; background:#ecfaf4; color:#134a39; break-inside:avoid}
'''


def heading(kicker, title, text):
    return (f'<div class="eyebrow">{kicker}</div><h1>{title}</h1>'
            f'<p class="muted">{text}</p>')


def stats(pairs):
    return '<div class="stats">' + ''.join(
        f'<div class="tile l{i % 5}"><b>{number}</b>{esc(name)}</div>'
        for i, (name, number) in enumerate(pairs)) + '</div>'


def overview(data):
    qs, levels = data['Q'], data['L']
    counts = Counter(q['l'] for q in qs)
    total = counts[3] + counts[4]
    rows = []
    for i, (skill, ids) in PRACTICE.items():
        title, weight = data['topics'][i-1]
        links = '  ·  '.join(f'<a href="#q{key}">{key}</a>' for key in ids.split())
        rows.append(f'<tr><td><b>2.{i} &nbsp; {esc(title)}</b></td>'
                    f'<td><span class="tag l{levels.index(weight)}">{esc(weight)}</span></td>'
                    f'<td>{skill}<span class="refs">{links}</span></td></tr>')
    intro = heading('C chuẩn &nbsp; / &nbsp; Thi cuối kỳ', f'{len(qs)} câu trắc nghiệm có lời giải',
                    f'Thi trắc nghiệm chiếm 50% điểm môn học. Theo đề cương <b>{esc(data["D"])}</b>, '
                    'hãy ưu tiên cấu trúc điều khiển, vòng lặp, con trỏ và mảng một chiều.')
    tiles = stats((name, counts[i]) for i, name in enumerate(levels))
    return f'''{intro}{tiles}
    <div class="intro"><b>Làm trước {total} câu mức Cao hoặc Đáng lưu tâm</b> ({total/len(qs):.1%} bộ câu hỏi).
    Mức từng câu là gợi ý ôn tập. Đề cương chỉ nêu trọng tâm theo chương, không quy định số câu thi.</div>
    <h2>Chọn câu theo đề cương</h2>
    <table class="topics"><tr><th>Chủ đề</th><th>Trọng tâm</th><th>Kỹ năng cần tập · Nhấn mã để đến câu</th></tr>
    {''.join(rows)}</table>
    <p class="small muted" style="margin-top:3mm">Bắt đầu bằng khái niệm và cú pháp, sau đó giải thích từng lệnh.
    Với câu khó, che lời giải và ghi kết quả từng bước trước khi so sánh các phương án.</p>'''


def sources(data):
    rows = []
    for f, filename in enumerate(data['F']):
        items = [q for q in data['Q'] if q['f'] == f]
        title = f'{f} · {esc(data["S"][f])}'
        if items:
            title = f'<a href="#q{items[0]["id"]}">{title}</a>'
        counts = Counter(q['l'] for q in items)
        cells = ''.join(f'<td>{counts[i]}</td>' for i in range(5))
        rows.append(f'<tr><td>{title}<span class="filename">{esc(normalize("NFC",filename))}</span></td>'
                    f'{cells}<td><b>{len(items)}</b></td></tr>')
    legend = ' &nbsp; · &nbsp; '.join(f'M{i} {esc(t)}' for i, t in enumerate(data['L']))
    n = sum(bool(q.get('diff')) for q in data['Q'])
    return f'''<section class="new"><div class="eyebrow">Tra cứu &nbsp; / &nbsp; Mã nguồn và mức ôn</div>
    <h1>Tìm câu trong tài liệu gốc</h1>
    <p>Mã <b>2-36</b> chỉ câu thứ 36 trong nguồn 2. Tìm theo mã khi đề đánh trùng số. Mỗi câu ghi riêng số câu, phần nếu có và trang bắt đầu trong PDF gốc.</p>
    <h2>Số câu theo nguồn</h2><p class="small muted" style="margin-bottom:2mm">{legend}</p>
    <table class="sources"><tr><th>Nguồn · Nhấn tên để mở nhóm câu</th><th>M0</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>Tổng</th></tr>{''.join(rows)}</table>
    <h2>Cách đọc lời giải</h2><div class="intro">{LEGEND} Nhãn <b>Thêm lựa chọn</b> chỉ câu được bổ sung phương án để tự luyện.
    PDF 02 có 257 câu trùng các nguồn 0–7. Bốn bài dùng dãy sáu số được ghi riêng ở nguồn 11.
    Xem <b>DoiChieu.pdf</b> để kiểm tra {n} câu có khác biệt, thiếu điều kiện hoặc còn mơ hồ.</div></section>'''


# Tách phần mã khỏi câu dẫn, giữ nguyên khoảng trắng trong đoạn C và phương án.
CODE = re.compile(r'(?im)^\s*(?:#\s*include|(?:void|int|char|float|double|long|struct|unsigned|FILE)\b|main\s*\(|(?:if|for|while|printf|scanf)\s*\(|do\s*\{)')


def question(q, data, review=False):
    f, level, key = q['f'], q['l'], esc(q['id'])
    origin = f'{esc(data["S"][f])} · Trang {q["p"]}'
    if q.get('part'):
        origin += ' · ' + esc(q['part'])
    if q.get('add'):
        origin += ' · Thêm lựa chọn'
    flag = f'<span class="tag l4">{esc(q["diff"])}</span>' if q.get('diff') else ''
    text = q['t']
    match = re.search(r'(?m)^// Đoạn', text) if q['id']=='10-23' else CODE.search(text)
    start = match.start() if match else len(text)
    stem = f'<div class="stem keep">{esc(text[:start].rstrip())}</div>' if start else ''
    if match:
        stem += f'<div class="code keep">{esc(text[start:].strip(chr(10)))}</div>'
    if q.get('ask'):
        stem += f'<div class="stem keep">{esc(q["ask"])}</div>'
    compact = all(len(s) <= 42 and '\n' not in s for s in q['o'])
    choices = ''.join(f'<div class="option keep"><b>{chr(65+i)}.</b>{esc(s)}</div>'
                      for i, s in enumerate(q['o']))
    accepted = ', '.join(q['a'])
    if review:
        source = esc(q.get('sourceText') or ', '.join(q.get('k') or '') or 'Không ghi')
        if q.get('orig'):
            source += f' (ảnh ghi {esc(q["orig"])})'
        elif q.get('method'):
            source += f' ({esc(q["method"])})'
        answer = (f'<div class="compare"><b>Nguồn</b> &nbsp;{source} &nbsp; → &nbsp; '
                  f'<b>Chấm</b> &nbsp;{accepted}</div><b>Lý do &nbsp; </b>')
        example = ''
    else:
        answer = f'<b>Đáp án &nbsp; {accepted} &nbsp; · &nbsp; </b>'
        example = f'<div class="example keep"><b class="label">Ví dụ &nbsp; </b>{esc(q["example"])}</div>'
    note = f'<div class="note keep"><b>Ghi chú nguồn &nbsp; </b>{esc(q["note"])}</div>' if q.get('note') else ''
    return f'''<article id="q{key}"><div class="head"><strong>Câu {q['n']}</strong>
      <span class="tag l{level}">{esc(data['L'][level])}</span>{flag}<span class="qid">Mã {key}</span></div>
      <div class="meta">{origin}</div>{stem}
      <div class="options {'cols' if compact else ''}">{choices}</div>
      <div class="result">{answer}<span class="keep">{esc(q['why'])}</span></div>{example}{note}</article>'''


def report(data):
    sections = [overview(data), sources(data)]
    for f, title in enumerate(data['S']):
        items = [q for q in data['Q'] if q['f'] == f]
        if items:
            sections.append(f'<section class="new"><div class="eyebrow">Nguồn {f} &nbsp; / &nbsp; {len(items)} câu</div><h2>{esc(title)}</h2>')
            sections.extend(question(q, data) for q in items)
            sections.append('</section>')
    return ''.join(sections)


def review(data):
    qs = [q for q in data['Q'] if q.get('diff')]
    top = heading('C chuẩn &nbsp; / &nbsp; Kiểm tra đáp án', f'Đối chiếu {len(qs)} câu',
                  '“Nguồn” ghi đáp án đọc được từ tài liệu hoặc ảnh. “Chấm” là kết quả dùng để ôn. '
                  'Hai bên có thể trùng nhau khi cần nêu rõ giả định.')
    tiles = stats(Counter(q['diff'] for q in qs).items())
    cards = ''.join(question(q, data, review=True) for q in qs)
    return f'{top}{tiles}<p class="small muted" style="margin-bottom:4mm">{LEGEND}</p><main class="review">{cards}</main>'


def quick(data):
    def tip(title, text, ids):
        refs = ' &nbsp; · &nbsp; '.join(f'<span>{key}</span>' for key in ids.split())
        return (f'<div class="tip"><h3>{title}</h3>{text}'
                f'<div class="refs">Làm ngay &nbsp; {refs}</div></div>')

    def sheet(num, priority, title, intro, cards, check):
        top = heading(f'Ôn nhanh &nbsp; / &nbsp; 0{num} &nbsp; / &nbsp; {priority}', title, intro)
        return (f'<section class="quick {"new" if num > 1 else ""}">{top}{"".join(cards)}'
                f'<div class="check"><b>Tự kiểm &nbsp; </b>{check}</div></section>')

    loops = sheet(1, 'Trọng tâm cao', 'Dò vòng lặp trên giấy',
        'Gạch chân ĐÚNG, SAI hoặc KHÔNG. Tra các mã “Làm ngay” trong BaoCao-506.pdf. '
        'Che đáp án rồi ghi ba cột gồm giá trị đầu lượt, ký tự in ra và giá trị sau cập nhật.', [
        tip('1 &nbsp; Đếm các giá trị qua được điều kiện', '''
            <div class="code keep">for (int i = 1; i &lt; 10; i += 2) printf("%d", i);</div>
            Các lượt bắt đầu ở 1, 3, 5, 7, 9. Khi i lên 11, phép thử sai. Có 5 lượt và kết quả là <b>13579</b> vì chuỗi định dạng không chèn dấu cách.
            Nếu có dấu <code>;</code> ngay sau ngoặc của for, đó là thân rỗng.''', '1-3 1-4 1-13'),
        tip('2 &nbsp; Khoanh lệnh chạy sau continue', '''
            Trong <code>for</code>, continue chuyển tới bước cập nhật. Trong <code>while</code> và <code>do…while</code>, nó chuyển đến phép thử. Nếu bỏ qua lệnh tăng duy nhất, vòng while có thể chạy mãi.
            <div class="code keep">for (int i = 0; i &lt; 5; ++i) {\n    if (i == 2) continue;\n    printf("%d", i);\n}</div>
            Bỏ lượt in 2 rồi tăng lên 3, ta được <b>0134</b>. Thay bằng break thì chỉ còn <b>01</b>.''', '1-8 1-17 7-6'),
        tip('3 &nbsp; Đánh dấu vị trí kiểm tra', '''
            <code>while</code> có thể chạy 0 lượt. <code>do…while</code> chạy thân ít nhất một lần.
            Với hai vòng lồng nhau, ghi lại giá trị khởi đầu của vòng trong mỗi khi vòng ngoài sang lượt mới. Hai lượt ngoài, mỗi lượt hai lượt trong cho bốn cặp.''', '1-23 1-24 7-10'),
        tip('4 &nbsp; Theo dấu break trong switch', '''
            <code>case</code> cần biểu thức hằng nguyên. Sau khi khớp, lệnh có thể chạy qua nhãn kế tiếp. <code>break</code> thoát switch hoặc vòng lặp gần nhất đang chứa nó. <code>return</code> rời cả hàm.''', '0-15 0-16 0-17')],
        'Nếu vòng đầu dùng <code>i &lt;= 10</code> thì sao? Vẫn 5 lượt vì i đi từ 9 lên 11.')

    pointers = sheet(2, 'Trọng tâm cao', 'Vẽ mảng và lần theo con trỏ',
        'Vẽ từng ô có chỉ số bắt đầu từ 0. Viết giá trị trong ô và vẽ mũi tên từ con trỏ đến đúng ô. Mỗi phép gán chỉ sửa đối tượng ở vế trái.', [
        tip('1 &nbsp; Xác định địa chỉ và giá trị', '''
            <div class="code keep">int a[4] = {7, 20};\nint *p = a;</div>
            Các ô lần lượt là <b>7, 20, 0, 0</b>. Dấu <code>&amp;</code> lấy địa chỉ và <code>*</code> đọc hoặc ghi ô được trỏ tới. <code>*p + 1</code> bằng 8, còn <code>*(p + 1)</code> bằng 20. Viết <code>p = &amp;a[1]</code> chỉ chuyển mũi tên.''', '2-34 2-38 2-39 3-11 7-23'),
        tip('2 &nbsp; Tính địa chỉ theo kích thước phần tử', '''
            Giả sử a bắt đầu ở <code>0x1000</code> và int chiếm 4 byte. Phần tử thứ tư có chỉ số 3, cách đầu mảng 12 byte, tức <code>0xC</code>. Vậy <code>&amp;a[3]</code> là <b>0x100C</b>.
            Có thể tạo con trỏ <code>a+4</code> ngay sau mảng bốn ô, nhưng đọc <code>a[4]</code> gây hành vi không xác định.''', '3-13 3-17 9-65 9-69'),
        tip('3 &nbsp; Phân biệt bản sao và ô gốc', '''
            <div class="code keep">void set(int *p) { *p = 8; }\nint x = 3;   /* trong hàm gọi */\nset(&amp;x);</div>
            C sao chép giá trị địa chỉ vào p. Lệnh ghi qua <code>*p</code> sửa x thành 8. Nếu chỉ gán lại p, con trỏ ở bên gọi vẫn giữ nguyên. Tham số <code>int a[]</code> được điều chỉnh thành <code>int *a</code>. Hãy truyền cả số phần tử.''', '2-14 2-16 2-36 3-15'),
        tip('4 &nbsp; Cấp đủ byte và kiểm tra kết quả', '''
            Với n dương và tích vừa kiểu size_t, dùng <code>int *p = malloc(n * sizeof *p);</code> trong chương trình có <code>&lt;stdlib.h&gt;</code>. Kiểm tra NULL trước khi ghi. Dùng <code>free(p)</code> một lần khi xong. <code>sizeof p</code> đo con trỏ, thường là 8 byte trên máy 64 bit.''', '2-29 7-32 9-207')],
        'Với mảng ban đầu và p trỏ ô 0, <code>(*p)++</code> tăng 7 thành 8. Còn <code>p++</code> chuyển sang ô chứa 20.')

    core = sheet(3, 'Trọng tâm trung bình', 'Kiểm tra kiểu trước khi tính',
        'Đọc kiểu toán hạng, tính biểu thức, rồi mới xét phép gán hoặc định dạng in. Khi hai cách viết trông giống nhau, thử bằng số nhỏ.', [
        tip('C cơ bản &nbsp; / &nbsp; Phép chia và điều kiện', '''
            <code>double x = 5/2;</code> cho 2.0 vì hai toán hạng đều nguyên. Viết <code>5.0/2</code> để được 2.5. <code>010</code> là 8 và <code>0x10</code> là 16.
            <code>=</code> gán, <code>==</code> so sánh. <code>3 &amp; 2</code> bằng 2 khi xét bit, còn <code>3 &amp;&amp; 2</code> bằng 1 vì cả hai đều khác 0.''', '0-7 9-21 9-29'),
        tip('Nhập và xuất &nbsp; / &nbsp; Ghép định dạng', '''
            Dùng <code>%d</code> cho int, <code>%ld</code> cho long, <code>%c</code> cho ký tự và <code>%s</code> cho chuỗi. Trong scanf, <code>%f</code> cần float*, <code>%lf</code> cần double*. Trong printf, <code>%.2f</code> in hai chữ số sau dấu thập phân.''', '9-11 9-13 9-14 9-19'),
        tip('Hàm &nbsp; / &nbsp; Đọc khai báo trước lời gọi', '''
            <code>int f(int x);</code> khai báo một tham số int và kết quả int. Gọi sai số đối số khi đã thấy nguyên mẫu này cần được chẩn đoán. Trong C17, khai báo <code>int g(void);</code> chỉ rõ không có tham số, còn <code>int g();</code> chưa nêu thông tin về tham số.''', '2-5 2-14 2-19'),
        tip('Ký tự và chuỗi &nbsp; / &nbsp; Chừa một byte cuối', r'''
            <code>char s[] = "abc";</code> có sizeof bằng 4 và strlen bằng 3 vì <code>'\0'</code> chiếm một byte. <code>strcmp</code> trả về số âm, 0 hoặc số dương. Chỉ xét dấu. Đọc dòng bằng <code>fgets(s, sizeof s, stdin)</code> khi s là mảng đủ chỗ. Dấu xuống dòng có thể còn trong chuỗi.
            <br>ASCII của '0', 'A', 'a' lần lượt là 48, 65, 97. <code>isdigit</code> kiểm tra chữ số, còn <code>toupper</code> đổi sang chữ hoa nếu có thể.''', '4-5 4-8 4-10 4-14 9-37')],
        'Có thể đoán kết quả của <code>i++ + ++i</code> không? Hai lần sửa i không được sắp thứ tự, nên hành vi không xác định.')

    rest = sheet(4, 'Thuật toán và các mục còn lại', 'Mô phỏng một lượt trước',
        f'Theo {esc(data["D"])}, tìm kiếm và sắp xếp có trọng tâm trung bình. Bốn mục cuối có trọng tâm thấp. Hãy thử trả lời trước khi xem lời giải.', [
        tip('Tìm kiếm &nbsp; / &nbsp; Dãy đã được sắp xếp chưa?', '''
            Tìm tuần tự từ trái qua phải. Gặp lần đầu ở chỉ số k thì đã xét k + 1 phần tử. Không có thì xét đủ n. Tìm nhị phân trên mảng đã sắp xếp, so với phần tử giữa rồi loại nửa không chứa khóa. Cả hai tốt nhất O(1), xấu nhất lần lượt O(n) và O(log n).''', '5-6 5-10 5-16'),
        tip('Sắp xếp &nbsp; / &nbsp; Nhìn vị trí đã cố định', '''
            Với <b>8 10 1 6 5</b> xếp tăng, selection chọn nhỏ nhất đổi lên đầu, được <b>1 10 8 6 5</b>. Bubble đổi cặp kề sai thứ tự từ trái sang phải, được <b>8 1 6 5 10</b>. Cả hai có thời gian xấu nhất O(n²).''', '5-12 5-14'),
        tip('Mảng nhiều chiều &nbsp; / &nbsp; Tính theo hàng', '''
            <code>int a[2][4]</code> có 8 int. Với int 4 byte, cả mảng chiếm 32 byte. Khi truyền vào hàm, dùng <code>int a[][4]</code> hoặc <code>int (*p)[4]</code>. Còn <code>int *p[4]</code> là mảng bốn con trỏ.''', '3-22 3-26 3-32'),
        tip('Tệp &nbsp; / &nbsp; Đọc thành công rồi mới xử lý', '''
            <code>r</code> đọc, <code>w</code> tạo hoặc xóa nội dung cũ, <code>a</code> ghi nối cuối. Thêm <code>b</code> cho nhị phân. Kiểm tra fopen có trả NULL. Lặp khi <code>fscanf(f,"%d",&amp;x) == 1</code>. feof chỉ cho biết lần đọc đã gặp cuối tệp. Nhớ fclose.''', '6-7 6-13 6-16'),
        tip('Đệ quy và struct &nbsp; / &nbsp; Hai phép kiểm cuối', '''
            Dò giai thừa đến 0! = 1 rồi nhân ngược để có 3! = 6. Mỗi lần gọi cần tiến gần điểm dừng. Với cấu trúc, <code>p-&gt;x</code> tương đương <code>(*p).x</code>. Có thể gán hai struct cùng kiểu. Hãy so sánh từng trường vì C không có phép == cho struct.''', '2-18 6-25 6-37 6-40')],
        'Biết tổng số byte các trường có đủ để kết luận sizeof của struct? Chưa đủ vì có thể có byte đệm.')
    return loops + pointers + core + rest


def render(page, title, body):
    css = CSS.replace('__TITLE__', title).replace('__CREDIT__', CREDIT)
    page.set_content(f'<!doctype html><html lang="vi"><meta charset="utf-8">'
                     f'<title>{title}</title><style>{css}</style><body>{body}</body></html>')
    # Đo ở đúng bề rộng bản in. Cho phép khối quá khổ ngắt tự nhiên giữa các dòng.
    page.evaluate('''async () => {
        await document.fonts.ready;
        const tall = [...document.querySelectorAll('article,.result,.option,.note')]
            .filter(el => el.offsetHeight > 261 * 96 / 25.4);
        for (const el of tall) el.classList.add('split');
    }''')
    return page.pdf(format='A4', prefer_css_page_size=True, print_background=True,
                    outline=True, tagged=True)


def main():
    data = json.loads((SRC / 'ready.json').read_text(encoding='utf-8-sig'))
    if not data['Q']:
        raise ValueError('ready.json chưa có câu hỏi.')
    OUTPUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        try:
            page = browser.new_page()
            page.emulate_media(media='print')
            for filename, title, build in [
                ('BaoCao-506.pdf', f'Báo cáo {len(data["Q"])} câu', report),
                ('DoiChieu.pdf', 'Đối chiếu đáp án', review),
                ('OnNhanh.pdf', 'Ôn nhanh cuối kỳ', quick),
            ]:
                path = OUTPUT / filename
                path.write_bytes(render(page, title, build(data)))
                print(f'Đã in {path}')
        finally:
            browser.close()


if __name__ == '__main__':
    main()
