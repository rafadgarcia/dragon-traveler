from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys,shutil,json
with TemporaryDirectory() as folder,sync_playwright() as p:
 d=Path(folder)
 for name in ['servidor.py','Drops.html','kurumi.html']:shutil.copy(name,d)
 def run():
  a=subprocess.Popen([sys.executable,'servidor.py','--no-browser'],cwd=d,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
  assert a.stdout.readline()
  return a
 a=run()
 try:
  b=p.chromium.launch(channel='msedge')
  t=b.new_page();t.set_default_timeout(3000)
  t.on('pageerror',lambda e:print(str(e)[:150]))
  t.goto((d/'Drops.html').as_uri()+'#inventario')
  btn='[data-item="last_whisper"][data-change="1"]'
  t.click(btn)
  t.on('dialog',lambda dialog:dialog.accept())
  t.click('#transfer')
  def saved():t.wait_for_function("document.querySelector('#disk')?.textContent.startsWith('Salvo em')")
  saved()
  def read(f='inventario.json'):return json.loads((d/f).read_text())
  assert read()['items']['last_whisper']==2 and read('inventario.bak.json')['items']['last_whisper']==1
  other=b.new_page();other.goto(t.url);other.wait_for_selector(btn)
  t.evaluate('s=>{for(let i=0;i<8;i++)document.querySelector(s).click()}',btn)
  saved()
  assert read()['items']['last_whisper']==10
  other.click(btn)
  other.wait_for_selector('text=Outra aba alterou',timeout=2500)
  t.click('[href="#plan"]');t.select_option('#skurumi','crit');t.uncheck('#ctohka');t.check('#reserve');saved()
  a.terminate();a.wait();a=run()
  t.reload();assert t.input_value('#skurumi')=='crit' and not t.is_checked('#ctohka') and t.is_checked('#reserve')
  print('OK migration, backup, rapid edits, conflict, restart')
 finally:a.terminate();a.wait()

