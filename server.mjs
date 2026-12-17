import express from 'express';
import bodyParser from 'body-parser';
import session from 'express-session';
import { MongoClient, ServerApiVersion } from "mongodb";
import 'dotenv/config';

const app = express();

function configureMiddleware() {
    app.use(bodyParser.json());
    app.use('/M01088472', express.static('public'));

    app.use(
        session({
            secret: process.env.SESSION_SECRET,
            cookie: { maxAge: 24 * 60 * 60 * 1000 },
            resave: false,
            saveUninitialized: true
        })
    );
}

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
const contents = database.collection("contents");

function escapeRegex(query) {
    return query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function registerAccountRoutes() {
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

    app.get('/M01088472/users', async (req, res) => {
        const query = String(req.query.q ?? '').trim().slice(0, 100);

        if (!query) {
            return res.json({ error: false, users: [] });
        }

        try {
            const currentUser = req.session.email
                ? await collection.findOne(
                    { email: req.session.email },
                    { projection: { _id: 1, followingIds: 1 } }
                )
                : null;
            const escapedQuery = escapeRegex(query);
            const filter = {
                $or: [
                    { username: { $regex: escapedQuery, $options: 'i' } },
                    { name: { $regex: escapedQuery, $options: 'i' } }
                ]
            },
            { projection: { username: 1, name: 1 } }
        ).limit(20).toArray();

        return res.json({
            error: false,
            users: users.map((user) => ({
                id: user._id.toString(),
                username: user.username || '',
                name: user.name || ''
            }))
        });
    } catch (error) {
        console.error('User search error:', error);
        return res.send({
            error: true,
            message: 'Users could not be searched. Please try again.'
        });
    }
    });
}

function registerSessionRoutes() {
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

    app.get('/M01088472/login', (req, res) => {
        if (!req.session.email) {
            return res.send({ login: false });
        }

        return res.send({ login: true, email: req.session.email });
    });

    app.delete('/M01088472/login', (req, res) => {
        req.session.destroy((err) => {
            if (err) {
                return res.send({ error: true, message: 'Logout failed.' });
            }
            res.clearCookie('connect.sid');
            return res.json({ error: false, message: 'Logged out.' });
        });
    });
}

function registerContentRoutes() {
    app.post('/M01088472/contents', async (req, res) => {
        if (!req.session.email) {
            return res.send({
                error: true,
                message: 'Please log in to create a post.'
            });
        }

        const title = req.body.title;
        const body = req.body.body;

        if (!title || !body) {
            return res.send({
                error: true,
                message: 'A title and post body are required.'
            });
        }

        const trimmedTitle = title.trim();
        const trimmedBody = body.trim();

        if (!trimmedTitle || !trimmedBody || trimmedTitle.length > 120 || trimmedBody.length > 2000) {
            return res.send({
                error: true,
                message: 'Title must be 1-120 characters and post body must be 1-2000 characters.'
            });
        }

        try {
            const user = await collection.findOne(
                { email: req.session.email },
                { projection: { username: 1, name: 1 } }
            );

            if (!user) {
                return res.send({
                    error: true,
                    message: 'Your account could not be found. Please log in again.'
                });
            }

            const createdAt = new Date();
            const post = {
                title: trimmedTitle,
                body: trimmedBody,
                authorId: user._id,
                author: {
                    username: user.username,
                    name: user.name
                },
                createdAt
            };
            const result = await contents.insertOne(post);

            return res.send({
                error: false,
                message: 'Post published successfully.',
                content: {
                    id: result.insertedId.toString(),
                    body: trimmedBody,
                    authorId: user._id.toString()
                }
            });
        } catch (error) {
            console.error('Post creation error:', error);
            return res.send({
                error: true,
                message: 'Post could not be saved. Please try again.'
            });
        }
    });

    app.get('/M01088472/contents', async (req, res) => {
        if (!req.session.email) {
            return res.send({
                error: true,
                message: 'Please log in to view posts.'
            });
        }

        const query = String(req.query.q ?? '').trim().slice(0, 100);

        try {
            const filter = {};
            if (query) {
                const escapedQuery = escapeRegex(query);
                filter.$or = [
                    { title: { $regex: escapedQuery, $options: 'i' } },
                    { body: { $regex: escapedQuery, $options: 'i' } }
                ];
            }

            const posts = await contents.find(filter).sort({ createdAt: -1 }).toArray();

            const formattedPosts = posts.map((post) => ({
                id: post._id.toString(),
                title: post.title,
                body: post.body,
                authorId: post.authorId?.toString(),
                author: post.author,
                createdAt: post.createdAt
            }));

            return res.json({
                error: false,
                contents: formattedPosts
            });
        } catch (error) {
            console.error('Post retrieval error:', error);
            return res.send({
                error: true,
                message: 'Posts could not be loaded. Please try again.'
            });
        }
    });
}

function registerPageRoutes() {
    app.get('/', (req, res) => {
        res.redirect('/M01088472/');
    });

    app.get('/M01088472/*', (req, res) => {
        res.sendFile('index.html', { root: 'public' });
    });
}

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

configureMiddleware();
registerAccountRoutes();
registerSessionRoutes();
registerContentRoutes();
registerPageRoutes();
startServer();