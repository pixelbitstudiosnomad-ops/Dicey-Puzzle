# Checks the site exactly as players get it, and Google's ad flow with a pretend ad server.
from playwright.sync_api import sync_playwright
U='http://localhost:8125/site/'
MOCK="""(()=>{const q=window.adsbygoogle;const run=o=>{if(o.type!=='reward')return;const m=window.MODE;if(m==='silent')return;
 if(m==='none'){setTimeout(()=>o.adBreakDone({breakStatus:'noAdPreloaded'}),50);return;}
 setTimeout(()=>o.beforeReward(()=>{o.beforeAd();setTimeout(()=>{m==='viewed'?o.adViewed():o.adDismissed();o.afterAd();o.adBreakDone({breakStatus:m});},150)}),50)};
 q.forEach(run);q.push=run;window.TEST=document.querySelector('script[src*=adsbygoogle]').dataset.adbreakTest})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page(cfg=None,w=390,h=800,ads=MOCK):
        c=b.new_context(viewport={'width':w,'height':h});g=c.new_page();g.errs=[];g.bad=[];g.on('pageerror',lambda e:g.errs.append(str(e)))
        g.on('response',lambda r:g.bad.append((r.status,r.url)) if r.status>=400 else 0);g.hosts=set();g.on('request',lambda r:g.hosts.add(r.url.split('/')[2]))
        if cfg:g.route('**/config.js',lambda r:r.fulfill(content_type='text/javascript',body='window.GAME_CONFIG='+cfg))
        g.route('**/adsbygoogle.js*',lambda r:r.fulfill(content_type='text/javascript',body=ads) if ads else r.abort())
        g.goto(U);g.wait_for_function('window.game&&document.getElementById("left").textContent');g.wait_for_selector('#load',state='detached');g.evaluate('game.paused=game.lock=game.fast=true');return g
    def lose(g):
        g.evaluate('game.load(3)');k=0
        while not g.evaluate('game.state().over'):g.evaluate(f'game.act({[0,2][k%2]})');g.wait_for_function('!game.state().busy');k+=1
        g.wait_for_selector('[data-buy=rolls]')
    g=page();assert not g.is_visible('#dev') and not g.is_visible('#info');g.click('#m-levels');assert g.locator('.grid button:not(:disabled)').count()==1;g.click('[aria-label=Close]')
    g.click('#m-set');assert g.locator('.links a').count()==2;g.click('[aria-label=Close]')
    lose(g);assert not g.is_visible('[data-ad=rolls]') and g.is_visible('[data-do=again]');print('live settings ok | hosts',g.hosts,'| errors',g.errs,g.bad, '| font',g.evaluate("document.fonts.check('700 20px Fredoka')"))
    for f in('how-to-play','privacy'):
        g.goto(U+f+'.html');g.screenshot(path=f'/tmp/p/{f}.png');assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for m,left in[('viewed',5),('dismissed',0),('none',0),('silent',0)]:
        g=page("{ads:'google-test',adsenseClient:'ca-pub-123'}");g.evaluate(f"window.MODE='{m}'");assert g.evaluate('window.TEST')=='on';lose(g);g.click('[data-ad=rolls]');g.wait_for_timeout(5600 if m=='silent' else 900)
        assert g.evaluate('game.state().left')==left,m;print(m,left,'|',g.inner_text('.told') if g.locator('.told').count() else 'panel closed, playing on')
        if m=='none':g.evaluate('game.settle();game.render()');g.screenshot(path='/tmp/p/w1.png')
        assert not g.errs,g.errs
    g=page("{ads:'google',adsenseClient:'ca-pub-123'}",ads=None);lose(g);g.click('[data-ad=rolls]');g.wait_for_timeout(300);assert g.evaluate('game.state().left')==0;print('ad blocker:',g.inner_text('.told'))
    g=page(w=1440,h=810);g.evaluate('game.load(18);game.settle()');g.wait_for_timeout(200);g.evaluate("document.getElementById('intro').hidden=true;game.render()");g.screenshot(path='/tmp/p/w2.png')
    # the claim on the how-to page: a loop of four rolls changes the top number
    print('loop',g.evaluate('(()=>{let o=0;for(const k of[1,2,3,0])o=Core.TURN[o][k];return[Core.ORI[0][0],Core.ORI[o][0]]})()'));b.close()
