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
    ['A',['Mon','Wed','Fri'],540,590,45,34],['B',['Mon','Wed','Fri'],660,710,45,39],['C',['Tue','Thu'],780,860,40,36]]],
  ['28101','ENGL 281','Intermediate Expository Writing','English',5,'ENGL 131',[
    ['A',['Tue','Thu'],660,710,25,19],['B',['Mon','Wed'],810,860,25,25]]],
  ['18001','INFO 180','Introduction to Data Science','Informatics',4,'',[
    ['A',['Mon','Wed','Fri'],960,1010,60,42]]]
];
const SECTIONS = COURSES.flatMap(([CourseID,course_code,course_name,department,credits,Prerequisites,sections])=>sections.map(([section,days,start,end,capacity,enrolled])=>({id:`${course_code.replace(' ','-')}-${section}`,CourseID,course_code,course_name,department,credits,Prerequisites,section,days,start,end,capacity,enrolled,course_status:'Active'})));
function validateSchedule(selected) {
  const errors=[];
  if(!selected.length) errors.push({ids:[],message:'Select at least one saved section to build your schedule.'});
  selected.forEach(s=>{
    if(s.Prerequisites && !STUDENT.completed.includes(s.Prerequisites)) errors.push({ids:[s.id],message:`${s.course_code} ${s.section}: prerequisite ${s.Prerequisites} has not been completed.`});
    if(s.enrolled>=s.capacity) errors.push({ids:[s.id],message:`${s.course_code} ${s.section} is full. Choose a section with available seats.`});
  });
  selected.forEach((a,i)=>selected.slice(i+1).forEach(b=>{
    if(a.CourseID===b.CourseID)errors.push({ids:[a.id,b.id],message:`${a.course_code}: select only one section. Sections ${a.section} and ${b.section} are both selected.`});
    if(a.days.some(d=>b.days.includes(d)) && a.start<b.end && b.start<a.end)errors.push({ids:[a.id,b.id],overlap:true,message:`${a.course_code} ${a.section} overlaps with ${b.course_code} ${b.section}. Choose a different section or remove one from your schedule.`});
  }));
  return errors;
}
if(typeof module!=='undefined')module.exports={STUDENT,SECTIONS,validateSchedule};
