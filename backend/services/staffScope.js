const SchoolClass=require('../models/SchoolClass');
const Student=require('../models/Student');
const mongoose=require('mongoose');
const fail=(message,status=400)=>{const error=new Error(message);error.status=status;throw error;};
const staff=(req,res,next)=>['admin','teacher'].includes(req.user?.role)?next():res.status(403).json({message:'Staff access required'});
async function classFilter(user,classId){
  if(classId&&!mongoose.isValidObjectId(classId))fail('Invalid class');
  if(user.role==='admin')return classId?{classId}:{};
  const classes=await SchoolClass.find({teacherIds:user._id}).select('_id').lean();const ids=classes.map(item=>item._id);
  if(classId&&!ids.some(id=>String(id)===String(classId)))fail('This class is not assigned to you',403);
  return {classId:classId||{$in:ids}};
}
async function allowedStudents(user,ids){if(!Array.isArray(ids)||!ids.length||ids.length>300||ids.some(id=>!mongoose.isValidObjectId(id)))fail('Choose 1–300 valid students.');const unique=[...new Set(ids.map(String))];const students=await Student.find({_id:{$in:unique},...await classFilter(user)}).select('_id userId classId').lean();if(students.length!==unique.length)fail('One or more students are not accessible to you',403);return students;}
module.exports={staff,classFilter,allowedStudents,fail};
