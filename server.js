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

//////////////////////Post Methods Below
// send the login page via POST-----------This took so long to debug -_-
app.post("/", async (req, res) => { // Checks if username and password matches
    var {username, password} = req.body || {};
    var user = await findPromise('Users', {username: username});

    if(!user || !verifyPassword(password, user.password)){
        return res.sendFile(path.join(__dirname, "loginFailed.html"));
    }

    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "homeAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "home.html"));
});

// send the createUser via POST-----------This took so long to debug -_-
app.post("/createUser", async (req, res) => { //stores the username and password into the database
    var {username, password, role} = req.body || {};
    var newUser = [{
        username: username,
        password: hashPassword(password),   //Stored as a "salt:hash"
        account: role,
        restricted: false
    }];
    if(username !== '' && password !== '' && role !== ''){
        var inserted = await insertPromiseMany('Users', newUser);
    } else {
        return res.sendFile(path.join(__dirname, "createUserEmpty.html"));
    }
    if(inserted === 0){
        return res.sendFile(path.join(__dirname, "createUserTaken.html"))
    }

    res.sendFile(path.join(__dirname, "userCreated.html"))
});

// send usercreated
app.post("/userCreated", (req, res) => {
    res.sendFile(path.join(__dirname, "userCreated.html"))
});

// send home
app.post("/home", async (req, res) => {
    var {username} = req.body || {};
    var user = await findPromise('Users', {username: username});

    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "homeAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "home.html"))
});

// send games
app.post("/game", async (req, res) => {
    var {username} = req.body || {};
    var user = await findPromise('Users', {username: username});

    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "gameAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "game.html"))
});

// send gameLibrary
app.post("/gameLibrary", async (req, res) => {
    var {username} = req.body || {};
    var user = await findPromise('Users', {username: username});

    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "gameLibraryAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "gameLibrary.html"))
});

// send review
app.post("/review", async (req, res) => {
    var {username} = req.body || {};
    var user = await findPromise('Users', {username: username});

    if(checkAdmin(user)){
        return res.sendFile(path.join(__dirname, "reviewAdmin.html"));
    }
    res.sendFile(path.join(__dirname, "review.html"));
});

// send submit review (needs to be worked on)
app.post("/submitReview", (req, res) => {
    res.sendFile(path.join(__dirname, "submitReview.html"))
});

//// Admin only tabs
// sends the Manage Games html as /adminGames
app.post("/adminGames", async (req, res) =>{
    return res.sendFile(path.join(__dirname, "manageGames.html"));
});

// sends the Manage Reviews html as /adminReviews
app.post("/adminReviews", async (req, res) =>{
    return res.sendFile(path.join(__dirname, "manageReviews.html"));
});

// sends the Manage Users html as /adminUsers
app.post("/adminUsers", async (req, res) =>{
    return res.sendFile(path.join(__dirname, "manageUsers.html"));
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
    if(user_tuple.account === "admin" && user_tuple != null){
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
        var db = client.db('337ProjectDB');
        var existing = (await db.listCollections().toArray()).map(c => c.name);
        
        for(var name of ['Users', 'Reviews', 'Games']){
            if(!existing.includes(name)){
                await db.createCollection(name);
                console.log('Created collection:', name);
            }else{
                console.log('Already exists:', name);
            }
        }
    }catch(err){
        if(err!=null){
            console.log(err);
        }
    }finally{
        await client.close();
    }

    await insertPromiseMany('Users', [
        {'username':'Tyrik', 'password':hashPassword('1234'), 'account':'admin', 'restricted':false},
        {'username':'Tiffany', 'password':hashPassword(''), 'account':'admin', 'restricted':false},
        {'username':'Elle', 'password':hashPassword(''), 'account':'admin', 'restricted':false}
    ]);
    await insertPromiseMany('Games', [
        {'gameId':'123456',
            'title':'Terraria', 
            'genre':'Action, Adventure, Survival',
            'description':
                `The best game of all time. Played by people who have endless motion.`},
        {'gameID':'78910',
            'title':'Marvel Rivals',
            'genre':'Action, Hero-Shooter, Hot-Garbage',
            'description':
            `Satan's newest level of hell.`}
    ]);
    await insertPromiseMany('Reviews', [
        {'username':'Tyrik', 'gameID':'123456', 'rating':'5',
            'text':`Anyone who has never played this game have never
            experienced true happiness before.`},
    ]);
}

//Inserts a list of objects(scheme) into a collection
async function insertPromiseMany(collection, dataObjList){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect();
        var coll = client.db('337ProjectDB').collection(collection);
        var usernames = dataObjList.map(obj => obj.username);
        var found = await coll.find({username: {$in: usernames}}).toArray();
        var existingNames = found.map(doc => doc.username);

        for(var name of existingNames){
            console.log('Already exists:', name);
        }

        var toInsert = dataObjList.filter(obj => !existingNames.includes(obj.username));
        if(toInsert.length === 0){
            console.log('Everthing Already Inserted');
            return;
        }
        await coll.insertMany(dataObjList);
        console.log('Insertion Achieved on', toInsert.length, 'documents');
        return toInsert.length;
    }catch(err){
        if(err!=null){
            console.log(err);
        }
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

// returns a string of "salt:hash" to store in database
// Meant for password integrity
function hashPassword(password){
    var salt = crypto.randomBytes(16).toString("hex");
    var hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return salt + ":" + hash;
}

//Checks a typed password against the stored "salt:hash"
function verifyPassword(password, stored){
    if(typeof stored !== "string" || !stored.includes(":")){
        return false; //not a salted hash value
    }
    var [salt, hash] = stored.split(":");
    var hashBuffer = Buffer.from(hash, "hex");
    var testBuffer = crypto.scryptSync(password, salt, 64);
    if(hashBuffer.length !== testBuffer.length){
        return false;
    }
    return crypto.timingSafeEqual(hashBuffer, testBuffer);
}

///////// Running Server on Localhost
createCollectionPromise().then(() =>{
    app.listen(8080, ()=>{ console.log('Server is running...'); });
});