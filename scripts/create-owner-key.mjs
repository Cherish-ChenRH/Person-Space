// Run manually on the owner's PC. Never log the key or place it under public/ or Git.
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import {homedir} from 'node:os';
import {join} from 'node:path';
const directory=join(homedir(),'.seriouslywhat');
mkdirSync(directory,{recursive:true,mode:0o700});
const key=randomBytes(32).toString('base64url');
const hash=createHash('sha256').update(key).digest('hex');
const file=join(directory,'owner-'+hash.slice(0,8)+'.txt');
writeFileSync(file,key+'\n',{flag:'wx',mode:0o600});
writeFileSync(new URL('../server/owner-key.mjs',import.meta.url),
  "// SHA-256 of a random 256-bit key. Regenerate with scripts/create-owner-key.mjs.\nexport default '"+hash+"';\n");
console.log('Owner key file:',file);
