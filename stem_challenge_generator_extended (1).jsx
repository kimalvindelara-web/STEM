import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Rocket, Shuffle, Save, Trash2, Copy, Download, Edit, Printer } from "lucide-react";

// --- Utility data ---
const GRADE_BANDS = [
  { id: "K-2", label: "K–2 (Primary)" },
  { id: "3-5", label: "3–5 (Upper Elem)" },
  { id: "6-8", label: "6–8 (Middle)" },
  { id: "9-12", label: "9–12 (High School)" },
];

const DOMAINS = [
  "Engineering Design",
  "Physical Science",
  "Life Science",
  "Earth/Space Science",
  "Computer Science / AI",
  "Math Integration",
];

const TIME_BOXES = ["30–45 min", "60–90 min", "2–3 class periods", "Multi‑week PBL"];

const SKILLS = [
  "Ask/Define", "Imagine", "Plan", "Create", "Test", "Improve",
  "Measure & Data", "Modeling", "Computational Thinking", "Collaboration", "Communication"
];

const CONSTRAINTS = [
  "Budget: $5 per team",
  "Only paper + tape allowed",
  "Must include a simple machine",
  "Must be biodegradable",
  "No electricity",
  "Must fit in a shoebox",
  "Survive a 1‑meter drop",
  "Travel at least 2 meters",
  "Use a sensor or switch",
  "Silent design (low noise)",
];

const MATERIALS_BANK = {
  common: [
    "paper", "cardboard", "index cards", "masking tape", "string", "rubber bands",
    "paper clips", "straws", "craft sticks", "plastic cups", "foil", "binder clips",
  ],
  k2: ["playdough", "pipe cleaners", "large beads", "cotton balls"],
  35: ["marbles", "clothespins", "balloons", "spoons"],
  68: ["syringes (no needles)", "tubing", "balsa wood", "magnets"],
  912: ["Arduino/micro:bit", "sensors", "3D‑printed parts", "PVC", "syringes & tubing"],
};

const CONTEXTS = [
  "design a device that reduces waste at school",
  "build a model that slows runoff and prevents soil erosion",
  "create a solution to keep produce cool without electricity",
  "prototype a low‑cost water filter for turbid water",
  "engineer a pollinator‑friendly planter that resists heat",
  "launch a payload the farthest using only elastic energy",
  "design a vehicle that travels straight at least 2 meters",
  "prototype an assistive tool that increases grip strength",
  "design a prosthetic finger that can pick up small objects",
  "build a quake‑resistant tower that protects a marshmallow",
  "design a wind device that lifts a paper clip payload",
  "create a paper machine that follows conditional rules (if/then)",
  "design an AI‑inspired classification game for sorting objects",
];

const SUCCESS_CRITERIA = [
  "meets the distance/height target",
  "uses no more than 10 items",
  "keeps cost under the budget",
  "runs for at least 10 seconds",
  "withstands a 1‑meter drop without damage",
  "filters 250 mL of water in under 3 minutes",
  "achieves at least 70% accuracy on a classification task",
  "moves at least 1 meter in a straight line",
  "supports a 300‑gram load for 10 seconds",
];

const RUBRIC_LEVELS = ["Beginning", "Developing", "Proficient", "Extending"];

const NGSS = [
  "3‑5-ETS1-1", "3‑5-ETS1-2", "MS-ETS1-1", "HS-ETS1-2",
];
const ISTE = ["Empowered Learner", "Digital Citizen", "Knowledge Constructor", "Innovative Designer", "Computational Thinker", "Creative Communicator"];

function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

// --- Generator ---
function generateChallenge({ gradeBand, domain, timeBox, pickedSkills, customContext, customConstraints, customMaterials, materialsOnHand }) {
  const context = customContext?.trim() ? customContext.trim() : choice(CONTEXTS);
  const constraints = [choice(CONSTRAINTS), choice(CONSTRAINTS), ...(customConstraints?.trim() ? [customConstraints.trim()] : [])];

  const matBase = [
    ...MATERIALS_BANK.common,
    ...(gradeBand === "K-2" ? MATERIALS_BANK.k2 : []),
    ...(gradeBand === "3-5" ? MATERIALS_BANK[35] : []),
    ...(gradeBand === "6-8" ? MATERIALS_BANK[68] : []),
    ...(gradeBand === "9-12" ? MATERIALS_BANK[912] : []),
  ];

  // If materialsOnHand provided, boost those items
  const preferred = materialsOnHand?.split(",").map(s=>s.trim().toLowerCase()).filter(Boolean) || [];
  const combined = [ ...preferred, ...matBase.map(m=>m.toLowerCase()) ];
  const materialsList = Array.from(new Set(shuffle(combined))).slice(0, 10).map(s => capitalizeIfKnown(s));

  const criteria = shuffle(SUCCESS_CRITERIA).slice(0, 2);

  const steps = [
    "Ask/Define: Re‑state the problem and list constraints & criteria.",
    "Imagine: Brainstorm at least 3 ideas with quick sketches.",
    "Plan: Choose one design and label materials & measurements.",
    "Create: Build a prototype within the time limit.",
    "Test: Collect data (distance/time/load/accuracy).",
    "Improve: Iterate based on results; document changes.",
  ];

  const ngssTags = pickTags(NGSS, 2);
  const isteTags = pickTags(ISTE, 2);

  return {
    title: `${domain} Challenge for ${gradeBand}`,
    prompt: `Your team will ${context}. Follow the Engineering Design Process to build and test a prototype.`,
    gradeBand,
    domain,
    timeBox,
    skills: pickedSkills.length ? pickedSkills : [choice(SKILLS), choice(SKILLS)],
    constraints: Array.from(new Set(constraints)).slice(0, 3),
    materials: materialsList,
    materialsOnHandNote: preferred.length ? `Prioritized materials you listed: ${preferred.join(", ")}` : null,
    criteria,
    steps,
    ngssTags,
    isteTags,
  };
}

function capitalizeIfKnown(s){
  if(!s) return s;
  // attempt to return original-case from bank if exists
  const all = Object.values(MATERIALS_BANK).flat();
  const found = all.find(x=>x.toLowerCase()===s);
  return found || s.split(" ").map(w=> w[0]?.toUpperCase()+w.slice(1)).join(" ");
}

function pickTags(list, n){ return shuffle(list).slice(0,n); }

// --- Small helper components ---
function RubricEditor({ criteria, onChange }) {
  const [rows, setRows] = useState(criteria.map(c=>({desc:c, weight:1}))); // default weight 1

  useEffect(()=>{
    setRows(criteria.map(c=>({desc:c, weight:1})));
    onChange && onChange(criteria.map(c=>({desc:c, weight:1}))); // initialize
  }, [criteria]);

  const updateRow = (i, patch) => {
    const copy = [...rows]; copy[i] = {...copy[i], ...patch}; setRows(copy); onChange(copy);
  };

  const totalWeight = rows.reduce((s,r)=>s + (Number(r.weight)||0), 0);

  return (
    <div>
      <h5 className="font-semibold">Rubric Editor</h5>
      <div className="space-y-2">
        {rows.map((r,i)=> (
          <div key={i} className="flex gap-2 items-center">
            <div className="flex-1 text-sm">{r.desc}</div>
            <Input className="w-20" value={r.weight} onChange={(e)=>updateRow(i,{weight:Math.max(0, Number(e.target.value)||0)})} />
          </div>
        ))}
        <div className="text-xs text-slate-600">Total points: {totalWeight}</div>
      </div>
    </div>
  );
}

function RubricTable({ rubric, levels=RUBRIC_LEVELS, onScore }){
  // rubric: [{desc, weight}]
  const total = rubric.reduce((s,r)=>s + (Number(r.weight)||0), 0);
  const [scores, setScores] = useState(rubric.map(()=>0));

  useEffect(()=>{ setScores(rubric.map(()=>0)); }, [rubric]);

  const setScore = (i, val) => { const c = [...scores]; c[i]=Number(val)||0; setScores(c); onScore && onScore(c.reduce((a,b)=>a+b,0)); };

  return (
    <div>
      <table className="w-full text-sm border">
        <thead>
          <tr className="bg-muted/40">
            <th className="p-2 text-left">Dimension</th>
            <th className="p-2">Points</th>
            <th className="p-2">Score</th>
          </tr>
        </thead>
        <tbody>
          {rubric.map((r,i)=> (
            <tr key={i} className="border-t">
              <td className="p-2">{r.desc}</td>
              <td className="p-2">{r.weight}</td>
              <td className="p-2"><Input className="w-20" value={scores[i]} onChange={(e)=>setScore(i,e.target.value)} /></td>
            </tr>
          ))}
          <tr className="font-semibold border-t">
            <td className="p-2">Total</td>
            <td className="p-2">{total}</td>
            <td className="p-2">{scores.reduce((a,b)=>a+b,0)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function AIcoach({ challenge, gradeBand, ellLevel, iepSupport }){
  if(!challenge) return null;
  const tips = [];
  // Differentiation tips based on grade and ELL/IEP
  if(gradeBand === 'K-2'){
    tips.push('Use short, tactile tasks and clear visual steps. Provide sentence stems and a demo for each step.');
  } else if(gradeBand === '3-5'){
    tips.push('Model notebooking and show an exemplar. Pair students heterogeneously for scaffolding.');
  } else if(gradeBand === '6-8'){
    tips.push('Introduce measurement tools and quick data tables. Promote iteration cycles with time checks.');
  } else {
    tips.push('Encourage independent design notes, justification with evidence, and extension challenges (optimize for efficiency).');
  }

  if(ellLevel === 'beginner') tips.push('Provide visuals, bilingual labels, and allow vocabulary cards; use gestures and demonstrations.');
  if(ellLevel === 'intermediate') tips.push('Use sentence frames and peer language support; preview key vocabulary.');
  if(iepSupport) tips.push('Break tasks into micro‑steps, provide checklists, and offer sensory‑friendly materials where appropriate.');

  // Misconceptions heuristics
  const misconceptions = [];
  if(challenge.domain.includes('Physical') || challenge.prompt.toLowerCase().includes('launch')){
    misconceptions.push('Students may assume heavier = farther; encourage experimenting with energy transfer and friction.');
  }
  if(challenge.domain.includes('Life')){
    misconceptions.push('When testing living systems, emphasize variables and ethical considerations; watch for overgeneralization.');
  }
  if(challenge.domain.includes('Computer')){
    misconceptions.push('For logic/AI tasks, students may confuse correlation with causation — have them test rules systematically.');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Coach — Differentiation & Misconceptions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div>
            <h5 className="font-semibold">Quick Differentiation Tips</h5>
            <ul className="list-disc pl-5">
              {tips.map((t,i)=> <li key={i}>{t}</li>)}
            </ul>
          </div>
          <div>
            <h5 className="font-semibold">Common Misconceptions</h5>
            <ul className="list-disc pl-5">
              {misconceptions.length ? misconceptions.map((m,i)=><li key={i}>{m}</li>) : <li>No common misconceptions flagged — still preview key ideas.</li>}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PrintableStudentSheet({ data }){
  if(!data) return null;
  // Simple printable markup
  const markup = `<!doctype html><html><head><meta charset="utf-8"><title>Student Sheet</title><style>body{font-family:system-ui;margin:20px}h1{font-size:20px}h2{font-size:16px} .box{border:1px dashed #444;padding:8px;margin:8px 0}</style></head><body>` +
    `<h1>${data.title}</h1><h2>Challenge</h2><div class="box">${data.prompt}</div>` +
    `<h2>Materials</h2><div class="box"><ul>` + data.materials.map(m=>`<li>${m}</li>`).join('') + `</ul></div>` +
    `<h2>Plan</h2><div class="box">Sketch & notes: ______________________</div>` +
    `<h2>Test & Data</h2><div class="box">Results: ______________________</div>` +
    `<h2>Improve</h2><div class="box">What would you change? ______________________</div>` +
    `</body></html>`;
  const openWindowAndPrint = () => {
    const w = window.open('', '_blank');
    if(!w) return;
    w.document.write(markup);
    w.document.close();
    w.focus();
    setTimeout(()=> w.print(), 400);
  };

  return (
    <div className="flex gap-2">
      <Button onClick={openWindowAndPrint}><Printer className="h-4 w-4 mr-2"/>Open printable sheet</Button>
    </div>
  );
}

function ChallengeCard({ data, onCopy, onSave, rubricData, setRubricData }) {
  return (
    <Card className="shadow-lg">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-2">
          <Rocket className="h-5 w-5" />
          <CardTitle className="text-xl">{data.title}</CardTitle>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{data.gradeBand}</Badge>
          <Badge variant="secondary">{data.domain}</Badge>
          <Badge variant="secondary">Time: {data.timeBox}</Badge>
          {data.skills.map((s, i) => (<Badge key={i}>{s}</Badge>))}
          {data.ngssTags && data.ngssTags.map(t=> <Badge key={t}>{t}</Badge>)}
          {data.isteTags && data.isteTags.map(t=> <Badge key={t}>{t}</Badge>)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <section>
          <h3 className="font-semibold mb-1">Challenge</h3>
          <p className="leading-6">{data.prompt}</p>
        </section>
        <section className="grid md:grid-cols-3 gap-4">
          <div>
            <h4 className="font-semibold">Constraints</h4>
            <ul className="list-disc pl-5">
              {data.constraints.map((c, i) => (<li key={i}>{c}</li>))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Success Criteria</h4>
            <ul className="list-disc pl-5">
              {data.criteria.map((c, i) => (<li key={i}>{c}</li>))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Suggested Materials</h4>
            <div className="text-xs text-slate-500 mb-1">{data.materialsOnHandNote}</div>
            <ul className="list-disc pl-5">
              {data.materials.map((m, i) => (<li key={i}>{m}</li>))}
            </ul>
          </div>
        </section>
        <section>
          <h4 className="font-semibold mb-1">Process Guide</h4>
          <ol className="list-decimal pl-5 space-y-1">
            {data.steps.map((s, i) => (<li key={i}>{s}</li>))}
          </ol>
        </section>
        <section className="space-y-2">
          <h4 className="font-semibold">Teacher Notes</h4>
          <ul className="list-disc pl-5 text-sm">
            <li>Safety first: preview materials and establish tool norms.</li>
            <li>Encourage multiple iterations and evidence‑based claims.</li>
            <li>Differentiation: adjust materials, time, and criteria for your learners.</li>
          </ul>
        </section>
        <section className="space-y-3">
          <h4 className="font-semibold">Rubric (editable)</h4>
          <RubricEditor criteria={data.criteria} onChange={(r)=> setRubricData(r)} />
        </section>
        <div className="flex gap-2 pt-2">
          <Button onClick={() => onCopy(data)} variant="secondary"><Copy className="h-4 w-4 mr-2"/>Copy</Button>
          <Button onClick={() => onSave(data)}><Save className="h-4 w-4 mr-2"/>Save</Button>
          <PrintableStudentSheet data={data} />
        </div>
      </CardContent>
    </Card>
  );
}

export default function STEMChallengeBuilder() {
  const [gradeBand, setGradeBand] = useState("3-5");
  const [domain, setDomain] = useState(DOMAINS[0]);
  const [timeBox, setTimeBox] = useState(TIME_BOXES[1]);
  const [pickedSkills, setPickedSkills] = useState(["Ask/Define", "Create"]);
  const [customContext, setCustomContext] = useState("");
  const [customConstraints, setCustomConstraints] = useState("");
  const [customMaterials, setCustomMaterials] = useState("");
  const [materialsOnHand, setMaterialsOnHand] = useState("");
  const [ellLevel, setEllLevel] = useState("none");
  const [iepSupport, setIepSupport] = useState(false);
  const [selectedNGSS, setSelectedNGSS] = useState([]);
  const [selectedISTE, setSelectedISTE] = useState([]);
  const [current, setCurrent] = useState(null);
  const [saved, setSaved] = useState([]);
  const [fileName, setFileName] = useState("stem-challenge");
  const [rubricData, setRubricData] = useState([]);
  const [studentScore, setStudentScore] = useState(null);

  useEffect(() => {
    const s = localStorage.getItem("stem_challenges_v2");
    if (s) setSaved(JSON.parse(s));
  }, []);
  useEffect(() => {
    localStorage.setItem("stem_challenges_v2", JSON.stringify(saved));
  }, [saved]);

  const generated = useMemo(() => generateChallenge({
    gradeBand, domain, timeBox, pickedSkills, customContext, customConstraints, customMaterials, materialsOnHand
  }), [gradeBand, domain, timeBox, pickedSkills, customContext, customConstraints, customMaterials, materialsOnHand]);

  const handleShuffle = () => {
    const next = generateChallenge({ gradeBand, domain, timeBox, pickedSkills, customContext, customConstraints, customMaterials, materialsOnHand });
    setCurrent(next);
  };

  const handleCopy = async (data) => {
    const text = exportMarkdown(data);
    await navigator.clipboard.writeText(text);
  };

  const handleSave = (data) => {
    const payload = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), data, metadata:{ellLevel, iepSupport, materialsOnHand, selectedNGSS, selectedISTE, rubricData} };
    setSaved((prev) => [payload, ...prev]);
  };

  const handleDelete = (id) => setSaved((prev) => prev.filter((x) => x.id !== id));

  const toDownload = () => {
    const blob = new Blob([exportMarkdown(current || generated)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName || "stem-challenge"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeChallenge = current || generated;

  return (
    <div className="min-h-screen p-6 md:p-10 bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">STEM Challenge Generator — v2</h1>
            <p className="text-slate-600">Now with NGSS/ISTE tags, ELL/IEP scaffolds, printable student sheets, an AI coach, materials‑on‑hand mode, and an editable rubric.</p>
          </div>
          <div className="flex gap-2">
            <Input className="w-48" value={fileName} onChange={(e)=>setFileName(e.target.value)} placeholder="file name" />
            <Button onClick={toDownload}><Download className="h-4 w-4 mr-2"/>Export .md</Button>
          </div>
        </header>

        {/* Controls */}
        <Card>
          <CardContent className="p-4 md:p-6 grid gap-4 md:gap-6 md:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Grade Band</label>
              <div className="grid grid-cols-2 gap-2">
                {GRADE_BANDS.map((g) => (
                  <Button key={g.id} variant={gradeBand===g.id?"default":"secondary"} onClick={()=>setGradeBand(g.id)}>{g.label}</Button>
                ))}
              </div>
            </div>
            <div className="space-y-2 md:col-span-1">
              <label className="text-sm font-medium">Domain</label>
              <select className="w-full border rounded-xl p-2" value={domain} onChange={(e)=>setDomain(e.target.value)}>
                {DOMAINS.map((d)=> (<option key={d} value={d}>{d}</option>))}
              </select>
            </div>
            <div className="space-y-2 md:col-span-1">
              <label className="text-sm font-medium">Time</label>
              <select className="w-full border rounded-xl p-2" value={timeBox} onChange={(e)=>setTimeBox(e.target.value)}>
                {TIME_BOXES.map((t)=> (<option key={t} value={t}>{t}</option>))}
              </select>
            </div>
            <div className="space-y-2 md:col-span-1">
              <label className="text-sm font-medium">Focus Skills</label>
              <div className="flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setPickedSkills((prev)=> prev.includes(s) ? prev.filter(x=>x!==s) : [...prev, s])}
                    className={`px-3 py-1 rounded-full border text-sm ${pickedSkills.includes(s)?"bg-slate-900 text-white":"bg-white"}`}
                  >{s}</button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="text-sm font-medium">Optional: Real‑world context</label>
              <Input value={customContext} onChange={(e)=>setCustomContext(e.target.value)} placeholder="e.g., design a cooling device for fruits at a food pantry" />
            </div>
            <div className="md:col-span-1 space-y-2">
              <label className="text-sm font-medium">Optional: Extra constraint</label>
              <Input value={customConstraints} onChange={(e)=>setCustomConstraints(e.target.value)} placeholder="e.g., must be rain‑proof" />
            </div>
            <div className="md:col-span-1 space-y-2">
              <label className="text-sm font-medium">Optional: Extra materials (comma‑sep)</label>
              <Input value={customMaterials} onChange={(e)=>setCustomMaterials(e.target.value)} placeholder="e.g., LEGO wheels, sand" />
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="text-sm font-medium">Materials on hand (comma‑sep)</label>
              <Input value={materialsOnHand} onChange={(e)=>setMaterialsOnHand(e.target.value)} placeholder="e.g., straws, tape, balloons" />
              <div className="text-xs text-slate-500">List materials you have — the generator will prioritize them.</div>
            </div>

            <div className="md:col-span-2 grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium">ELL level</label>
                <select className="w-full border rounded-xl p-2" value={ellLevel} onChange={(e)=>setEllLevel(e.target.value)}>
                  <option value="none">None</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">IEP supports</label>
                <div className="mt-2"><input type="checkbox" checked={iepSupport} onChange={(e)=>setIepSupport(e.target.checked)} /> Include IEP scaffolds</div>
              </div>
            </div>

            <div className="md:col-span-4">
              <label className="text-sm font-medium">Standards / Tags (optional)</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {NGSS.map(n => (
                  <button key={n} onClick={()=> setSelectedNGSS(prev => prev.includes(n) ? prev.filter(x=>x!==n) : [...prev, n])}
                    className={`px-3 py-1 rounded-full border text-sm ${selectedNGSS.includes(n)?"bg-slate-900 text-white":"bg-white"}`}>{n}</button>
                ))}
                {ISTE.map(n => (
                  <button key={n} onClick={()=> setSelectedISTE(prev => prev.includes(n) ? prev.filter(x=>x!==n) : [...prev, n])}
                    className={`px-3 py-1 rounded-full border text-sm ${selectedISTE.includes(n)?"bg-slate-900 text-white":"bg-white"}`}>{n}</button>
                ))}
              </div>
            </div>

            <div className="md:col-span-4 flex flex-wrap items-center gap-3">
              <Button onClick={handleShuffle}><Shuffle className="h-4 w-4 mr-2"/>Generate</Button>
              <div className="text-sm text-slate-600 flex items-center gap-1"><ChevronRight className="h-4 w-4"/> Tip: Click a skill/tag to toggle.</div>
            </div>
          </CardContent>
        </Card>

        {/* Output + AI coach + rubric */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <ChallengeCard data={{...activeChallenge, ngssTags: selectedNGSS, isteTags: selectedISTE}} onCopy={handleCopy} onSave={handleSave} rubricData={rubricData} setRubricData={setRubricData} />
            </div>
            <div>
              <AIcoach challenge={activeChallenge} gradeBand={gradeBand} ellLevel={ellLevel} iepSupport={iepSupport} />
              <Card className="mt-4">
                <CardHeader>
                  <CardTitle>Quick Rubric Scoring</CardTitle>
                </CardHeader>
                <CardContent>
                  <RubricTable rubric={rubricData.length?rubricData: activeChallenge.criteria.map(c=>({desc:c, weight:1}))} onScore={(s)=>setStudentScore(s)} />
                  <div className="mt-2 text-sm">Last scored total: {studentScore ?? '—'}</div>
                </CardContent>
              </Card>
            </div>
          </div>
        </motion.div>

        {/* Saved library */}
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Your Saved Challenges</h2>
          {saved.length === 0 && (
            <p className="text-slate-600">Nothing saved yet. Generate a challenge and click <span className="font-medium">Save</span>.</p>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            {saved.map((item) => (
              <Card key={item.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{item.data.title}</CardTitle>
                    <Button size="icon" variant="ghost" onClick={()=>handleDelete(item.id)}><Trash2 className="h-4 w-4"/></Button>
                  </div>
                  <div className="text-xs text-slate-500">Saved {new Date(item.createdAt).toLocaleString()}</div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{item.data.gradeBand}</Badge>
                    <Badge variant="secondary">{item.data.domain}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={()=>navigator.clipboard.writeText(exportMarkdown(item.data))}><Copy className="h-4 w-4 mr-2"/>Copy</Button>
                    <Button onClick={()=>setCurrent(item.data)}>Load</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* About */}
        <footer className="pt-6 text-sm text-slate-500">
          <p>
            This extended tool assembles classroom‑ready STEM challenges using structured templates and idea banks. The new features help you align to standards, support ELL/IEP learners, produce printable student-facing sheets, get quick differentiation ideas from the AI coach, tailor materials to what you have on hand, and create rubrics with point weights and quick scoring.
          </p>
        </footer>
      </motion.div>
    </div>
  );
}

// --- Export helpers ---
function exportMarkdown(d) {
  return `# ${d.title}\n\n` +
`**Grade Band:** ${d.gradeBand}  \n` +
`**Domain:** ${d.domain}  \n` +
`**Time:** ${d.timeBox}  \n` +
`**Focus Skills:** ${d.skills.join(", ")}\n\n` +
`## Challenge\n${d.prompt}\n\n` +
`## Constraints\n` + d.constraints.map((x)=>`- ${x}`).join("\n") + `\n\n` +
`## Success Criteria\n` + d.criteria.map((x)=>`- ${x}`).join("\n") + `\n\n` +
`## Suggested Materials\n` + d.materials.map((x)=>`- ${x}`).join("\n") + `\n\n` +
`## Process Guide\n` + d.steps.map((x,i)=>`${i+1}. ${x}`).join("\n") + `\n\n` +
`## Teacher Notes\n` +
`- Safety first: preview materials and establish tool norms.\n` +
`- Encourage multiple iterations and evidence‑based claims.\n` +
`- Differentiation: adjust materials, time, and criteria for your learners.\n`;
}
