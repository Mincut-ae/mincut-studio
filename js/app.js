const FIXED_SIGN_URL="assets/signature.png";
let fixedSignImg=null;
(function(){const i=new Image();i.onload=()=>{fixedSignImg=i};i.src=FIXED_SIGN_URL;})();

document.getElementById("openPdf").onclick=()=>{const a=document.createElement("a");a.href="assets/contract.pdf";a.download="MINCUT-Agreement.pdf";a.click();};
document.getElementById("summaryToggle").onclick=()=>document.getElementById("summaryBox").classList.toggle("open");
const $=id=>document.getElementById(id);
$("toSign").onclick=()=>{
 const n=$("fullName").value.trim(),p=$("phone").value.trim();
 $("err1").textContent="";
 if(n.split(/\s+/).length<2){$("err1").textContent="لطفاً نام و نام خانوادگی را کامل وارد کنید.";return}
 if(p.replace(/[^\d+]/g,"").length<8){$("err1").textContent="شماره تماس معتبر وارد کنید.";return}
 $("stage1").classList.remove("active");$("stage2").classList.add("active");
 document.querySelector(".steps").innerHTML='<span>✓</span> مشخصات مخاطب <span class="active">۲</span> امضا و تأیید';
};
$("back").onclick=()=>{$("stage2").classList.remove("active");$("stage1").classList.add("active");document.querySelector(".steps").innerHTML='<span class="active">۱</span> مشخصات مخاطب <span>۲</span> امضا و تأیید'};
const canvas=$("signature"),ctx=canvas.getContext("2d");let drawing=false,hasInk=false,last=null,mid=null;
ctx.lineWidth=9;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#171717";
ctx.imageSmoothingEnabled=true;
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
canvas.addEventListener("pointerdown",e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);drawing=true;last=point(e);mid=null;ctx.beginPath();ctx.moveTo(last.x,last.y)});
canvas.addEventListener("pointermove",e=>{
 if(!drawing)return;e.preventDefault();
 const p=point(e);
 if(!mid){mid=p;return}
 // quadratic smooth stroke between last -> mid -> current
 ctx.beginPath();
 ctx.moveTo(last.x,last.y);
 ctx.quadraticCurveTo(mid.x,mid.y,(mid.x+p.x)/2,(mid.y+p.y)/2);
 ctx.stroke();
 last={x:(mid.x+p.x)/2,y:(mid.y+p.y)/2};
 mid=p;hasInk=true;
});
["pointerup","pointercancel","lostpointercapture"].forEach(x=>canvas.addEventListener(x,e=>{
 if(drawing&&mid&&last){ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(mid.x,mid.y);ctx.stroke()}
 drawing=false;last=null;mid=null;
}));
$("clearSign").onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);hasInk=false};
let finalBytes=null;
$("makePdf").onclick=async()=>{
 $("err2").textContent="";
 if(!hasInk){$("err2").textContent="لطفاً ابتدا امضای خود را ثبت کنید.";return}
 if(!$("accept").checked){$("err2").textContent="برای ادامه، پذیرش مفاد قرارداد را تأیید کنید.";return}
 const btn=$("makePdf");btn.disabled=true;btn.textContent="در حال ساخت فایل…";
 try{
  if(!window.PDFLib)throw new Error("کتابخانه ساخت PDF بارگذاری نشد. اتصال اینترنت را بررسی و صفحه را دوباره باز کنید.");
  const {PDFDocument, rgb}=PDFLib;
  const res=await fetch("assets/contract.pdf");
  if(!res.ok)throw new Error("متن قرارداد بارگذاری نشد. صفحه را دوباره باز کنید.");
  const doc=await PDFDocument.load(await res.arrayBuffer());
  const page=doc.getPages()[0];
  const fullName=$("fullName").value.trim();
  const phone=$("phone").value.trim();
  const signDate=new Intl.DateTimeFormat("fa-IR",{dateStyle:"long"}).format(new Date());

  // Expanded parties box on page 1 (PDF points)
  const boxX=48, boxW=499, boxTop=464.2, boxBottomOrig=373.4;
  const expandDown=95;
  const boxBottom=boxBottomOrig-expandDown;
  const boxH=boxTop-boxBottom;
  const midX=297;

  const scale=3;
  const ow=Math.round(boxW*scale), oh=Math.round(boxH*scale);
  const sheet=document.createElement("canvas");
  sheet.width=ow; sheet.height=oh;
  const s=sheet.getContext("2d");

  s.fillStyle="#f3f6fb";
  s.strokeStyle="#c5d0e0";
  s.lineWidth=2*scale;
  const rr=6*scale;
  s.beginPath();
  s.moveTo(rr,0); s.lineTo(ow-rr,0); s.quadraticCurveTo(ow,0,ow,rr);
  s.lineTo(ow,oh-rr); s.quadraticCurveTo(ow,oh,ow-rr,oh);
  s.lineTo(rr,oh); s.quadraticCurveTo(0,oh,0,oh-rr);
  s.lineTo(0,rr); s.quadraticCurveTo(0,0,rr,0); s.closePath();
  s.fill(); s.stroke();

  const divX=(midX-boxX)*scale;
  s.beginPath(); s.moveTo(divX, 8*scale); s.lineTo(divX, oh-8*scale); s.stroke();

  const fontMain=(size,bold)=> (bold?"bold ":"")+ (size*scale)+"px Vazirmatn, Tahoma, Arial, sans-serif";
  s.textAlign="right"; s.direction="rtl";

  // Shared layout metrics
  const rightPad=14*scale;
  const rightEdge=ow-rightPad;
  const leftEdge=divX-rightPad;
  const textBlockH=78*scale;
  const sigTop=textBlockH;
  const sigPad=8*scale;
  const sigH=oh-sigTop-10*scale;
  const leftSigX=10*scale;
  const leftSigW=divX-20*scale;
  const rightSigX=divX+10*scale;
  const rightSigW=ow-divX-20*scale;

  // --- Right column: تدوینگر (ثابت) ---
  let y=22*scale;
  s.fillStyle="#1e3a5f"; s.font=fontMain(9.5,true);
  s.fillText("تدوینگر (ارائه‌دهنده خدمات):", rightEdge, y);
  y+=18*scale;
  s.fillStyle="#222"; s.font=fontMain(9,false);
  s.fillText("نام و نام خانوادگی: امین خدادادی", rightEdge, y);
  y+=15*scale;
  s.fillText("شماره تماس: ۰۹۹۶۳۱۵۷۵۷۰", rightEdge, y);
  y+=15*scale;
  s.fillText("نام تجاری: MINCUT", rightEdge, y);

  // fixed signature box
  s.fillStyle="#fff";
  s.strokeStyle="#b8c4d4";
  s.lineWidth=1.2*scale;
  s.fillRect(rightSigX, sigTop, rightSigW, sigH);
  s.strokeRect(rightSigX, sigTop, rightSigW, sigH);
  s.fillStyle="#7a8699"; s.font=fontMain(7,false); s.textAlign="right";
  s.fillText("امضای تدوینگر", rightSigX+rightSigW-sigPad, sigTop+12*scale);
  if(fixedSignImg){
    const maxWr=rightSigW-2*sigPad, maxHr=sigH-20*scale;
    let dwr=fixedSignImg.width, dhr=fixedSignImg.height;
    const ratior=Math.min(maxWr/dwr, maxHr/dhr);
    dwr*=ratior; dhr*=ratior;
    s.drawImage(fixedSignImg, rightSigX+(rightSigW-dwr)/2, sigTop+16*scale+(maxHr-dhr)/2, dwr, dhr);
  }

  // --- Left column: کارفرما (متغیر) ---
  y=22*scale;
  s.textAlign="right";
  s.fillStyle="#1e3a5f"; s.font=fontMain(9.5,true);
  s.fillText("کارفرما (سفارش‌دهنده خدمات):", leftEdge, y);
  y+=18*scale;
  s.fillStyle="#111"; s.font=fontMain(9,true);
  s.fillText("نام و نام خانوادگی: "+fullName, leftEdge, y);
  y+=15*scale;
  s.fillText("شماره تماس: "+phone, leftEdge, y);
  y+=15*scale;
  s.fillStyle="#555"; s.font=fontMain(7.5,false);
  s.fillText("تاریخ امضا: "+signDate, leftEdge, y);

  // client signature box
  s.fillStyle="#fff";
  s.strokeStyle="#b8c4d4";
  s.lineWidth=1.2*scale;
  s.fillRect(leftSigX, sigTop, leftSigW, sigH);
  s.strokeRect(leftSigX, sigTop, leftSigW, sigH);
  s.fillStyle="#7a8699"; s.font=fontMain(7,false); s.textAlign="right";
  s.fillText("امضای کارفرما", leftSigX+leftSigW-sigPad, sigTop+12*scale);

  const sigImg=canvas;
  const maxW=leftSigW-2*sigPad, maxH=sigH-20*scale;
  let dw=sigImg.width, dh=sigImg.height;
  const ratio=Math.min(maxW/dw, maxH/dh, 1.2);
  dw*=ratio; dh*=ratio;
  s.drawImage(sigImg, leftSigX+(leftSigW-dw)/2, sigTop+16*scale+(maxH-dh)/2, dw, dh);

  page.drawRectangle({
    x: boxX-1, y: boxBottom-1, width: boxW+2, height: boxH+2,
    color: rgb(1,1,1), borderWidth: 0
  });

  const image=await doc.embedPng(sheet.toDataURL("image/png"));
  page.drawImage(image,{ x: boxX, y: boxBottom, width: boxW, height: boxH });

  finalBytes=await doc.save();
  sendContract(finalBytes,fullName,phone);
  $("done").classList.add("show");$("done").scrollIntoView({behavior:"smooth",block:"center"});
 }catch(e){$("err2").textContent=e.message||"ساخت فایل با خطا مواجه شد."}
 finally{btn.disabled=false;btn.textContent="تأیید و ساخت قرارداد امضاشده"}
};
async function sendContract(bytes,name,phone){
 let el=$("sendStatus");
 if(!el){el=document.createElement("p");el.id="sendStatus";$("done").appendChild(el)}
 el.textContent="در حال ارسال نسخه امضاشده برای تدوینگر…";
 const f=new FormData();
 f.append("file",new Blob([bytes],{type:"application/pdf"}),"contract.pdf");
 f.append("name",name);f.append("phone",phone);
 const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);
 try{
  const r=await fetch("https://qrardad.amindesigner83.workers.dev/send",{method:"POST",body:f,signal:c.signal});
  if(!r.ok)throw 0;
  el.textContent="نسخه امضاشده برای تدوینگر ارسال شد ✓";
 }catch(e){
  el.textContent="ارسال خودکار انجام نشد. لطفاً فایل را دانلود کنید و خودتان برای تدوینگر بفرستید.";
 }finally{clearTimeout(t)}
}
$("download").onclick=()=>{
 if(!finalBytes)return;
 const b=new Blob([finalBytes],{type:"application/pdf"}),u=URL.createObjectURL(b),a=document.createElement("a");
 a.href=u;a.download="MINCUT-Agreement-Signed.pdf";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);
};
