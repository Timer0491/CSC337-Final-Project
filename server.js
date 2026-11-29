var express = require("express");
var path = require("path");
var crypto = require("crypto"); //Thank you Tiffany Or Elle, whoever made this -Ty
var {MongoClient} = require("mongodb");
var app = express();

// send the login page
app.get("/", (req, res) => {
    loadDatabase();
    res.sendFile(path.join(__dirname, "login.html"))
});

// send the login page
app.get("/createUser", (req, res) => {
    res.sendFile(path.join(__dirname, "createUser.html"))
});

// send usercreated
app.post("/userCreated", (req, res) => {
    res.sendFile(path.join(__dirname, "userCreated.html"))
});

// send home
app.post("/home", (req, res) => {
    res.sendFile(path.join(__dirname, "home.html"))
});

// send games
app.post("/game", (req, res) => {
    res.sendFile(path.join(__dirname, "game.html"))
});

// send review
app.post("/review", (req, res) => {
    res.sendFile(path.join(__dirname, "review.html"))
});

// send review
app.post("/submitReview", (req, res) => {
    res.sendFile(path.join(__dirname, "submitReview.html"))
});

// send the source code
app.get("/source.js", (req, res) => {
    res.sendFile(path.join(__dirname, "source.js"))
});

// send the css
app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "style.css"))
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

/*
    Database Code
*/
// Main DB function
function loadDatabase(){
    createCollectionPromise();
}

///////// Database Helper Functions
// Initial Function that starts the DB with 3 collections
async function createCollectionPromise(){
    var client = new MongoClient('mongodb://127.0.0.1:27017/') // Change for future reference
    try{
        await client.connect()
        console.log('Connected to MongoDB');
        const db = client.db('337ProjectDB');
        const existing = (await db.listCollections().toArray()).map(c => c.name);
        
        for(const name of ['Users', 'Reviews', 'Games']){
            if(!existing.includes(name)){
                await db.createCollection(name);
                console.log('Created collection:', name);
            }else{
                console.log('Already exists:', name);
            }
        }

        await insertPromiseMany(db, 'Users', [
            {'username':'Tyrik', 'password':'1234', 'account':'admin', 'restricted':false},
            {'username':'Tiffany', 'password':'', 'account':'admin', 'restricted':false},
            {'username':'Elle', 'password':'', 'account':'admin', 'restricted':false}
        ]);
        await insertPromiseMany(db, 'Games', [
            {'gameID':'123456',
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
        await insertPromiseMany(db, 'Reviews', [
            {'username':'Tyrik', 'gameID':'123456', 'rating':'5',
                'text':`Anyone who has never played this game have never
                experienced true happiness before.`},
        ]);
    }catch(err){
        if(err!=null){
            console.log(err);
        }
    }finally{
        await client.close();
    }
}

async function insertPromiseMany(db, collection, dataObjList){
    var coll = db.collection(collection);
    var usernames = dataObjList.map(obj => obj.username);
    var found = await coll.find({username: {$in: usernames}}).toArray();
    var existingNames = found.map(doc => doc.username);

    for(var name of existingNames){
        console.log('Already exists:', name);
    }
    
    const toInsert = dataObjList.filter(obj => !existingNames.includes(obj.username));
    if(toInsert.length === 0){
        console.log('Everthing Already Inserted');
        return;
    }
    await coll.insertMany(dataObjList);
    console.log('Insertion Achieved on', toInsert.length, 'documents');
}

//TEsting for running
app.listen(8080, ()=>{
    console.log('Server is running...');
});