const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const html = readFileSync('index.html', 'utf8');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const section = (text, start, end) => text.slice(text.indexOf(start), text.indexOf(end));
function controller(text = html, algo = 'pi_v2') {
  const c = vm.createContext({ console });
  vm.runInContext(`
    let clock = 100000; Date.now = () => clock;
    const S = {target: 130, hrBuf: [], mdl: {m:130, md:130}};
    const settings = {algo:'${algo}', tHR:140, piKc:2, piTi:60, minP:60, maxP:250};
    const $ = k => ({value:settings[k]}); const num = k => +settings[k];
    const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
    const msg = () => {}; const t = () => ''; const setPower = w => {S.target=Math.round(clamp(w,0,2000))};
    ${section(text, 'const HRM =', '/* ---- Control loop')}
    ${section(text, 'function avgHR', 'function hrLimitReached')}
    function tick(hr, dt=1000) { clock+=dt; S.hrBuf=[[clock,hr]]; piControl(clock); }
    piInit(130, clock);
  `, c);
  return code => vm.runInContext(code, c);
}
// The original PI remains numerically identical across target changes and disturbances.
// Pin the released V1/V2 baseline: HEAD would silently move after every commit.
const original = execFileSync('git', ['show', 'ef26eca:index.html'], {encoding:'utf8'});
const old = controller(original, 'pi'), v1 = controller(html, 'pi');
for (let i=0;i<600;i++) {
  if (i===40 || i===280) { old('settings.tHR -= 10'); v1('settings.tHR -= 10'); }
  if (i===180) { old('settings.tHR += 20'); v1('settings.tHR += 20'); }
  const hr = 136 + 8*Math.sin(i/30);
  old(`tick(${hr})`); v1(`tick(${hr})`);
  assert.equal(v1('S.target'), old('S.target'));
  assert.equal(v1('S.pi.I'), old('S.pi.I'));
}
const v2 = controller();
v2('settings.tHR=130; tick(124); tick(124)');
const beforeChange = v2('S.pi.I');
v2('tick(124)');
assert.equal(v2('S.pi.I'), beforeChange, 'no feed-forward cut when already below new target');
assert.equal(v2('S.pi.holdUntil-clock'), 45000);
v2('S.pi.holdUntil=clock; S.pi.floorStart=110; S.pi.floor=110; S.pi.floorUntil=clock+60000; S.pi.recoveryUntil=clock+90000; tick(150)');
assert.ok(v2('S.pi.I') < beforeChange, 'integral learns while temporary floor is active');
assert.ok(v2('S.pi.floor') < 110, 'floor decays');
const stable = controller();
stable('S.pi.holdUntil=clock+45000; for(let i=0;i<12;i++) tick(140)');
assert.ok(stable('S.pi.holdUntil <= clock'), 'stable HR releases hold early');
const missing = controller();
missing('S.hrBuf=[]; clock+=1000; piControl(clock)');
assert.equal(missing('S.target'),130, 'missing HR holds power');
for (const algo of ['pi', 'pi_v2']) {
  const run = controller(html, algo);
  run(`
    const MET={on:false}; const metStop=()=>{}; const metUI=()=>{};
    const standUI=()=>{}; const hrLimitReached=()=>false;
    const resumeHrControl=()=>{throw Error('unexpected fallback')};
    S.mode='auto'; S.running=true; S.cp={};
    S.stand={prev:130,metOn:true};
    ${section(html, 'function endStand', "$('bStand').onclick")}
    endStand(true);
  `);
  assert.equal(run('S.target'),111);
  assert.equal(run('S.pi.floorUntil-clock'), algo==='pi' ? 180000 : 60000);
  if (algo==='pi_v2') {
    assert.equal(run('S.pi.holdUntil-clock'),20000);
    assert.equal(run('S.pi.recoveryUntil-clock'),90000);
  }
}
// Packet decoding, both 16-bit rollovers, sensor precedence, stop and fallback.
const c = vm.createContext({ assert });
vm.runInContext(`
  let clock=100000; Date.now=()=>clock;
  const S={cadDev:{},trCad:88,trCadTs:clock};
  const $=()=>({}); const t=()=>''; const render=()=>{};
  ${section(html, 'function selectCadence', 'async function attachCadence')}
  function packet(rev,time,wheel=false) {
    const dv=new DataView(new ArrayBuffer(wheel?11:5));
    dv.setUint8(0,wheel?3:2); const o=wheel?7:1;
    dv.setUint16(o,rev,true);dv.setUint16(o+2,time,true);
    onCadence({target:{value:dv}});
  }
  packet(65535,65000); clock+=1000; packet(0,488,true);
  assert.equal(S.cad,60); assert.equal(S.cadSource,'sensor');
  S.trCad=99; S.trCadTs=clock; selectCadence(); assert.equal(S.cad,60);
  for(let i=0;i<3;i++){clock+=1000;packet(0,488)}
  assert.equal(S.cad,0,'repeated events mean stopped pedaling');
  clock+=6000;S.trCadTs=clock;selectCadence();assert.equal(S.cad,99);
  assert.equal(S.cadSource,'trainer');
  clock+=6000;selectCadence();assert.equal(S.cad,null);
  onCadence({target:{value:new DataView(new ArrayBuffer(1))}});
  S.cadDev=null;S.trCadTs=clock;selectCadence();assert.equal(S.cad,99);
`, c);
console.log('PASS: syntax, PI v1 regression (600 ticks), PI v2 transitions/recovery, missing HR, CSC decoding/rollovers/zero/fallback');

// Both released algorithms must remain numerically identical, including stand returns.
function returnFromStand(run, text = html, previous = 130) {
  run(`
    var MET={on:false}; var metStop=()=>{}; var metUI=()=>{};
    var standUI=()=>{}; var hrLimitReached=()=>false;
    var resumeHrControl=()=>{throw Error('unexpected fallback')};
    S.mode='auto'; S.running=true; S.cp={};
    S.stand={prev:${previous},preI:S.pi.I,metOn:true};
    ${section(text, 'function endStand', "$('bStand').onclick")}
    endStand(true);
  `);
}
for (const algo of ['pi', 'pi_v2']) {
  const before = controller(original, algo), after = controller(html, algo);
  for (let i=0; i<900; i++) {
    if (i===80 || i===600) {
      returnFromStand(before, original); returnFromStand(after);
    }
    if (i===300 || i===700) { before('settings.tHR-=10'); after('settings.tHR-=10'); }
    if (i===450) { before('settings.tHR+=20'); after('settings.tHR+=20'); }
    const hr = 140 + 12*Math.sin(i/37);
    before(`tick(${hr})`); after(`tick(${hr})`);
    for (const expression of ['S.target','S.pi.I','S.pi.r','S.pi.out','S.pi.floor','S.pi.holdUntil','S.pi.recoveryUntil'])
      assert.equal(after(expression), before(expression), `${algo}: ${expression} at ${i}`);
  }
}

function v3Recovery({hr=150, slope=-0.2, compensation=-2}={}) {
  const run = controller(html, 'pi_v3');
  returnFromStand(run);
  run(`
    clock+=21000; S.pi.last=clock-1000;
    S.hrBuf=Array.from({length:25},(_,i)=>[clock-(24-i)*1000,${hr}-(24-i)*${slope}]);
    S.mdl.m=130+(${compensation})/HRM.K; S.mdl.md=130;
    piControl(clock);
  `);
  return run;
}
const falling = v3Recovery();
assert.equal(falling('S.pi.integralReason'), 'falling_hr_guard');
assert.equal(falling('S.pi.integralDelta'),0);
assert.ok(falling('S.hrDecision.desired_power_w < S.pi.I'), 'proportional reduction stays active');
const rising = v3Recovery({slope:0.2});
assert.ok(rising('S.pi.integralDelta')<0, 'rising HR still permits downward learning');
const noDeclineModel = v3Recovery({compensation:1});
assert.ok(noDeclineModel('S.pi.integralDelta')<0, 'guard requires model evidence as well as measured decline');
const below = v3Recovery({hr:135,compensation:0});
assert.equal(below('S.pi.integralReason'),'below_target_restore');
assert.ok(Math.abs(below('S.pi.integralDelta') - below('2*S.hrDecision.pi_error_bpm/60'))<1e-10);

const sparse = controller(html, 'pi_v3'); returnFromStand(sparse);
sparse('tick(150,21000)');
assert.equal(sparse('S.pi.integralReason'),'recovery_no_trend');
assert.ok(sparse('S.pi.integralDelta')<0);
assert.ok(sparse('S.pi.recoveryUntil > clock'), 'missing trend is not treated as stability');
sparse('tick(150,180000)');
assert.equal(sparse('S.pi.recoveryReason'),'timeout');
assert.equal(sparse('S.pi.recoveryUntil'),0);

const steady = controller(html, 'pi_v3'); returnFromStand(steady);
steady(`
  function observed(hr) {
    clock+=1000; S.hrBuf.push([clock,hr]);
    S.hrBuf=S.hrBuf.filter(([ts])=>clock-ts<=24000); piControl(clock);
  }
  S.hrBuf=Array.from({length:25},(_,i)=>[clock-(24-i)*1000,140]);
  for(let i=0;i<19;i++) observed(140);
`);
assert.ok(steady('S.pi.holdUntil > clock'), 'initial 20s hold cannot release early');
steady('observed(140)');
assert.equal(steady('S.pi.recoveryReason'),'stable');
assert.equal(steady('S.pi.recoveryUntil'),0);
assert.equal(steady('S.pi.floor'),0);

const lost = v3Recovery();
const lostPower=lost('S.target'), lostI=lost('S.pi.I');
lost('S.hrBuf=[]; S.pi.stableSince=clock; clock+=10000; piControl(clock)');
assert.equal(lost('S.target'),lostPower); assert.equal(lost('S.pi.I'),lostI);
assert.equal(lost('S.pi.stableSince'),0);
assert.equal(lost('S.pi.integralReason'),'no_hr');

const changed = v3Recovery();
changed('settings.tHR=130; tick(124); tick(124)');
const changeI=changed('S.pi.I'); changed('tick(124)');
assert.equal(changed('S.pi.I'),changeI,'V2 below-new-target protection retained');
assert.equal(changed('S.pi.recoveryUntil'),0);
assert.equal(changed('S.pi.floorUntil'),0);
assert.equal(changed('S.pi.recoveryReason'),'target_change');

for (const previous of [20,130,999]) {
  const bounds=controller(html,'pi_v3');
  returnFromStand(bounds,html,previous);
  assert.ok(bounds('S.target>=60 && S.target<=250'));
  const oldOut=bounds('S.pi.out'); bounds('tick(170)');
  assert.ok(Math.abs(bounds('S.pi.out')-oldOut)<=2.001,'normal PI output respects 2 W/s slew');
  assert.ok(bounds('S.target>=60 && S.target<=250'));
}
for (const [integral, hr] of [[250,90],[60,180]]) {
  const saturated=controller(html,'pi_v3');
  saturated(`S.pi.I=${integral}; tick(${hr})`);
  assert.equal(saturated('S.pi.I'),integral,'integral cannot wind further into a saturated output');
  assert.equal(saturated('S.pi.integralReason'),'power_limit');
  assert.equal(saturated('S.hrDecision.pi_power_limited'),1);
}
const floored=v3Recovery();
floored('S.pi.floorStart=240; S.pi.floorUntil=clock+60000; tick(150)');
assert.equal(floored('S.hrDecision.pi_floor_binding'),1);
assert.ok(floored('S.hrDecision.desired_power_w >= S.pi.floor'));
const safety=v3Recovery();
safety(`
  var now=clock; var hrLimitReached=()=>true; var holdHrLearning=()=>{};
  ${section(html,'      if (hrLimitReached(now)) {','      } else if (S.el <')} }
`);
assert.equal(safety('S.pi.recoveryUntil'),0);
assert.equal(safety('S.pi.recoveryReason'),'hr_limit');
assert.equal(safety('S.target'),60,'actual safety branch forces minimum power');
safety('tick(100)');
assert.ok(safety('S.target<=61'),'safety recovery respects 1 W/s limit');

// Diagnostics must serialize every appended field and remain per-sample.
const diagnostic=v3Recovery();
diagnostic(`
  var MET={on:false}; var avgHR=()=>150; var hrLimitReached=()=>false;
  S.hrTs=clock; S.hr=150; S.el=200; S.hrLearnAfter=0;
  ${section(html,'const HR_CSV_FIELDS =','setInterval(() => {')}
  var snapshot=hrDiagnostics(clock);
`);
assert.equal(diagnostic('snapshot.algorithm'),'pi_v3');
assert.equal(diagnostic('snapshot.pi_revision'),'3.0.0');
assert.equal(diagnostic('snapshot.pi_integral_reason'),'falling_hr_guard');
assert.equal(diagnostic('snapshot.pi_model_gain_bpm_w'),0.56);
assert.equal(diagnostic('snapshot.pi_recovery_timeout_s'),180);
assert.equal(diagnostic('HR_CSV_FIELDS.filter(k=>!(k in snapshot)).length'),0);
diagnostic('S.hrDecision=null; S.hrBuf=[]; clock+=11000; var missingSnapshot=hrDiagnostics(clock)');
assert.equal(diagnostic('missingSnapshot.pi_integral_delta_w'),null);
assert.equal(diagnostic('missingSnapshot.pi_recovery_trend_bpm_s'),null);
assert.equal(diagnostic('missingSnapshot.pi_integral_reason'),'no_hr');
assert.ok(html.includes('value="pi_v3" data-i="algo_v3"'));
assert.ok(html.includes("algo_v3:'PI v3 (eğilime göre toparlanma)'"));
diagnostic(`
  var savedSession;
  var localStorage={setItem:(k,v)=>{savedSession=v}, getItem:()=>savedSession, removeItem:()=>{savedSession=null}};
  var setMode=mode=>{S.mode=mode}, fmt=String, loadStat=()=>{}, loadText=()=>{}, lapUI=()=>{};
  var renderTarget=()=>{}, updateZinfo=()=>{}, drawWk=()=>{}, showSummary=()=>{};
  ${section(html,'const SESS_KEY =',"window.addEventListener('pagehide'")}
  S.hist=Array.from({length:40},(_,i)=>({t:i+1,hr:150,pw:120,tg:120,cad:80,sp:20,kc:0,ctl:{...snapshot}}));
  saveSession(false); var compactSession=savedSession;
  var objectSession=JSON.stringify({...JSON.parse(savedSession),v:1,rows:S.hist.map(p=>[p.t,p.hr,p.pw,p.tg,p.cad,p.sp,p.kc,p.ctl])});
  S.hist=[]; restoreSession();
`);
assert.equal(diagnostic('S.hist.length'),40);
assert.equal(diagnostic('S.hist[0].ctl.pi_revision'),'3.0.0');
assert.equal(diagnostic('S.hist[0].ctl.pi_integral_reason'),'falling_hr_guard');
assert.ok(diagnostic('compactSession.length < objectSession.length * 0.5'),'new diagnostics must fit compact autosave');
diagnostic('savedSession=objectSession; S.hist=[]; restoreSession()');
assert.equal(diagnostic('S.hist[0].ctl.pi_revision'),'3.0.0','legacy session format still restores');
// Use saved field names, rather than today\'s schema positions, when restoring.
diagnostic(`
  var altered=JSON.parse(compactSession);
  altered.ctlFields.reverse(); altered.rows.forEach(r=>r[7].reverse());
  savedSession=JSON.stringify(altered); S.hist=[]; restoreSession();
`);
assert.equal(diagnostic('S.hist[0].ctl.pi_integral_reason'),'falling_hr_guard');
console.log('PASS: pinned V1/V2 regressions (900 ticks each), V3 trend guard/restore/stability/timeout/target/missing HR/bounds/slew/diagnostics');
console.log('PASS: compact session roundtrip, legacy session recovery, stored diagnostic schema');
