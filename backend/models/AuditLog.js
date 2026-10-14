const mongoose=require('mongoose');
const schema=new mongoose.Schema({actorId:{type:mongoose.Schema.Types.ObjectId,ref:'User'},action:{type:String,required:true},entityType:String,entityId:String,reason:String,before:mongoose.Schema.Types.Mixed,after:mongoose.Schema.Types.Mixed},{timestamps:true});
schema.index({createdAt:-1});
module.exports=mongoose.model('AuditLog',schema);
