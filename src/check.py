from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome');p=b.new_page(viewport={'width':1330,'height':910});p.context.set_offline(True);p.set_default_timeout(5000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('OnThi/PPLT.html').resolve().as_uri());print(errors);p.evaluate('document.fonts.ready');p.screenshot(path='src/desktop.png')
 p.locator('[data-letter=B]').click();assert p.locator('#result.correct').count()==1;p.reload();assert p.locator('#result.correct').count()==1
 p.set_viewport_size({'width':390,'height':844});p.evaluate('jump(1)');p.screenshot(path='src/mobile.png');p.locator('[data-letter=B]').click();assert p.locator('#result.incorrect').count()==1
 p.locator('nav button').nth(1).click();p.screenshot(path='src/library.png');p.locator('#query').fill('scanf');print(p.locator('#count').inner_text());p.locator('nav button').nth(2).click();p.locator('.segmented button').last.click();print(p.locator('#count').inner_text());p.locator('nav button').nth(3).click();p.locator('#run').click();p.wait_for_function('!worker');print(p.locator('#stdout').inner_text());assert 'Tong = 15' in p.locator('#stdout').inner_text()
 p.evaluate('go(0);jump(0);transfer();runC()');p.wait_for_function('!worker');print(p.locator('#stdout').inner_text());assert '5 ' in p.locator('#stdout').inner_text()
 p.evaluate('labCode="int main(void){xx} ";runC()');p.wait_for_function('!worker');print(p.locator('#stdout').inner_text()[:300]);p.evaluate('go(0)')
  bad=p.evaluate('''()=>{let bad=[]; for(const q of Q){list=[q];data.pos=0;data.picks={};quiz();if(document.body.scrollWidth>innerWidth||document.querySelectorAll('.choice').length!==q.o.length+1)bad.push(q.id);choose(q.a[0]);if(!$('#result.correct')||!$('.notes').textContent||!$('.ex').textContent.includes(q.example))bad.push(q.id+' reply')}return bad}''')
  assert not bad,bad
  assert not errors,errors
  print('OK',p.evaluate('Q.length'))
