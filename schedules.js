const SCHEDULE_STORAGE_KEY='gsu-schedules-v1';
function createSchedule(name='Schedule 1'){
  return {id:crypto.randomUUID(),name:name.trim().slice(0,60)||'Untitled schedule',selected:[]};
}
function restoreSchedules(stored,legacy,validIds){
  const used=new Set();
  const source=Array.isArray(stored?.schedules)?stored.schedules:[];
  const pool=stored?.version===2?(Array.isArray(stored.saved)?stored.saved:[]):source.flatMap(s=>Array.isArray(s?.saved)?s.saved:[]);
  const saved=[...new Set(pool.filter(id=>validIds.has(id)))];
  const schedules=(Array.isArray(stored?.schedules)?stored.schedules:[]).filter(s=>s&&typeof s.id==='string'&&!used.has(s.id)&&used.add(s.id)).map(s=>{
    return {id:s.id,name:typeof s.name==='string'?s.name.trim().slice(0,60)||'Untitled schedule':'Untitled schedule',selected:[...new Set((Array.isArray(s.selected)?s.selected:[]).filter(id=>saved.includes(id)))]};
  });
  if(!schedules.length){const first=createSchedule();if(legacy){saved.push(...[...new Set((Array.isArray(legacy.saved)?legacy.saved:[]).filter(id=>validIds.has(id)&&!saved.includes(id)))]);first.selected=[...new Set((Array.isArray(legacy.selected)?legacy.selected:[]).filter(id=>saved.includes(id)))];}schedules.push(first);}
  return {version:2,saved,activeId:schedules.some(s=>s.id===stored?.activeId)?stored.activeId:schedules[0].id,schedules};
}
function activeSchedule(book){return book.schedules.find(s=>s.id===book.activeId);}
function addSchedule(book,name){const schedule=createSchedule(name);book.schedules.push(schedule);book.activeId=schedule.id;return schedule;}
function removeSchedule(book,id){const index=book.schedules.findIndex(s=>s.id===id);if(book.schedules.length<=1||index<0)return false;book.schedules.splice(index,1);if(book.activeId===id)book.activeId=book.schedules[Math.max(0,index-1)].id;return true;}
function removeSavedSection(book,id){book.saved=book.saved.filter(x=>x!==id);book.schedules.forEach(s=>s.selected=s.selected.filter(x=>x!==id));}
if(typeof module!=='undefined')module.exports={restoreSchedules,activeSchedule,addSchedule,removeSchedule,removeSavedSection};
