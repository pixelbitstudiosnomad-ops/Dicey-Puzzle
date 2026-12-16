# Accounts and saving, with a pretend Firebase that behaves like the real one (one document per player).
from playwright.sync_api import sync_playwright
import json
U='http://localhost:8125/site/';DB={};NET={'down':False};WRITES=[0]
FAKE="""window.startFirebase=()=>{let cb,u=JSON.parse(localStorage.getItem('fakeuser'));const set=x=>{u=x;x?localStorage.setItem('fakeuser',JSON.stringify(x)):localStorage.removeItem('fakeuser');cb(u)};
return{onUser:f=>{cb=f;setTimeout(()=>f(u),30)},signIn:async()=>{if(window.CLOSED)throw{code:'auth/popup-closed-by-user'};set({uid:window.WHO||'asha',name:window.WHO||'asha <b>x</b>',email:'a@b.c'})},signOut:async()=>set(null),
async update(id,change){for(;;){const raw=await dbGet(id);if(raw==='DOWN')throw{code:'unavailable'};const was=raw?JSON.parse(raw):null,out=change(was);if(!out)return out;await new Promise(r=>setTimeout(r,window.SLOW||20));const ok=await dbPut(id,JSON.stringify(out),was?was.rev:0);if(ok)return out;}},
async remove(id){await dbDel(id);set(null)}}}"""
def put(i,d,rev):
    if NET['down']:return False
    if (DB[i]['rev'] if i in DB else 0)!=rev:return False
    DB[i]=json.loads(d);WRITES[0]+=1;return True
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errs=[]
    def device():
        c=b.new_context(viewport={'width':390,'height':800});c.expose_function('dbGet',lambda i:'DOWN' if NET['down'] else json.dumps(DB[i]) if i in DB else None);c.expose_function('dbPut',put);c.expose_function('dbDel',lambda i:bool(DB.pop(i,1)))
        g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.route('**/firebase.js',lambda r:r.fulfill(content_type='text/javascript',body=FAKE));start(g);return g
    def start(g):
        g.goto(U);g.wait_for_function('window.game&&document.getElementById("left").textContent');g.wait_for_selector('#load',state='detached');g.evaluate('game.paused=game.lock=game.fast=true')
    def solve(g,n=None):
        if n:g.evaluate(f'game.load({n})')
        while not g.evaluate('game.state().win'):g.evaluate('game.act(game.next())');g.wait_for_function('!game.state().busy')
        g.wait_for_selector('.earn')
    P=lambda g:g.evaluate('(({max,stars,got,spent,bag})=>({max,stars,got,spent,bag}))(JSON.parse(JSON.stringify(game.prog)))')
    def saved(g):g.wait_for_timeout(3400);g.wait_for_function("Account.sync==='saved'")
    a=device();solve(a,1);a.click('[data-do=onward]');solve(a);a.click('[data-do=onward]');solve(a);a.click('[data-do=onward]')
    a.wait_for_selector('.ask button:not(:disabled)');a.evaluate('game.settle();game.render()');a.wait_for_timeout(300);a.screenshot(path='/tmp/p/c1.png')
    a.evaluate('window.CLOSED=1');a.click('.ask button');a.wait_for_timeout(200);assert not DB and a.locator('.ask').count()==1;a.evaluate('window.CLOSED=0')
    a.click('.ask button');a.wait_for_function('game.state().id===4');saved(a);assert DB['asha']['max']==4 and DB['asha']['got']=={'1':3,'2':3,'3':3};print('guest progress moved into the account after level 3 ok')
    # second device
    c=device();c.click('#m-acct');c.click('[data-acc=in]:not(:disabled)');c.wait_for_function('game.prog.max===4');c.wait_for_timeout(300);assert P(c)==P(a) and c.evaluate('game.wallet()')==9;c.evaluate('game.settle();game.render()');c.screenshot(path='/tmp/p/c2.png');print('second device gets everything ok |',c.inner_text('#m-acct'))
    n=WRITES[0];c.reload();start(c);c.wait_for_function('!!Account.user');c.wait_for_timeout(3500);assert WRITES[0]==n;print('reopening stays signed in, no needless save ok')
    # both play and spend without seeing each other's changes
    c.evaluate("game.load(4)");a.evaluate("game.load(4)")
    for g,k in[(a,'spin'),(c,'flip'),(c,'flip')]:g.click('#shop');g.click(f'[data-buy={k}]');g.click('[aria-label=Close]')
    saved(a);saved(c);solve(c,4);saved(c);solve(a,2);saved(a);c.evaluate('Account.changed()');solve(c,5);saved(c)
    d=DB['asha'];assert d['spent']==3 and d['bag']['spin']==1 and d['bag']['flip']==2 and d['max']==6 and d['got']['2']==6,d
    a.reload();start(a);a.wait_for_function('game.prog.max===6');assert P(a)==P(c);print('two devices playing at once combine, nothing doubled or lost ok')
    # buying while a save is on its way
    a.evaluate('window.SLOW=1500;game.load(6)');a.click('#shop');a.click('[data-buy=spin]');a.wait_for_timeout(3300);a.click('[data-buy=spin]');a.click('[aria-label=Close]');a.wait_for_timeout(6500);assert DB['asha']['spent']==5 and DB['asha']['bag']['spin']==3 and a.evaluate('game.prog.bag.spin')==3;a.evaluate('window.SLOW=0');print('buying during a save ok')
    # offline
    NET['down']=True;a.click('#shop');a.click('[data-buy=undo]');a.click('[aria-label=Close]');a.wait_for_timeout(3600);a.click('#gear');t=a.inner_text('#sync');a.click('[data-acc=out]');a.wait_for_timeout(500);assert a.evaluate('!!Account.user');print('offline |',t,'|',a.inner_text('.told'))
    NET['down']=False;a.evaluate("dispatchEvent(new Event('online'))");a.wait_for_function("Account.sync==='saved'");assert DB['asha']['spent']==6
    a.evaluate('game.settle();game.render()');a.screenshot(path='/tmp/p/c3.png')
    a.click('[data-acc=out]');a.wait_for_function('game.inMenu()');assert a.evaluate('game.prog.max')==1 and a.evaluate('game.wallet()')==0 and DB['asha']['max']==6;print('sign out keeps the save and clears the device ok')
    # someone else on the same phone
    a.evaluate("window.WHO='ravi'");a.click('#m-acct');a.click('[data-acc=in]:not(:disabled)');a.wait_for_timeout(600);assert DB['ravi']['max']==1 and DB['asha']['max']==6;print('a second player starts fresh ok')
    a.click('[data-acc=del]');a.wait_for_timeout(300);a.click('[data-acc=del2]');a.wait_for_function('!Account.user');assert 'ravi' not in DB and 'asha' in DB;print('delete account ok')
    # damaged data cannot break the game
    DB['asha']={'rev':50,'max':'x','stars':{'1':99,'zz':2},'bag':None,'spent':-5,'got':{'1':'7'}};c.reload();start(c);c.wait_for_function("!!Account.user");c.wait_for_timeout(500);c.evaluate('game.load(1)');print('odd data ok | errors',errs)
    # the real Firebase file loads and starts with the real settings
    g=b.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)));g.goto(U);g.wait_for_selector('#load',state='detached');g.click('#m-acct');g.wait_for_selector('[data-acc=in]:not(:disabled)');print('real Firebase starts ok',e);b.close()
