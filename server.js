import express from 'express';
import session from 'express-session';
import { MongoClient, ServerApiVersion, ObjectId } from "mongodb";
import 'dotenv/config';

const app = express();

app.use(express.json());
app.use(express.static('public'));

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        cookie: { maxAge: 60000 },
        resave: false,
        saveUninitialized: true
    })
);

const connectionURI = process.env.MONGODB_URI;
const client = new MongoClient(connectionURI, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: false,
        deprecationErrors: true,
    }
});

const database = client.db("cst2120");
const collection = database.collection("users");

async function insertOne(newUser) {
    const result = await collection.insertOne(newUser);
    console.log(result);
    return result;
}

app.post('/M01088472/users', async (request, response) => {
    const newUser = request.body;

    console.log("Data received: " + JSON.stringify(newUser));

    if (!newUser.email || !newUser.password) {
        response.send({
            error: true,
            message: "New user must have email and password"
        });
        return;
    }

    try {
        await insertOne(newUser);

        response.send({
            registration: true,
            email: newUser.email
        });

    } catch (error) {
        console.error(error);

        response.status(500).send({
            error: true,
            message: "Registration failed"
        });
    }
});

async function startServer() {
    try {
        await client.connect();

        console.log("Connected to MongoDB");

        app.listen(8080);
        console.log("Listening on http://localhost:8080.");

    } catch (error) {
        console.error("MongoDB connection failed:", error);
    }
}

startServer();