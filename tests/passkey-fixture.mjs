// A local-only ES256 authenticator fixture. Keys are ephemeral; tests never contact the public site.
import {createHash,randomBytes,generateKeyPairSync,sign} from 'node:crypto';
import {isoCBOR} from '@simplewebauthn/server/helpers';
const encode=bytes=>Buffer.from(bytes).toString('base64url');
const sha256=bytes=>createHash('sha256').update(bytes).digest();
const clientData=(type,options,origin)=>Buffer.from(JSON.stringify({type,origin,challenge:options.challenge,crossOrigin:false}));
function header(rpID,flags,counter){
 const data=Buffer.alloc(37);sha256(rpID).copy(data);
 data[32]=flags;data.writeUInt32BE(counter,33);
 return data;
}
export function device(origin){
 const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 const jwk=publicKey.export({format:'jwk'});
 const cose=isoCBOR.encode(new Map([[1,2],[3,-7],[-1,1],[-2,new Uint8Array(Buffer.from(jwk.x,'base64url'))],[-3,new Uint8Array(Buffer.from(jwk.y,'base64url'))]]));
 const identifier=randomBytes(32),id=encode(identifier);
 const object=response=>({id,rawId:id,type:'public-key',clientExtensionResults:{},response});
 let handle;
 return {id,
  register(options,{verified=true,site=origin}={}){
    handle=options.user.id;
    const data=Buffer.concat([header(options.rp.id,verified?0x45:0x41,0),Buffer.alloc(16),Buffer.from([0,32]),identifier,cose]);
    const attestation=isoCBOR.encode(new Map([['fmt','none'],['attStmt',new Map()],['authData',new Uint8Array(data)]]));
    return object({clientDataJSON:encode(clientData('webauthn.create',options,site)),attestationObject:encode(attestation),transports:['hybrid','internal']});
  },
  authenticate(options,{verified=true,site=origin,counter=0}={}){
    const data=header(options.rpId,verified?5:1,counter);
    const client=clientData('webauthn.get',options,site);
    const signature=sign('sha256',Buffer.concat([data,sha256(client)]),privateKey);
    return object({clientDataJSON:encode(client),signature:encode(signature),authenticatorData:encode(data),userHandle:handle});
  }
 };
}
