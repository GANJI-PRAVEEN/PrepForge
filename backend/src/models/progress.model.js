import mongoose, { Schema } from "mongoose";


const progressModel = new Schema({
    topicId:{
        type:String,
        required:true
    },

    userId:{
        type:String,
        required:true
    },
    problemId:{
        type:String,
        required:true
    },
    sheetId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Sheet"
    },

    solvedAt:Date,
    status:{
        type:String,
        enum:['solved','unsolved'],
        default:'unsolved'
    }
});


progressModel.index({userId:1,status:1})

export default mongoose.model("Progress",progressModel);
