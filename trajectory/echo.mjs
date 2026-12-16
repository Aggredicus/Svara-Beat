const echo = (function factory(){
 function fft(re,im,inverse=false){let n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let a=re[i];re[i]=re[j];re[j]=a;a=im[i];im[i]=im[j];im[j]=a}}
 for(let len=2;len<=n;len*=2){let angle=(inverse?2:-2)*Math.PI/len,cr=Math.cos(angle),ci=Math.sin(angle);for(let i=0;i<n;i+=len){let wr=1,wi=0;for(let j=0;j<len/2;j++){let a=i+j,z=a+len/2,vr=re[z]*wr-im[z]*wi,vi=re[z]*wi+im[z]*wr;re[z]=re[a]-vr;im[z]=im[a]-vi;re[a]+=vr;im[a]+=vi;let q=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=q}}}
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}}
 function correlation(x,y){let n=1;while(n<x.length+y.length)n*=2;let xr=new Float64Array(n),xi=new Float64Array(n),yr=new Float64Array(n),yi=new Float64Array(n);xr.set(x);yr.set(y);fft(xr,xi);fft(yr,yi);for(let i=0;i<n;i++){let re=yr[i]*xr[i]+yi[i]*xi[i],im=yi[i]*xr[i]-yr[i]*xi[i];yr[i]=re;yi[i]=im}fft(yr,yi,true);return yr}
 function energy(x,start=0,end=x.length){let v=0;for(let i=start;i<end;i++)v+=x[i]*x[i];return v}
 function probe(rate){let n=Math.round(rate*2.8),x=new Float32Array(n),seed=123819;for(let i=0;i<n;i++){let t=i/rate,u=t>=.1&&t<.65?t-.1:t>=1.25&&t<1.8?t-1.25:-1;seed=(Math.imul(seed,1664525)+1013904223)>>>0;if(u>=0)x[i]=.065*(2*seed/4294967296-1)*Math.min(1,u/.02,(.55-u)/.02)}return x}
 function calibrate(ref,mic,rate){
  if(!Number.isFinite(rate)||rate<8000||rate>96000||ref.length!==mic.length||ref.length<rate*2.7||ref.length>rate*3.1)throw Error('Unsupported calibration capture');
  let first=ref.findIndex(x=>Math.abs(x)>.003);if(first<0||first>rate*.35)throw Error('Calibration reference not detected');
  let split=Math.floor(rate*1.2),end=ref.length,limit=Math.floor(rate*.45);
  let x=ref.slice(0,split),y=mic.slice(0,split);
  if(energy(x)/x.length<1e-6||energy(y)/y.length<1e-9||mic.some(v=>!Number.isFinite(v)||Math.abs(v)>.98))throw Error('Calibration too quiet or clipped');
  const ac=correlation(x,x),cc=correlation(x,y),power=ac[0];let residual=cc.slice(0,limit+1),taps=new Map(),peak=0;
  for(let i=0;i<=limit;i++)peak=Math.max(peak,Math.abs(residual[i]));
  if(peak/power<.005)throw Error('No measurable speaker leakage; use headphones or browser mode');
  for(let pass=0;pass<96;pass++){let lag=0,best=0;for(let i=0;i<=limit;i++){let v=Math.abs(residual[i]);if(v>best){best=v;lag=i}}if(best<peak*.012)break;let w=.85*residual[lag]/(power*1.002);if(!taps.has(lag)&&taps.size>=32)break;taps.set(lag,(taps.get(lag)||0)+w);for(let i=0;i<=limit;i++)residual[i]-=w*ac[Math.abs(i-lag)]}
  let list=[...taps].map(([delay,gain])=>({delay,gain})).filter(t=>Math.abs(t.gain)>.001).sort((a,b)=>a.delay-b.delay);
  if(!list.length||list.reduce((s,t)=>s+Math.abs(t.gain),0)>8)throw Error('Unstable acoustic path; use browser mode');
  let error=0,raw=0,pred=0;
  for(let i=split;i<end;i++){let v=0;for(const t of list)if(i>=t.delay)v+=t.gain*ref[i-t.delay];let e=mic[i]-v;error+=e*e;raw+=mic[i]*mic[i];pred+=v*v}
  let erle=10*Math.log10((raw+1e-12)/(error+1e-12));
  if(!Number.isFinite(erle)||erle<6||pred<raw*.1)throw Error('Echo model failed independent validation; stay silent, keep volume fixed, or use browser mode');
  let dominant=list.reduce((a,b)=>Math.abs(b.gain)>Math.abs(a.gain)?b:a);
  return {taps:list,delayMs:dominant.delay/rate*1000,validationDb:Math.min(80,erle),rate};
 }
 class Canceller{
  constructor(rate,model){if(!Number.isFinite(rate)||rate<8000||rate>96000||model.rate!==rate||!Array.isArray(model.taps)||model.taps.length<1||model.taps.length>32||model.taps.some(t=>!Number.isInteger(t.delay)||t.delay<0||t.delay>rate*.45||!Number.isFinite(t.gain))||model.taps.reduce((s,t)=>s+Math.abs(t.gain),0)>8)throw Error('Invalid echo model');this.taps=model.taps.map(t=>({...t}));this.ring=new Float32Array(Math.ceil(rate*.45)+1);this.i=0;this.expected=null}
  process(mic,ref,start,out=new Float32Array(mic.length)){if(this.expected!==null&&start!==this.expected){this.ring.fill(0);this.i=0}let n=this.ring.length;for(let j=0;j<mic.length;j++){this.ring[this.i]=ref?.[j]||0;let v=0;for(const t of this.taps)v+=t.gain*this.ring[(this.i-t.delay+n)%n];out[j]=mic[j]-v;this.i=(this.i+1)%n}this.expected=start+mic.length;return out}
 }
 return {probe,calibrate,Canceller,energy};
})();
export default echo;
