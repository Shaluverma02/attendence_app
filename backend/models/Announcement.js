const mongoose=require('mongoose');
const schema=new mongoose.Schema({title:{type:String,required:true,maxlength:150},body:{type:String,required:true,maxlength:3000},audience:{type:String,enum:['students','teachers','all'],default:'students'},classId:{type:mongoose.Schema.Types.ObjectId,ref:'SchoolClass',default:null},createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true}},{timestamps:true});
module.exports=mongoose.model('Announcement',schema);
