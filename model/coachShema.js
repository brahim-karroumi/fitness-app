import mongoose from "mongoose";

const coachShema = new mongoose.Schema({
    name: {
        type: String,
        min: 3,
        max: 10,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: false
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    }
})

const Coach = mongoose.model("Coach", coachShema);

export default Coach;


//isGrant