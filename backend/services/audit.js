const Audit=require('../models/AuditLog');
module.exports=(actorId,action,entityType,entityId,reason,before,after)=>Audit.create({actorId,action,entityType,entityId:String(entityId),reason,before,after});
