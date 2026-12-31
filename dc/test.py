from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page()
 t.on('pageerror',lambda e:print(str(e)[:150]))
 url=pathlib.Path('Drops.html').resolve().as_uri()
 t.goto(url)
 print(t.locator('.card').count())
 for h in ['kurumi','tohka','kotori','aibell','oberonnie','vivienne']:
  t.goto(url.replace('Drops',h))
  print(h,t.locator('.tile').count(),t.evaluate('Array.from(document.images).filter(i=>!i.naturalWidth).length'))
  assert t.locator('.tile').count()>=6
 t.goto(url+'#plan')
 t.click('#none',timeout=1500)
 t.check('#ckurumi');t.check('#ctohka')
 print(t.inner_text('#summary'),t.locator('article').filter(has_text='Last Whisper').inner_text())
 t.select_option('#skurumi','crit')
 assert 'Paladin' in t.inner_text('#list')
 t.reload()
 assert t.input_value('#skurumi')=='crit'
 t.goto(url.replace('Drops','kurumi'))
 t.locator('.action').first.click()
 t.wait_for_selector('#summary',timeout=2000)
 print(t.input_value('#skurumi'),t.inner_text('#summary'))
 t.set_viewport_size(dict(width=375,height=820))
 print(t.evaluate('document.body.scrollWidth'))
 with t.expect_download(timeout=2500) as ev:t.click('#download')
 ev.value.save_as('dc/test.html')
 t.goto(pathlib.Path('dc/test.html').resolve().as_uri())
 t.locator('.card').first.click(timeout=1500)
 print(t.inner_text('h1'))
 t.wait_for_selector('.hero',timeout=1800);print(t.inner_text('h1'))
