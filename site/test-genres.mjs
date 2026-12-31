import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {songs,kpop,top250} from './public/play/songs.js';
import {polishHits} from './public/play/polish.js';
import {genreKeys,genreLabels,genrePools,genreMetadataOnly} from './public/play/genres.js';
const html=fs.readFileSync('public/play/index.html','utf8');
const room=fs.readFileSync('public/play/room.html','utf8');
const code=fs.readFileSync('public/play/game.js','utf8').replace(/^import .*;$/gm,'');
for(const key of genreKeys){
  const pool=genrePools.get(key);
  assert.ok(pool.length>=30);
  assert.ok(pool.every(x=>genreMetadataOnly(x)&&x[1]&&x[2]&&!x[0].includes('https:')));
  assert.equal(new Set(pool.map(x=>x[0])).size,pool.length);
  assert.ok(room.includes(`<option value="${key}">${genreLabels[key]}</option>`));
}
function run(keys, opts={}){
  class Element{
    constructor(id=''){this.id=id;this.hidden=false;this.children=[];this.value='';this.checked=false;this.textContent='';this.disabled=false;this.listeners={};this.attributes={};this.firstElementChild={textContent:''};this.previousElementSibling={textContent:''};this.parentElement={hidden:false};}
    append(el){this.children.push(el); if(!this.value)this.value=el.value;}
    addEventListener(event,fn){this.listeners[event]=fn;}
    setAttribute(k,v){this.attributes[k]=v;}
    removeAttribute(k){delete this.attributes[k];delete this[k];}
    replaceChildren(...children){this.children=children;}
    focus(){}
  }
  const els=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));
  const el=id=>els.get(id), created=[];
  const document={querySelectorAll:()=>[...els.values()],querySelector:()=>new Element(),createElement:tag=>{created.push(tag);return new Element()},head:{append(){throw new Error('Forbidden network script in metadata mode')}}};
  const cache=new Map([['quiz.categories',JSON.stringify(opts.categories??keys)],['quiz.history',JSON.stringify(opts.history??{})]]);
  let now=0,timerNo=0;
  const timers=new Map();
  const context=vm.createContext({document,window:{},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},location:{},songs,kpop,top250,polishHits,genreKeys,genreLabels,genrePools,genreMetadataOnly,Math:opts.fixedRandom?Object.assign(Object.create(Math),{random:()=>0}):Math,Date:{now:()=>now},setTimeout:()=>{throw new Error('unexpected legacy playback')},clearTimeout(){},setInterval:fn=>{timers.set(++timerNo,fn);return timerNo},clearInterval:id=>timers.delete(id)});
  vm.runInContext(code,context);
  const evalJS=s=>vm.runInContext(s,context);
  const click=()=>el('main-button').listeners.click();
  if(opts.inspect)return {evalJS,cache};
  assert.ok(el('genres').children.some(b=>b.value===keys[0]&&b.attributes['aria-pressed']===true));
  assert.equal(el('genre-note').hidden,false);
  click();assert.equal(evalJS('phase'),'manualReady');assert.equal(el('manual-card').hidden,false);assert.equal(el('player-shell').hidden,true);
  const title=el('manual-song').textContent,artist=el('manual-artist').textContent;
  assert.ok(title&&artist);
  click();assert.equal(evalJS('phase'),'manualListening');assert.equal(el('manual-card').hidden,true);assert.equal(el('answer').hidden,true);assert.equal(el('clock').hidden,false);
  now=30001;for(const tick of [...timers.values()])tick();assert.equal(evalJS('phase'),'guessing');assert.equal(el('answer').hidden,true);
  click();assert.equal(evalJS('phase'),'answer');assert.equal(el('song').textContent,title);assert.equal(el('artist').textContent,artist);assert.equal(el('video-link').hidden,true);assert.equal(el('video-link').href,undefined);assert.ok(!created.includes('iframe')&&!created.includes('script'));
  console.log('PASS classic '+keys.join('+')+' selection, private host card, timer, reveal, no external audio request');
}
for(const key of genreKeys)run([key]);run(['rock','french']);run(['disco-polo','1970']);
console.log('PASS total '+[...genrePools.values()].reduce((s,p)=>s+p.length,0)+' metadata cards');

// Regression: repeatedly choosing the first eligible group used to repeat it
// before the second selected genre was exhausted. Drive deterministic complete cycles.
for(const keys of [['disco-polo','french'],['mix']]){
  const {evalJS}=run(keys,{fixedRandom:true,inspect:true});
  const eligible=evalJS('new Set((category === "mix" ? [...decades,"polish","k-pop","top"] : [...selected]).flatMap(k=>pools.get(k)).map(x=>x[0])).size');
  const ids=new Set();let last;
  for(let n=0;n<eligible;n++){
    const id=evalJS('current=draw(category);historyById[current[0]]={seen:true};current[0]');
    assert.ok(!ids.has(id),'repeated before combined pool exhausted: '+id);ids.add(id);last=id;
  }
  assert.equal(ids.size,eligible);
  const next=evalJS('current=draw(category);historyById[current[0]]={seen:true};current[0]');
  assert.notEqual(next,last,'immediate repeat after reshuffle');
  console.log('PASS combined catalog full cycle: '+keys.join('+')+' / '+eligible+' unique IDs before repeat');
}
for(const options of [{categories:'corrupt',history:3},{categories:['family','rock'],history:[]},{categories:['mix','rock'],history:null},{categories:['nonexistent'],history:{unknown:{seen:true}}}]){
  const {evalJS}=run(['mix'],{...options,inspect:true});
  assert.ok(['mix','family'].includes(evalJS('category')));
  assert.equal(evalJS('Object.keys(historyById).length'),0);
}
console.log('PASS invalid saved preferences/history recover; mix/family stay exclusive');
