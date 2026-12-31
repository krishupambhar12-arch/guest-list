(()=>{
if(!window.FIREBASE_CONFIG||!window.firebase)return;
const localSave=save;
firebase.initializeApp(window.FIREBASE_CONFIG);
const auth=firebase.auth(),fs=firebase.firestore();
fs.enablePersistence().catch(()=>{});
let ref=null,ready=false,timer=null,busy=false,unsub=null;
$('lock').hidden=true;
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:20;background:#111827;display:flex;align-items:center;justify-content:center;padding:20px';
box.innerHTML='<form class="card col" style="width:100%;max-width:320px"><h2>Wedding List login</h2><input id="cm" type="tel" placeholder="Mobile number" aria-label="Mobile number" required><input id="cp" type="password" minlength="6" placeholder="Password (6 or more)" aria-label="Password" required><button class="p">Log in</button><button type="button" id="cn">Create account</button></form>';
document.body.append(box);
const status=document.createElement('span');$('logout').before(status);
const show=t=>status.textContent=t;
const go2=async create=>{const n=phone($('cm').value),p=$('cp').value;
 if(n.length<11||p.length<6)return alert('Enter a valid mobile number and a password of 6 or more characters.');
 try{await auth[create?'createUserWithEmailAndPassword':'signInWithEmailAndPassword'](n+'@weddinglist.app',p)}
 catch(e){alert(e.code=='auth/email-already-in-use'?'This number already has an account. Tap Log in.':e.code=='auth/network-request-failed'?'No internet connection.':create?'Could not create the account.':'Wrong number or password. New here? Tap Create account.')}};
box.querySelector('form').onsubmit=e=>{e.preventDefault();go2(false)};
box.querySelector('#cn').onclick=()=>go2(true);
const push=()=>{clearTimeout(timer);timer=null;if(!ref||!ready)return;show('Saving…');
 ref.set({guests:data.guests,sections:data.sections,msg:data.msg},{merge:true}).then(()=>show('Saved ✓')).catch(()=>show('Not saved'))};
save=()=>{localSave();if(ready){show('Saving…');clearTimeout(timer);timer=setTimeout(push,800)}};
addEventListener('pagehide',()=>{if(timer)push()});
async function upload(file){
 if(!ref||!ready)return;
 if(file.size>10e6)return alert('This PDF is over 10 MB, so it stays only on this device.');
 busy=true;show('Uploading PDF…');
 try{const b=new Uint8Array(await file.arrayBuffer()),S=700000,parts=Math.ceil(b.length/S),ver=String(Date.now());
  for(let i=0;i<parts;i++)await ref.collection('pdf').doc(ver+'_'+i).set({d:firebase.firestore.Blob.fromUint8Array(b.slice(i*S,(i+1)*S))});
  localStorage.setItem('wgpv',ver);
  await ref.set({pdfVer:ver,pdfName:file.name,pdfParts:parts},{merge:true});show('Saved ✓')
 }catch(e){show('PDF not saved')}
 busy=false}
$('pdf').addEventListener('change',e=>{if(e.target.files[0])upload(e.target.files[0])});
async function fetchPdf(d){
 if(busy||!d.pdfVer||localStorage.getItem('wgpv')==d.pdfVer)return;
 busy=true;show('Downloading PDF…');
 try{const a=[];for(let i=0;i<d.pdfParts;i++)a.push((await ref.collection('pdf').doc(d.pdfVer+'_'+i).get()).data().d.toUint8Array());
  pdf=new File(a,d.pdfName,{type:'application/pdf'});showPdf();db(s=>s.put(pdf,'pdf'));localStorage.setItem('wgpv',d.pdfVer);show('Saved ✓')
 }catch(e){show('PDF not downloaded')}
 busy=false}
auth.onAuthStateChanged(u=>{
 if(unsub)unsub();ready=false;box.style.display=u?'none':'flex';
 if(!u){ref=null;return}
 ref=fs.collection('users').doc(u.uid);show('Loading…');
 unsub=ref.onSnapshot({includeMetadataChanges:true},snap=>{
  const m=snap.metadata;if(m.hasPendingWrites||timer)return;
  if(!snap.exists){if(!m.fromCache){ready=true;push();if(pdf)upload(pdf)}return}
  const d=snap.data();
  if(d.guests){data.guests=d.guests;data.sections=d.sections;data.msg=d.msg;if(document.activeElement!=$('msg'))$('msg').value=d.msg;localSave();render()}
  ready=true;show(m.fromCache?'Offline':'Saved ✓');fetchPdf(d)
 },()=>show('Sync error'))});
$('logout').onclick=async()=>{
 if(!confirm('Log out of this device?'))return;
 if(timer)push();
 const done=await Promise.race([fs.waitForPendingWrites().then(()=>true),new Promise(r=>setTimeout(r,5000,false))]);
 if(!done||busy)return alert('Still saving. Connect to the internet and try again.');
 await auth.signOut();localStorage.removeItem('wg');localStorage.removeItem('wgpv');db(s=>s.delete('pdf'));setTimeout(()=>location.reload(),300)};
})();
