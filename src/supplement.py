"""Merge edited exercises with the stable IDs and source keys of the original bank."""
import json
from pathlib import Path

SRC = Path(__file__).parent
SUBJECTS = ['Nhập môn C', 'Hàm', 'Điều khiển và vòng lặp', 'Con trỏ và mảng',
            'Mảng nhiều chiều', 'Tệp', 'Ký tự và chuỗi', 'Đệ quy', 'Tìm kiếm và sắp xếp', 'Struct']
NOTES = {
    3: 'Đề dùng quy ước trước C23. Trong C17, khai báo f() ở đây không phải là nguyên mẫu.',
    11: 'Cùng nguyên lý với Final câu 16. Đề này bắt đầu từ 3 thay vì 5. Bản chạy thử giới hạn sáu lần in.',
    12: 'Đề giả định sizeof(char *) và sizeof(double *) đều là 8. Xem kích thước trên máy chạy thử để so sánh.',
    14: 'Nguồn chọn đúng A nhưng mô tả sai mức ưu tiên. ++ hậu tố được nhóm trước dấu * một ngôi.',
    19: 'Nguồn chọn A theo cách đếm phẳng. Các hàng nằm liên tiếp nhưng từng hàng là một mảng con riêng. Bản chạy thử dùng chỉ số hai chiều hợp lệ.',
    21: 'Giả sử mỗi chữ số ghi thành một byte và tệp không có dữ liệu cũ.',
    23: 'Đọc hai đoạn độc lập. Bản chạy thử dùng mảng sửa được ở đoạn thứ hai.',
    30: 'Giả sử int và struct căn 4 byte, trình biên dịch chỉ chèn lượng đệm cần thiết.',
}

# State the convention before grading when the original prompt admits two readings.
ASSUMPTIONS = {
    '1-5': 'Xét đoạn lệnh nằm trong thân hàm, đã có khai báo printf.',
    '1-15': 'Xét đoạn lệnh nằm trong thân hàm, đã có khai báo printf.',
    '2-17': 'Xét theo chuẩn C17, không dùng quy tắc kiểu ngầm định của C90.',
    '2-29': 'Chọn mô tả luôn đúng theo C17, kể cả khi cách biểu diễn địa chỉ thay đổi.',
    '3-6': 'Chọn phát biểu đúng trong mọi trường hợp theo C17.',
    '3-14': 'Tính kích thước mảng với int 4 byte. Giả sử đã dùng %zu khi in.',
    '3-32': 'Tính kích thước mảng với int 4 byte. Giả sử đã dùng %zu khi in.',
    '4-13': 'Tính giá trị strlen(str). Khi in, giả sử đã thay %d bằng %zu.',
    '5-1': 'Xét khi nào nên chọn thuật toán này cho một lần tìm kiếm.',
    '6-19': 'Chọn hàm cho phép chỉ định vị trí đích trong phạm vi hợp lệ của tệp.',
    '7-9': 'Đếm số lần chạy thân vòng lặp, kể cả khi thân là lệnh rỗng.',
    '7-25': 'Xét điều C17 bảo đảm, kể cả khi chương trình không báo lỗi lúc chạy.',
    '7-28': 'Chọn đúng dãy chữ số, bỏ qua khoảng cách giữa các chữ số trong lựa chọn.',
    '7-30': 'Giả sử tệp nonexist.txt không tồn tại.',
    '7-32': 'Xét mã nguyên văn theo C17. Chọn lỗi đầu tiên phải được chẩn đoán khi dịch.',
    '10-3': 'Xét hai khai báo theo C17.',
    '10-12': 'Giả sử cả hai con trỏ đều rộng 64 bit và một byte có 8 bit.',
    '10-19': 'Chọn kết quả được chuẩn C17 bảo đảm cho toàn bộ chương trình.',
    '10-23': 'Xét từng đoạn độc lập, đã khai báo các hàm thư viện cần dùng.',
}


def selected(rows):
    lines = (SRC/'selected.txt').read_text(encoding='utf8').splitlines()
    for index, (row, line) in enumerate(zip(rows, lines, strict=True), 1):
        num, mark, text = line.split(' ', 2)
        assert int(num) == row['n'] == index
        why, example = text.rsplit('|',1)
        assert (row['k'] != mark[0]) == (index == 19)
        diff = 'Khác đáp án' if index == 19 else 'Cần điều kiện' if index in (3,12,21,23,30) else ''
        if index == 14:
            diff = 'Đính chính lời giải'
        yield dict(row, f=10, id=f'10-{index}', part=SUBJECTS[row['topic']-1]+' · '+row['difficulty'],
                   a=mark[0], l=int(mark[1]), add=False, why=why, example=example, diff=diff,
                   method=f'Bảng đáp án tr. 12 · Lời giải tr. {row["solutionPage"]}',note=NOTES.get(index,''))


def variants(links):
    choices = [links[f'11-{n}']['key'] for n in range(12,16)]
    examples = [
        'Xếp các kiện 8, 3, 5, 6 kg từ nhẹ đến nặng. Đổi 3 với 8 được 3, 8, 5, 6.',
        'Xếp các điểm 6, 9, 7, 8 từ cao xuống. Đổi 9 với 6 được 9, 6, 7, 8.',
        'Xếp các hộp 6, 2, 4 kg từ nhẹ đến nặng, đổi từng cặp kề được 2, 4, 6.',
        'Xếp các thẻ 2, 5, 7 từ cao xuống, đổi từng cặp kề được 5, 7, 2.',
    ]
    for n in range(12,16):
        values = [8,10,1,6,5,12]
        bubble, desc = n>=14, n%2==1
        method, direction = ('Bubble' if bubble else 'selection'), ('giảm' if desc else 'tăng')
        extreme = 'lớn nhất' if bubble != desc else 'nhỏ nhất'
        message = (f'Bubble quét từ trái sang phải, đổi hai ô kề sai thứ tự để đưa số {extreme} về cuối phần chưa xếp.'
                   if bubble else f'Selection chọn số {extreme} còn lại rồi đổi chỗ với ô đầu phần chưa xếp.')
        steps = []
        for i in range(len(values)-1):
            if bubble:
                for j in range(len(values)-i-1):
                    if (values[j] > values[j+1]) != desc:
                        values[j],values[j+1] = values[j+1],values[j]
            else:
                best = (max if desc else min)(values[i:])
                j = values.index(best,i)
                values[i],values[j] = values[j],values[i]
            steps.append(' '.join(map(str,values)))
        assert steps[0] == choices[n-12]
        ref = links[f'11-{n}']
        options = [choices[i] for i in (2,0,3,1)]
        letter = 'ABCD'[options.index(steps[0])]
        yield dict(id=f'11-{n}',n=n,p=ref['p'],f=11,l=3,part='Phần 6 · Dãy 6 phần tử',
                   t=f'Cho mảng số nguyên 8 10 1 6 5 12\nChạy từng bước sắp xếp {direction} dần theo thuật toán {method}.',
                   ask='Sau lượt ngoài đầu tiên, mảng có thứ tự nào?' + (' Quét từ trái sang phải.' if bubble else ''),
                   o=options, a=letter, k=letter, add=True, method='Quy đổi từ kết quả lượt đầu trong lời giải',
                   why='\n'.join([message]+[f'Lượt {i} → {s}' for i,s in enumerate(steps,1)]),example=examples[n-12],
                   diff='Biến thể dữ liệu',note=f'PDF 02 dùng sáu số trong lời giải. Đề gốc 2.3 (mã 5-{n}) chỉ có năm số. Trong đề gốc, 12 là số thứ tự câu tiếp theo.')


def extend(data):
    source = json.loads((SRC/'supplement.json').read_text(encoding='utf8'))
    qs = data['Q']
    data['F'].extend(source['files'])
    data['S'].extend(['01 · 30 câu dễ mắc bẫy','02 · Sắp xếp dãy 6 số'])
    refs = source['review']
    qs.extend(selected(source['selected']))
    qs.extend(variants(refs))
    for q in qs:
        key = q['id']
        if key in ASSUMPTIONS:
            q['ask']=ASSUMPTIONS[key]
        if key not in refs or q['f']==11:
            continue
        ref = refs[key]
        assert q['n'] == ref['n'] or key=='2-24'
        q['review'] = ref
        extra = f'PDF 02 · Phần {ref["part"]} · Câu {ref["n"]} · tr. {ref["p"]} · Đáp án ghi {ref["key"]}.'
        if key in ('5-16','5-17','5-18'):
            extra += ' PDF còn minh họa tìm nhị phân. Do 24 đứng trước 17, cách đó có thể bỏ sót phần tử, chẳng hạn khi tìm 17.'
            q['diff'] = 'Cần điều kiện'
        if key=='6-19':
            q['diff']='Cần điều kiện'
            extra+=' D chỉ hợp lý nếu tính cả trường hợp đặc biệt là về đầu tệp. Chấm theo yêu cầu chọn được vị trí.'
        if key=='1-39':
            extra+=' Bản tổng hợp đã sửa đáp án C trong ảnh thành B.'
        if key=='7-13':
            extra+=' Bản tổng hợp đính chính kết quả. Không có phương án A–D khớp nên chọn X.'
            q['why']='Kết quả là 1 3 4. Khi i đang bằng 1, phép so sánh i++ == 1 đúng và i thành 2. break thoát khỏi while bên trong trước khi in 2. Vì 2 < 3, vòng do bắt đầu lượt mới và chỉ đặt lại j. Vòng trong in 3 rồi 4 trước khi chương trình kiểm tra điều kiện cuối do.'
        q['note'] = '\n'.join(filter(None,[q['note'],extra]))
        if not q['k']:
            if ref['key'] in ('A','B','C','D'):
                q['k']=ref['key']
            elif q['add'] and key not in ('3-34','3-40'):
                q['k']=q['a']
            q['method']=f'PDF 02 · tr. {ref["p"]}'
            q['sourceText']=ref['key']
            if key in ('3-34','3-40','7-25','7-31','7-32'):
                q['diff']='Khác đáp án'
            if key in ('6-4','6-6','6-31','6-39'):
                q['diff']='Bổ sung lựa chọn'
    assert len(qs)==len({q['id'] for q in qs})==540
    assert len(refs)==261 and set(refs)=={q['id'] for q in qs if q.get('review') or q['f']==11}
    assert all(q['why'] and q['example'] and 0<=q['l']<5 and q['a'] and
               set(q['a']) <= set('ABCDE'[:len(q['o'])]+'X') for q in qs)
