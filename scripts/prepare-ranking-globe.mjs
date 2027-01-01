// Render the shared atlas sphere once. No WebGL, third-party requests or animation loop on the rankings page.
import sharp from 'sharp'
import { geoOrthographic } from 'd3-geo'

const W=1632,H=520, R=835, cx=975, cy=918
const view=geoOrthographic().translate([cx,cy]).scale(R).rotate([-126,5,16])
const rgb=Buffer.alloc(W*H*3)
const clamp=(v,hi=1)=>Math.max(0,Math.min(v,hi))
const textures=await Promise.all(['night','clouds','day','water'].map(async name=>
  sharp('public/earth/'+name+'.webp').removeAlpha().raw().toBuffer({resolveWithObject:true})))
function pixel({info,data},p,channel){
  const u=(p[0]+180)/360*(info.width-1), v=(90-p[1])/180*(info.height-1)
  const x=Math.floor(u),y=Math.floor(v)
  const i=(y*info.width+x)*3+channel, j=i+info.width*3
  const a=u-x,b=v-y
  return (data[i]*(1-a)+data[i+3]*a)*(1-b)+(data[j]*(1-a)+data[j+3]*a)*b
}
let seed=550
function random(){seed=seed*16807%2147483647;return seed/2147483647}
for(let y=0;y<H;y++){
  for(let x=0;x<W;x++){
    const u=(x-cx)/R,v=(cy-y)/R
    const r=Math.hypot(u,v), d=(r-1)*R
    const z=Math.sqrt(Math.max(0,1-r*r))
    const sun=clamp(.45+.53*v-.65*u)
    const horizon=Math.exp(-Math.abs(d)/11)*sun
    const rim=Math.exp(-Math.abs(d-0.5)/2.45)*sun
    const halo=Math.exp(-Math.max(d,0)/80)*sun
    const index=(y*W+x)*3
    const star=random()<.00093?Math.pow(random(),2)*160+35:0
    if(d>0) {
      rgb[index]=clamp(8+halo*10+horizon*19+rim*174+star,255)
      rgb[index+1]=clamp(14+halo*35+horizon*78+rim*180+star,255)
      rgb[index+2]=clamp(30+halo*96+horizon*182+rim*180+star,255)
      continue
    }
    const point=view.invert([x,y])
    const cloud=pixel(textures[1],point,0)/255
    const water=pixel(textures[3],point,0)/190
    const city=clamp((pixel(textures[0],point,0)-14)/205)
    const land=clamp((pixel(textures[2],point,1)-36)/180)
    const scatter=Math.pow(1-z,4)*sun
    const shade=clamp(.48+.52*v-.32*u-.28*z)
    const base=(7+land*19+cloud*29+(1-water)*16)*shade
    rgb[index]=clamp(4+base*.54+scatter*51+horizon*21+rim*95+city**.78*318,255)
    rgb[index+1]=clamp(8+base+scatter*103+horizon*60+rim*130+city**.87*235,255)
    rgb[index+2]=clamp(19+base*1.67+scatter*163+horizon*94+rim*70+city*102,255)
  }
}
await sharp(rgb,{raw:{width:W,height:H,channels:3}}).webp({quality:90}).toFile('public/earth/rankings.webp')
