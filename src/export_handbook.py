"""Refresh only the machine-readable appendix of the single-file teaching guide."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUIDE = ROOT/'docs/CAM-NANG-WEB-TRAC-NGHIEM.md'
MARK = '<!-- BEGIN GENERATED BANK -->'


def main():
    text = GUIDE.read_text(encoding='utf8')
    if text.count(MARK) != 1:
        raise ValueError('Expected one bank marker; check the handbook before exporting')
    raw = (ROOT/'src/ready.json').read_bytes()
    data = json.loads(raw)
    rows = data.pop('Q')
    lines = [json.dumps(obj, ensure_ascii=False) for obj in [data, *rows]]
    appendix = [MARK, '', f'**{len(rows)} câu** · SHA-256 của `src/ready.json`: `{hashlib.sha256(raw).hexdigest()}`',
                '', '```jsonl', *lines, '```', '']
    GUIDE.write_text(text.split(MARK)[0]+'\n'.join(appendix), encoding='utf8', newline='\n')
    print(GUIDE.name, len(rows), 'questions')


if __name__ == '__main__':
    main()
