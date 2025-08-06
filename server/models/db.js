const { Pool } = require("pg");
require('dotenv').config();
const  {MongoClient} = require('mongodb');
const mongoose = require('mongoose');


const pool = new Pool({
    user: "shanmukasagar",
    host: "ep-red-grass-a1ch12cb-pooler.ap-southeast-1.aws.neon.tech" ,
    database: "research_forms",
    password: "NIMSforms@123",
    port: 5432,
    ssl: { rejectUnauthorized: false }
});


let client;
let isConnected = false;
const uri = process.env.MONGO_URI || "mongodb+srv://shanmukasagar:sagar%4005@cluster0.3bton.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
const dbName = process.env.WAYPOINT || "NIMS_Forms";

client = new MongoClient(uri, { }); // Create mongoclient

async function connectToMongo() {
    try {
        if(!isConnected) {
            await client.connect();
            isConnected = true;
            console.log('Connected to MongoDB');
        } else {
            console.log('Connection is already active');
        }
    } catch (error) {
        console.error('Error connecting to MongoDB:', error.message);
        isConnected = false;
        throw error; // Throw error to indicate failure to connect
    }
}

const getDB = () => {
    if(!client){
        throw new Error('MongoDB client is not connected');
    }
    else{
        return client.db(dbName);
    }
};

const connectToMongoose = async () => {
    const baseUri = process.env.MONGO_URI;

    // 🔐 Append DB name manually if not included in URI
    const dbName = process.env.WAYPOINT;
    const finalUri = baseUri.includes(`/${dbName}`)
        ? baseUri
        : baseUri.replace('.net/', `.net/${dbName}`);

    try {
        await mongoose.connect(finalUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        });
        console.log(`✅ Connected to MongooseDB: ${dbName}`);
    } catch (err) {
        console.error('❌ MongooseDB connection error:', err.message);
        throw err;
    }
};

module.exports = { 
    connectToMongo,  connectToMongoose, 
    getDB,
    pool,
    
};
