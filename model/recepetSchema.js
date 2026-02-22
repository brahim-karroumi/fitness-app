import mongoose from "mongoose";

const recepetSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        enum: ["breakfast", "lunch", "dinner"],
        message: "Description must be either breakfast, lunch, or dinner"
    },
    coachId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Coach",
        required: true
    }

}, { timestamps: true })

const Recepet = mongoose.model("Recepet", recepetSchema);

export default Recepet;