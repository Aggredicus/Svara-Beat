// Recital covers. All geometry is drawn in a 200-unit-high landscape.
const dyes = [
  // Sky, twilight, horizon, light, distant hills, middle hills, stone, ink
  ['#39274e','#b95864','#ffb560','#fff3ad','#b4575f','#743953','#422642','#211831'],
  ['#163546','#397586','#ffc991','#fffad0','#6b8292','#376071','#203b52','#101e35'],
  ['#402345','#cd5269','#ffa37d','#ffe7b8','#b54468','#793054','#4c1d43','#271734'],
  ['#213064','#7251a5','#fe988a','#ffe2ba','#965483','#563980','#342453','#1a183f'],
  ['#153c45','#468782','#f9cd76','#fff7b6','#978966','#4a7067','#274952','#132939'],
  ['#4a2440','#d26338','#ffca61','#fff4ba','#c9693b','#8c4242','#55223b','#2b192f'],
  ['#182649','#4d5c9f','#eda2af','#fff2d8','#886391','#504e87','#2b315f','#131e40'],
];

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Reuse this translucent grain across all covers, with no canvas readback.
let grain;
function texture(ctx) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 179;
    const ink = grain.getContext('2d');
    const pixels = ink.createImageData(179,179);
    const rand = seeded(598);
    for (let i=0; i<pixels.data.length; i+=4) {
      const tone = rand()<.5 ? 255 : 0;
      pixels.data.fill(tone,i,i+3);
      pixels.data[i+3] = Math.floor(rand()*11);
    }
    ink.putImageData(pixels,0,0);
  }
  return ctx.createPattern(grain,'repeat');
}

export function paint(canvas,index=0) {
  const {width,height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = 200*width/height, thumb = w<355;
  canvas.width = Math.round(width*ratio);
  canvas.height = Math.round(height*ratio);
  const c = canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/200);
  const n = index%dyes.length;
  const [night,rose,amber,sun,far,hill,stone,ink] = dyes[n];
  const rnd = seeded(279 + n*733);
  const horizon = 150;
  const gradient = (grad,...stops)=>{
    stops.forEach(([at,color])=>grad.addColorStop(at,color));
    return grad;
  };
  function box(x,y,b,h,fill) {
    c.fillStyle=fill;
    c.fillRect(x,y,b,h);
  }
  function dot(x,y,r,fill) {
    c.fillStyle=fill;
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function line(x,y,u,v,tone,weight=.65) {
    c.strokeStyle=tone; c.lineWidth=weight;
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
  }
  function shape(d,color,width=0) {
    const p = new Path2D(d);
    if (width) { c.strokeStyle=color; c.lineWidth=width; c.stroke(p); }
    else { c.fillStyle=color; c.fill(p); }
  }
  function place(x,y,scale,draw) {
    c.save(); c.translate(x,y); c.scale(scale,scale); draw(); c.restore();
  }
  const sx = w*(thumb ? .35 : .686) + (n%3-1)*5;
  const sy = [80,67,79,60,78,81,67][n];
  const r = thumb?41:38;

  box(0,0,w,horizon+1,gradient(c.createLinearGradient(0,-15,0,horizon),
    [0,night],[.43,rose],[.84,amber],[1,sun]));
  box(0,0,w,horizon,gradient(c.createRadialGradient(sx,sy,r*.6,sx,sy,210),
    [0,sun+'bb'],[.33,amber+'7a'],[1,amber+'00']));
  for (let i=0;i<w*.17;i++) dot(w*rnd(),rnd()*74,rnd()*.77,sun+'8f');
  for (const radius of [r+5,r+10,r+28,r+30,r+57,r+61]) {
    c.beginPath(); c.arc(sx,sy,radius,0,Math.PI*2);
    c.strokeStyle=sun+'88'; c.lineWidth=.65; c.stroke();
  }
  place(sx,sy,1,()=>{
    for (let i=0;i<96;i++) {
      c.rotate(Math.PI/48);
      line(r+10,0,r+(i%4?14:23),0,sun+'8c',.6);
      if (!(i%4)) dot(r+25,0,1,sun);
      if (!(i%8)) shape('M74 0 83 -1.7 90 0 83 1.7Z',sun+'a8');
    }
  });
  dot(sx,sy,r,gradient(c.createLinearGradient(0,sy-r,0,sy+r),[0,sun],[1,amber]));
  // Slender wisps of cloud break across the disc.
  for (let i=0;i<w/23;i++) {
    const x=rnd()*w, y=24+rnd()*84, breadth=rnd()*86+15;
    c.fillStyle=(i%2?rose:sun)+'42';
    c.beginPath(); c.ellipse(x,y,breadth,rnd()*1.8+.3,-.023,0,Math.PI*2); c.fill();
  }
  for(let i=0;i<3;i++) {
    const depth=[far,hill,stone][i];
    c.fillStyle=depth;
    c.beginPath(); c.moveTo(0,horizon+1);
    let f=0;
    for(let x=0;x<=w+3;x+=2){
      f=.82*f+(rnd()-.5)*5;
      const d=x-sx;
      const y=115+i*16 - Math.min(50,Math.abs(d)*.25) + Math.sin(x*.032+i*3+n)*9+Math.sin(.087*x+i)*4+f;
      c.lineTo(x,y);
    }
    c.lineTo(w,horizon+1);c.fill();
  }
  box(0,horizon,w,50,gradient(c.createLinearGradient(0,horizon,0,200),[0,rose],[.4,hill],[1,stone]));
  box(0,horizon,w,50,gradient(c.createRadialGradient(sx,horizon,0,sx,horizon,133),[0,amber],[1,amber+'00']));
  for(let i=0;i<w*.53;i++){
    const x=w*rnd(),y=horizon+50*rnd();
    line(x,y,x+2+rnd()*43,y,(i%2?stone:amber)+'60',.4+rnd()*1.2);
  }
  for(let i=0;i<130;i++){
    const y=horizon+49*rnd(), x=sx+(rnd()-.5)*(90-(y-horizon)*.9);
    line(x,y,x+rnd()*17,y,sun+'ac',.38+rnd());
  }

  function finial() {
    shape('M-7 2 Q-1 -4 0 -19 Q1 -4 7 2Z',ink);
    for(const y of [-4,-9,-12]) dot(0,y,2.5+y*.08,ink);
  }
  function pavilion() {
    // Open scalloped arcade. Empty parts show the landscape behind.
    box(-31, -7,62,7,ink);
    for (const x of [-25,0,25]) {
      place(x,-44,1,()=>{
        shape('M-13 -2H13V20Q8 19 9 15Q4 15 5 10Q0 9 0 5Q0 9 -5 10Q-4 15 -9 15Q-8 19 -13 20Z',ink);
      });
    }
    for (const x of [-37.5,-12.5,12.5,37.5]){
      box(x-2,-43,4,41,ink);
      box(x-3.6,-10,7.2,6,ink);
      box(x-4.8,-5,9.6,5,ink);
      line(x-1.7,-33,x-1.7,-12,rose);
    }
    for(let i=0;i<4;i++) box(-42-i*2,-1+i*2,84+i*4,2.5,ink);
    shape('M-47 -48 Q-37 -47 -30 -52 Q-36 -71 -8 -81 L0 -86 L8 -81 Q36 -71 30 -52 Q37 -47 47 -48 L40 -42 H-40Z',ink);
    shape('M-29 -52 Q-35 -70 -6 -81 Q-27 -68 -25 -52Z',rose+'8f');
    shape('M-17 -52 Q-21 -67 -4 -81 M-10 -52 Q-12 -68 -2 -81',rose+'a0',.8);
    box(-30,-52,59,1,rose+'a0');
    box(-44,-47,85,.8,rose+'a0');
    for(let i=-35;i<=35;i+=5) dot(i,-44,1,amber+'99');
    for(const x of [-34,34])place(x,-49,.63,finial);
    place(0,-83,1,finial);
  }
  function tower(){
    box(-38,-6,76,11,ink);
    box(-28,-29,56,24,ink);
    for(let y=0;y<8;y++){
      const size=33-y*3;
      place(0,-29-y*9,1,()=>{
        box(-size,-9,2*size,10,ink);
        box(-size-3,-1,size*2+6,2,ink);
        line(-size,-7,-size+2,-2,rose,1.2);
        for(let x=-size;x<=size;x+=6){
          dot(x,-9,2.2,ink);
          box(x-1,-7,1.5,3,amber+'9a');
        }
      });
    }
    for(let x=-10;x<=10;x+=5) place(x,-101,.45,finial);
    shape('M-5 -6V-18Q0 -28 5 -18V-6Z',rose);
    for(const x of [-20,20]) box(x,-19,3,8,amber);
  }
  function tree(scale){
    shape('M-6 2 Q3 -20 -3 -46 Q7 -31 2 2Z',ink);
    for(let i=0;i<15;i++){
      const x=(rnd()-.5)*68, y=-64+rnd()*23+Math.abs(x)*.48;
      line(1,-19-rnd()*14,x,y,ink,1.85);
      for(let j=0;j<34;j++) dot(x+(rnd()-.5)*31,y+(rnd()-.5)*16,(.7+rnd()*3.5)*scale,ink);
    }
  }
  function palm(){
    shape('M-2 0 Q12 -48 0 -73 Q15 -46 2 0Z',ink);
    place(0,-73,1,()=>{
      for (let i=-3;i<=3;i++) {
        c.save();c.rotate(i*.62);
        shape('M0 0 Q3 -26 24 -30 Q13 -26 10 -14 L9 -19 L8 -12 L7 -15 L5 -8Z',ink);
        c.restore();
      }
    });
  }
  const px = w*(thumb ? .69 : .843);
  const size = Math.min(1.17, (px-sx)/75);
  const ground=153;
  place(px,ground,size,()=>{
    if([1,5].includes(n)) tower();
    else{
      if ([2,6].includes(n)) {
        for (const x of [-54,54]) place(x,1,.52,pavilion);
      }
      if (n===3) {
        box(-32,-24,64,30,ink);
        for(let x=-24;x<=24;x+=12) box(x,-14,4,10,amber);
        place(0,-27,.92,pavilion);
      } else if(n===4) {
        box(-35,-20,70,26,ink);
        for(const x of [-24,0,24]) place(x,-17,.45,pavilion);
        for(const x of [-24,0,24]) shape('M'+(x-4)+' -1v-7q4 -10 8 0v7Z',amber);
        place(0,-56,.62,pavilion);
      } else if(n===6) {
        box(-33,-22,66,28,ink);
        place(0,-20,1,pavilion);
        for(let x=-26;x<=26;x+=13)box(x,-8,2,6,sun);
      } else pavilion();
    }
    if([1,2,5].includes(n)) {
      place(53,4,1.3,palm); place(43,7,.83,palm);
    } else place(86,6,1.15,()=>tree(1.2));
    for(let j=0;j<9;j++) {
      const left=-48-j*4;
      box(left,4+j*2,Math.max(280,w),2.8,ink);
      line(left,4+j*2,left+36,4+j*2,rose+'94');
    }
  });
  for(let i=0;i<68;i++){
    const x=px+(w-px)*rnd()-size*44;
    box(x,ground+size*21+rnd()*24,rnd()*51,rnd()*2,ink+'8a');
  }
  // Near bank and distant flock.
  c.fillStyle=ink;c.beginPath();c.moveTo(0,200);
  for(let x=0;x<=w;x+=4){
    const u=x/sx;
    c.lineTo(x,Math.min(200,139+50*u+Math.max(0,u-.65)*235+rnd()*7));
  }
  c.lineTo(w,200);c.fill();
  if(thumb)place(8,162,.77,palm);
  else{
    place(sx*.65,184,n===1 ? .77 : 1.1,palm);
    if(n%2===0)place(sx*.61,185,.76,palm);
    place(sx*.54,181,1.26,()=>tree(1.3));
  }
  for(let i=0;i<6;i++){
    place(sx-104+i*15,sy-20+Math.sin(i)*9+rnd()*23,.36+rnd()*.45,()=>{
      c.rotate(.45-rnd()*.9);
      shape('M-10 -5Q-3 -5 0 0Q2 -5 11 -5Q3 -4 0 3Q-3 -4 -10 -5',stone);
    });
  }
  if ([1,4,6].includes(n)) place(sx-28,161,.77,()=>{
    shape('M-17 -3Q-6 0 18 -5L12 1H-12Z',stone);
    shape('M0 -3L1 -29Q-1 -21 -16 -6Z',stone);
    shape('M3 -6V-24L13 -8Z',amber);
    line(-10,4,10,4,stone+'88');
  });
  if(!thumb) box(0,0,w,200,gradient(c.createLinearGradient(0,0,w,0),
    [0,'#20172ded'],[.31,'#20172dbb'],[.55,'#20172d40'],[.7,'#20172d00']));
  c.resetTransform();
  box(0,0,canvas.width,canvas.height,texture(c));
}
