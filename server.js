var express = require("express");
var path = require("path");
var crypto = require("crypto"); //Thank you Tiffany Or Elle, whoever made this -Ty
var {MongoClient} = require("mongodb");
var app = express();

app.use(express.urlencoded({extended: true}));
app.use(express.json());

//////////////////////Get Methods Below
app.get("/", (req, res) =>{
    res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/createUser", (req, res) => {
    res.sendFile(path.join(__dirname, "createUser.html"));
});

// send the source code
app.get("/source.js", (req, res) => {
    res.sendFile(path.join(__dirname, "source.js"))
});

// send the css
app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "style.css"))
});

// sends gameList which is everygame with its average rating
app.get("/gameList", async(req, res) => {
    var games = await findPromiseMany('Games', {});
    var reviews = await findPromiseMany('Reviews', {});
    for(var i = 0; i < games.length; i++){
        averageRating(games[i], reviews);
    }
    res.json(games);
});

// every review for one game
app.get("/gameReviews", async (req, res) =>{
    var gameId = Number(req.query.gameId);
    var reviews = await findPromiseMany('Reviews', {gameId: gameId});
    res.json(reviews.map(r => ({username: r.username, rating: r.rating, text: r.text})));
});

//////////////////////Post Methods Below
// send the login page via POST-----------This took so long to debug -_-
app.post("/", async (req, res) => { // Checks if username and password matches
    var {username, password} = req.body || {};
    username = (username || "").trim().toLowerCase();
    if(!username || !password){
        return res.sendFile(path.join(__dirname, "loginFailed.html"));
    }
    var user = await findPromise('Users', {username: username});
    if(!user || !verifyPassword(password, user.password)){
        return res.sendFile(path.join(__dirname, "loginFailed.html"));
    }
    sendHome(res, user);
});

// send the createUser via POST-----------This took so long to debug -_-
app.post("/createUser", async (req, res) => { //stores the username and password into the database
    var {username, password, role} = req.body || {};
    username = (username || "").trim().toLowerCase();

    if(!username || !password || !role){
        return res.sendFile(path.join(__dirname, "createUserEmpty.html"));
    }
    var newUser = [{
        username: username,
        password: hashPassword(password),
        role: role,
        restricted: false
    }];
    var inserted = await insertPromiseMany('Users', newUser, 'username');
    if(inserted === 0){
        return res.sendFile(path.join(__dirname, "createUserTaken.html"));
    }
    res.sendFile(path.join(__dirname, "userCreated.html"))
});

// send home
app.post("/home", async (req, res) => {
    var user = await getRequestUser(req);
    sendHome(res, user);
});

// send games
app.post("/game", async (req, res) => {
    var user = await getRequestUser(req);
    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "gameAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "game.html"))
});

// send gameLibrary
app.post("/gameLibrary", async (req, res) => {
    var user = await getRequestUser(req);
    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "gameLibraryAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "gameLibrary.html"))
});

// send review
app.post("/review", async (req, res) => {
    var user = await getRequestUser(req);
    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "reviewAdmin.html"));
    }
    if (user.restricted) {
        return res.sendFile(path.join(__dirname, "restricted.html"));
    }
    res.sendFile(path.join(__dirname, "review.html"));
});

// used by loadUserProfile() in source.js
app.post("/getUser", async (req, res) =>{
    var user = await getRequestUser(req);
    if(!user){
        return res.json({});
    }
    res.json(user);
});

// retrieves one user's reviews with the game title used by loadUserReviews()
app.post("/userReviews", async (req, res) => {
    var user = await getRequestUser(req);
    if(!user){
        return res.json([]);
    }
    var reviews = await findPromiseMany('Reviews', {username: user.username});
    res.json(await attachTitles(reviews));
});

// retrieves one game with its average rating used by LoadGameInfo()
app.post("/gameInfo", async (req, res) =>{
    var gameId = Number((req.body || {}).gameId);
    var game = await findPromise('Games', {gameId: gameId});
    if(!game){
        return res.status(404).json({});
    }
    var reviews = await findPromiseMany('Reviews', {gameId: gameId});
    averageRating(game, reviews);
    res.json(game);
});

// send submit review
// One review per user per game; a second submit edits the old review
app.post("/submitReview", async (req, res) => {
    var user = await getRequestUser(req);
    if(!user){
        return res.sendFile(path.join(__dirname, "login.html"));
    }
    if(user.restricted){
        return res.sendFile(path.join(__dirname, "restricted.html"));
    }
    var body = req.body || {};
    var gameId = Number(body.gameId);
    var rating = Number(body.rating);
    var text = String(body.text || "").trim();
    if(body.gameId === "" || body.gameId === null){
        return res.send(`<!DOCTYPE html>
        <html>
            <head>
                <link rel="stylesheet" href="style.css">
                <script src="source.js"></script>
            </head>
            <body>
                <p>Please pick a game.</p>
            <button onclick="sendReq('review')">Back to Review</button>
            </body>
        </html>`);
    }
    if(!Number.isInteger(rating) || rating < 1 || rating > 5){
        return res.send(`<!DOCTYPE html>
        <html>
            <head>
                <link rel="stylesheet" href="style.css">
                <script src="source.js"></script>
            </head>
            <body>
                <p>Please pick a rating from 1 to 5.</p>
            <button onclick="sendReq('review')">Back to Review</button>
            </body>
        </html>`);
    }
    var game = await findPromise('Games', {gameId: gameId});
    if(!game){
        return res.send(`<!DOCTYPE html>
        <html>
            <head>
                <link rel="stylesheet" href="style.css">
                <script src="source.js"></script>
            </head>
            <body>
                <p>That Game doesn't exist.</p>
            <button onclick="sendReq('home')">Back to Home</button>
            </body>
        </html>`);
    }
    var existing = await findPromise('Reviews', {username: user.username, gameId: gameId});
    if(existing){
        await updatePromise('Reviews', {revId: existing.revId}, {$set: {rating: rating, text: text}});
    }else{
        var revId = await getNextId('Reviews', 'revId');
        await insertPromiseMany('Reviews', [{
            revId: revId,
            username: user.username,
            gameId: gameId,
            rating: rating,
            text: text
        }], 'revId');
    }
    if (checkAdmin(user)) {
        return res.sendFile(path.join(__dirname, "submitReviewAdmin.html"))
    }
    res.sendFile(path.join(__dirname, "submitReview.html"))
});

// reacts to the function deleteUserReview basically user deletes one of their own reviews
app.post("/deleteReview", async (req, res) => {
    var user = await getRequestUser(req);
    if(!user){
        return res.sendFile(path.join(__dirname, "login.html"));
    }
    var gameId = Number((req.body || {}).gameId);
    await deletePromiseMany('Reviews', {username: user.username, gameId: gameId});
    sendHome(res, user);
});

//// Admin only tabs
// sends the Manage Games html as /adminGames
app.post("/adminGames", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    return res.sendFile(path.join(__dirname, "manageGames.html"));
});

// sends the Manage Reviews html as /adminReviews
app.post("/adminReviews", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    return res.sendFile(path.join(__dirname, "manageReviews.html"));
});

// sends the Manage Users html as /adminUsers
app.post("/adminUsers", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    return res.sendFile(path.join(__dirname, "manageUsers.html"));
});

// every user, without password 
app.post("/userList", async (req, res) => {
    if(!(await requireAdmin(req, res, true))) return;
    var users = await findPromiseMany('Users', {});
    res.json(users);
});

// sends every review with its game title used in loadManageReviews()
app.post("/allReviews", async (req, res) =>{
    if(!(await requireAdmin(req, res, true))) return;
    var reviews = await findPromiseMany('Reviews', {});
    res.json(await attachTitles(reviews));
});

app.post("/addGame", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    var body = req.body || {};
    var title = String(body.title || "").trim();
    if(title){
        var gameId = await getNextId('Games', 'gameId');
        await insertPromiseMany('Games', [{
            gameId: gameId,
            title: title,
            genre: String(body.genre || "").trim(),
            description: String(body.description || "").trim()
        }], 'gameId');
    }
    res.sendFile(path.join(__dirname, "manageGames.html"));
});

app.post("/editGame", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    var body = req.body || {};
    var title = String(body.title || "").trim();
    if(title){
        await updatePromise('Games', 
            {gameId: Number(body.gameId)},
            {$set: {
                title: title,
                genre: String(body.genre || "").trim(),
                description: String(body.description || "").trim()
        }});
    }
    res.sendFile(path.join(__dirname, "manageGames.html"));
});

app.post("/deleteGame", async (req, res)=>{
    if(!(await requireAdmin(req, res))) return;
    var gameId = Number((req.body || {}).gameId);
    await deletePromiseMany('Games', {gameId: gameId});
    await deletePromiseMany('Reviews', {gameId: gameId});
    res.sendFile(path.join(__dirname, "manageGames.html"));
});

app.post("/adminDeleteReview", async(req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    var body = req.body || {};
    await deletePromiseMany('Reviews', {
        username: body.user,
        gameId: Number(body.gameId)
    });
    res.sendFile(path.join(__dirname, "manageReviews.html"));
});

app.post("/restrictUser", async (req, res) =>{
    if(!(await requireAdmin(req, res))) return;
    var body = req.body || {};
    var target = await findPromise('Users', {username: body.user});
    if(target && !checkAdmin(target)){
        await updatePromise('Users', 
            {username: target.username},
            {$set: 
            {restricted:
                body.restricted === true
            }});
    }
    res.sendFile(path.join(__dirname, "manageUsers.html"));
});

// game's average rating for display
function averageRating(game, reviewList) {
    var totalRating = 0;
    var ratingCount = 0;
    for (var i = 0; i < reviewList.length; i++) {
        if (reviewList[i].gameId == game.gameId) {
            totalRating += reviewList[i].rating;
            ratingCount++;
        }
    }
    game.reviewCount = ratingCount;
    if (ratingCount == 0) {
        game.avgRating = 0;
    }
    else {
        // rounded for 1 dec
        game.avgRating = Math.round(totalRating / ratingCount * 10) / 10;
    }
}

//Checks admin status
function checkAdmin(user_tuple){
    if( user_tuple != null && user_tuple.role === "admin"){
        return true
    }
    return false;
}

/* ===================
    Database Code
*/ 

// Initial Function that starts the DB with 3 collections and some data 
async function createCollectionPromise(){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect()
        console.log('Connected to MongoDB');
        var db = client.db('337ProjectDB')
        var existing = (await db.listCollections().toArray()).map(c => c.name);
        
        for(var name of ['Users', 'Reviews', 'Games']){
            if(!existing.includes(name)){
                await db.createCollection(name);
                console.log('Created collection:', name);
            }else{
                console.log('Already exists:', name);
            }
        }
        await db.collection('Users').createIndex({username: 1}, {unique: true});
        await db.collection('Games').createIndex({gameId: 1}, {unique: true});
        await db.collection('Reviews').createIndex({revId: 1}, {unique: true});
    }catch(err){
        if(err!=null){
            console.log(err);
        }
    }finally{
        await client.close();
    }

    await insertPromiseMany('Users', [
        {'username':'tyrik', 'password':hashPassword('1234'), 'role':'admin', 'restricted':false},
        {'username':'tiffany', 'password':hashPassword(''), 'role':'admin', 'restricted':false},
        {'username':'elle', 'password':hashPassword(''), 'role':'admin', 'restricted':false}
    ], 'username');
    await insertPromiseMany('Games', [
        {'gameId':0,
            'title':'Terraria', 
            'genre':'Action, Adventure, Survival',
            'description':
                `The best game of all time. Played by people who have endless motion.`},
        {'gameId':1,
            'title':'Marvel Rivals',
            'genre':'Action, Hero-Shooter, Hot-Garbage',
            'description':
            `Satan's newest level of hell.`}
    ], 'gameId');
    await insertPromiseMany('Reviews', [
        {'revId':0,'username':'tyrik', 'gameId':0, 'rating':5,
            'text':`Anyone who has never played this game have never
            experienced true happiness before.`},
    ], 'revId');
}

//Inserts a list of objects(scheme) into a collection
async function insertPromiseMany(collection, dataObjList, key){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var coll = client.db('337ProjectDB').collection(collection);
        var newKeys = dataObjList.map(obj => obj[key]);

        //finds which of the added items already exist in the database
        var found = await coll.find({[key]: {$in: newKeys}}).toArray();
        var existingKeys = found.map(doc => doc[key]);

        // finds and keeps only the new additions
        var toInsert = dataObjList.filter(obj => !existingKeys.includes(obj[key]));
        if(toInsert.length === 0){
            console.log('Everything Already Inserted in', collection);
            return 0;
        }
        await coll.insertMany(toInsert);
        console.log('Inserted', toInsert.length, 'documents into', collection);
        return toInsert.length;
    }catch(err){
        if(err!=null){
            console.log(err);
        }
        return 0;
    }finally{
        await client.close();
    }
}

//Finds and returns a specific tuple in the database
async function findPromise(collection, search){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var doc = await client.db('337ProjectDB').collection(collection).findOne(search);
        console.log('Found the Element');
        return doc;
    }catch(err){
        if(err!=null){
            console.log(err);
            return null;
        }
    }finally{
        await client.close();
    }
}

async function findPromiseMany(collection, searchList){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var doc = await client.db('337ProjectDB').collection(collection).find(searchList).toArray();
        console.log('Found Many Elements');
        return doc;
    } catch(err){
        if(err!=null){
            console.log(err);
            return [];
        }
    }finally{
        await client.close();
    }
}

//updates the first collection/doc matching filter
async function updatePromise(collection, filter, update){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var result = await client.db('337ProjectDB').collection(collection).updateOne(filter, update);
        return result.modifiedCount;
    } catch(err){
        if(err!=null){
            console.log(err);
            return null;
        }
    }finally{
        await client.close();
    }
}

async function deletePromiseMany(collection, filter){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var result = await client.db('337ProjectDB').collection(collection).deleteMany(filter);
        return result.deletedCount;
    } catch(err){
        if(err!=null){
            console.log(err);
            return null;
        }
    }finally{
        await client.close();
    }
}

async function attachTitles(reviews){
    var games = await findPromiseMany('Games', {});
    var title = {};
    for(var i = 0; i < games.length; i++){
        title[games[i].gameId] = games[i].title;
    }
    return reviews.map(r => ({
        username: r.username,
        gameId: r.gameId,
        title: title[r.gameId] || "(deleted game)",
        rating: r.rating,
        text: r.text
    }));
}

//Makes up a new Id for certain collections by taking the highest value and adding 1
async function getNextId(collection, idField){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var last = await client.db('337ProjectDB').collection(collection).find().sort({[idField]: -1}).limit(1).toArray();
        if(last.length === 0 || typeof last[0][idField] !== "number"){
            return 0;
        }
        return last[0][idField] + 1;
    }catch(err){
        if(err!=null){
            console.log(err);
        }
        return 0;
    }finally{
        await client.close();
    }
}

//Looks up username in the request body
async function getRequestUser(req){
    try{
        var username = String((req.body || {}).username || "").trim().toLowerCase();
        if(!username){
            return null;
        }
    return await findPromise('Users', {username: username});
    } catch(err){
        if(err !== null){
            console.log(err);
            return
        }
    }
}

// checks if a request requires an Admin
async function requireAdmin(req, res, reqJson){
    var user = await getRequestUser(req);
    if(checkAdmin(user)){
        return true;
    }
    if(reqJson){
        // Had to look up but basically it stops a request from anyone who is not admin
        res.status(403).json([]);
    }else{
        sendHome(res, user);
    }
    return false;
}

//Helper function meant for different home pages for admin and user
function sendHome(res, user){
    if(!user){
        return res.sendFile(path.join(__dirname, "login.html"));
    }
    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "homeAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "home.html"));
}


// Meant for password integrity
function hashPassword(password){
    return crypto.createHash("sha256").update(password || "").digest("hex");
}

//Checks a typed password against the stored
function verifyPassword(password, stored){
    if(typeof stored !== "string"){
        return false; //not a valid password
    }
    var storedBuffer = Buffer.from(stored, "hex");
    var testBuffer = Buffer.from(hashPassword(password || ""), "hex")
    if(storedBuffer.length !== testBuffer.length){
        return false; //not a sha256 hash
    }
    return crypto.timingSafeEqual(storedBuffer, testBuffer);
}

///////// Running Server on Localhost
createCollectionPromise().then(() =>{
    app.listen(8080, ()=>{ console.log('Server is running...'); });
});