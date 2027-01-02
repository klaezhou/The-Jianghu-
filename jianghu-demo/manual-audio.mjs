// Short, locally synthesized non-musical UI sounds. No microphone or audio files.
let ctx
export function sound(kind='tap'){
 try{
  ctx ||= new AudioContext()
  if(ctx.state==='suspended')ctx.resume()
  const t=ctx.currentTime, sweep=kind==='sweep', duration=sweep?.36:.09
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  noise.buffer=buffer
  filter.type='bandpass'
  filter.frequency.setValueAtTime(sweep?480:1850,t)
  filter.frequency.exponentialRampToValueAtTime(sweep?3800:400,t+duration)
  gain.gain.setValueAtTime(.001,t)
  gain.gain.exponentialRampToValueAtTime(.23,t+(sweep?.12:.004))
  gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  noise.connect(filter).connect(gain).connect(ctx.destination)
  noise.start()
 }catch{ /* Sound is optional on older mobile browsers. */ }
}
