const STUDENT = {StudentID: 2026001842, name: 'Alex Morgan', completed: ['INFO 200','INFO 201','MATH 124','ENGL 131']};
const COURSES = [
  ['38001','INFO 380','Product Management','Informatics',5,'INFO 200',[
    ['A',['Mon','Wed'],600,680,40,32],['B',['Tue','Thu'],600,680,35,29],['C',['Mon','Wed'],780,860,35,35],['D',['Tue','Thu'],840,920,40,21]]],
  ['34001','INFO 340','Client-Side Development','Informatics',5,'INFO 201',[
    ['A',['Mon','Wed'],630,710,30,25],['B',['Tue','Thu'],720,800,30,18],['C',['Mon','Wed'],900,980,30,30]]],
  ['33001','INFO 330','Databases and Data Modeling','Informatics',5,'INFO 201',[
    ['A',['Tue','Thu'],540,620,40,34],['B',['Mon','Wed'],720,800,40,23]]],
  ['44101','INFO 441','Server-Side Development','Informatics',5,'INFO 340',[
    ['A',['Tue','Thu'],900,980,30,22],['B',['Mon','Wed'],840,920,30,28]]],
  ['12501','MATH 125','Calculus II','Mathematics',5,'MATH 124',[
    ['A',['Mon','Wed','Fri'],540,590,90,68],['B',['Mon','Wed','Fri'],660,710,90,78]]],
  ['28101','ENGL 281','Intermediate Expository Writing','English',5,'ENGL 131',[
    ['A',['Tue','Thu'],660,710,25,19],['B',['Mon','Wed'],810,860,25,25]]],
  ['18001','INFO 180','Introduction to Data Science','Informatics',4,'',[
    ['A',['Mon','Wed','Fri'],960,1010,60,42]]]
];
const DISCUSSIONS = {
  A: [['AA',['Tue'],600,650,30,22],['AB',['Thu'],780,830,30,30],['AC',['Tue'],900,950,30,16]],
  B: [['BA',['Tue'],540,590,30,25],['BB',['Thu'],720,770,30,21],['BC',['Thu'],900,950,30,29]]
};
const SECTIONS = COURSES.flatMap(([CourseID,course_code,course_name,department,credits,Prerequisites,sections])=>sections.flatMap(([section,days,start,end,capacity,enrolled])=>{
  const base={id:`${course_code.replace(' ','-')}-${section}`,CourseID,course_code,course_name,department,credits,Prerequisites,section,days,start,end,capacity,enrolled,course_status:'Active'};
  if(!course_name.startsWith('Calculus'))return [base];
  return DISCUSSIONS[section].map(([code,discussionDays,discussionStart,discussionEnd,discussionCapacity,discussionEnrolled])=>({
    ...base,id:`${base.id}-${code}`,section:`${section} + ${code}`,
    lecture:{section,days,start,end,capacity,enrolled},
    discussion:{section:code,lecture:section,days:discussionDays,start:discussionStart,end:discussionEnd,capacity:discussionCapacity,enrolled:discussionEnrolled}
  }));
}));
function meetingsFor(s){return s.lecture?[{...s.lecture,kind:'Lecture'},{...s.discussion,kind:'Discussion'}]:[{...s,kind:'Section'}];}
function hasSeats(s){return meetingsFor(s).every(m=>m.enrolled<m.capacity);}
function meetingsOverlap(a,b){return a.days.some(d=>b.days.includes(d))&&a.start<b.end&&b.start<a.end;}
function validateSchedule(selected) {
  const errors=[];
  if(!selected.length) errors.push({ids:[],message:'Select at least one saved section to build your schedule.'});
  selected.forEach(s=>{
    if(s.Prerequisites && !STUDENT.completed.includes(s.Prerequisites)) errors.push({ids:[s.id],message:`${s.course_code} ${s.section}: prerequisite ${s.Prerequisites} has not been completed.`});
    meetingsFor(s).forEach(m=>{if(m.enrolled>=m.capacity)errors.push({ids:[s.id],message:`${s.course_code} ${m.kind.toLowerCase()} ${m.section} is full. Choose another section.`});});
    if(s.lecture&&(!s.discussion||s.discussion.lecture!==s.lecture.section||!s.discussion.section.startsWith(s.lecture.section)))errors.push({ids:[s.id],message:`${s.course_code}: choose a discussion belonging to lecture ${s.lecture.section}.`});
    const meetings=meetingsFor(s);
    if(meetings.length>1&&meetingsOverlap(meetings[0],meetings[1]))errors.push({ids:[s.id],overlap:true,message:`${s.course_code}: lecture and discussion times overlap.`});
  });
  selected.forEach((a,i)=>selected.slice(i+1).forEach(b=>{
    if(a.CourseID===b.CourseID)errors.push({ids:[a.id,b.id],message:`${a.course_code}: select only one section. Sections ${a.section} and ${b.section} are both selected.`});
    if(meetingsFor(a).some(am=>meetingsFor(b).some(bm=>meetingsOverlap(am,bm))))errors.push({ids:[a.id,b.id],overlap:true,message:`${a.course_code} ${a.section} overlaps with ${b.course_code} ${b.section}. Choose another section.`});
  }));
  return errors;
}
if(typeof module!=='undefined')module.exports={STUDENT,SECTIONS,validateSchedule,meetingsFor,hasSeats};
