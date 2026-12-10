import React,{createContext,useCallback,useContext,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Renderer,createLibrary,defineComponent} from '@openuidev/react-lang';
import {z} from 'zod';
import '@fontsource/barlow-condensed/latin-800.css';
import './style.css';
import {makePlan,makeCustomPlan,maxWalk,clock,songs} from './rules.js';
import train from './captures/train.json';
import encore from './captures/encore.json';
const PassContext=createContext(null);

function RouteMap({plan:p}) {
  const via = p.stepFree ? { x: 326, y: 121, name: "RAMP EXIT" } : { x: 326, y: 73, name: "EAST EXIT" };
  const points = [
    { x: 50, y: 112, name: "STAGE FLOOR" },
    { x: 176, y: 52, name: "COAT CHECK" },
    via,
    { x: 557, y: 52, name: "NORTH QUAY" },
  ];
  return <section className="map" aria-label="Stage to North Quay Interchange">
    <div className="line"><h2>Walk to North Quay</h2><small>14 min from the exit</small></div>
    <svg viewBox="0 0 610 166" role="img" aria-label={["Stage floor", p.coat ? "collect coat, six minutes" : "pass coat check", p.stepFree ? "step-free ramp, four extra minutes" : "east exit", "walk fourteen minutes to North Quay"].join(", ")}>
      <path className="map-ground" d="M22 28h201v113H22zM242 29h145v26H242zM243 101h142v44H243zM405 35h77v71h-77zM496 82h91v56h-91z" />
      <path className="map-other" d={p.stepFree ? "M176 52h85l65 21h97" : "M176 52h56l94 69h80"} />
      <path key={p.stepFree} className="map-path" pathLength="1" d={`M50 112h66l60-60h56l94 ${p.stepFree ? 69 : 21}h90l48 ${52-via.y}h93`} />
      {points.map(({ x, y, name }, index) => <g key={name}>
        <circle className={index === 1 && !p.coat ? "map-dot optional" : "map-dot"} cx={x} cy={y} r={index === 3 ? 8 : 6}/>
        <text x={index === 3 ? x + 24 : x} y={index === 2 ? y + 24 : y - 16} textAnchor={index === 3 ? "end" : index === 0 ? "start" : "middle"}>{name}</text>
      </g>)}
    </svg>
    <div className="legend"><span>Coat <b>{p.queue}m</b></span><span>Exit detour <b>{p.exit}m</b></span><span>Walk <b>14m</b></span><span>Buffer <b>{p.margin}m</b></span></div>
  </section>;
}
function Pass({sections,heading}) {
 const {plan:p,issued,issue,clear}=useContext(PassContext);
 const units={
 deadline:<div className="stub-deadline" aria-live="polite"><small>LEAVE THE STAGE BY</small><strong>{clock(p.leave)}</strong><span>{p.service.name} departs {clock(p.service.departure)}</span></div>,
 setlist:<div className="setlist"><div className="line"><small>ENCORE SETLIST</small><b>{p.complete} / 3 in full</b></div>{songs.map((s,i)=><div className="song" key={s.title}><span className="sr-only">{s.end<=p.leave?'Full song':s.start<p.leave?'Partial song':'Missed song'} · </span><i aria-hidden="true">{s.end<=p.leave?'●':s.start<p.leave?'◐':'○'}</i><span>{s.title}</span><time>{clock(s.start)} to {clock(s.end)}</time></div>)}</div>,
 fallback:<div className="fallback"><small>IF YOU MISS IT</small><p>Night shuttle <b>23:48</b> · same stop.<br/>Leave the floor by {clock(p.fallbackLeave)}.</p></div>
 };
 return <aside className={'ticket'+(issued?' issued':'')} aria-label="Exit pass"><div className="line cap"><small>{issued?'ISSUED EXIT PASS':'EXIT PASS PREVIEW'}</small><small>{p.mode==='train'?'R2':'N8'} / NQ</small></div><h2>{heading}</h2>{sections.map(s=><React.Fragment key={s}>{units[s]}</React.Fragment>)}<div className="barcode" aria-hidden="true"/><div className="actions">{issued?<><button onClick={()=>window.print()}>Print exit pass</button><button className="subtle" onClick={clear}>Edit plan</button></>:<button onClick={issue}>Issue exit pass</button>}</div></aside>;
}
const makeProps=()=>z.object({sections:z.array(z.enum(['setlist','deadline','fallback'])).describe('Sections in reading order'),heading:z.string().describe('Short trip heading')});
const buildComponent=name=>defineComponent({name,description:'An interactive departure pass for the selected concert decision.',props:makeProps(),component:({props})=><Pass {...props}/>});
const library=createLibrary({root:'EncorePass',components:[buildComponent('EncorePass'),buildComponent('ExitPass')]});
function CustomTicket({ plan, focusResult }) {
  return <aside className="ticket custom-ticket" aria-label="Custom ride plan">
    <h2 tabIndex={-1} ref={focusResult}>My last ride</h2>
    <div className="stub-deadline" aria-live="polite">
      <small>Leave the venue by</small>
      <strong>{clock(plan.leave)}</strong>
      {plan.daysBefore > 0 && <span>{plan.daysBefore === 1 ? 'The day before departure' : plan.daysBefore + ' days before departure'}</span>}
      <span>Departure at <b>{clock(plan.departure)}</b></span>
    </div>
    <dl className="custom-budget">
      <div><dt>Walk to departure point</dt><dd>{plan.walk} min</dd></div>
      {plan.queue > 0 && <div><dt>Coat collection</dt><dd>{plan.queue} min</dd></div>}
      {plan.exit > 0 && <div><dt>Step-free exit</dt><dd>{plan.exit} min</dd></div>}
      {plan.margin > 0 && <div><dt>Boarding buffer</dt><dd>{plan.margin} min</dd></div>}
      <div><dt>Total time to allow</dt><dd>{plan.total} min</dd></div>
    </dl>
    <p className="custom-note">Based on your inputs. Check the operator’s timetable for your travel date.</p>
    <div className="actions"><button type="button" onClick={() => window.print()}>Print my ride plan</button></div>
  </aside>;
}

function App(){
 const [prefs,setPrefs]=useState({mode:'encore',coat:false,stepFree:false,buffer:false});
 const [issued,setIssued]=useState(null);
 const [customOpen, setCustomOpen] = useState(false);
 const [ride, setRide] = useState({ departure: '', walk: '' });
 const [calculated, setCalculated] = useState(false);
 const [invalid, setInvalid] = useState(false);
 const focusResult = useCallback(node => node?.focus(), []);
 const customPlan = calculated ? makeCustomPlan(ride.departure, ride.walk, prefs) : null;
 const editRide = (field, value) => {
   setRide(current => ({ ...current, [field]: value }));
   setCalculated(false);
   setInvalid(false);
 };
 const calculateRide = event => {
   event.preventDefault();
   const valid = makeCustomPlan(ride.departure, ride.walk);
   setInvalid(!valid);
   setCalculated(Boolean(valid));
 };
 const p=makePlan(prefs), active=issued||p;
 const change=(key,value)=>{setIssued(null);setPrefs(prev=>({...prev,[key]:value}))};
 return <main><header><span className="logo" aria-hidden="true"><svg viewBox="0 0 32 32" width="32" height="32"><path d="M2 16h6l4-9 5 18 4-9h9" fill="none" stroke="currentColor" strokeWidth="2.5"/></svg></span><strong>LAST ENCORE</strong><small>CONCERT EXIT PLANNER</small></header>
 <div className="layout"><div className="workspace">
 <section className="hero">
   <h1>One more song?</h1>
   <p className="intro">The encore is starting at Gatehouse Hall. How much can you hear before your last ride from North Quay?</p>
   <div className="modes" aria-label="Departure goal">{[['encore','Stay for the encore'],['train','Catch the train']].map(([id,label])=><button key={id} aria-pressed={prefs.mode===id} onClick={()=>{ setCustomOpen(false);change('mode',id) }}>{label}</button>)}</div>
 </section>
 <details className="custom-planner" open={customOpen} onToggle={event => setCustomOpen(event.currentTarget.open)}>
   <summary>Plan my last ride</summary>
   <form onSubmit={calculateRide}>
     <p>Enter the local departure time from your operator’s timetable and your walk from the venue exit. Add any extra time below.</p>
     <div className="ride-fields">
       <label htmlFor="ride-departure">Departure time
         <input id="ride-departure" type="time" required value={ride.departure} onChange={event => editRide('departure', event.target.value)} />
       </label>
       <label htmlFor="ride-walk">Walk in minutes
         <input id="ride-walk" type="number" min="0" max={maxWalk} step="1" required value={ride.walk} onChange={event => editRide('walk', event.target.value)} />
       </label>
     </div>
     {invalid && <p role="alert">Enter a departure time and a whole number of walking minutes.</p>}
     <button type="submit">Calculate leave-by time</button>
   </form>
 </details>
 <div className="settings"><h2>On the way out</h2>{[['coat','Collect my coat','6 min'],['stepFree','Step-free exit','4 min'],['buffer','Boarding buffer','3 min']].map(([key,title,amount])=><label key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>change(key,e.target.checked)}/><span>{title}</span><b>+{amount}</b></label>)}</div>
 {!customOpen && <RouteMap plan={p}/>}
 </div><div className="pass-slot">{customOpen ? (customPlan && <CustomTicket plan={customPlan} focusResult={focusResult} />) : <PassContext.Provider value={{plan:active,issued,issue:()=>setIssued(p),clear:()=>setIssued(null)}}><Renderer response={(active.mode==='train'?train:encore).response} library={library} isStreaming={false}/></PassContext.Provider>}</div></div>
 <footer>Fictional venue, setlist and timetable. <span>Recorded local model layouts from OpenUI Forge</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);