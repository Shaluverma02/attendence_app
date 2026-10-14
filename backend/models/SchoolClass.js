const mongoose=require('mongoose');
const schema=new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:100},section:{type:String,required:true,trim:true,maxlength:50},
  branch:{type:String,required:true,trim:true,maxlength:100},course:{type:String,required:true,trim:true,maxlength:100},semester:{type:String,required:true,trim:true,maxlength:20},
  teacherIds:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}],
},{timestamps:true});
schema.index({name:1,section:1},{unique:true});
module.exports=mongoose.model('SchoolClass',schema);
