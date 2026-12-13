"""python -X utf8 src/check_calculations.py

Kiểm tra 48 câu tự tính. Chỉ đọc văn bản JSON, không dịch hay chạy mã C.
Mô hình từng bài độc lập với khóa chấm. Với văn xuôi, đối chiếu các số
theo thứ tự và các ý chính đã đọc thủ công, không suy diễn ngôn ngữ tự do.
"""

import json
import re
from itertools import accumulate
from pathlib import Path


UB = 'Hành vi không xác định'


def numbers(text):
    return list(map(int, re.findall(r'-?\d+', text.replace('−', '-'))))


def sequence(values):
    return ' '.join(map(str, values))


def count(values):
    return f'{len(values)} lần'


def loops():
    # Kết quả, các số và cụm từ cần đối chiếu trong why, rồi trong example.
    up = list(range(5))
    down = list(range(5, 0, -1))
    odd = list(range(1, 11, 2))
    before_break = up[:up.index(3)]
    after_break = list(range(1, 6))
    after_break = after_break[:after_break.index(3) + 1]
    empty = 0
    while empty < 3:
        empty += 1
    x = [0]
    while x[-1] < 5:
        x.append(x[-1] + 2)
    starts = []
    i = 1
    while i < 10:
        starts.append(i)
        i += 1
        if i > 3:
            break
    return {
        '1-2': (sequence(up), [0, 5, 0, 4, 5], '< 5', [0, 4], 'năm bộ lọc'),
        '1-3': (count(odd), odd + [11], 'dừng', [1, 9], 'số lẻ'),
        '1-4': (empty, [empty], 'thân rỗng', [0, 8, 8], 'i++); inVe(i)'),
        '1-6': (sequence(down), [5, 1, 0, 0], 'trước khi giảm', [5, 1], 'đếm ngược'),
        '1-8': (sequence(before_break), [3, 3, 4, 4], 'break chạy trước', [4, 1, 2, 3], 'dừng trước'),
        '1-10': (sum(range(1, 5)), list(accumulate(range(5))) + [4], '<=', [1, 2, 3, 4, sum(range(1, 5))], 'tổng'),
        '1-12': (sequence(range(3)), [0, 1, 2, 3], 'In rồi mới tăng', [0], 'ba ảnh'),
        '1-13': (count(range(1, 6, 2)), [1, 3, 5, 2, 7], 'có dấu bằng', [1, 5], 'ba buổi'),
        '1-14': (sequence(down), [5, 0], 'Giảm sau khi in', [5, 1], 'còn lại'),
        '1-16': (sequence(before_break), before_break + [3, 3, 4], 'không in 3', [3, 0, 2], 'hộp vỡ'),
        '1-19': (sum(range(1, 4)), list(accumulate(range(1, 4))) + [4], 'dừng trước', [1, 2, 3, sum(range(1, 4))], 'cộng dồn'),
        '1-20': (sequence(up[::2]), [0, 2, 5, 6], 'số chẵn', [0, 5], 'mỗi hai giây'),
        '1-22': (sequence(range(1, 4)), [1, 2, 2, 3, 4], 'rồi tăng', [1, 3], 'phát xong'),
        '1-24': (sequence(i for i in range(1, 5) if i != 2), [1, 2, 3, 4, 4], 'continue nhảy đến điều kiện', [1, 4, 2, 3], 'bỏ qua'),
        '1-26': (sequence(range(3, 0, -1)), [3, 2, 1, 0], 'rồi giảm', [3, 2, 1], 'trước mỗi lần'),
        '1-28': (sequence(i for i in range(1, 6) if i % 2 == 0), [2, 1, 5, 2, 4, 0, 6], 'số dư', [1, 5], 'số chẵn'),
        '1-30': (sequence(after_break), [3, 4], 'trước break', [3], 'dừng tìm'),
        '1-33': (sequence(range(1, 4)), [3, 3, 4], 'sau i++', [], 'thứ ba'),
        '1-38': (x[-1], x + [4, 5, 2, 5], 'Bước nhảy', [5, 2 * ((5 + 1) // 2)], 'theo cặp'),
        '1-40': (count(starts), starts + [i, 10], 'break trước', None, 'thứ ba'),
    }


def read_row(row, offsets):
    # C17 6.5.6 p8. Một hàng là một đối tượng mảng riêng. Không đọc one-past.
    if any(not 0 <= offset < len(row) for offset in offsets):
        return UB
    return sequence(row[offset] for offset in offsets)


def arrays():
    five = [1, 2, 3, 4, 5]
    rev = five[::-1]
    partial = [1, 2, 3] + [0] * (5 - 3)
    tens = [10, 20, 30, 40]
    four = [1, 2, 3, 4]
    p = 0
    first = four[p + 1]
    p += 1
    three = [1, 2, 3]
    matrix = [[1, 2, 3], [4, 5, 6]]
    square = [[1, 2], [3, 4]]
    zeros = [[0] * 3 for _ in range(2)]
    changed = [row[:] for row in matrix]
    changed[0][2] = 100
    return {
        '3-7': (five[2], [2, 2, 1, five[2]], 'a[2]', [2], 'thứ Tư'),
        '3-9': (sum(rev), [5, *accumulate(rev), 5], 'không còn vào thân', [12, 8, 7, sum([12, 8, 7])], 'ba ca'),
        '3-11': (partial[4], [0, 2, 3, 4, 0], 'khởi tạo bằng 0', [4, 3, 1, 0], 'bàn cuối'),
        '3-13': (tens[2], [2, tens[2], 2], 'thứ ba', [15, 22, 18, 2, 18], '*(gia + 2)'),
        '3-16': (sequence([first, four[p]]), [1, 1, 1, 2], 'không sửa p', [1], 'Sau p++'),
        '3-19': (sequence([three[1], three[2]]), [0, 1, 1, 2, 2, 3, 1], 'không dịch p', [1, 2], 'hai trạm kế tiếp'),
        '3-20': (len(tens), [len(tens)], '%zu', [0], 'sizeof menhGia / sizeof menhGia[0]'),
        '3-31': (matrix[1][2], [1, *matrix[1], 2, matrix[1][2], 2], 'cột 2', [9, 7, 4, 1, 2, 4], 'áo L'),
        '3-34': (read_row(square[0], [3]), [2, 3, 4, 1, 1, 4], 'vượt', [2, 0, 1, 1, 3], 'thay vì p[3]'),
        '3-35': (matrix[1][1], [3, 1, *matrix[1], 5], 'ba ô', [1, 1], 'ca giữa ngày thứ hai'),
        '3-36': (zeros[1][2], [0, 0, 0, 1, 2], 'mọi ô thiếu', [5, 8, 0, 5 * 8], 'đều trống'),
        '3-37': (square[1][1], [1, 1, 1, 1, 1, 4], 'tiến một hàng', [1, 1], 'tháng Hai của hộ thứ hai'),
        '3-39': (changed[0][2], [3, 0, 2, matrix[0][2], changed[0][2]], 'mảng gốc', [3, 0, 2], 'cỡ L'),
        '3-40': (read_row(matrix[0], [4, 5]), [0, 3, 4, 5, 5, 6, 1, 1, 1, 2], 'vượt phạm vi hàng', [1, 1, 2], 'hai tiết cuối'),
    }


def passes(values, bubble, descending):
    a = values.copy()
    for i in range(len(a) - 1):
        if bubble:
            for j in range(len(a) - 1 - i):
                left, right = a[j:j + 2]
                if (descending and left < right) or (not descending and left > right):
                    a[j], a[j + 1] = a[j + 1], a[j]
        else:
            select = max if descending else min
            j = select(range(i, len(a)), key=a.__getitem__)
            a[i], a[j] = a[j], a[i]
        yield a.copy()


def sorting(q, errors):
    n = int(q['id'].split('-')[1])
    bubble, descending = n >= 14, n % 2 == 1
    method = 'Bubble' if bubble else 'selection'
    direction = 'giảm' if descending else 'tăng'
    if f'{direction} dần theo thuật toán {method}' not in q['t'] or 'lượt ngoài đầu tiên' not in q['ask']:
        errors.append('t/ask sai thuật toán, chiều hoặc lượt')
    values = numbers(q['t'].split('Cho mảng')[-1])
    steps = list(passes(values, bubble, descending))
    labels = [f'Lượt {i} → {sequence(row)}' for i, row in enumerate(steps, 1)]
    lines = [' '.join(line.split()) for line in q['why'].splitlines()]
    extreme = 'lớn nhất' if bubble != descending else 'nhỏ nhất'
    if method.lower() not in lines[0].lower() or extreme not in lines[0] or lines[1:] != labels:
        errors.append('why cần ' + ' | '.join(labels))
    if bubble and 'trái sang phải' not in lines[0]:
        errors.append('why thiếu chiều quét Bubble')
    sample = numbers(q['example'])
    source = sample[:3 if bubble else 4]
    result = next(passes(source, bubble, descending))
    swap = [] if bubble else [result[0], source[0]]
    if sample != source + swap + result:
        errors.append(f'example cần lượt đầu {result}')
    return sequence(steps[0]), ' → '.join(sequence(row) for row in steps)


def linear(values, target):
    seen = []
    for i, value in enumerate(values):
        seen.append(value)
        if value == target:
            return seen, i
    return seen, None


def searching(q, errors):
    *values, target = numbers(q['t'])
    if 'tuần tự từ trái sang phải' not in q['ask']:
        errors.append('ask thiếu quy ước tìm tuần tự')
    seen, index = linear(values, target)
    status = 'Không tìm thấy' if index is None else f'Tìm thấy ở chỉ số {index}'
    answer = f'{status} sau {len(seen)} lần so sánh'
    trace = ' → '.join(map(str, seen))
    lines = q['why'].splitlines()
    inversion = next((f'{x} đứng trước {y}' for x, y in zip(values, values[1:]) if x > y), None)
    if not inversion or inversion not in lines[0] or lines[1:] != [trace + '.', answer + '.']:
        errors.append(f'why cần {inversion}, {trace}, {answer}')
    # Vị trí số cần tìm trong ví dụ khác nhau tùy cách diễn đạt.
    sample = numbers(q['example'])
    key = q['id']
    if key == '5-19':
        *items, needle = sample
    elif key == '5-20':
        needle, *items, claimed = sample
        if claimed != 1:
            errors.append('example chỉ số phải là 1')
    else:
        needle, *items = sample
    expected = {
        '5-16': (3, 4, 'thứ tư'), '5-17': (None, 3, 'cả ba'),
        '5-18': (None, 4, 'hết bốn'), '5-19': (None, 3, 'cả ba'),
        '5-20': (1, 2, 'hai lần'), '5-21': (None, 3, 'ba lần'),
    }
    pos, comparisons, phrase = expected[key]
    visited, actual = linear(items, needle)
    if (actual, len(visited)) != (pos, comparisons) or phrase not in q['example']:
        errors.append(f'example tìm {needle} trong {items} được chỉ số {actual} sau {len(visited)} lần')
    return answer, trace


def check_case(q, models, errors, warnings):
    key = q['id']
    if key not in models:
        if key.startswith('11-') or key in {'5-12', '5-13', '5-14', '5-15'}:
            return sorting(q, errors)
        return searching(q, errors)
    answer, why, rule, example, cue = models[key]
    if numbers(q['why']) != why or rule not in q['why']:
        errors.append(f'why cần các số {why} và ý “{rule}”')
    if (example is not None and numbers(q['example']) != example) or cue not in q['example']:
        errors.append(f'example cần các số {example} và ý “{cue}”')
    detail = ''
    if key == '1-40' and 'tối đa 10' in q['example']:
        warnings.append('example nên bỏ “tối đa 10”. Với i từ 1 và i < 10, bỏ break cũng chỉ có 9 lượt. Có break thì đúng 3 lượt.')
    if key == '3-20':
        # C17 7.21.6.1 p9. Trên ABI thông dụng size_t không được thăng hạng thành int.
        if 'size_t' not in q['why'] or '%d' not in q['why']:
            errors.append('why cần giải thích kiểu size_t và %d')
        if '"%d"' in q['t']:
            detail = 'UB trên hệ thông dụng vì %d đòi int. Biểu thức size_t có giá trị 4, dùng %zu.'
            if UB in q['o'] and not q.get('ask'):
                answer = UB
            elif not q.get('ask') and 'in ra' in q['t']:
                warnings.append('a/o chỉ khớp giá trị biểu thức. Đề hỏi kết quả in, thiếu phương án UB. Nên hỏi riêng giá trị biểu thức và nêu rõ UB trong why.')
    elif key == '3-34':
        detail = 'UB ngay khi tạo p+3, vượt quá vị trí sau hàng 2 int.'
    elif key == '3-40':
        detail = 'UB ngay khi tạo p+4. Cả p+4 và p+5 đều vượt quá vị trí sau hàng 3 int.'
    return str(answer), detail


def check_options(q, answer, errors):
    options = [' '.join(text.split()) for text in q['o']]
    if len(options) != 4 or len(set(options)) != 4 or not all(options):
        errors.append('o cần đúng 4 phương án khác nhau, không rỗng')
    if options.count(answer) != 1:
        errors.append(f'o cần đúng một phương án {answer!r}, hiện có {options}')
    else:
        letter = chr(ord('A') + options.index(answer))
        if q['a'] != letter:
            errors.append(f'a đang là {q["a"]!r}, phải là {letter}')


def main():
    data = json.loads(Path(__file__).with_name('ready.json').read_text(encoding='utf-8'))
    questions = [q for q in data['Q'] if q.get('add') is True]
    models = {**loops(), **arrays()}
    expected = set(models) | {f'5-{n}' for n in range(12, 22)} | {f'11-{n}' for n in range(12,16)}
    found = {q['id'] for q in questions}
    invalid = len(questions) != len(expected) or found != expected
    if invalid:
        print(f'Cần đúng {len(expected)} ID duy nhất, có {len(questions)} câu, thiếu {expected - found}, thừa {found - expected}')
    failures = cautions = 0
    for q in questions:
        key = q['id']
        if key not in expected:
            continue
        errors, warnings = [], []
        answer = detail = ''
        try:
            answer, detail = check_case(q, models, errors, warnings)
            check_options(q, answer, errors)
        except (KeyError, ValueError, TypeError, AttributeError, IndexError, StopIteration) as exc:
            errors.append(f'Dữ liệu không đúng cấu trúc ({exc!r})')
        failures += bool(errors)
        cautions += bool(warnings)
        status = 'LỖI' if errors else 'RÀ SOÁT' if warnings else 'OK'
        print(f'{key:5} {status:7} {q.get("a")}  {answer}  {detail}'.rstrip())
        for message in errors + warnings:
            print('      ' + message)
    print(f'{len(questions)} câu, {failures} câu lỗi đối chiếu, {cautions} câu cần rà soát.')
    return int(invalid or failures > 0)


if __name__ == '__main__':
    raise SystemExit(main())
