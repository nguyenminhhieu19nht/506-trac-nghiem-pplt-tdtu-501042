"""Check actual offline guide tables and runtime behavior, including failed tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width':390,'height':844})
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/'OnThi/PPLT.html').as_uri())
    page.set_default_timeout(8000)
    report=page.evaluate('''async ()=>{
      const failures=[],fallback=[],codes=[];
      for(const q of Q){
        list=[q];data.pos=0;data.picks={[q.id]:q.a[0]};quiz();
        const el=$('.question .guideSteps');el.open=true;openGuide(el);
        const body=el.querySelector('.guideBody');
        while(!body.childElementCount)await new Promise(r=>setTimeout(r,15));
        if(!body.querySelector('tbody tr')||document.body.scrollWidth>innerWidth||body.querySelector('caption').offsetWidth<150)failures.push(q.id);
        if(body.querySelector('.tracePanel'))codes.push(q.id);
        else if(runnable.has(q.id)&&q.id!=='7-13')fallback.push(q.id);
      }
      return {total:Q.length,observed:codes.length,failures,fallback}
    }''')
    print(report)
    assert not report['failures'] and not report['fallback'] and not errors, errors
    page.evaluate('''()=>{start([byId.get('7-13')],'Final');choose('X')}''')
    page.wait_for_selector('.guideBody table')
    assert page.locator('.guideBody tbody tr').count()==7
    page.evaluate('transfer();runC()')
    page.wait_for_function('!worker')
    assert page.evaluate('lesson.out')=='1 3 4 '
    assert page.evaluate('''lesson.steps.filter(s=>s.post).map(s=>[s.variable,s.old,s.after,s.value])''')==[
        ['j',0,1,1],['i',0,1,0],['j',1,2,1],['i',1,2,1],
        ['j',0,1,1],['i',2,3,0],['j',1,2,1],['i',3,4,0],['j',2,3,0]]
    page.locator('#labTabs button').last.click()
    assert page.locator('#pip .traceGrid caption').evaluate('e=>e.offsetWidth>180')
    assert page.locator('#pip .traceGrid .printed').count()==3
    page.locator('#pip .traceGrid .jumped button').click()
    assert 'break' in page.locator('.walk .code').first.inner_text()
    page.evaluate('''()=>{labCode=`#include <stdio.h>
int main(void){int x=3; while(--x>0) printf("%d",x); return 0;}`;runC()}''')
    page.wait_for_function('!worker')
    assert page.evaluate('lesson.out')=='21'
    assert page.evaluate('lesson.steps.filter(s=>s.pre).map(s=>s.after)')==[2,1,0]
    page.evaluate('toggleNotes(false);runC()')
    page.wait_for_function('!worker')
    assert page.evaluate('!lesson.steps && lesson.out==="21"')
    assert not errors,errors
    browser.close()
