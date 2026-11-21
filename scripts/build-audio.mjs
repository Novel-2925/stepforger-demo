import fs from 'node:fs';
// Original StepForger composition and synthesized instruments; no sampled audio.
const rate=22050, beat=60/112, bars=16, length=bars*4*beat;
const samples=new Float64Array(Math.ceil(length*rate));
const hz=n=>440*2**((n-69)/12);
function note(midi,start,duration,amp,kind='bell') {
  const frequency=hz(midi), count=Math.min(Math.floor(duration*rate),samples.length-Math.floor(start*rate));
  for(let i=0;i<count;i++){
    const t=i/rate, x=t/duration, attack=Math.min(1,t/.012), release=Math.min(1,(duration-t)/.06);
    const wave=kind==='bass'?Math.sin(2*Math.PI*frequency*t):Math.sin(2*Math.PI*frequency*t)+.22*Math.sin(4*Math.PI*frequency*t)+.08*Math.sin(6*Math.PI*frequency*t);
    samples[Math.floor(start*rate)+i]+=wave*amp*attack*release*Math.exp(-(kind==='bass'?2:4)*x);
  }
}
const motifs=[ [72,76,79,76,81,79,76,74], [69,72,76,79,76,74,72,76], [65,69,72,76,74,72,69,72], [67,71,74,79,77,74,71,74] ];
const roots=[48,45,41,43], chords=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]];
for(let bar=0;bar<bars;bar++){
  const motif=motifs[bar%4];
  for(let eighth=0;eighth<8;eighth++){
    const pitch=motif[(eighth+(bar>=8?2:0))%8];
    note(pitch, (bar*4+eighth/2)*beat,beat*.43,.21);
    if(eighth%2===0)note(roots[bar%4],(bar*4+eighth/2)*beat,beat*.8,.17,'bass');
  }
  for(const tick of [0,2])for(const pitch of chords[bar%4])note(pitch,(bar*4+tick)*beat,beat*1.8,.035);
}
function wav(values){const buffer=Buffer.alloc(44+values.length*2);buffer.write('RIFF');buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(values.length*2,40);let peak=Math.max(.8,...[]);for(const v of values)peak=Math.max(peak,Math.abs(v));for(let i=0;i<values.length;i++)buffer.writeInt16LE(Math.round(values[i]/peak*.8*32767),44+i*2);return buffer;}
fs.mkdirSync('assets/audio',{recursive:true});
fs.writeFileSync('assets/audio/village-adventure.wav',wav(samples));
for(const [name,pitches] of Object.entries({click:[76],correct:[76,79,84],wrong:[55,52],coin:[79,84]})){
  const temp=new Float64Array(rate*.6|0), saved=samples.slice(0,temp.length);
  samples.fill(0,0,temp.length);pitches.forEach((pitch,i)=>note(pitch,i*.09,.18,.35));temp.set(samples.subarray(0,temp.length));samples.set(saved);
  fs.writeFileSync(`assets/audio/${name}.wav`,wav(temp));
}
console.log(`Generated ${length.toFixed(2)}s original music loop and four effects.`);
