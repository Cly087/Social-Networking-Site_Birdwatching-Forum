import express from 'express';
import bodyParser from 'body-parser';
import session from 'express-session';
import { MongoClient, ServerApiVersion } from "mongodb";
import 'dotenv/config';

const app = express();

app.use(bodyParser.json());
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

// Register user
app.post('/M01088472/users', async (req, res) => {
    const newUser = req.body;

    console.log("Data received: " + JSON.stringify(newUser));

    if (!newUser.email || !newUser.password) {
        res.send({
            error: true,
            message: "New user must have email and password"
        });
        return;
    }

    try {
        await insertOne(newUser);

        res.send({
            registration: true,
            email: newUser.email
        });

    } catch (error) {
        console.error(error);

        res.send({
            error: true,
            message: "Registration failed"
        });
    }
});

// Login user
app.post('/M01088472/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.send({
                error: true,
                login: false,
                message: 'Email and password are required.'
            });
        }

        const user = await collection.findOne({ email });

        if (!user || user.password !== password) {
            res.send({
                error: true,
                login: false,
                message: 'Username or password is incorrect.'
            });
        }

        req.session.email = user.email;
        res.send({ login: true, email: user.email });
    } catch (err) {
        console.error('Login error:', err);

        res.send({
            error: true,
            login: false,
            message: 'Server error during login.'
        });
    }
});

app.get('/M01088472/login', (req, res) => {
    if (!req.session.email) {
        return res.json({ login: false });
    }

    return res.json({ login: true, email: req.session.email });
});

// Logout user
app.delete('/M01088472/login', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            res.send({ error: true, message: 'Logout failed.' });
        }
        res.clearCookie('connect.sid');
        res.json({ error: false, message: 'Logged out.' });
    });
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