import { start, advance, goals, season, seasons, chapters, balance, buildings, free, beds,
  days, year, capacity, loadSave, build, dismantle, reason, tick, make, moveBuilding, footprint,
  addRoad, roadPlan, decoration, upgrade, toggle, yieldAt, roadAccess } from './sim.ts'
import type { Kind, Structure, Tool } from './sim.ts'
import { bank, describe, distance, contains, nearRoute, route, water, inside } from './map.ts'
import type { Point } from './map.ts'
import { icon } from './models.ts'
import { viewport } from './world.ts'
import type { Preview } from './world.ts'
import { Soundscape } from './audio.ts'
import { example } from './example.ts'
import type { Bus, Cue } from './audio.ts'

const el = (id:string) => document.getElementById(id)!
const board=el('world') as HTMLCanvasElement
const map=viewport(board)
const modal=el('modal') as HTMLDialogElement
const key='zeitschichten.valley.v2'
const slot=(creative:boolean)=>creative?key+'.creative':key
const sessions=new Map<boolean,{data:typeof game,canSave:boolean}>()
const sound=new Soundscape()
let game=start(), speed=0,lastSpeed=1,time=0,elapsed=0,inspected=-1
let toastId=0,canSave=true,previousFrame=performance.now()
let tool:Tool|null=null,angle=28,group=0,moving=0
let cursor:Point|null=null,roadPoints:Point[]=[]
const history: string[]=[]
const groups:Tool[][]=[
  ['food','lumber','hut','craft','store'],
  ['fish','healer','field','orchard','kiln'],
  ['road','curve'],
  ['pine','flowers','stone','torch']
]
const isKind=(k:Tool|null):k is Kind=>k!==null&&Object.hasOwn(buildings,k)
const isRoad=(k:Tool|null)=>k==='road'||k==='curve'
const find=(id:number)=>game.buildings.find(o=>o.id===id)
const icons={
  people:'<circle cx="10" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 15 0v2M17 4a4 4 0 0 1 0 7m2 3q4 1 4 7"/>',
  food:'<path d="M12 9C10 1 3 2 3 2s0 7 9 7zm1 0q1-7 8-7-1 6-8 7z"/><circle cx="8" cy="14" r="4.5"/><circle cx="17" cy="14" r="4.5"/><path d="M8 19q5 8 9 0"/>',
  wood:'<ellipse cx="6" cy="16" rx="4" ry="5"/><path d="M4 12 16 4c5-3 9 6 4 9L8 21M10 15l11-8M6 15v2"/>',
  skill:'<path d="M3 5q6-2 9 2 3-4 9-2v14q-5-2-9 1-4-3-9-1zM12 7v13M6 9l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1"/>'
}
function stat(icon:keyof typeof icons,name:string,value:number,extra:string,title:string){
  const tone=extra.startsWith('−')?'minus':extra.startsWith('+')?'':'neutral'
  return '<div class="stat" title="'+title+'"><svg viewBox="0 0 25 25">'+icons[icon]+
    '</svg><div><span>'+name+'</span><b>'+value+'</b><small class="'+tone+'">'+extra+'</small></div></div>'
}
function signed(n:number) {return n>0?'+'+n:n<0?'−'+(-n):'±0'}
function toast(text:string) {
  el('toast').textContent=text
  el('toast').hidden=false
  window.clearTimeout(toastId)
  toastId=window.setTimeout(()=>el('toast').hidden=true,3600)
}
function save(manual=false) {
  if(!canSave && !manual) return
  try {
    localStorage.setItem(slot(!!game.creative),JSON.stringify(game))
    localStorage.setItem(key+'.mode',game.creative?'creative':'story')
    canSave=true
    if(manual) toast('Spielstand in diesem Browser gespeichert.')
  } catch {
    canSave=false
    toast('Speichern ist hier gesperrt. Du kannst diese Partie weiterspielen.')
  }
}
function restore(creative:boolean) {
  const session=sessions.get(creative)
  if(session){game=session.data;canSave=session.canSave;return}
  game=start(creative);canSave=true
  try {
    const data=localStorage.getItem(slot(creative))
    if(data) {
      const saved=loadSave(data)
      if(!!saved.creative!==creative) throw new Error('Modus')
      game=saved
    }
  } catch {
    canSave=false
    toast('Spielstand nicht lesbar. Erst manuelles Speichern ersetzt ihn.')
  }
}
let initialCreative=false
try {initialCreative=localStorage.getItem(key+'.mode')==='creative'} catch {}
restore(initialCreative)
function changeMode(){
  const current=!!game.creative
  save()
  sessions.set(current,{data:game,canSave})
  restore(!current)
  history.length=0;elapsed=0;group=0;setSpeed(0)
  map.invalidate();map.reset();choose(null);makeBar();refresh();save()
  sound.cue('age')
}
function setSpeed(n:number) {
  if(n>0) lastSpeed=n
  speed=n
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-rate]')) {
    const active=Number(button.dataset.rate)===speed
    button.classList.toggle('active',active)
    button.setAttribute('aria-pressed',String(active))
  }
}
function dialog(title:string,html:string,ok:string,action?:()=>void) {
  el('modal-body').innerHTML='<div class="kicker">Zeitschichten · Das Tal am Fluss</div><h2>'+title+'</h2>'+html
  el('cancel').hidden=!action
  el('accept').textContent=ok
  el('accept').onclick=()=>{modal.close();action?.()}
  modal.showModal()
}
function help() {
  dialog('Bauen im Flusstal',
    '<p><b>F</b> wechselt zwischen der Kampagne und freiem Bauen mit getrennten Spielständen. Wähle ein Gebäude und klicke auf freie Erde. Q und R drehen es, der Regler erlaubt jeden Grad. Halte Umschalt gedrückt, um mehrfach zu bauen.</p>'+
    '<p><b>Wege</b> · Klicke für eine Gerade auf Start und Ende. Bei Kurven setzt der zweite Klick die Biegung, der dritte das Ziel. Über Wasser entsteht eine Brücke. Nahe Wege verbessern die Produktion um eine Einheit.</p>'+
    '<p><b>Verwalten</b> · Klicke auf ein Bauwerk zum Versetzen, Pausieren oder Ausbauen. Ab 10 Erfahrung kosten Ausbauten 6 Holz. Ein Rückbau erstattet die halben Grundkosten abgerundet.</p>'+
    '<p><b>Zuzug</b> · Halte vier Tage lang mindestens 22 Rationen und einen Schlafplatz frei. Im Winter braucht das Feuer täglich zwei Holz. Ein Spieljahr dauert 24 Tage.</p>'+
    '<p><b>Steuerung</b> · Ziehen verschiebt die Karte, das Rad zoomt. Leertaste pausiert. 1–5 wählen Bauwerke, X öffnet den Rückbau, M den Ton. Esc oder Rechtsklick bricht ab. Strg+Z springt zum letzten Bauschritt zurück. Der Spielstand liegt in diesem Browser.</p>',
    'Zum Lager')
}
function jump() {
  dialog('Spuren im Tal',
    '<p>Viele Jahrtausende vergehen. Menschen kommen und gehen. Das Tal wird immer wieder besiedelt.</p>'+
    '<p>In der Jungsteinzeit errichten Gruppen von <i>Homo sapiens</i> hier ein Dorf. Jetzt kannst du <b>Äcker, Obstgärten und Töpferöfen bauen</b>. Sie bringen im Sommer und Herbst Nahrung.</p>'+
    '<p>Für das Spiel bleiben der Grundriss und die Vorräte erhalten. Die Menschen der beiden Kapitel gehören zu verschiedenen Bevölkerungen.</p>',
    'In die Jungsteinzeit',()=>{
      if(!advance(game)) return
      history.length=0;sound.cue('age');elapsed=0;setSpeed(0);choose(null);makeBar();refresh();save()
      toast('Ein neues Kapitel. Wähle den Acker oder starte die Zeit.')
    })
}


function mixer(){
  sound.enable()
  const labels={music:'Musik',nature:'Natur',effects:'Effekte'}
  const ranges=(Object.keys(labels) as Bus[]).map(k=>
    '<label class="mixer">'+labels[k]+'<input type="range" min="0" max="100" data-bus="'+k+'" value="'+sound.levels[k]+'"><output>'+sound.levels[k]+'%</output></label>').join('')
  dialog('Musik und Geräusche','<p>Die Musik folgt den Jahreszeiten. Mit neuen Arbeitsstätten und dem ersten Dorf kommen weitere Stimmen hinzu.</p>'+ranges+'<button id="mute"></button>','Fertig')
  function sync() {
    el('mute').textContent=sound.levels.muted?'Ton einschalten':'Alles stummschalten'
    el('sound').classList.toggle('muted',sound.levels.muted)
    el('waves').setAttribute('d',sound.levels.muted?'M16 8l7 8M23 8l-7 8':'M16 8q4 4 0 8M19 4q8 8 0 16')
    sound.update()
  }
  sync()
  el('mute').onclick=()=>{sound.levels.muted=!sound.levels.muted;sync()}
  for(const slider of modal.querySelectorAll<HTMLInputElement>('[data-bus]')) {
    const k=slider.dataset.bus as Bus
    slider.oninput=()=>{
      sound.levels[k]=Number(slider.value)
      slider.nextElementSibling!.textContent=slider.value+'%'
      sync()
    }
    slider.onchange=()=>sound.cue('select')
  }
}
function gesture() {
  if(!sound.enable()) toast('Dein Browser bietet hier keinen Ton an.')
}
window.addEventListener('pointerdown',gesture,{capture:true})
window.addEventListener('keydown',gesture,{capture:true})
el('sound').onclick=mixer
el('sound').classList.toggle('muted',sound.levels.muted)
function fail(error:string){toast(error);sound.cue('error')}
function change(fn:()=>string,cue:Cue,auto=false) {
  const prior=JSON.stringify(game)
  const error=fn()
  if(error){fail(error);return false}
  history.push(prior)
  if(history.length>20) history.shift()
  if(auto && !game.day && !speed) setSpeed(1)
  sound.cue(cue)
  refresh();save()
  return true
}
function undo() {
  const prior=history.pop()
  if(!prior) return
  game=loadSave(prior)
  map.invalidate();choose(null);setSpeed(0);elapsed=0;refresh();save()
  toast('Bauschritt und Spielzeit zurückgesetzt.')
}
function details(k:Tool|null) {
  el('tip').hidden=!k
  if(!k) return
  let text=''
  if(isKind(k)){
    const b=buildings[k]
    const hands=b.jobs?' · '+b.jobs+(b.jobs===1?' Arbeitskraft':' Arbeitskräfte'):''
    text='<strong>'+b.name+' · '+b.cost+' Holz'+hands+'</strong>'+b.help
    if(game.creative) text='<strong>'+b.name+'</strong> Q oder R dreht das Gebäude. Umschalt hält das Werkzeug aktiv.'
    if(b.age>game.age) text='<strong>Ab Jungsteinzeit</strong> '+b.help
    if(moving) text='<strong>Versetzen</strong> Der alte Standort bleibt erhalten, bis du den neuen bestätigst.'
  } else if(k==='remove') text='Klicke zum Rückbau auf ein Gebäude oder einen Weg. Esc beendet den Rückbau.'
  else if(isRoad(k)){
    text=roadPoints.length===0?'Klicke auf den Startpunkt.'+(game.creative?'':' Je 155 Längeneinheiten kosten 1 Holz.'):
      k==='curve' && roadPoints.length===1?'Setze einen Punkt für die Biegung.':'Klicke auf den Endpunkt. Über Wasser entsteht eine Brücke.'
  }
  el('tip').innerHTML=text
}
function turn(deg:number) {
  angle=(Math.round(deg)%360+360)%360
  ;(el('angle') as HTMLInputElement).value=String(angle)
  el('degrees').textContent=angle+'°'
}
function choose(k:Tool|null,id=0) {
  tool=k;moving=id;roadPoints=[]
  inspected=-1;el('info').hidden=true
  el('rotate').hidden=!isKind(k)
  board.classList.toggle('building',!!k)
  el('remove').classList.toggle('active',k==='remove')
  el('tooltip').hidden=true
  if(id) turn(find(id)!.angle)
  for(const btn of el('build').querySelectorAll('button')){
    const active=btn.dataset.kind===tool
    btn.classList.toggle('selected',active)
    btn.setAttribute('aria-pressed',String(active))
  }
  if(k) sound.cue('select')
  details(k)
  if(isKind(k)&&!moving&&!game.creative){
    const b=buildings[k]
    if(game.wood<b.cost) toast('Dir fehlen '+(b.cost-game.wood)+' Holz.')
    else if(free(game)<b.jobs) toast('Pausiere eine Arbeitsstätte, um freie Hände zu gewinnen.')
  }
}
function select(k:Tool) {
  if(isKind(k)&&game.age<buildings[k].age) return fail('Erst ab der Jungsteinzeit verfügbar.')
  choose(k===tool?null:k)
}
function makeBar(){
  for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-group]')) {
    btn.classList.toggle('active',Number(btn.dataset.group)===group)
    btn.onclick=()=>{group=Number(btn.dataset.group);choose(null);makeBar();refresh();sound.cue('select')}
  }
  el('build').replaceChildren()
  groups[group].forEach((k,i)=>{
    const b=isKind(k)?buildings[k]:null
    const btn=document.createElement('button')
    const locked=b && b.age>game.age
    const title=b?b.name:k==='curve'?'Kurvenweg':'Gerader Weg'
    const cost=locked?'Jungsteinzeit':b?game.creative?'Frei':b.cost+' Holz':k==='curve'?'3 Klicks':'2 Klicks'
    btn.dataset.kind=k
    btn.innerHTML='<span>'+(i+1)+'</span><canvas width="144" height="108"></canvas><b>'+title+'</b><small>'+cost+'</small>'
    btn.classList.toggle('locked',!!locked)
    icon(btn.querySelector('canvas')!.getContext('2d')!,k,game.age)
    btn.onclick=()=>select(k)
    btn.onpointerenter=()=>details(k)
    btn.onpointerleave=()=>details(tool)
    el('build').append(btn)
  })
}
function hit(p:Point) {
  const b=[...game.buildings].reverse().find(b=>contains(footprint(b),p,2))
  if(b) return b.id
  const top=[...game.buildings].reverse().find(b=>Math.abs(p.x-b.x)<17 && p.y<b.y && b.y-p.y<(decoration(b.kind)?38:53))
  return top?.id??[...game.roads].reverse().find(r=>nearRoute(p,r.points,13))?.id??-1
}
function production(b:Structure) {
  const a=yieldAt(game,b)
  return [a.food?signed(a.food)+' Nahrung':'',a.wood?signed(a.wood)+' Holz':'',a.skill?signed(a.skill)+' Erfahrung':''].filter(Boolean).join(' · ')
}
function inspect(id:number) {
  inspected=id;el('info').hidden=id<0
  if(id<0) return
  const b=find(id),road=game.roads.find(r=>r.id===id)
  if(!b && !road){inspect(-1);return}
  const name=b?buildings[b.kind].name:road!.points.some(water)?'Weg mit Brücke':'Weg'
  const note=b?buildings[b.kind].help:'Dieser Weg verbessert die Produktion in seiner Nähe.'
  const tag=b?describe(b)+' · Stufe '+b.level:road!.cost+' Holz'
  let html='<button class="close" id="dismiss" aria-label="Schließen">×</button><div class="kicker">'+tag+'</div><h2>'+name+'</h2><p>'+note+'</p>'
  if(b) {
    const jobs=buildings[b.kind].jobs
    if(b.kind==='camp'&&!game.creative) html+='<p>'+free(game)+' von '+game.people+' Personen sind frei. Du hast '+beds(game)+' Schlafplätze und Platz für '+capacity(game)+' Rationen.</p>'
    if(jobs&&!game.creative) {
      html+='<p>'+jobs+(jobs===1?' Arbeitskraft':' Arbeitskräfte')+' · '+(b.paused?'pausiert':production(b)||'Kein Ertrag heute')+'</p>'
      if(roadAccess(game,b)&&b.kind!=='healer') html+='<div class="buff">Wegbonus bei Produktion aktiv</div>'
    }
  }
  el('info').innerHTML=html
  el('dismiss').onclick=()=>inspect(-1)
  function action(label:string,fn:()=>void) {
    const btn=document.createElement('button')
    btn.textContent=label;btn.onclick=fn;el('info').append(btn)
  }
  if(b && (b.kind!=='camp'||game.creative)){
    action('Versetzen und drehen',()=>choose(b.kind,b.id))
    if(buildings[b.kind].jobs&&!game.creative) action(b.paused?'Arbeit fortsetzen':'Arbeit pausieren',()=>change(()=>toggle(game,b),'select'))
    if(b.kind!=='camp'&&!decoration(b.kind) && b.level<2)
      action(game.creative?'Ausbauen':'Ausbauen · 6 Holz',()=>change(()=>upgrade(game,b),'upgrade'))
  }
  if(b?.kind!=='camp') action(game.creative?'Rückbau':'Rückbau · +'+Math.floor((b?buildings[b.kind].cost:road!.cost)/2)+' Holz',()=>change(()=>dismantle(game,id),'remove'))
}
function refresh(){
  const b=balance(game)
  el('mode').textContent=game.creative?'Zur Kampagne · F':'Freies Bauen · F'
  el('age').textContent=chapters[game.age]+' · '+free(game)+' frei'
  el('stats').innerHTML=stat('people','Menschen',game.people,'/ '+beds(game),free(game)+' freie Arbeitskräfte')+
    stat('food','Nahrung',game.food,signed(b.food),'Platz für '+capacity(game)+' Rationen. Verbrauch täglich '+b.meals+'.')+
    stat('wood','Holz',game.wood,signed(b.wood),'Brennholzbedarf pro Tag '+b.fuel)+
    stat('skill','Erfahrung',game.skill,signed(b.skill),'Ab 10 Erfahrung verbessern Werkzeuge das Sammeln.')
  el('date').innerHTML='<b>'+seasons[season(game)]+'</b>Jahr '+(1+Math.floor(game.day/year))+' · Tag '+(1+game.day%days)+'/'+days
  const objectives=goals(game)
  const next=objectives.findIndex(([,n,t])=>n<t)
  const done=objectives.filter(([,n,t])=>n>=t).length
  const complete=game.settled || next<0
  el('chapter').textContent='Kapitel 0'+(game.age+1)+'   ·   '+(game.settled?objectives.length:done)+' / '+objectives.length
  const tips=game.age?[
    'Öffne Versorgung und lege einen Acker oder Obstgarten an. Das Ufer erhöht die Ernte.',
    'Schaffe mit Unterständen Platz. Halte mindestens 22 Nahrung für den Zuzug bereit.',
    'Baue bei Bedarf einen zweiten Sammelplatz. Im Herbst ist die Ernte am größten.',
    'Fels verbessert den Ertrag am Werkplatz.'
  ]:[
    'Wähle den Sammelplatz und platziere ihn frei im Tal. Am Ufer oder im Wald findest du mehr Nahrung.',
    'Ein Holzplatz im Wald liefert täglich vier Holz.',
    'Baue einen weiteren Unterstand. Gut versorgte Lager ziehen Menschen an.',
    'Lagere Nahrung für den Winter ein. Eine Grube bietet Platz für 36 weitere Rationen.',
    'Baue den Werkplatz auf Fels für doppelte Erfahrung. Ab 10 steigt der Sammelertrag.',
    'Beende einen Winter mit Nahrung und Holz. Das Feuer braucht dann täglich zwei Holz.'
  ]
  let html='<h2>'+(game.age?'Dorf am Fluss':'Das erste Lager')+'</h2><div class="progress"><div style="width:'+
    (game.settled?100:100*done/objectives.length)+'%"></div></div>'
  if(!game.settled) for(const [name,n,target] of objectives) {
    html+='<div class="item '+(n>=target?'done':'')+'"><i>'+(n>=target?'✓':'')+'</i>'+name+
      (target>1?'<small>'+Math.min(target,n)+'/'+target+'</small>':'')+'</div>'
  }
  html+='<p>'+(complete?(game.age?'Das Dorf wächst. Du kannst im freien Spiel weiterbauen.':'Dein Lager hat Bestand. Entdecke, wie sich das Tal über Jahrtausende verändert.'):tips[next])+'</p>'
  if(complete && !game.age) html+='<button class="primary" id="jump">Zeitsprung ins Dorf →</button>'
  if(game.creative) {
    el('age').textContent='Freies Bauen'
    el('chapter').textContent='Kreativmodus'
    el('stats').innerHTML=stat('people','Menschen',game.people,'','Bewohner der Häuser')+
      stat('wood','Bauwerke',game.buildings.length,'','Gesetzte Objekte')+
      stat('skill','Wege',game.roads.length,'','Angelegte Wegabschnitte')
    html='<h2>Dein Flusstal</h2><p>Alle Bauwerke sind frei. Drehe mit Q und R. Halte Umschalt für mehrere Platzierungen. Wege über Wasser werden zu Brücken.</p><button id="example">Beispieldorf laden</button>'
  }
  el('tasks').innerHTML=html
  if(game.creative) el('example').onclick=()=>dialog('Dorf am Fluss',
    '<p>Das Beispieldorf ersetzt deinen aktuellen freien Entwurf. Mit Strg+Z kannst du direkt zurück. Die Kampagne bleibt erhalten.</p>',
    'Dorf laden',()=>{
      choose(null);map.invalidate();map.reset();elapsed=0
      change(()=>{game=example();return ''},'age')
      setSpeed(1)
    })
  if(el('jump')) el('jump').onclick=jump
  const warning=game.food===0?'Nahrung fehlt. Baue einen Sammelplatz.':game.wood===0 && season(game)===3?'Brennholz fehlt. Lege einen Holzplatz an.':''
  el('alert').hidden=!!game.creative||!warning
  el('alert').textContent=warning

  for (const btn of el('build').querySelectorAll('button')) {
    const v=buildings[btn.dataset.kind as Kind]
    btn.classList.toggle('short',!game.creative&&!!v&&(v.cost>game.wood||v.jobs>free(game)))
  }
  ;(el('undo') as HTMLButtonElement).disabled=history.length===0
  if(inspected>=0) inspect(inspected)
}
function roadTo(p:Point) {
  return route(roadPoints[0],p,roadPoints[1])
}
function act(p:Point,repeat:boolean) {
  if(!inside(p)) return fail('Außerhalb des bebaubaren Tals.')
  const id=hit(p)
  if(!tool){inspect(inspected===id?-1:id);if(id>0)sound.cue('select');return}
  if(tool==='remove'){
    change(()=>dismantle(game,id),'remove')
    return
  }
  if(isRoad(tool)){
    if(!roadPoints.length && water(p)) return fail('Beginne den Weg auf festem Land.')
    if(!roadPoints.length || (tool==='curve' && roadPoints.length===1)) {
      roadPoints.push(p);details(tool);sound.cue('select');return
    }
    const path=roadTo(p)
    if(change(()=>addRoad(game,path),'road',true)) {
      roadPoints=repeat?[p]:[]
      if(!repeat) choose(null)
      else details(tool)
    }
    return
  }
  if(!isKind(tool)) return
  const k=tool
  if(change(()=>moving?moveBuilding(game,moving,p,angle):build(game,k,p,angle),'build',!moving)){
    if(!repeat||moving) choose(null)
  }
}
function preview(p:Point|null):Preview {
  const view:Preview={focus:inspected}
  if(!p) return view
  const tip=el('tooltip')
  let text=''
  if(isKind(tool)) {
    const b=make(tool,p,angle)
    const previous=find(moving)
    if(previous) {b.level=previous.level;b.paused=previous.paused}
    const error=reason(game,b,moving||undefined)
    view.ghost=b;view.bad=!!error
    const income=game.creative?'':production(b)
    text=error||describe(p)+(income?' · '+income:'')+' · '+angle+'°'
  } else if(isRoad(tool)) {
    if(roadPoints.length){
      view.origin=roadPoints[0];view.road=roadTo(p)
      const plan=roadPlan(game,view.road)
      const bend=tool==='curve' && roadPoints.length===1
      view.bad=!bend && !!plan.error
      text=bend?'Biegung festlegen':plan.error||((plan.bridge?'Mit Brücke':'Weg')+(game.creative?'':' · '+plan.cost+' Holz'))
    } else text='Startpunkt wählen'
  } else {
    const id=hit(p)
    if(id>0){
      view.focus=id
      const b=find(id)
      text=(tool==='remove'?'Entfernen · ':'')+(b?buildings[b.kind].name:'Weg')
    } else if(tool==='remove') text='Bauwerk oder Weg auswählen'
  }
  if(tip.textContent!==text) tip.textContent=text
  tip.hidden=!text
  tip.classList.toggle('wrong',!!view.bad)
  return view
}
function fold() {
  const collapsed=el('quest').classList.toggle('folded')
  el('fold').setAttribute('aria-expanded',String(!collapsed))
  el('caret').textContent=collapsed?'+':'−'
  el('tasks').hidden=collapsed
}
el('fold').onclick=fold
if(innerWidth<815 || innerHeight<560) fold()
el('plus').onclick=()=>map.zoom(1.16)
el('minus').onclick=()=>map.zoom(1/1.16)
el('home').onclick=map.reset
el('help').onclick=help
el('save').onclick=()=>save(true)
el('restart').onclick=()=>dialog('Neu beginnen?',
  '<p>Das aktuelle Lager und der lokale Spielstand werden durch eine neue Partie ersetzt.</p>',
  'Neues Lager',()=>{
    history.length=0;game=start(!!game.creative);time=0;map.invalidate();elapsed=0;setSpeed(0);choose(null);makeBar();map.reset();refresh();save(true)
  })
for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-rate]')) btn.onclick=()=>setSpeed(Number(btn.dataset.rate))

el('undo').onclick=undo
el('mode').onclick=changeMode
el('remove').onclick=()=>select('remove')
el('ccw').onclick=()=>turn(angle-15)
el('cw').onclick=()=>turn(angle+15)
el('angle').oninput=e=>turn(Number((e.target as HTMLInputElement).value))
let drag:{x:number,y:number,moved:boolean}|null=null
board.onpointerdown=e=>{
  if(e.button!==0) return
  drag={x:e.clientX,y:e.clientY,moved:false}
  board.setPointerCapture(e.pointerId)
}
function hidePointer(){cursor=null;el('tooltip').hidden=true}
board.onpointermove=e=>{
  cursor=map.pick(e.clientX,e.clientY)
  const tip=el('tooltip')
  tip.style.left=Math.max(5,Math.min(innerWidth-252,e.clientX+18))+'px'
  tip.style.top=Math.min(innerHeight-75,e.clientY+18)+'px'
  if(!drag) return
  const x=e.clientX-drag.x, y=e.clientY-drag.y
  if(!drag.moved && Math.abs(x)+Math.abs(y)<5) return
  drag={x:e.clientX,y:e.clientY,moved:true}
  board.classList.add('dragging')
  map.move(x,y);hidePointer()
}
function stopDrag(){drag=null;board.classList.remove('dragging')}
board.onpointerup=e=>{
  if(drag && !drag.moved) act(map.pick(e.clientX,e.clientY),e.shiftKey)
  stopDrag()
}
board.onpointercancel=stopDrag
board.onpointerleave=hidePointer
board.oncontextmenu=e=>{e.preventDefault();choose(null)}
board.onwheel=e=>{e.preventDefault();map.zoom(e.deltaY<0?1.12:1/1.12,e.clientX,e.clientY);cursor=map.pick(e.clientX,e.clientY)}
window.onkeydown=e=>{
  if(modal.open) return
  const k=e.key.toLowerCase()
  if(e.ctrlKey && k==='z'){e.preventDefault();if(!e.repeat)undo();return}
  if(e.ctrlKey||e.metaKey||e.altKey) return
  if(k==='q'||k==='r'||k==='e') turn(angle+(k==='q'?-1:1)*(e.shiftKey?1:15))
  if(e.repeat) return
  if(e.code==='Space'){e.preventDefault();setSpeed(speed?0:lastSpeed)}
  if(e.key==='Escape') choose(null)
  if(e.key==='Home') map.reset()
  if(e.key==='?') help()
  if(k==='m') mixer()
  if(k==='f') changeMode()
  if(k==='x') select('remove')
  const item=groups[group][Number(e.key)-1]
  if(item) select(item)
}
document.addEventListener('visibilitychange',()=>{
  sound.background(document.hidden)
  if(document.hidden){save();setSpeed(0)}
})
function frame(now:number) {
  requestAnimationFrame(frame)
  if(now-previousFrame<1000/40) return
  const dt=Math.min(.25,(now-previousFrame)/1000)
  previousFrame=now
  if(!modal.open && !document.hidden) {
    time+=dt*(speed?Math.sqrt(speed):.24)
    elapsed+=dt*speed
    if(elapsed>=5){
      elapsed-=5
      const t=season(game),n=game.people
      const events=tick(game)
      if(season(game)!==t) sound.cue('season')
      else if(n!==game.people) sound.cue('arrival')
      if(events.length) toast(events.join(' '))
      refresh();save()
    }
  }
  const pos=map.center()
  sound.play(game,Math.max(0,bank(pos)),distance(pos,game.buildings.find(o=>o.kind==='camp')!))
  map.draw(game,preview(cursor),time)
}
turn(angle)
makeBar()
refresh()
setSpeed(0)
requestAnimationFrame(frame)
