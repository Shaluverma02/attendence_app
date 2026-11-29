const {studentAnnouncements}=require('../services/announcementAudience');
const router = require('express').Router();
const mongoose = require('mongoose');
const multer = require('multer');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { protect, admin } = require('../middleware/authMiddleware');
const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const Settings = require('../models/Settings');
const Leave = require('../models/LeaveRequest');
const Notification = require('../models/Notification');
const Announcement = require('../models/Announcement');
const audit = require('../services/audit');
const { isSunday } = require('../utils/holidays');
const { attendanceDay } = require('../utils/attendanceTime');
const { buildRangeAttendance } = require('../utils/monthlyAttendance');
const { attendanceTarget } = require('../utils/attendanceTarget');
const { markAutomaticAbsences } = require('../services/autoAbsent');
const wrap = fn => async (req,res) => { try { await fn(req,res); } catch (error) { console.error('Portal:', error.message); res.status(error.code === 11000 ? 409 : error.status || 500).json({ message: error.code === 11000 ? 'An active request already overlaps these dates.' : error.status ? error.message : 'Could not complete this action. Please retry.' }); } };
const fail = (message,status=400) => { const error = new Error(message);error.status=status;throw error; };
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime()) && new Date(value).toISOString().slice(0,10) === value;
const datesBetween = (start,end) => {const dates=[];for(let date=new Date(start);date<=new Date(end);date=new Date(date.getTime()+86400000))dates.push(date.toISOString().slice(0,10));return dates;};
const profile = async req => {if(req.user.role!=='student')fail('Student access required',403);const student=await Student.findOne({userId:req.user._id});if(!student)fail('Student profile not found',404);return student;};
const notify = (userId,key,title,message,link) => Notification.updateOne({userId,key},{$set:{title,message,link},$setOnInsert:{userId,key}},{upsert:true});
router.use(protect);

router.get('/holidays',wrap(async(req,res)=>{await profile(req);const today=attendanceDay().date;const end=new Date(new Date(`${today}T00:00:00Z`).getTime()+90*86400000).toISOString().slice(0,10);const holidays=await Holiday.find({date:{$gte:today,$lte:end}}).lean();const map=new Map(holidays.map(item=>[item.date,{date:item.date,reason:item.reason,type:'Manual'}]));for(const date of datesBetween(today,end))if(isSunday(date)&&!map.has(date))map.set(date,{date,reason:'Sunday holiday',type:'Weekly'});res.json([...map.values()].sort((a,b)=>a.date.localeCompare(b.date)));}));

router.get('/target',wrap(async(req,res)=>{const student=await profile(req);await markAutomaticAbsences();const today=attendanceDay().date;const from=`${today.slice(0,7)}-01`;const [records,holidays,settings]=await Promise.all([Attendance.find({studentId:student._id,date:{$gte:new Date(`${from}T00:00:00+05:30`),$lt:attendanceDay().end}}).lean(),Holiday.find({date:{$gte:from,$lte:today}}).lean(),Settings.findOne({key:'global_settings'}).lean()]);const row=buildRangeAttendance(from,today,[student],records,holidays).rows[0];const target=req.query.target===undefined?(settings?.minAttendancePercentage??75):Number(req.query.target);if(!Number.isFinite(target)||target<=0||target>100)fail('Target must be between 1 and 100.');res.json({...attendanceTarget(row.totalPresent,row.totalPresent+row.totalAbsent+row.totalLeave,target),startDate:from,endDate:today});}));

router.get('/leaves',wrap(async(req,res)=>{const student=await profile(req);res.json(await Leave.find({studentId:student._id}).sort({createdAt:-1}).lean());}));
router.post('/leaves',wrap(async(req,res)=>{const student=await profile(req);const {startDate,endDate,reason}=req.body;if(!validDate(startDate)||!validDate(endDate)||startDate>endDate||new Date(endDate)-new Date(startDate)>30*86400000||typeof reason!=='string'||!reason.trim()||reason.trim().length>1000)fail('Provide valid dates (up to 31 days) and a reason of 1–1000 characters.');if(startDate<student.createdAt.toISOString().slice(0,10))fail('Leave cannot start before enrollment.');if(await Leave.exists({studentId:student._id,status:{$in:['Pending','Processing','Approved']},startDate:{$lte:endDate},endDate:{$gte:startDate}}))fail('An active leave request already overlaps these dates.',409);const leave=await Leave.create({studentId:student._id,startDate,endDate,reason:reason.trim(),activeDates:datesBetween(startDate,endDate)});res.status(201).json(leave);}));
router.get('/admin/leaves',admin,wrap(async(req,res)=>{res.json(await Leave.find().populate({path:'studentId',select:'userId rollNumber branch',populate:{path:'userId',select:'name email'}}).sort({createdAt:-1}).lean());}));
router.patch('/admin/leaves/:id',admin,wrap(async(req,res)=>{
  const {status,decisionReason}=req.body;
  if(!mongoose.isValidObjectId(req.params.id)||!['Approved','Rejected'].includes(status)||typeof decisionReason!=='string'||!decisionReason.trim()||decisionReason.trim().length>1000)fail('Choose approve/reject and provide a review reason.');
  const request=await Leave.findOneAndUpdate({_id:req.params.id,status:'Pending'},{$set:{status:'Processing'}},{new:true});if(!request)fail('Request not found or already reviewed.',409);
  try {
    const student=await Student.findById(request.studentId);if(!student)fail('Student no longer exists',404);
    if(status==='Approved') {
      const holidays=await Holiday.find({date:{$gte:request.startDate,$lte:request.endDate}}).lean();const excluded=new Set(holidays.map(item=>item.date));
      for(const date of datesBetween(request.startDate,request.endDate)) {
        if(isSunday(date)||excluded.has(date))continue;
        const start=new Date(`${date}T00:00:00+05:30`);const end=new Date(start.getTime()+86400000);
        const existing=await Attendance.findOne({studentId:student._id,date:{$gte:start,$lt:end}});
        if(existing) {if(['Present','Late'].includes(existing.status))continue;existing.status='Leave';existing.markedBy='ADMIN_MANUAL';existing.overrideReason=`Approved leave: ${request.reason}`;await existing.save();}
        else await Attendance.create({studentId:student._id,date:start,status:'Leave',markedBy:'ADMIN_MANUAL',overrideReason:`Approved leave: ${request.reason}`});
      }
    }
    request.status=status;request.active=status==='Approved';request.decisionReason=decisionReason.trim();request.reviewedBy=req.user._id;request.reviewedAt=new Date();await request.save();
    await audit(req.user._id, 'LEAVE_REVIEWED', 'LeaveRequest', request._id, request.decisionReason, { status: 'Pending' }, { status });
    await notify(student.userId,`leave:${request._id}`,`Leave ${status.toLowerCase()}`,`${request.startDate} to ${request.endDate}: ${request.decisionReason}`,'/student/leaves');
    res.json(request);
  } catch(error) {if(request.status==='Processing')await Leave.updateOne({_id:request._id,status:'Processing'},{$set:{status:'Pending'}});throw error;}
}));

router.get('/notifications',wrap(async(req,res)=>{
  const student=await profile(req);await markAutomaticAbsences();const today=attendanceDay().date;const from=`${today.slice(0,7)}-01`;
  const [records,holidays,settings,decisions]=await Promise.all([Attendance.find({studentId:student._id,date:{$gte:new Date(`${from}T00:00:00+05:30`),$lt:attendanceDay().end}}).lean(),Holiday.find({date:{$gte:today}}).sort({date:1}).limit(30).lean(),Settings.findOne({key:'global_settings'}).lean(),Leave.find({studentId:student._id,status:{$in:['Approved','Rejected']}}).lean()]);
  const monthHolidays=await Holiday.find({date:{$gte:from,$lte:today}}).lean();const row=buildRangeAttendance(from,today,[student],records,monthHolidays).rows[0];const threshold=settings?.minAttendancePercentage??75;
  if(row.percentage!==null&&row.percentage<threshold)await notify(req.user._id,`low:${today.slice(0,7)}`,'Attendance below target',`Your attendance is ${row.percentage}% this month. Target: ${threshold}%.`,'/student/target');
  else await Notification.deleteOne({userId:req.user._id,key:`low:${today.slice(0,7)}`});
  for(const holiday of holidays)await notify(req.user._id,`holiday:${holiday._id}:${holiday.updatedAt.getTime()}`,'Upcoming holiday',`${holiday.date}: ${holiday.reason}`,'/student/holidays');
  for(const leave of decisions)await notify(req.user._id,`leave:${leave._id}`,`Leave ${leave.status.toLowerCase()}`,`${leave.startDate} to ${leave.endDate}: ${leave.decisionReason}`,'/student/leaves');
  const announcements = await Announcement.find(studentAnnouncements(student.classId)).sort({createdAt:-1}).limit(50).lean();
  for(const item of announcements)await notify(req.user._id, "announcement:"+item._id, item.title, item.body, '/student/announcements');
  res.json(await Notification.find({userId:req.user._id}).sort({createdAt:-1}).limit(100).lean());
}));
router.patch('/notifications/:id/read',wrap(async(req,res)=>{if(!mongoose.isValidObjectId(req.params.id))fail('Invalid notification');const item=await Notification.findOneAndUpdate({_id:req.params.id,userId:req.user._id},{$set:{readAt:new Date()}},{new:true});if(!item)fail('Notification not found',404);res.json(item);}));

router.put('/password',wrap(async(req,res)=>{await profile(req);const {currentPassword,newPassword}=req.body;if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8||newPassword.length>128)fail('Provide your current password and a new password of 8–128 characters.');const user=await User.findById(req.user._id);if(!await user.matchPassword(currentPassword))fail('Current password is incorrect',400);user.password=newPassword;await user.save();res.json({message:'Password updated successfully.'});}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:1}}).single('profileImage');
router.post('/photo',(req,res,next)=>upload(req,res,error=>error?res.status(400).json({message:'Upload one JPG, PNG or WebP image up to 2 MB.'}):next()),wrap(async(req,res)=>{
  await profile(req);const bytes=req.file?.buffer;if(!bytes)fail('Choose a profile image.');
  const png=bytes.length>8&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));const jpg=bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;const webp=bytes.length>12&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';if(!png&&!jpg&&!webp)fail('Only JPG, PNG or WebP images are supported.');
  const filename=`profile-${req.user._id}-${crypto.randomUUID()}.${png?'png':jpg?'jpg':'webp'}`;const dir=path.join(__dirname,'../uploads');await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,filename),bytes);await User.updateOne({_id:req.user._id},{$set:{profileImage:`/uploads/${filename}`}});res.json({profileImage:`/uploads/${filename}`});
}));
module.exports=router;
