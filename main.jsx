import React,{createContext,useContext,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Renderer,createLibrary,defineComponent} from '@openuidev/react-lang';
import {z} from 'zod';
import '@fontsource/barlow-condensed/latin-800.css';
import './style.css';
import {makePlan,clock,songs} from './rules.js';
import train from './captures/train.json';
import encore from './captures/encore.json';
const PassContext=createContext(null);

function RouteMap({plan:p}) {
  const wave = Array.from({length:51},(_,i)=>{const a=5+Math.abs(Math.sin(i*.27)*Math.cos(i*.13))*32;return <path key={i} d={`M${18+i*2.7} ${79-a}v${2*a}`}/>});
  return <section className="map" aria-label="Stage to North Quay Interchange">
    <div className="line"><small>FLOOR → NORTH QUAY</small><small>WALKING ROUTE</small></div>
    <svg viewBox="0 0 640 191" role="img" aria-label={["Stage floor",p.coat ? "collect coat, six minutes" : "pass coat check",p.stepFree ? "step-free ramp, four extra minutes" : "east exit","walk fourteen minutes to North Quay"].join(", ")}>
    <defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#48424f" strokeWidth=".55"/></pattern></defs>
    <rect width="640" height="191" fill="url(#grid)"/><g stroke="#786a96" strokeWidth="1.7">{wave}</g>
    <g fill="none" stroke="#4c4557" strokeWidth="2"><path d="M4 141H131L206 66V7M275 185l44-44h183l82-81h50M259 0v45l62 62h127l73-73h98M281 0v39l52 52h111l79-79h106M133 185l63-63h55l47 47"/></g>
    <path d="M83 106h96l42-42h74l61 61h91l65-65h66" fill="none" stroke="#d3b3ff" strokeWidth="6" strokeLinejoin="round"/>
    {[ [83,106],[221,64],[356,125],[578,60] ].map(([x,y],i)=><g key={x}><circle cx={x} cy={y} r={i===3?10:7} fill="#20192c" stroke={i===3?'#ffc677':'#eadbff'} strokeWidth="4"/></g>)}
    <g fill="#f3edfb" fontFamily="monospace" fontSize="12" fontWeight="bold"><text x="35" y="139">STAGE FLOOR</text><text x="181" y="44">COAT CHECK</text><text x="314" y="154">{p.stepFree?'RAMP EXIT':'EAST EXIT'}</text><text x="486" y="40">NORTH QUAY</text></g>
    </svg>
    <div className="legend"><span>Coat <b>{p.queue}m</b></span><span>Exit detour <b>{p.exit}m</b></span><span>Walk <b>14m</b></span><span>Buffer <b>{p.margin}m</b></span></div>
  </section>;
}
function Pass({sections,heading}) {
 const {plan:p,issued,issue,clear}=useContext(PassContext);
 const units={
 deadline:<div className="stub-deadline"><small>LEAVE THE STAGE BY</small><strong>{clock(p.leave)}</strong><span>{p.service.name} departs {clock(p.service.departure)}</span></div>,
 setlist:<div className="setlist"><div className="line"><small>ENCORE SETLIST</small><b>{p.complete} / 3 in full</b></div>{songs.map((s,i)=><div className="song" key={s.title}><span className="sr-only">{s.end<=p.leave?'Full song':s.start<p.leave?'Partial song':'Missed song'} · </span><i aria-hidden="true">{s.end<=p.leave?'●':s.start<p.leave?'◐':'○'}</i><span>{s.title}</span><time>{clock(s.start)}–{clock(s.end)}</time></div>)}</div>,
 fallback:<div className="fallback"><small>IF YOU MISS IT</small><p>Night shuttle <b>23:48</b> · same stop.<br/>Leave the floor by {clock(p.fallbackLeave)}.</p></div>
 };
 return <aside className={'ticket'+(issued?' issued':'')} aria-label="Exit pass"><div className="line cap"><small>{issued?'ISSUED EXIT PASS':'EXIT PASS PREVIEW'}</small><small>{p.mode==='train'?'R2':'N8'} / NQ</small></div><h2>{heading}</h2>{sections.map(s=><React.Fragment key={s}>{units[s]}</React.Fragment>)}<div className="barcode" aria-hidden="true"/><div className="actions">{issued?<><button onClick={()=>window.print()}>Print exit pass</button><button className="subtle" onClick={clear}>Edit plan</button></>:<button onClick={issue}>Issue exit pass ↗</button>}</div></aside>;
}
const makeProps=()=>z.object({sections:z.array(z.enum(['setlist','deadline','fallback'])).describe('Sections in reading order'),heading:z.string().describe('Short trip heading')});
const buildComponent=name=>defineComponent({name,description:'An interactive departure pass for the selected concert decision.',props:makeProps(),component:({props})=><Pass {...props}/>});
const library=createLibrary({root:'EncorePass',components:[buildComponent('EncorePass'),buildComponent('ExitPass')]});
function App(){
 const [prefs,setPrefs]=useState({mode:'encore',coat:false,stepFree:false,buffer:false});
 const [issued,setIssued]=useState(null);
 const p=makePlan(prefs), active=issued||p;
 const change=(key,value)=>{setIssued(null);setPrefs(prev=>({...prev,[key]:value}))};
 return <main><header><span className="logo" aria-hidden="true">≋</span><strong>LAST ENCORE</strong><small>CONCERT EXIT PLANNER</small></header>
 <div className="layout"><div className="workspace"><p className="kicker"><i/> GATEHOUSE HALL <span>/</span> NORTH QUAY</p><h1>One more<br/><em>song?</em></h1><p className="intro">{prefs.mode==='train'?'The last train leaves at 23:11.':'The last bus leaves at 23:18.'} See how much of the encore you can hear.</p>
 <div className="modes" aria-label="Departure goal">{[['encore','Stay for the encore'],['train','Catch the train']].map(([id,label])=><button key={id} aria-pressed={prefs.mode===id} onClick={()=>change('mode',id)}>{label}</button>)}</div>
 <RouteMap plan={p}/><div className="settings">{[['coat','Collect my coat','6 min'],['stepFree','Step-free exit','4 min'],['buffer','Boarding buffer','3 min']].map(([key,title,amount])=><label key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>change(key,e.target.checked)}/><span>{title}</span><b>+{amount}</b></label>)}</div>
 </div><PassContext.Provider value={{plan:active,issued,issue:()=>setIssued(p),clear:()=>setIssued(null)}}><Renderer response={(active.mode==='train'?train:encore).response} library={library} isStreaming={false}/></PassContext.Provider></div>
 <footer>Fictional venue, setlist and timetable. <span>Recorded local model layouts · OpenUI Forge</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);