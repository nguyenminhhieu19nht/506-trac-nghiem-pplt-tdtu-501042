"""Exercise compiler diagnostics in an offline browser, including edits and undo."""
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / 'OnThi/PPLT.html').as_uri()
SOURCE = '#include <stdio.h>\nint main(void) {\n    int n = 7 // số đầu\n    printf("%d", n);\n    return 0;\n}'


def run(page, code):
    if not page.locator('#editor').is_visible():
        page.locator('#labTabs button').first.click()
    page.locator('#editor').fill(code)
    page.locator('#run').click()
    page.wait_for_function('!worker')
    return page.evaluate('lesson')


def check_editor(page):
    result = run(page, SOURCE)
    hint = result['hint']
    assert (hint['reported'],hint['target'],hint['verified']) == (4,3,True), hint
    page.locator('#toFault').click()
    assert page.evaluate('document.activeElement.selectionStart') == SOURCE.index(' //')
    page.locator('#applyFix').click()
    fixed = SOURCE.replace('7 //','7; //')
    assert page.locator('#editor').input_value() == fixed
    page.get_by_text('Hoàn tác',exact=True).click()
    assert page.locator('#editor').input_value() == SOURCE
    page.locator('#run').click()
    page.locator('#applyFix').click()
    page.locator('#run').click()
    page.wait_for_function('!worker')
    assert page.evaluate('lesson.out') == '7'
    assert not page.locator('#fixPanel').is_visible()


def check_errors(page):
    samples = [
        ('int main(){printf("abc");}', 'stdio.h', True),
        ('#include <stdio.h>\nint main(){prinft("abc");}', 'printf', True),
        ('int main(){int a[3;return 0;}', ']', True),
        ('int main(){int a = ;}', 'biểu thức', False),
        ('int main(){int n;int n;}', 'định nghĩa', False),
        ('int main(){int x=xx;}', 'xx', False),
        ('int main(){break;}', 'vòng lặp', False),
        ('int main(){/*abc', 'chú thích', False),
        ('int f(int n){return n;} int main(){return f();}', 'đối số', False),
        ('int f(void){return 1;}', 'main', False),
        ('#include <conio.h>\nint main(){}', 'conio.h', False),
        ('int main(){ printf("abc");', 'stdio.h', False),
        ('int main(){int a[2]={1,2,3};}', 'phần tử', False),
        ('int main(){int n=0; n();}', 'hàm', False),
        ('int main(){int n=0; n[1]=0;}', 'chỉ số', False),
        ('int main(){return;}', 'trả về', False),
        ('int main(){int n=0; if(n===0) return 0;}', 'so sánh', True),
    ]
    for code, phrase, can_apply in samples:
        result = run(page, code)
        card = page.locator('#fixPanel')
        assert phrase in card.inner_text(), (code,result)
        assert page.locator('#applyFix').is_visible() == can_apply, (code,result)
        assert page.locator('#editor').input_value() == code
        assert card.evaluate('e=>e.scrollWidth<=e.clientWidth'),code
    print('Compiler error cases:',len(samples))


if __name__=='__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for width,height in [(390,844),(1280,900)]:
            page=browser.new_page(viewport={'width':width,'height':height})
            page.context.set_offline(True)
            page.set_default_timeout(7000)
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(APP)
            page.evaluate('go(3)')
            if width>400:
                page.locator('#explain').uncheck()
            check_editor(page)
            check_errors(page)
            assert not errors,errors
            print('OK: locate, apply, undo, rerun',width)
            page.close()
        browser.close()
