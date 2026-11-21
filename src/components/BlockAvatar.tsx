import React from 'react';
import type { AvatarLook } from '../types/game';

interface BlockAvatarProps {
  look: AvatarLook;
  size?: number;
  label?: string;
  className?: string;
}

const INK = '#1b1d1f';

export function BlockAvatar({ look, size = 12, label, className = '' }: BlockAvatarProps) {
  const u = size;
  const bw = Math.max(1.5, u / 7);
  const border = `${bw}px solid ${INK}`;
  const r = u * 0.3;
  const hairColor = look.hairColor ?? '#432b26';

  return (
    <div
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative inline-flex flex-col items-center ${className}`}
      style={{ width: 8 * u, paddingTop: u * 1.8 }}>
      
      {/* Head */}
      <div className="relative" style={{ width: 2.8 * u, height: 2.6 * u, marginBottom: -bw }}>
        {look.hair === 'long' && look.hat !== 'hood' &&
        <div
          className="absolute"
          style={{ left: -0.35 * u, right: -0.35 * u, top: -0.25 * u, height: 3.3 * u, background: hairColor, border, borderRadius: `${u}px ${u}px ${0.35 * u}px ${0.35 * u}px` }} />

        }
        {look.hat === 'hood' &&
        <div
          className="absolute"
          style={{ left: -0.45 * u, right: -0.45 * u, top: -0.55 * u, bottom: -0.35 * u, background: look.hatColor, border, borderRadius: u }} />

        }
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, #ffe4c9, ${look.skin})`, border, borderRadius: u * 0.7, boxShadow: `inset 0 -${u * .2}px 0 #cf8e6730` }}>
          <Face style={look.face} u={u} bw={bw} />
          {look.feminine && look.face !== 'cool' &&
          <>
              <div className="absolute" style={{ top: '27%', left: '18%', width: 0.32 * u, height: bw, background: INK, borderRadius: u, transform: 'rotate(-25deg)' }} />
              <div className="absolute" style={{ top: '27%', right: '18%', width: 0.32 * u, height: bw, background: INK, borderRadius: u, transform: 'rotate(25deg)' }} />
              <div className="absolute" style={{ top: '58%', left: '10%', width: 0.42 * u, height: 0.24 * u, background: '#ff8fab', borderRadius: u }} />
              <div className="absolute" style={{ top: '58%', right: '10%', width: 0.42 * u, height: 0.24 * u, background: '#ff8fab', borderRadius: u }} />
            </>
          }
        </div>
        {look.hair && <Hat shape="hair" color={hairColor} u={u} border={border} />}
        {look.hair === 'buns' && [-.6, 2.2].map(left => <div key={left} className="absolute" style={{left: left * u, top: -.6 * u, width: 1.2 * u, height: 1.2 * u, border, borderRadius: '50%', background: hairColor}} />)}
        <Hat shape={look.hat} color={look.hatColor} u={u} border={border} />
        {look.feminine && look.hat === 'none' &&
        <svg className="absolute" viewBox="0 0 20 12" style={{ right: -0.55 * u, top: -0.55 * u, width: 1.5 * u, height: 0.9 * u, overflow: 'visible' }}>
            <polygon points="10,6 1,1 1,11" fill="#e5373a" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
            <polygon points="10,6 19,1 19,11" fill="#e5373a" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
            <circle cx="10" cy="6" r="2.4" fill="#ff7aa8" stroke={INK} strokeWidth={1.6} />
          </svg>
        }
      </div>

      {/* Torso + arms */}
      <div className="relative flex items-start" style={{ zIndex: 1 }}>
        <Arm u={u} border={border} r={r} shirt={look.shirt} skin={look.skin} />
        <div style={{ position: 'relative', overflow: 'hidden', width: 4 * u, height: 4 * u, background: look.shirt, border, borderRadius: r, marginInline: -bw, boxShadow: `inset -${u * .3}px 0 #00000015` }}>
          <div style={{margin: '0 auto', width: 1.1 * u, height: .45 * u, borderRadius: '0 0 12px 12px', background: look.skin, borderBottom: border}} />
          {look.shirtStyle === 'stripe' ? [1.2,2,2.8].map(y => <div key={y} style={{position:'absolute', top:y*u, width:'100%', height:.3*u, background:'#ffffffa0'}} />) : <><div style={{position:'absolute',top:.8*u,left:.7*u,color:'#fff7d4',fontSize:1.3*u,lineHeight:1}}>★</div><div style={{position:'absolute',right:.45*u,top:1.3*u,width:.7*u,height:.65*u,borderBottom:border,borderLeft:border,borderRight:border,borderRadius:'0 0 5px 5px'}} /></>}
          {look.shirtStyle === 'varsity' && <div style={{position:'absolute',top:0,left:'48%',height:'100%',width:.2*u,background:'white'}} />}
        </div>
        <Arm u={u} border={border} r={r} shirt={look.shirt} skin={look.skin} />
      </div>

      {/* Legs */}
      <div className="relative flex" style={{ marginTop: -bw }}>
        {[0,1].map(i => <div key={i} style={{position:'relative',width:2*u,height:4*u,background:look.pants,border,borderRadius:r,marginLeft:i ? -bw : 0,boxShadow:`inset -${u*.2}px 0 #00000020`}}>{look.pantsStyle === 'cargo' && <div style={{position:'absolute',top:u,left:.2*u,width:u,height:.8*u,border,borderRadius:r}} />}<div style={{position:'absolute',bottom:-bw,left:-bw,right:-bw,height:(look.shoeStyle === 'boots' ? 1.4 : .95)*u,background:look.shoes??'#f8fafc',border,borderRadius:`${r}px ${r}px ${u*.45}px ${u*.45}px`,borderBottomWidth:bw*2}}><div style={{margin:`${u*.2}px auto`,width:u,height:bw,background:'#c7d4e3'}} /></div></div>)}
      </div>
    </div>);

}

function Arm({ u, border, r, shirt, skin }: {u: number;border: string;r: number;shirt: string;skin: string;}) {
  return (
    <div className="overflow-hidden" style={{ width: 1.8 * u, height: 4 * u, background: skin, border, borderRadius: r }}>
      <div style={{ height: '45%', background: shirt }} />
    </div>);

}

function Face({ style, u, bw }: {style: AvatarLook['face'];u: number;bw: number;}) {
  const eye: React.CSSProperties = { position: 'absolute', top: '34%', width: 0.32 * u, height: 0.55 * u, background: INK, borderRadius: u };
  return (
    <>
      {style === 'cool' ?
      <div className="absolute" style={{ top: '30%', left: '14%', right: '14%', height: 0.6 * u, background: INK, borderRadius: 0.25 * u }} /> :
      style === 'glasses' ?
      <>
          {[0.32, 1.48].map((left) =>
        <div key={left} className="absolute flex items-center justify-center" style={{ top: '28%', left: left * u, width: 0.8 * u, height: 0.8 * u, border: `${bw}px solid ${INK}`, borderRadius: 0.2 * u }}>
              <div style={{ width: 0.24 * u, height: 0.36 * u, background: INK, borderRadius: u }} />
            </div>
        )}
          <div className="absolute" style={{ top: '40%', left: 1.1 * u, width: 0.4 * u, height: bw, background: INK }} />
        </> :

      <>
          <div style={{ ...eye, left: '28%' }} />
          <div style={{position:'absolute', top:'36%', left:'31%', width:.12*u, height:.16*u, background:'white', borderRadius:u, zIndex:1}} />
          {style === 'wink' ?
        <div style={{ position: 'absolute', top: '44%', right: '24%', width: 0.5 * u, height: bw * 1.2, background: INK, borderRadius: u }} /> :

        <><div style={{ ...eye, right: '28%' }} /><div style={{position:'absolute', top:'36%', right:'31%', width:.12*u, height:.16*u, background:'white', borderRadius:u, zIndex:1}} /></>
        }
        </>
      }
      <div style={{position:'absolute',top:'58%',left:'10%',width:.35*u,height:.18*u,background:'#f2919270',borderRadius:u}} /><div style={{position:'absolute',top:'58%',right:'10%',width:.35*u,height:.18*u,background:'#f2919270',borderRadius:u}} />
      {style === 'grin' ?
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: '58%', width: 1.2 * u, height: 0.55 * u, background: INK, borderRadius: `0 0 ${u}px ${u}px` }} /> :

      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: '54%', width: 1.1 * u, height: 0.5 * u, borderBottom: `${bw * 1.2}px solid ${INK}`, borderRadius: `0 0 ${u}px ${u}px` }} />
      }
    </>);

}

function Hat({ shape, color, u, border }: {shape: AvatarLook['hat'];color: string;u: number;border: string;}) {
  switch (shape) {
    case 'cap':
      return (
        <>
          <div className="absolute" style={{ left: -0.1 * u, right: -0.1 * u, top: -0.45 * u, height: 1.25 * u, background: color, border, borderRadius: `${1.5 * u}px ${1.5 * u}px ${0.2 * u}px ${0.2 * u}px` }} />
          <div className="absolute" style={{ left: 1.7 * u, top: 0.5 * u, width: 1.9 * u, height: 0.42 * u, background: color, border, borderRadius: 0.2 * u }} />
        </>);

    case 'salakot':
      return (
        <>
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -1.55 * u, width: 0.5 * u, height: 0.5 * u, background: color, border, borderRadius: 0.15 * u }} />
          <div className="absolute" style={{ left: -1.1 * u, width: 5 * u, top: -1.15 * u, height: 1.6 * u, background: color, border, borderRadius: '50% 50% 14% 14% / 100% 100% 22% 22%' }} />
        </>);

    case 'crown':
      return (
        <svg className="absolute" viewBox="0 0 30 18" style={{ left: -0.1 * u, width: 3 * u, top: -1.5 * u, height: 1.8 * u, overflow: 'visible' }}>
          <polygon points="1,17 1,4 8,10 15,1 22,10 29,4 29,17" fill={color} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <circle cx="15" cy="12" r="2.2" fill="#e5373a" stroke={INK} strokeWidth={1} />
          <circle cx="7" cy="13" r="1.6" fill="#335fff" stroke={INK} strokeWidth={1} />
          <circle cx="23" cy="13" r="1.6" fill="#02a35f" stroke={INK} strokeWidth={1} />
        </svg>);

    case 'helmet':
      return (
        <>
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -1.15 * u, width: 0.55 * u, height: 0.9 * u, background: '#e5373a', border, borderRadius: 0.2 * u }} />
          <div className="absolute" style={{ left: -0.15 * u, right: -0.15 * u, top: -0.35 * u, height: 1.45 * u, background: color, border, borderRadius: `${1.4 * u}px ${1.4 * u}px ${0.2 * u}px ${0.2 * u}px` }} />
        </>);

    case 'hood':
      return (
        <div className="absolute" style={{ left: -0.45 * u, right: -0.45 * u, top: -0.55 * u, height: 1.15 * u, background: color, border, borderRadius: `${u}px ${u}px ${0.3 * u}px ${0.3 * u}px` }} />);

    case 'tophat':
      return (
        <>
          <div className="absolute overflow-hidden" style={{ left: 0.3 * u, width: 2.2 * u, top: -1.9 * u, height: 2 * u, background: color, border, borderRadius: 0.2 * u }}>
            <div style={{ marginTop: 1.1 * u, height: 0.4 * u, background: '#e5373a' }} />
          </div>
          <div className="absolute" style={{ left: -0.45 * u, width: 3.7 * u, top: -0.1 * u, height: 0.45 * u, background: color, border, borderRadius: 0.2 * u }} />
        </>);

    case 'hair':
    case 'bun':
      return (
        <>
          {shape === 'bun' &&
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -0.95 * u, width: 1.1 * u, height: 1.1 * u, background: color, border, borderRadius: u }} />
          }
          <div className="absolute" style={{ left: -0.1 * u, right: -0.1 * u, top: -0.2 * u, height: 1 * u, background: color, border, borderRadius: `${u}px ${u}px ${0.25 * u}px ${0.25 * u}px` }} />
        </>);

    default:
      return null;
  }
}
