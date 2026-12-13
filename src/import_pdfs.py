"""Optional extraction of the two supplemental PDFs. Run with the folder containing both files."""
import difflib
import json
from pathlib import Path
import re
import sys
import unicodedata

import pymupdf

SRC = Path(__file__).parent
FILES = ['01_De_on_tap_30_cau_PPLT_kem_dap_an.pdf', '02_Tong_hop_tat_ca_de_review_PPLT_co_dap_an.pdf']


def pages(path, count):
    with pymupdf.open(path) as doc:
        assert len(doc) == count
        return [p.get_text().strip() for p in doc]


def questions(text):
    items = re.split(r'(?m)^Câu (\d+)(?: \(.*?\))?\s*$', text)
    for num, body in zip(items[1::2], items[2::2]):
        yield int(num), body.strip()


def parts(body):
    stem, *choices = re.split(r'(?m)^[A-D]\.\s*', body)
    title, *code = stem.strip().split('\n')
    while code and not re.match(r'^(#include|//|int |struct |for \()', code[0]):
        title += ' ' + code.pop(0)
    return '\n'.join([title, *code]), [' '.join(s.split()) for s in choices]


def selected(text):
    keys = dict(re.findall(r'(?m)^Câu (\d+)\n([A-D])$', text[11]))
    notes = {}
    for p, page in enumerate(text[11:], 12):
        for n, k, topic, level in re.findall(r'Câu (\d+) — Đáp án: ([A-D])\n(\d+)\. .*? • (.+)', page):
            assert keys[n] == k
            notes[int(n)] = dict(k=k, topic=int(topic), difficulty=level, solutionPage=p)
    rows = []
    for p, page in enumerate(text[:11], 1):
        for n, body in questions(page):
            stem, choices = parts(body)
            assert len(choices) == 4 and n == len(rows) + 1
            rows.append(dict(n=n, p=p, t=stem, o=choices, **notes[n]))
    assert len(rows) == 30
    return rows


def compact(s):
    s = unicodedata.normalize('NFC', s).translate(str.maketrans('“”‘’', '""\'\''))
    return re.sub(r'\s+', '', s.replace('c\nCopyEdit\n', ''))


def review(text):
    original = json.loads((SRC/'raw.json').read_text(encoding='utf8'))
    links = {}
    for p, page in enumerate(text, 1):
        if match := re.search(r'Phần (\d+[AB]?): Buổi', page):
            section = match[1]
        for n, body in questions(page):
            prompt, answer = body.split('Đáp án:', 1)
            q = original[len(links)]
            assert q['id'] == f'{int(section[0])-1}-{n + 20 * section.endswith("B")}'
            stem, choices = parts(prompt)
            a = compact(q['t'] + '|'.join(q['o']))
            b = compact(stem + '|'.join(choices))
            variant = q['f']==5 and 12<=n<=15
            if variant:
                assert compact(q['t'].split('\n')[-1]) == b.split('12.')[-1]
                assert f'[8, 10, 1, 6, 5, 12]' in answer
            elif a != b:
                edits = [(a[i:j], b[k:l]) for tag,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if tag!='equal']
                raise ValueError((q['id'], edits))
            key = answer.strip().split()[0]
            if q['id'] in ('7-13','7-22','7-26'):
                key = '1 3 4' if n == 13 else 'Hành vi không xác định'
            elif variant:
                key = re.search(r'→?\s*(\d+(?: \d+){5})\s*\n',answer)[1]
            elif not choices and q['f']==5:
                key = {16:'Chỉ số 7',20:'Chỉ số 2'}.get(n,'Không tìm thấy')
                assert ('chỉ số '+key[-1] if key.startswith('Chỉ') else 'không tìm thấy') in answer.lower()
            elif not choices:
                key = re.match(r'[\d ]+',answer.strip())[0].strip()
            else:
                assert key in ('A','B','C','D'), (q['id'],key)
            links[f'11-{n}' if variant else q['id']] = dict(part=section,n=n,p=p,key=key)
    assert len(links)==261
    return links


if __name__ == '__main__':
    path = Path(sys.argv[1])
    data = dict(files=FILES, selected=selected(pages(path/FILES[0],18)), review=review(pages(path/FILES[1],78)))
    (SRC/'supplement.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
