import mongoose from "mongoose";

async function connectDB() {
    try {
        const conn = await mongoose.connect("mongodb+srv://root:root2001@cluster0.9xyqh7h.mongodb.net/?appName=Cluster0");

        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.log(error);
        process.exit(1);
    }
}


export default connectDB;