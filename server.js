import express from 'express';
import bodyParser from 'body-parser';
import session from 'express-session';
import { MongoClient, ServerApiVersion } from "mongodb";
import 'dotenv/config';

const app = express();

app.use(bodyParser.json());
app.use('/M01088472', express.static('public'));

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
        return res.send({
            error: true,
            message: "New user must have email and password"
        });
    }

    try {
        await collection.insertOne(newUser);

        return res.send({
            registration: true,
            email: newUser.email
        });
    } catch (error) {
        console.error(error);
        return res.send({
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
            return res.send({
                error: true,
                login: false,
                message: 'Email and password are required.'
            });
        }

        const user = await collection.findOne({ email });

        if (!user || user.password !== password) {
            return res.send({
                error: true,
                login: false,
                message: 'Username or password is incorrect.'
            });
        }

        req.session.email = user.email;
        return res.send({ login: true, email: user.email });
    } catch (err) {
        console.error('Login error:', err);
        return res.send({
            error: true,
            login: false,
            message: 'Server error during login.'
        });
    }
});

// Check login status
app.get('/M01088472/login', (req, res) => {
    if (!req.session.email) {
        return res.send({ login: false });
    }

    return res.send({ login: true, email: req.session.email });
});

// Logout user
app.delete('/M01088472/login', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.send({ error: true, message: 'Logout failed.' });
        }
        res.clearCookie('connect.sid');
        return res.json({ error: false, message: 'Logged out.' });
    });
});


app.get('/', (req, res) => {
    res.redirect('/M01088472/');
});

app.get('/M01088472/*', (req, res) => {
    res.sendFile('index.html', { root: 'public' });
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