const $=id=>document.getElementById(id);
let storedSchedules=null,legacyPlan=null;
try{storedSchedules=JSON.parse(localStorage.getItem(SCHEDULE_STORAGE_KEY));}catch{}
try{legacyPlan=JSON.parse(sessionStorage.getItem('gsu-planner'));}catch{}
let scheduleBook=restoreSchedules(storedSchedules,legacyPlan,new Set(SECTIONS.map(s=>s.id)));
let state=activeSchedule(scheduleBook);
function persistSchedules(){try{localStorage.setItem(SCHEDULE_STORAGE_KEY,JSON.stringify(scheduleBook));$('save-status').textContent='Saved on this browser';}catch{$('save-status').textContent='Browser saving unavailable · keep this tab open';}}
const time=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const meeting=s=>`${s.days.join(' / ')} · ${time(s.start)}–${time(s.end)}`;
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2400);}
function save(){persistSchedules();render();}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let scheduleCardSignature='';
function renderScheduleControls(){
  const row=$('schedule-cards');
  const signature=JSON.stringify(scheduleBook.schedules.map(s=>[s.id,s.name]));
  if(signature!==scheduleCardSignature){
    row.innerHTML=scheduleBook.schedules.map(s=>`<article class="schedule-option" data-option="${escapeHtml(s.id)}"><button class="schedule-option-select" data-switch="${escapeHtml(s.id)}"><span class="schedule-option-name">${escapeHtml(s.name)}</span><span class="schedule-readiness"></span></button><div class="schedule-option-actions"><button data-rename="${escapeHtml(s.id)}" aria-label="Rename ${escapeHtml(s.name)}" title="Rename"><span aria-hidden="true">✎</span></button>${scheduleBook.schedules.length>1?`<button data-delete="${escapeHtml(s.id)}" aria-label="Delete ${escapeHtml(s.name)}" title="Delete"><span aria-hidden="true">×</span></button>`:''}</div></article>`).join('')+'<button class="new-schedule-card" id="new-schedule" aria-label="New schedule" title="New schedule">+</button>';
    scheduleCardSignature=signature;
  }
  [...row.querySelectorAll('.schedule-option')].forEach((card,i)=>{
    const schedule=scheduleBook.schedules[i];const ready=!validateSchedule(SECTIONS.filter(s=>schedule.selected.includes(s.id))).length;
    card.classList.toggle('active',schedule.id===scheduleBook.activeId);
    card.querySelector('[data-switch]').setAttribute('aria-pressed',String(schedule.id===scheduleBook.activeId));
    card.querySelector('.schedule-readiness').textContent=ready?'✓ Ready':'! Needs changes';
    card.querySelector('.schedule-readiness').classList.toggle('ready',ready);
  });
}
function revealActiveSchedule(){[...$('schedule-cards').querySelectorAll('.schedule-option')].find(card=>card.dataset.option===scheduleBook.activeId)?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});}
function switchSchedule(id){if(scheduleBook.activeId===id)return;scheduleBook.activeId=id;state=activeSchedule(scheduleBook);save();revealActiveSchedule();}
function startRename(id){
  if($('schedule-cards').querySelector('.schedule-name-input'))return;
  switchSchedule(id);
  const card=[...$('schedule-cards').querySelectorAll('.schedule-option')].find(card=>card.dataset.option===id);
  const input=document.createElement('input');input.className='schedule-name-input';input.value=state.name;input.maxLength=60;input.setAttribute('aria-label','Schedule name');card.append(input);card.classList.add('editing');
  let finished=false;
  function finish(cancel=false){if(finished)return;if(!cancel&&!input.value.trim()){input.setCustomValidity('Enter a schedule name.');input.reportValidity();input.focus();return;}finished=true;if(!cancel)state.name=input.value.trim();input.remove();card.classList.remove('editing');save();[...$('schedule-cards').querySelectorAll('[data-switch]')].find(button=>button.dataset.switch===id)?.focus();}
  input.addEventListener('input',()=>input.setCustomValidity(''));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();finish(e.key==='Escape');}});
  input.addEventListener('blur',()=>finish());input.focus();input.select();
}
let confirmationAction=null;
function askConfirmation(title,message,action){$('confirm-title').textContent=title;$('confirm-description').textContent=message;confirmationAction=action;$('confirm-dialog').showModal();$('confirm-cancel').focus();}
function removeFromPool(id){const affected=scheduleBook.schedules.filter(s=>s.selected.includes(id));const remove=()=>{removeSavedSection(scheduleBook,id);save();toast('Section removed from builder.');};if(affected.length)askConfirmation('Remove section?',`This also removes the section from ${affected.length} ${affected.length===1?'schedule':'schedules'}.`,remove);else remove();}
function toggleSaved(id){if(scheduleBook.saved.includes(id)){removeFromPool(id);return;}scheduleBook.saved.push(id);save();toast('Added to builder.');}
function renderSearch(){const query=$('query').value.toLowerCase().trim();const dept=$('department').value;const open=$('availability').value==='open';const filtered=COURSES.filter(([id,code,name,department])=>(!query||`${code} ${name}`.toLowerCase().includes(query))&&(!dept||department===dept)&&(!open||SECTIONS.some(s=>s.CourseID===id&&hasSeats(s))));$('result-count').textContent=`${filtered.length} courses`;
  $('results').innerHTML=filtered.length?filtered.map(([id,code,name,department,credits,prereq])=>{const sections=SECTIONS.filter(s=>s.CourseID===id);const saved=sections.filter(s=>scheduleBook.saved.includes(s.id)).length;return `<a class="course-card course-link ${saved?'saved':''}" href="#course/${id}"><div class="course-code">${code} · ${department.toUpperCase()}</div><h3 class="course-title">${name}</h3><div class="section-line">${credits} credits &nbsp; · &nbsp; In person</div><div class="course-meta"><span>${sections.length} ${sections.length===1?'section':'sections'} offered</span><span class="seats">${sections.filter(s=>hasSeats(s)).length} with open seats</span></div><p class="prereq">Prerequisite: ${prereq||'None'}</p><div class="course-link-footer"><span>View course and sections</span>${saved?`<span>${saved} saved</span>`:'<span aria-hidden="true">＋</span>'}</div></a>`;}).join(''):'<div class="empty">No courses match your search. Try another course code or change your filters.</div>';
}

const descriptions={
 '12401':'Limits, derivatives, and applications of differential calculus.',
 '12601':'Explore multivariable calculus, vectors, and three-dimensional geometry.',
 '13101':'Develop clear arguments through drafting, research, and revision.',
 '14201':'Learn programming fundamentals through practical problem solving.',
 '14301':'Organize data and build efficient algorithms with core data structures.',
 '18002':'Explore living systems, evolution, and biological diversity.',
 '22001':'Investigate cell structure, function, and communication.',
 '14202':'Study atoms, chemical bonds, and the properties of matter.',
 '15201':'Explore chemical reactions, equilibrium, and energy.',
 '12101':'Apply mathematical models to motion, forces, and energy.',
 '10101':'Explore behavior, cognition, and the foundations of psychology.',
 '20901':'Design studies and evaluate evidence in psychological research.',
 '20001':'Examine markets, incentives, and individual economic decisions.',
 '20101':'Study economic growth, inflation, and national economic policy.',
 '11001':'Explore the events and movements that shaped the modern world.',
 '38001':'Explore how teams discover user needs, define product strategy, prioritize work, and develop solutions. Connect product decisions to organizational goals through practical planning and design activities.',
 '34001':'Build interactive web experiences with client-side programming. Practice interface design, application state, and accessible user interactions.',
 '33001':'Design and query relational databases. Explore data modeling, integrity constraints, and how structured information supports applications.',
 '44101':'Develop server-side applications and services. Explore application architecture, APIs, and persistent data.',
 '12501':'Extend differential calculus into integration techniques and applications. Develop mathematical reasoning through guided practice.',
 '28101':'Develop clear, purposeful writing for different audiences. Practice drafting, revision, and effective use of evidence.',
 '18001':'Explore how data helps answer questions. Learn introductory approaches to interpreting, analyzing, and communicating information.'
};
function sectionSaveButton(s){const saved=scheduleBook.saved.includes(s.id);return `<button class="add-button" data-save="${s.id}" aria-pressed="${saved}" aria-label="${saved?'Remove':'Add'} ${s.course_code} ${s.section} ${saved?'from':'to'} builder"><span aria-hidden="true">+</span></button>`;}
function seatLabel(m){return `<span class="${m.capacity===m.enrolled?'error-label':'seats'}">${m.capacity===m.enrolled?'Full':`${m.capacity-m.enrolled} seats open`}</span>`;}
function sectionRow(s){const m=s.discussion||s;const saved=scheduleBook.saved.includes(s.id);return `<article class="section-row ${saved?'saved':''}" aria-label="${s.discussion?'Discussion':'Section'} ${m.section}"><div class="section-identity"><strong>${m.section}</strong><span>${s.discussion?'Discussion':'Section'}</span></div><div class="section-days">${m.days.join(' / ')}</div><div class="section-time">${time(m.start)}–${time(m.end)}</div><div class="section-availability">${seatLabel(m)}<span class="saved-label">${saved?'✓ Saved':''}</span></div>${sectionSaveButton(s)}</article>`;}
function renderDetails(){
  const id=location.hash.split('/')[1];
  const sections=SECTIONS.filter(s=>s.CourseID===id);
  if(!sections.length)return false;
  const s=sections[0];
  const groups=s.lecture?[...new Set(sections.map(x=>x.lecture.section))].map(code=>{const group=sections.filter(x=>x.lecture.section===code);const lecture=group[0].lecture;return `<section class="lecture-group" aria-labelledby="lecture-${code}"><div class="lecture-heading"><div class="section-identity"><h3 id="lecture-${code}">Lecture ${code}</h3><span>Choose one discussion below</span></div><span>${lecture.days.join(' / ')}</span><strong>${time(lecture.start)}–${time(lecture.end)}</strong>${seatLabel(lecture)}</div><div class="section-card-list">${group.map(sectionRow).join('')}</div></section>`;}).join(''):`<div class="section-card-list">${sections.map(sectionRow).join('')}</div>`;
  $('course-page').innerHTML=`<div class="breadcrumb">Academics <span>/</span> <a href="#search">Course search</a> <span>/</span> ${s.course_code}</div><a class="back-link" href="#search">Back to courses</a><div class="page-heading"><div><div class="eyebrow green">${s.department.toUpperCase()} · AUTUMN 2026</div><h1>${s.course_name}</h1><p>${s.course_code} &nbsp; · &nbsp; ${s.credits} credits &nbsp; · &nbsp; In person</p></div><a class="button secondary" href="#builder">Open schedule builder</a></div><div class="detail-layout"><article class="detail-description"><p>${descriptions[id]}</p><p class="prerequisite-line">Prerequisites: <strong>${s.Prerequisites||'None'}</strong></p></article><section class="section-picker" aria-labelledby="section-heading"><div class="section-list-heading"><h2 id="section-heading">Available sections</h2><span>${s.lecture?'Save a lecture + discussion':'Save sections with + '}</span></div>${groups}</section></div>`;
  return true;
}
function renderBuilder(){const selected=SECTIONS.filter(s=>state.selected.includes(s.id));const errors=validateSchedule(selected);const invalidIds=new Set(errors.flatMap(e=>e.ids));const overlaps=new Set(errors.filter(e=>e.overlap).flatMap(e=>e.ids));$('schedule-total').textContent=`${selected.length} ${selected.length===1?'course':'courses'} · ${selected.reduce((n,s)=>n+s.credits,0)} credits`;$('candidate-count').textContent=scheduleBook.saved.length;$('status').textContent=errors.length?'! Needs changes':'✓ Ready';$('status').className=`status ${selected.length?(errors.length?'bad':'good'):''}`;
  $('candidates').innerHTML=scheduleBook.saved.length?scheduleBook.saved.map(id=>{const s=SECTIONS.find(s=>s.id===id);const active=state.selected.includes(id);return `<article class="candidate ${active?'selected':''} ${invalidIds.has(id)?'invalid':''}"><div class="candidate-head"><input id="select-${id}" type="checkbox" data-select="${id}" ${active?'checked':''}><label for="select-${id}">${s.course_code} · Section ${s.section}</label><button class="remove" data-save="${id}" aria-label="Remove ${s.course_code} section ${s.section} from saved courses">×</button></div><h3>${s.course_name}</h3><div class="section-line">${meetingsFor(s).map(m=>`${s.lecture?`${m.kind} ${m.section} · `:''}${meeting(m)}`).join('<br>')}</div><div class="candidate-bottom"><span>${s.credits} credits</span><span class="${invalidIds.has(id)?'error-label':''}">${invalidIds.has(id)?'⚠ Needs attention':active?'✓ In schedule':'Not scheduled'}</span></div></article>`;}).join(''):'<div class="empty">Your next term starts here.<a href="#search">Find courses to save</a></div>';
  const days=['Mon','Tue','Wed','Thu','Fri'];
  const allMeetings=selected.flatMap(s=>meetingsFor(s).map((m,i)=>({...m,id:s.id,eventId:`${s.id}-${i}`,course_code:s.course_code})));
  $('calendar').innerHTML='<div class="day-head"></div>'+days.map(d=>`<div class="day-head">${d.toUpperCase()}</div>`).join('')+'<div class="times">'+Array.from({length:9},(_,i)=>`<span style="top:${i*60}px">${i+9}:00</span>`).join('')+'</div>'+days.map(day=>{
    const events=allMeetings.filter(m=>m.days.includes(day)).sort((a,b)=>a.start-b.start||a.end-b.end);
    const groups=[];
    for(const event of events){let group=groups[groups.length-1];if(!group||event.start>=group.end){group={end:event.end,events:[]};groups.push(group);}group.events.push(event);group.end=Math.max(group.end,event.end);}
    return `<div class="day">${groups.map(group=>{
      const lanes=[];
      const placed=group.events.map(event=>{let lane=lanes.findIndex(end=>end<=event.start);if(lane<0)lane=lanes.length;lanes[lane]=event.end;return {...event,lane};});
      return placed.map(m=>`<div class="event ${invalidIds.has(m.id)?'conflict':''}" style="top:${m.start-540}px;height:${m.end-m.start}px;left:calc(${m.lane*100/lanes.length}% + 3px);right:auto;width:calc(${100/lanes.length}% - 6px)" title="${m.course_code} ${m.kind} ${m.section}: ${meeting(m)}${invalidIds.has(m.id)?' — Needs attention':''}"><strong>${m.course_code}</strong><span>${m.section} · ${time(m.start)}</span>${overlaps.has(m.id)?'<br>⚠ Conflict':''}</div>`).join('');
    }).join('')}</div>`;
  }).join('');
  $('validation').classList.toggle('has-errors',Boolean(errors.length));
  $('schedule-errors').innerHTML=!selected.length?'<p>Select sections to build this schedule.</p>':errors.length?`<ul>${errors.map(e=>`<li>${e.message}</li>`).join('')}</ul>`:'<p>All schedule checks passed.</p>';
}
function render(){renderScheduleControls();$('saved-count').textContent=scheduleBook.saved.length;document.querySelectorAll('.saved-badge').forEach(x=>x.textContent=scheduleBook.saved.length);renderSearch();renderBuilder();if(location.hash.startsWith('#course/'))renderDetails();}
function route(){const builder=location.hash==='#builder';const details=location.hash.startsWith('#course/')&&renderDetails();$('search-page').hidden=builder||details;$('builder-page').hidden=!builder;$('course-page').hidden=!details;$('nav-search').classList.toggle('active',!builder);$('nav-builder').classList.toggle('active',builder);$('nav-search').toggleAttribute('aria-current',!builder);$('nav-builder').toggleAttribute('aria-current',builder);document.title=`GSU | ${builder?'Schedule Builder':details?'Course Details':'Course Search'}`;window.scrollTo(0,0);}
const detailsPage=document.createElement('section');detailsPage.id='course-page';detailsPage.hidden=true;$('builder-page').before(detailsPage);
$('department').innerHTML='<option value="">All departments</option>'+[...new Set(COURSES.map(c=>c[3]))].sort().map(department=>`<option>${department}</option>`).join('');
document.addEventListener('click',e=>{const button=e.target.closest('[data-save]');if(button){const id=button.dataset.save;const source=button.closest('#course-page')?'course-page':'candidates';toggleSaved(id);const next=document.querySelector(`#${source} [data-save="${id}"]`);if(next)next.focus();else if(source==='candidates')$('nav-search').focus();}});
$('candidates').addEventListener('change',e=>{const id=e.target.dataset.select;if(!id)return;state.selected=e.target.checked?[...state.selected,id]:state.selected.filter(x=>x!==id);save();document.querySelector(`[data-select="${id}"]`).focus();});
$('filters').addEventListener('submit',e=>e.preventDefault());['query','department','availability'].forEach(id=>$(id).addEventListener(id==='query'?'input':'change',renderSearch));
$('send').addEventListener('click',()=>{const selected=SECTIONS.filter(s=>state.selected.includes(s.id));if(validateSchedule(selected).length){$('validation').focus();$('validation').scrollIntoView({behavior:'smooth',block:'center'});toast('Your schedule needs changes before registration.');return;}$('dialog-summary').textContent=`Autumn 2026 · ${selected.length} courses · ${selected.reduce((n,s)=>n+s.credits,0)} credits`;$('registration').showModal();});
$('close-dialog').addEventListener('click',()=>$('registration').close());
$('schedule-cards').addEventListener('click',e=>{
  if(e.target.closest('.schedule-name-input'))return;
  const rename=e.target.closest('[data-rename]');if(rename){startRename(rename.dataset.rename);return;}
  const deletion=e.target.closest('[data-delete]');if(deletion){const schedule=scheduleBook.schedules.find(s=>s.id===deletion.dataset.delete);if(schedule)askConfirmation('Delete schedule?',`Delete “${schedule.name}”? Your saved sections stay in the builder.`,()=>{removeSchedule(scheduleBook,schedule.id);state=activeSchedule(scheduleBook);save();revealActiveSchedule();});return;}
  if(e.target.closest('#new-schedule')){let n=scheduleBook.schedules.length+1;while(scheduleBook.schedules.some(s=>s.name===`Schedule ${n}`))n++;state=addSchedule(scheduleBook,`Schedule ${n}`);save();revealActiveSchedule();return;}
  const selection=e.target.closest('[data-switch]');if(selection)switchSchedule(selection.dataset.switch);
});
$('schedule-cards').addEventListener('dblclick',e=>{if(e.target.closest('.schedule-option-name'))startRename(e.target.closest('[data-switch]').dataset.switch);});
$('confirm-cancel').addEventListener('click',()=>$('confirm-dialog').close());
$('confirm-dialog').addEventListener('close',()=>{confirmationAction=null;});
$('confirm-accept').addEventListener('click',()=>{const action=confirmationAction;$('confirm-dialog').close();confirmationAction=null;action?.();});
$('reset').addEventListener('click',()=>askConfirmation('Reset demo?','Clear all schedules and saved sections?',()=>{scheduleBook=restoreSchedules(null,null,new Set(SECTIONS.map(s=>s.id)));state=activeSchedule(scheduleBook);try{sessionStorage.removeItem('gsu-planner');}catch{}save();toast('Demo reset.');}));
window.addEventListener('storage',e=>{if(e.key===SCHEDULE_STORAGE_KEY){try{scheduleBook=restoreSchedules(JSON.parse(e.newValue),null,new Set(SECTIONS.map(s=>s.id)));state=activeSchedule(scheduleBook);render();$('save-status').textContent='Saved on this browser';}catch{}}});
window.addEventListener('hashchange',route);render();route();persistSchedules();





