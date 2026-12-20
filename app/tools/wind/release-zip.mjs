// Use the publication day in local DOS time for each ZIP entry. No user
// clock or build path participates in byte-for-byte release verification.
import {zipSync} from 'three/addons/libs/fflate.module.js';
export function releaseZip(files){
 return zipSync(files,{level:6,mtime:new Date(2026,11,20,0,0,0)});
}
