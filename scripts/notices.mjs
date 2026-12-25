import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
mkdirSync('dist/licenses',{recursive:true});
copyFileSync('LICENSE','dist/licenses/project-MIT.txt');
for(const [name,file] of [['phaser','LICENSE.md'],['eventemitter3','LICENSE']]){
  const dir='node_modules/'+name;
  const pkg=JSON.parse(readFileSync(dir+'/package.json','utf8'));
  if(pkg.version!==lock.packages[dir].version||pkg.license!=='MIT')throw Error('Revise licença de '+name);
  copyFileSync(dir+'/'+file,'dist/licenses/'+name+'-'+pkg.version+'.txt');
}
const bundle=readFileSync('node_modules/phaser/dist/phaser-arcade-physics.js','utf8');
for(const [name,marker] of [['Earcut-ISC','Copyright (c) 2016, Mapbox'],['Simplify-BSD','Copyright (c) 2017, Vladimir Agafonkin']]){
  const pos=bundle.indexOf(marker);
  if(pos<0)throw Error('Aviso não encontrado: '+marker);
  const start=bundle.lastIndexOf('/*',pos), end=bundle.indexOf('*/',pos);
  if(start<0||end<0)throw Error('Aviso incompleto');
  writeFileSync('dist/licenses/'+name+'.txt',bundle.slice(start,end+2)+'\n');
}
