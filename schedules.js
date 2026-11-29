const SCHEDULE_STORAGE_KEY='gsu-schedules-v1';
function createSchedule(name='Schedule 1'){
  return {id:crypto.randomUUID(),name:name.trim().slice(0,60)||'Untitled schedule',saved:[],selected:[]};
}
function restoreSchedules(stored,legacy,validIds){
  const used=new Set();
  const schedules=(Array.isArray(stored?.schedules)?stored.schedules:[]).filter(s=>s&&typeof s.id==='string'&&!used.has(s.id)&&used.add(s.id)).map(s=>{
    const saved=[...new Set((Array.isArray(s.saved)?s.saved:[]).filter(id=>validIds.has(id)))];
    return {id:s.id,name:typeof s.name==='string'?s.name.trim().slice(0,60)||'Untitled schedule':'Untitled schedule',saved,selected:[...new Set((Array.isArray(s.selected)?s.selected:[]).filter(id=>saved.includes(id)))]};
  });
  if(!schedules.length){const first=createSchedule();if(legacy){first.saved=[...new Set((Array.isArray(legacy.saved)?legacy.saved:[]).filter(id=>validIds.has(id)))];first.selected=[...new Set((Array.isArray(legacy.selected)?legacy.selected:[]).filter(id=>first.saved.includes(id)))];}schedules.push(first);}
  return {version:1,activeId:schedules.some(s=>s.id===stored?.activeId)?stored.activeId:schedules[0].id,schedules};
}
function activeSchedule(book){return book.schedules.find(s=>s.id===book.activeId);}
function addSchedule(book,name){const schedule=createSchedule(name);book.schedules.push(schedule);book.activeId=schedule.id;return schedule;}
function removeSchedule(book,id){if(book.schedules.length<=1)return false;book.schedules=book.schedules.filter(s=>s.id!==id);if(!book.schedules.some(s=>s.id===book.activeId))book.activeId=book.schedules[0].id;return true;}
if(typeof module!=='undefined')module.exports={restoreSchedules,activeSchedule,addSchedule,removeSchedule};
