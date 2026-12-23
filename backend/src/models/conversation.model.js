import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  userId: {type:String, required:true},
  interview: {topic:String, difficulty:String, finished:Boolean},
  title: String,
  continuation: {type:new mongoose.Schema({action:String,language:String},{_id:false})},
  problem: {type:mongoose.Schema.Types.ObjectId, ref:'Problem'},
  level: {type:Number, default:0},
  messages: [{_id:false, role:String, content:String}]
}, {timestamps:true, optimisticConcurrency:true})
schema.index({userId:1, updatedAt:-1})
export default mongoose.model('Conversation', schema)
