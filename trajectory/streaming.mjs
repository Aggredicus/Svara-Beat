// Fixed-size audio window assembler; timestamps use the audio sample clock.
export class FrameWindow {
 constructor(rate,windowMs=75,hopMs=25){
  if(!Number.isFinite(rate)||rate<8000||rate>192000||!Number.isFinite(windowMs)||windowMs<25||windowMs>150||!Number.isFinite(hopMs)||hopMs<10||hopMs>windowMs)throw Error('Invalid audio window configuration');
  this.size=Math.round(rate*windowMs/1000);this.hop=Math.round(rate*hopMs/1000);
  this.ring=new Float32Array(this.size);this.reset();
 }
 reset(){this.write=0;this.count=0;this.next=this.size;this.expected=null}
 push(samples,startFrame,emit){
  if(!samples?.length||!Number.isSafeInteger(startFrame)||startFrame<0)return;
  if(this.expected!==null&&startFrame!==this.expected)this.reset();
  for(let i=0;i<samples.length;i++){
   this.ring[this.write]=samples[i];this.write=(this.write+1)%this.size;this.count++;
   if(this.count===this.next){
    this.next+=this.hop;
    // The consumer decides whether to allocate a snapshot (backpressure).
    emit(startFrame+i+1,()=>{const data=new Float32Array(this.size);data.set(this.ring.subarray(this.write));data.set(this.ring.subarray(0,this.write),this.size-this.write);return data});
   }
  }
  this.expected=startFrame+samples.length;
 }
}
