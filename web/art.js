const paths = {
 home:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 batches:"M3 8a9 4 0 1 0 18 0 9 4 0 1 0-18 0M3 8v8a9 4 0 0 0 18 0V8M3 12a9 4 0 0 0 18 0",
 fridge:"M7 2h10q3 0 3 3v14q0 2-2 2H6q-2 0-2-2V5q0-3 3-3M4 9h16M8 5v1M8 12v3M7 21v1M17 21v1",
 inventory:"M3 8h18v13H3zM2 4h20v4H2zM9 12h6",
 star:"M12 2l3 6 7 1-5 5 1.3 7L12 18l-6.3 3L7 14 2 9l7-1z",
 plus:"M12 4v16M4 12h16",close:"M5 5l14 14M19 5L5 19",right:"M9 6l6 6-6 6",
 back:"M20 12H4l7-7M4 12l7 7",arrow:"M4 12h16l-6-6M20 12l-6 6",
 temp:"M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 10v8",
 drop:"M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2Z",
 leaf:"M3 21L15 9M6 18Q0 5 21 3Q19 23 6 18Z",
 camera:"M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
 data:"M6 18a5 5 0 0 1-.6-10A7 7 0 0 1 19 10a4 4 0 0 1-1 8M9 15l3 3 3-3M12 10v8",
 calendar:"M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
 edit:"M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
 note:"M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
 down:"M6 9l6 6 6-6"
}
function icon(key,size=18){
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}

// Reproducible stippling keeps the woodcut still when the page updates.
function ink(seed) {
 return () => (seed = seed * 16807 % 2147483647) / 2147483647
}
function sprig(x,y,rotation,scale){
 let leaves=''
 for(let n=0;n<7;n++)for(let d of [-1,1]){
  leaves+=`<path transform="translate(${n*12},${n*n*.32}) scale(1 ${d}) rotate(${-6+n*2})" d="M0 0Q10 -19 30 -15Q20 0 0 0Z" fill="${n%2?'#88945a':'#687946'}"/><path transform="translate(${n*12} ${n*n*.32}) scale(1 ${d})" d="M0 0l20 -11" stroke="#e0d49b" stroke-width="1"/>`
 }
 return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" stroke="#424e2b" stroke-width="1.4"><path d="M-18 1Q30 -4 84 16" stroke-width="3" fill="none"/>${leaves}</g>`
}
function wheel(kind=0){
 const rand=ink(281+kind),[top,side,inkColor]=[
 ['#fff8de','#ead7a4','#9f8257'],['#f1bc64','#cf8438','#8c521d'],
 ['#c4c687','#889452','#435433'],['#918678','#5b5244','#292f28']
 ][kind] 
 let dots=''
 for(let i=0;i<230;i++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=90+r*Math.cos(a)*78
  const y=i<150?44+r*Math.sin(a)*33:44+33*Math.sqrt(1-((x-90)/78)**2)+rand()*34
  dots+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${kind===2?3:1.5}" ry="${kind===2?1.6:1}" transform="rotate(${i*43%180} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i%3?inkColor:'#fff7d7'}"/>`
 }
 return `<g stroke="${inkColor}" stroke-width="1.8"><path fill="${side}" d="M10 44v36a80 35 0 0 0 160 0V44Z"/><ellipse cx="90" cy="44" rx="80" ry="35" fill="${top}"/><g stroke="none" opacity=".68">${dots}</g></g>`
}
const wheels=[0,1,2,3].map(wheel)
function thumb(n){return `<svg class="thumb" viewBox="0 0 200 160" aria-hidden="true"><ellipse cx="100" cy="125" rx="82" ry="16" fill="#735320" opacity=".11"/><g transform="translate(10 19)">${wheels[n]}</g>${n===2?sprig(67,71,-17,.63):''}</svg>`}
function scene(){
 let hatch='',crumbs='',nuts=''
 const rand=ink(892)
 for(let i=0;i<63;i++)hatch+=`<path d="M${123+i*5} 190l-27 13" stroke="#af7a37" opacity=".35"/>`
 for(let i=0;i<115;i++)crumbs+=`<circle cx="${126+rand()*160}" cy="${132+rand()*46}" r="${.5+rand()*1.6}" fill="#b6752e" opacity=".6"/>`
 for(const [x,y,r] of [[420,155,39],[465,166,138],[448,200,194],[76,175,-43]])nuts+=`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0C-26 14 -27 -21 -7 -22C20 -27 28 6 9 15C-2 21 -10 12 0 4Q5 -3 0 0Z" fill="#efba6b"/><path d="M-16 -9C-8 -30 29 -8 3 12" stroke="#ffe9ab" stroke-width="4" fill="none"/></g>`
 return `<svg class="scene" viewBox="0 0 530 238" aria-hidden="true">
 <ellipse cx="272" cy="190" rx="202" ry="24" fill="#d8ac56" opacity=".18"/>${hatch}
 ${sprig(321,125,-44,1.7)}${sprig(346,127,-14,1.52)}${sprig(212,121,-137,1.48)}
 <g transform="translate(151 26) scale(1.58 1.39)">${wheels[0]}</g>
 <g stroke="#815522" stroke-width="2" stroke-linejoin="round">
 <path d="M107 128L294 113Q326 127 331 152L330 198Q204 193 107 169Z" fill="#de8a36"/>
 <path d="M107 128L296 143V201L107 169Z" fill="#f9c260"/>
 <svg x="115" y="135" width="172" height="42" viewBox="115 135 172 42" stroke="none">${crumbs}</svg>
 <path d="M107 128L265 85Q318 98 331 152Q226 152 107 128Z" fill="#ffdfa0"/>
 <path d="M255 90Q306 108 316 150L316 199" fill="none" stroke="#c48135"/>
 ${nuts}</g>${sprig(232,69,-12,.83)}${sprig(301,213,-18,1.03)}
 </svg>`
}
const illustration=scene()
