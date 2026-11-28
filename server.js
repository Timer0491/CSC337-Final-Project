var express = require("express");
var path = require("path");
var crypto = require("crypto");
var {MongoClient} = require("mongodb");
var app = express();

// send the login page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"))
});

// send the login page
app.get("/createUser", (req, res) => {
    res.sendFile(path.join(__dirname, "createUser.html"))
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

