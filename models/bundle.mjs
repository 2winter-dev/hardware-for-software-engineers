import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
await build({
  entryPoints:['main.js'], outfile:'../assets/models.min.js', minify:true, bundle:true,
  banner:{js:'/*!\n'+readFileSync('node_modules/three/LICENSE','utf8')+'*/'}
});
