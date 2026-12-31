const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8'),s=read('Drops.html'),d=JSON.parse(s.split('const data=')[1].split(',seed=')[0]),heroes=require('./info.json'),media={};
for(let f of fs.readdirSync('dc').filter(f=>f.endsWith('.webp')))media[f]='data:image/webp;base64,'+fs.readFileSync('dc/'+f).toString('base64');
d.ship_slayer??=['Ship Slayer','Weapon','Attack +40%, Attack Speed −16%',media['gear-ship_slayer.webp'].split(',')[1]];
let head=s.split('body{background:#0b1017')[0].trimEnd()+read('dc/style.css')+'</style><main></main><script>\nconst data='+JSON.stringify(d)+',seed='+s.split(',seed=')[1].split('const heroes=')[0];
for(let h of ['',...Object.keys(heroes)]){
let js='const heroes='+JSON.stringify(heroes)+',media='+JSON.stringify(media)+',portable=false,person="'+h+'";\n'+read('dc/app.js');
new Function(js);
fs.writeFileSync((h||'Drops')+'.html',head+js+'</script></html>')
}
