"""Check printed keys and learner journeys. --live also compares the deployed files."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urljoin

import pymupdf
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/'
APP = 'OnThi/PPLT.html'
PDFS = ('OnNhanh.pdf', 'BaoCao-506.pdf', 'DoiChieu.pdf')
BANK = json.loads((ROOT/'src/ready.json').read_text(encoding='utf8'))['Q']


def check_print():
    for name in PDFS:
        with pymupdf.open(ROOT/'OnThi'/name) as doc:
            pages = [p.get_text() for p in doc]
        assert all('Nguyễn Minh Hiếu - Hệ thống Thông tin' in p and 'đồng hành cùng chương trình' not in p for p in pages)
        print(name, len(pages), 'pages')
        if name == 'OnNhanh.pdf':
            assert len(pages) == 4
            continue
        review = name == 'DoiChieu.pdf'
        questions = [q for q in BANK if not review or q['diff']]
        sections = re.split(r'(?m)^Mã (\d+-\d+)\s*$', '\n'.join(pages))
        assert sections[1::2] == [q['id'] for q in questions], name
        for q, text in zip(questions, sections[2::2], strict=True):
            label = 'Chấm' if review else 'Đáp án'
            key = ', '.join(q['a'])
            assert re.search(rf'{label}\s+{key}\s+', text), (name, q['id'], key)
        print(len(questions), 'printed IDs and accepted answers matched')


def offline(page):
    page.context.set_offline(True)
    page.goto((ROOT/APP).as_uri())
    page.evaluate('''localStorage.setItem(key,JSON.stringify({
      list:['gone','0-1','7-13','0-1'],pos:2,picks:{'0-1':'B','7-13':'E'},stars:{'7-13':true}
    }))''')
    page.reload()
    assert page.evaluate("cur().id==='7-13' && list.length===2 && ok(list[0]) && !chosen(cur())")
    assert page.locator('#bookmark').get_attribute('aria-pressed') == 'true'
    page.evaluate("localStorage.setItem(key,JSON.stringify({list:[],stars:null,pos:900,picks:null}))")
    page.reload()
    assert page.evaluate('list.length===20 && cur().id==="7-1"')
    page.keyboard.press('a')
    assert page.locator('#result.incorrect').count() == 1
    page.locator('#bookmark').click()
    page.locator('#theme').click()
    dark = page.evaluate('data.dark')
    page.keyboard.press('ArrowRight')
    page.reload()
    assert page.evaluate('data.pos===1 && flag(list[0]) && chosen(list[0])==="A"')
    assert page.evaluate("document.documentElement.classList.contains('dark')") == dark
    page.locator('nav button').nth(1).click()
    page.get_by_text('Ôn lại câu sai', exact=True).click()
    assert page.evaluate('list.length===1 && !chosen(cur())')
    page.keyboard.press('b')
    page.get_by_role('button', name='Kết quả', exact=True).click()
    assert '100% đúng' in page.locator('main').inner_text()
    page.locator('nav button').nth(1).click()
    page.get_by_text('Trộn 30 câu', exact=True).click()
    assert page.evaluate('new Set(list).size===30 && list.every(q=>q.l>=3)')
    page.locator('nav button').nth(2).click()
    journal = page.get_by_text('Nhật ký', exact=True)
    entry = page.locator('#journal .entry')
    assert journal.is_visible() and entry.is_hidden()
    journal.click()
    assert entry.is_visible() and '14/12/2026' in entry.inner_text()
    assert page.locator('#courseLabel').inner_text() == 'Môn: Phương pháp Lập trình (C)'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    journal.click()
    assert entry.is_hidden()
    page.locator('button').filter(has_text='Xem các câu chấm khác').click()
    assert page.evaluate('found.length') == 58
    page.locator('#more').click()
    assert page.locator('#hits > details').count() == 58
    page.locator('nav button').nth(3).click()
    for selector in ['#mini', '#mini', '#maxi', '#maxi', '#closeC']:
        page.locator(selector).click()
    assert page.locator('#pip').is_hidden()
    print('OK: recovery, bookmark, theme, keys, retry, score, shuffle, report, window controls')


def live(page):
    for path in ['', 'index.html', APP, *('OnThi/'+name for name in PDFS), 'PPLT-506.zip']:
        response = page.request.get(urljoin(SITE, path), timeout=60000)
        assert response.status == 200, (path, response.status)
        content = response.body()
        digest = hashlib.sha256(content).hexdigest()
        print(response.status, path or '/', digest, flush=True)
        assert content == (ROOT/(path or 'index.html')).read_bytes(), path
    page.goto(SITE)
    page.wait_for_url(urljoin(SITE, APP))
    assert page.evaluate('Q') == BANK
    page.locator('nav button').nth(1).click()
    assert page.locator('.downloads a').evaluate_all('els=>els.map(e=>e.href)') == [
        *(urljoin(SITE, 'OnThi/'+name) for name in PDFS), urljoin(SITE, 'PPLT-506.zip')]
    page.get_by_text('Ôn 193 câu ưu tiên', exact=True).click()
    assert page.evaluate('list.length') == 193
    page.goto(urljoin(SITE, APP)+'#7-13')
    page.wait_for_selector('#hits .guideBody table')
    assert page.locator('#hits .guideBody tbody tr').count() == 7
    page.locator('nav button').first.click()
    assert page.evaluate('list.length') == 193
    page.locator('nav button').nth(3).click()
    page.locator('#run').click()
    page.wait_for_function('!worker')
    assert page.evaluate('lesson.out.trim()') == 'Tong = 15'
    page.locator('#labTabs button').first.click()
    page.locator('#editor').fill('int main(void){int n=7\nreturn n;}')
    page.locator('#run').click()
    page.wait_for_selector('#applyFix')
    print('OK: public redirect, bank, links, priority set, shared solution, compiler, verified fix')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    check_print()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for check in ([offline, live] if args.live else [offline]):
            page = browser.new_page(viewport={'width':390, 'height':844})
            page.set_default_timeout(12000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            check(page)
            assert not errors, errors
            page.close()
        browser.close()
