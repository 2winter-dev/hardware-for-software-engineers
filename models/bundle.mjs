import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
for (const [entry,output] of [['main','models'],['workshop','workshop'],['duck-lab','duck']]) {
  await build({
    entryPoints:[entry+'.js'], outfile:'../assets/'+output+'.min.js', minify:true, bundle:true,
    banner:{js:'/*!\n'+readFileSync('node_modules/three/LICENSE','utf8')+'*/'}
  });
}
