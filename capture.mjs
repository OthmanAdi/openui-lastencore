import fs from 'node:fs/promises';
const cases = {
  "train": [
    "ExitPass",
    [
      "deadline",
      "setlist",
      "fallback"
    ],
    "I need to make the earlier train after a concert. Prioritize a specific stage exit time."
  ],
  "encore": [
    "EncorePass",
    [
      "setlist",
      "deadline",
      "fallback"
    ],
    "I want to hear the last encore. Show what fits before my last bus and the alternative if I miss it."
  ]
};
const model = process.env.CAPTURE_MODEL || 'qwen2.5:3b';
await fs.mkdir('captures', {recursive:true});
for (const [id, spec] of Object.entries(cases)) {
 const [component, sections, task] = spec;
 const request = {model, stream:false, system:'You compose interactive interfaces in OpenUI Lang. Return only one statement, no markdown. The positional arguments are a JSON array of section identifiers and a short plain English heading in double quotes. Use every listed section exactly once. Example syntax: root = Example(["alpha","beta","gamma"],"Your route")',prompt:'For this situation: '+task+' Compose root = '+component+'(sections,heading). The only available section identifiers are '+sections.join(', ')+'. Choose a useful order and write a 2 to 5 word heading. Output one statement.',options:{temperature:0,seed:42,num_predict:150},keep_alive:'2m'};
 const response = await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});
 if (!response.ok) throw Error('Local inference failed: '+response.status);
 const raw=await response.json();
 const match=raw.response.trim().match(/^root\s*=\s*(\w+)\((.*)\)$/s);
 if(!match || match[1]!==component) throw Error(raw.response);
 const [order,heading]=JSON.parse('['+match[2]+']');
 if(JSON.stringify([...order].sort())!==JSON.stringify([...sections].sort()) || typeof heading!=='string' || !heading.trim()) throw Error(raw.response);
 await fs.writeFile('captures/'+id+'.json',JSON.stringify({request,model:raw.model,createdAt:raw.created_at,response:raw.response},null,2)+'\n');
 console.log(id,raw.response);
}