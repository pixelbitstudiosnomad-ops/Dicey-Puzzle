from playwright.sync_api import sync_playwright
import random,json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':360,'height':700}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.route('**/config.js',lambda r:r.fulfill(content_type='text/javascript',body="window.GAME_CONFIG={dev:true,ads:'stand-in',levelsUrl:'levels.json'}"))
    g.goto('http://localhost:8125/site/'); ready=lambda:(g.wait_for_function('window.game&&document.getElementById("left").textContent'),g.wait_for_selector('#load',state='detached'))
    ready(); g.evaluate('game.paused=true'); ev=g.evaluate; st=lambda:ev('game.state()')
    idle=lambda:g.wait_for_function('!game.state().busy&&game.state().queued===null')
    LV=json.load(open('/home/claude/dice-roll/site/levels.json'))
    def swipe(dx,dy,steps=6):
        g.mouse.move(180,380);g.mouse.down();g.mouse.move(180+dx,380+dy,steps=steps);g.mouse.up();idle()
    g.evaluate('game.settle()')
    for (dx,dy),dst in [((90,-45),(1,0)),((90,45),(2,1)),((-90,45),(1,2)),((-90,-45),(0,1))]:
        ev('game.load(3)');g.wait_for_timeout(600);swipe(dx,dy);s=st();assert s['i']==dst[1]*3+dst[0] and s['used']==1,s
    ev('game.load(3)');g.wait_for_timeout(600);swipe(8,-4);assert st()['used']==0;swipe(18,-9,1);assert st()['used']==1
    ev('game.load(1)');g.wait_for_timeout(600);swipe(60,-30);assert st()['used']==0
    # from behind: the same swipe must still move the die the way the finger went on screen
    ev('game.load(3)');ev('game.settle()');g.click('#view');g.wait_for_function('!game.swinging()')
    P="(()=>{const s=game.state();return game.screen(s.i)})()"
    for (dx,dy),dst in [((90,-45),(1,2)),((90,45),(0,1)),((-90,45),(1,0)),((-90,-45),(2,1))]:
        ev('game.act(0);0');idle();ev("document.getElementById('reset').click()");ev('game.settle()');a=ev(P);swipe(dx,dy);s=st();assert s['i']==dst[1]*3+dst[0] and s['used']==1,s
        b2=ev('game.screenFixed');assert (b2[s['i']][0]-b2[4][0])*dx>0 and (b2[s['i']][1]-b2[4][1])*dy>0
    g.keyboard.press('v');g.wait_for_function('!game.swinging()');assert not ev('game.view()')
    print('swipes ok, both views')
    # fast: play sampled levels with best moves; the drawn die must match the rules after every action
    ev('game.fast=true'); sample=list(range(1,62,6))+random.Random(4).sample(range(62,1001),40)+[11,31,51,1000]; acts=0; used=set()
    for n in sample:
        ev(f'game.load({n})')
        while not st()['win']:
            k=ev('game.next()'); used.add(k); ev(f'game.act({k})'); idle(); acts+=1
            s=st(); d=ev('game.drawn()'); 
            o=ev(f'Core.ORI[game.state().o]'); assert d==o,(n,k,d,o)
        assert s['used']==LV[n-1]['par'],(n,s)
    print('played',len(sample),'levels',acts,'actions, kinds',sorted(used))
    # run out of rolls -> watch ad -> continue with +5; closing an ad early gives nothing
    ev('game.load(3)'); m=LV[2]['moves']
    k=0
    while not st()['over']: ev(f'game.act({[0,2][k%2]})'); idle(); k+=1; assert k<30
    g.wait_for_selector('.panel .reward'); ev('game.render()'); g.screenshot(path='/tmp/p/f1.png')
    g.click('[data-ad=rolls]'); g.wait_for_selector('.ad'); g.click('.ad button'); assert st()['left']==0 and st()['over']
    g.click('[data-ad=rolls]'); g.wait_for_timeout(1200); g.screenshot(path='/tmp/p/f2.png'); g.wait_for_selector('text=Collect'); g.click('.ad button')
    g.wait_for_timeout(100); s=st(); assert s['left']==5 and not s['over'],s; print('ad moves ok');
    # stars: perfect 3, two extra rolls still 3
    ev('game.load(3)')
    for k in (0,2): ev(f'game.act({k})'); idle()
    while not st()['win']: ev('game.act(game.next())'); idle()
    g.wait_for_selector('.stars'); s=st(); print('par',s['par'],'used',s['used'],'stars',g.locator('.panel .stars .on').count()); g.click('[data-do=again]')
    # undo: 3 free then ad
    for _ in range(4): ev('game.act(2)') ; idle(); 
    s=st(); print('after',s['left'])
    ev('game.load(3)')
    for a in (0,1,2,3,0,1): ev(f'game.act({a})'); idle()
    for _ in range(5): g.click('#undo')
    assert st()['used']==1; g.click('#undo'); g.click('[data-ad=undo]'); g.wait_for_selector('.ad'); g.click('.ad button'); assert st()['used']==1
    w=ev('game.wallet()'); g.click('[data-buy=undo]'); assert st()['used']==0 and ev('game.wallet()')==w-1 and ev('game.prog.bag.undo')==2; print('undo ok')
    # tokens through real buttons, undo gives the token back
    n=next(l['id'] for l in LV if 'R' in ''.join(l['map']) and l['id']>10); ev(f'game.load({n})'); assert 'empty' in g.get_attribute('#spin','class')
    while ev('game.next()')!=4: ev('game.act(game.next())'); idle()
    top=st()['top']; g.click('#spin'); idle(); assert st()['top']==top and 'empty' in g.get_attribute('#spin','class'); g.click('#undo'); assert g.inner_text('#spin i')=='1'; print('spin ok')
    # buying: no tokens here, pay stars, use, undo gives it back, kept on the next level and after a reload
    ev('game.load(5)'); w=ev('game.wallet()'); g.click('#spin'); g.wait_for_timeout(300); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/s1.png')
    g.click('[data-buy=spin][data-i="0"]'); assert ev('game.wallet()')==w-1 and ev('game.prog.bag.spin')==1
    b4=ev('Core.ORI[game.state().o]'); g.click('#spin'); idle(); af=ev('Core.ORI[game.state().o]'); assert af==[b4[0],7-b4[2],b4[1]] and ev('game.drawn()')==af and st()['used']==0 and ev('game.prog.bag.spin')==0
    assert ev('game.next()') in (0,1,2,3); g.click('#undo'); assert ev('game.prog.bag.spin')==1 and st()['o']==0
    ev('game.load(4)'); assert g.inner_text('#spin i')=='1'; g.click('#spin'); idle(); g.click('#spin'); g.click('[data-ad=spin]'); g.wait_for_selector('text=Collect'); g.click('.ad button'); assert ev('game.prog.bag.spin')==1; g.click('#spin'); idle(); print('buy spin ok')
    # the shop: every item, bought one after another without closing
    ev('game.prog.bonus+=40;game.load(8)'); w=ev('game.wallet()'); l=st()['left']; bag=ev('({...game.prog.bag})')
    g.click('#shop'); g.wait_for_timeout(300); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/s3.png')
    for k in ['spin','flip','rolls','undo','hint']: g.click(f'[data-buy={k}][data-i="0"]')
    g.evaluate("document.querySelector('.panel').scrollTop=900"); g.screenshot(path='/tmp/p/s4.png'); g.click('[aria-label=Close]')
    assert ev('game.wallet()')==w-5 and st()['left']==l+5
    nb=ev('({...game.prog.bag})'); assert [nb[k]-bag[k] for k in('spin','flip','undo','hint')]==[1,1,3,2],nb
    # a bought flip: turns over, undo refunds it
    f=nb['flip']; t0=st()['top']; g.click('#flip'); idle(); assert st()['top']==7-t0 and ev('game.drawn()')[0]==7-t0 and ev('game.prog.bag.flip')==f-1; g.click('#undo'); assert ev('game.prog.bag.flip')==f
    # hints: 2 free, then the bag, then the sheet
    ev('game.prog.bag.hint=1;0')
    for i in range(3): g.click('#hint'); g.click('[data-do=hint]')
    assert ev('game.prog.bag.hint')==0; g.click('#hint'); g.click('[data-do=hint]'); g.click('[data-buy=hint]'); assert ev('game.prog.bag.hint')==1
    # out of rolls: buy more with stars
    ev('game.load(3)'); k=0
    while not st()['over']: ev(f'game.act({[0,2][k%2]})'); idle(); k+=1
    g.wait_for_selector('[data-buy=rolls]'); g.wait_for_timeout(300); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/s5.png'); w=ev('game.wallet()'); g.click('[data-buy=rolls]'); assert st()['left']==5 and not st()['over'] and ev('game.wallet()')==w-1
    # too poor: star buttons are off, ads still work
    ev('game.prog.spent+=game.wallet();game.load(4)'); g.click('#shop'); assert g.locator('[data-buy]:not(:disabled)').count()==0; g.click('[aria-label=Close]'); ev('game.prog.bonus+=60;0'); print('shop ok')
    # restarts never run out
    for i in range(15): ev('game.act(2)'); idle(); ev('game.act(3)'); idle(); g.click('#reset'); assert st()['used']==0 and ev("document.getElementById('sheet').hidden")
    # one level gives stars five times, then no more
    ev('game.load(2)'); s0=ev('game.wallet()'); w0=ev('game.prog.wins[2]||0')
    for i in range(7):
        while not st()['win']: ev('game.act(game.next())'); idle()
        g.wait_for_selector('.earn'); txt=g.inner_text('.earn'); g.click('[data-do=again]')
    assert ev('game.wallet()')==s0+3*(5-w0) and 'all its stars' in txt,(s0,w0,ev('game.wallet()')); print('five star runs ok')
    g.wait_for_timeout(400); print('audio',ev('Sound.state()'))
    ev('game.fast=false'); ev('game.load(600)'); g.click('#hint'); g.wait_for_timeout(350); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/h1.png'); g.click('[data-do=hint]'); g.wait_for_timeout(900); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/f3.png')
    ev('game.fast=true')
    while not st()['win']: ev('game.act(game.next())'); idle()
    g.wait_for_selector('.stars'); g.wait_for_timeout(400); ev('game.render()'); g.screenshot(path='/tmp/p/f4.png'); g.click('[data-do=onward]'); assert st()['id']==601
    g.click('#menu'); g.click('#m-levels'); g.wait_for_timeout(400); ev('game.render()'); g.screenshot(path='/tmp/p/f5.png'); g.click('[aria-label=Close]'); g.click('#m-play')
    g.click('#gear'); g.check('#o-peek'); g.wait_for_timeout(300); g.click('[aria-label=Close]'); g.wait_for_timeout(600); ev('game.render()'); g.screenshot(path='/tmp/p/f6.png')
    g.reload(); ready(); assert st()['id']==601; print('progress saved', errs)
    ev('game.paused=game.lock=true'); W=lambda:ev('game.wallet()'); w0=W()
    # solution for a star, played back, then capped at 1 star
    ev('game.load(12)'); g.click('#hint'); g.click('[data-do=buy]'); assert W()==w0-1
    assert ev('!!game.demo()'); ev('game.settle()'); ev('game.act(0)'); g.wait_for_timeout(2600); ev('game.settle();game.render()'); g.screenshot(path='/tmp/p/h2.png')
    g.click('#d-play'); g.wait_for_timeout(700); i=ev('game.demo().i'); g.wait_for_timeout(900); assert ev('game.demo().i')==i; g.click('#d-step'); g.wait_for_timeout(700); assert ev('game.demo().i')==i+1; g.click('#d-play')
    g.wait_for_function('game.demo().done',timeout=60000); assert st()['win'] and st()['used']==LV[11]['par'] and not st()['over']; g.click('#d-stop'); assert st()['used']==0 and not ev('!!game.demo()')
    before=ev('game.prog.stars[12]||0'); ev('game.fast=true')
    while not st()['win']: ev('game.act(game.next())'); idle()
    g.wait_for_selector('.stars'); assert ev('game.prog.stars[12]')==max(before,1) and g.locator('.panel .stars .on').count()==1
    g.click('[data-do=again]'); g.click('#hint'); assert g.locator('[data-do=demo]').count()==1 and g.locator('[data-do=buy]').count()==0; g.click('[data-do=close]'); print('solution for a star ok')
    ev('game.load(13)'); g.click('#hint'); g.click('[data-do=adsolve]'); g.wait_for_selector('text=Collect'); g.click('.ad button'); assert ev('!!game.demo()') and W()>=0; g.click('#d-stop'); print('solution for an ad ok')
    # developer panel
    g.click('#dev'); g.wait_for_timeout(300); ev('game.render()'); g.screenshot(path='/tmp/p/h3.png')
    for d in ['hard','solve','lose','win','stars','bag','reset']:
        if g.locator('[data-dev=%s]'%d).count()==0:
            if not ev("document.getElementById('sheet').hidden"): g.click('#sheet button >> nth=-1') if g.locator('[data-do=again]').count()==0 else g.click('[data-do=again]')
            g.click('#dev')
        g.click('[data-dev=%s]'%d); g.wait_for_timeout(250)
        if d=='solve': assert ev('!!game.demo()'); g.click('#d-stop')
        if d=='lose': assert g.locator('text=Out of rolls').count()
        if d=='win': g.wait_for_selector('text=solved')
        if d=='stars': g.click('[data-do=close]')
    assert st()['id']==1 and ev('game.prog.max')==1
    # real unlock rule with the testing switch off
    g.click('#dev'); g.uncheck('[data-d=all]'); g.click('[data-do=close]'); g.click('#menu'); g.click('#m-levels'); assert g.locator('.grid button:not(:disabled)').count()==1; g.click('[data-do=close]'); g.click('#m-play')
    while not st()['win']: ev('game.act(game.next())'); idle()
    g.click('[data-do=onward]'); g.click('#menu'); g.click('#m-levels'); assert g.locator('.grid button:not(:disabled)').count()==2; g.click('[data-lv="1"]'); assert st()['id']==1 and not st()['over']; print('unlock and replay ok',errs); b.close()
