"""Check the supplemental sets in the extracted offline package, including the C demos."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    1:'3 3.0 3.5', 2:'10 1', 4:'2 6 11 13', 6:'5', 7:'6', 8:'2', 9:'8', 10:'1 3 5',
    11:'3 2 1 0 4294967295 4294967294', 12:'0 4 4', 13:'11 20', 14:'10 20 21 21',
    16:'8 10 5 8', 19:'6 5', 22:'d 1 0', 23:'4 5 tDTU', 24:'llo 1', 25:'4 2 2 4',
    26:'10 13 14 29 37', 30:'12',
}


def test_app(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate("""localStorage.setItem('pplt:hieu:506:1',JSON.stringify({
      list:['0-1','7-1'],pos:1,picks:{'0-1':'B'},stars:{'7-1':true},title:'Đề cũ'}))""")
    page.reload()
    assert page.evaluate("cur().id==='7-1' && flag(cur()) && ok(byId.get('0-1'))")
    # Audit the source keys independently of the app's scoring. Free responses
    # are compared by text, not by the letters assigned to our added options.
    rows=page.evaluate('''[...groups[10],...fullReview].sort((a,b)=>b.l-a.l)''')
    assert len({q['id'] for q in rows})==291
    exceptions={
        '1-5':'D','1-15':'A','2-17':'X','2-29':'B','3-6':'X','3-8':'BD',
        '3-34':'D','3-40':'C','4-10':'C','4-16':'X','5-1':'B',
        '6-4':'CD','6-6':'BCD','6-19':'A','6-31':'ABCD','6-39':'AD',
        '7-13':'X','7-22':'X','7-25':'X','7-26':'X','7-31':'X','7-32':'A',
        '10-19':'X',
    }
    refs=json.loads((ROOT/'src/supplement.json').read_text(encoding='utf8'))['review']
    for q in rows:
        key=q['id']
        if key in exceptions:
            assert q['a']==exceptions[key] and q['diff'],key
        elif q['f']==10:
            assert q['k']==q['a'],key
        elif q['f']==11:
            assert q['o'][ord(q['a'])-65]==refs[key]['key'] and q['note'],key
        elif q['add']:
            answer=q['o'][ord(q['a'])-65]
            if q['f']==5:
                assert q['review']['key'].lower() in answer.lower(),key
            else:
                assert q['review']['key']==answer.removesuffix(' lần'),key
        else:
            assert q['a']==q['review']['key'],key
    page.locator('nav button').nth(1).click()
    page.get_by_text('Ôn 193 câu ưu tiên',exact=True).click()
    assert page.evaluate('list.map(q=>q.l)')==[4]*74+[3]*119
    assert page.evaluate('new Set(list).size')==193
    page.locator('nav button').nth(1).click()
    page.get_by_text('02 · Tổng hợp 261 câu',exact=True).first.click()
    ids = page.evaluate('list.map(q=>q.id)')
    assert len(set(ids)) == len(ids) == 261
    assert ids[170:176] == ['5-11','11-12','11-13','11-14','11-15','5-16']
    assert page.evaluate('done(list)') == 1
    page.locator('nav button').nth(1).click()
    page.get_by_text('Luyện 34 câu mới', exact=True).click()
    assert page.evaluate('list.length') == 34
    answers = 'BCBCBBCBCC'+'DBCABABDXB'+'BABCCDABDD'+'BDAC'
    for i, letter in enumerate(answers):
        page.evaluate('i=>jump(i)',i)
        page.locator(f'[data-letter={letter}]').click()
        assert page.locator('#result.correct').count() == 1, i+1
        assert page.evaluate('document.body.scrollWidth<=innerWidth'),i+1
    page.reload()
    assert page.evaluate('list.filter(ok).length') == 34
    page.locator('nav button').nth(2).click()
    for option, total in [('review',261),('new',34),('11',4),('10',30)]:
        page.locator('.filters select').first.select_option(option)
        assert page.evaluate('found.length') == total
    page.locator('#query').fill('10-19')
    assert page.evaluate('found.map(q=>[q.k,q.a])') == [['A','X']]
    assert page.evaluate('groups[10].filter(q=>getCode(q)[1]).map(q=>q.n)') == list(EXPECTED)
    for n, expected in EXPECTED.items():
        page.evaluate('n=>{start(groups[10],S[10],n-1);transfer();runC()}',n)
        page.wait_for_function('!worker')
        actual = page.evaluate('[lesson?.status,lesson?.out?.trim(),!!lesson?.steps?.length]')
        assert actual == [0,expected,True], (n,actual)
    page.evaluate('sample();runC()')
    page.wait_for_function('!worker')
    assert page.evaluate('lesson.out.trim()') == 'Tong = 15'
    assert not errors,errors


if __name__=='__main__':
    with TemporaryDirectory() as tmp, ZipFile(ROOT/'PPLT-506.zip') as z, sync_playwright() as pw:
        assert set(z.namelist()) == {'PPLT.html','DOC-TRUOC.txt','OnNhanh.pdf','BaoCao-506.pdf','DoiChieu.pdf'}
        for name in z.namelist():
            source = ROOT/'src/guide.txt' if name.endswith('.txt') else ROOT/'OnThi'/name
            assert z.read(name) == source.read_bytes()
        html = z.extract('PPLT.html',tmp)
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page(viewport={'width':390,'height':844})
        page.context.set_offline(True)
        page.goto(Path(html).as_uri())
        assert page.evaluate('Q') == json.loads((ROOT/'src/ready.json').read_text(encoding='utf8'))['Q']
        test_app(page)
        browser.close()
        print('OK: ZIP, saved progress, 261 review questions, 34 answer keys, filters and 20 C demos')
