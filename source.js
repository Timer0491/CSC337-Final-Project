// save the username when logged in
function storeUser() {
    var username = document.getElementById("username").value;
    var password = document.getElementById("password").value;
    window.localStorage.setItem("username", username);
    window.localStorage.setItem("password", password);
}

// Logout so session is gone
function logout() {
    window.localStorage.removeItem("username");
    window.localStorage.removeItem("password");
}

// send req give the username and show page it gives
function sendReq(url) {
    var username = window.localStorage.getItem("username");
    var body = {};
    if (username != null) {
        body = {"username": username};
    }
    fetch(url, {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.text();
    })
    .then(function(text) {
        document.open();
        document.write(text);
        document.close();
    })
    .catch(function(err) {
        console.log(err);
    });
}

// send req with username and other data like a game or review
function sendReqData(url, data) {
    var username = window.localStorage.getItem("username");
    if (username != null) {
        data.username = username;
    }
    fetch(url, {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(data)
    })
    .then(function(res) {
        return res.text();
    })
    .then(function(text) {
        document.open();
        document.write(text);
        document.close();
    })
    .catch(function(err) {
        console.log(err);
    });
}

// Show edit form for editing games
function showEditGame(id) {
    document.getElementById(id).style.display = "block";
}

// Hide edit form for editing games
function hideEditGame(id) {
    document.getElementById(id).style.display = "none";
}

// show username and restricted message if user is restricted
function loadUserProfile() {
    var username = window.localStorage.getItem("username");
    document.getElementById("username").innerText = username;
    var body = {"username": username};
    // get the user from database
    fetch("getUser", {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.json();
    })
    .then(function(user) {
        // if the user's restricted then display that message
        if(user.restricted) {
            document.getElementById("userRestricted").style.display = "block";
        }
    })
    .catch(function(err) {
        console.log(err);
    });
}

// user's reviews with edit and delete buttons
var userReviews = [];
function loadUserReviews() {
    var username = window.localStorage.getItem("username");
    var body = {"username": username};
    // get the users reviews from database
    fetch("userReviews", {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.json();
    })
    .then(function(reviewList) {
        userReviews = reviewList;
        document.getElementById("userReviewCount").innerText = userReviews.length;
        // if no reviews
        if (userReviews.length == 0) {
            document.getElementById("userReviews").innerText = "You haven't written any reviews!";
        }
        else {
            var reviewsHTML = "";
            // each review of the user
            for (var i = 0; i < userReviews.length; i++) {
                var review = userReviews[i];
                reviewsHTML += `
<p>
    ${review.title}: ${review.rating}/5 ${review.text}
    <button onclick="editUserReview(${i})">Edit</button>
    <button onclick="deleteUserReview(${i})">Delete</button>
</p>
                `
            }
            document.getElementById("userReviews").innerHTML = reviewsHTML;
        }
    })
    .catch(function(err) {
        console.log(err);
    });
}

// go to write review with the current review's gameid to update it to edit
function editUserReview(i) {
    window.localStorage.setItem("reviewGameId", userReviews[i].gameId)
    sendReq("review");
}

// remember currently game thats displayed and display it
function openGame(gameId) {
    window.localStorage.setItem("gameId", gameId);
    sendReq("game");
}

// show all of the reviews for a game
function loadGameReviews() {
    var gameId = window.localStorage.getItem("gameId");
    // game reviews from database
    fetch("gameReviews?gameId=" + gameId) 
    .then(function(res) {
        return res.json()
    })
    .then(function(reviewList) {
        var div = document.getElementById("reviews");
        // game has no reviews
        if (reviewList.length == 0) {
            div.innerText = "Theres no reviews.";
        }
        else {
            for(var i = 0; i < reviewList.length; i++) {
                var review = reviewList[i];
                var p = document.createElement("p");
                // add each review
                p.innerText = review.username + ": " + review.rating + "/5 " + review.text;
                div.appendChild(p);
            }
        }
    })
    .catch(function(err) {
        console.log(err);
    })
}

// review the game clicked on
function reviewGame() {
    var gameId = window.localStorage.getItem("gameId");
    window.localStorage.setItem("reviewGameId", gameId);
    sendReq("review");
}

// load admins for the manage users
function loadAdmins() {
    var username = window.localStorage.getItem("username");
    var body = {"username": username};
    // gets users from database
    fetch("userList", {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.json();
    })
    .then(function(userList) {
        // check if admins and add those users first
        var admins = "";
        for (var i = 0; i < userList.length; i++) {
            if(userList[i].role == "admin") {
                admins += `<p>${userList[i].username}</p>`;
            }
        }
        document.getElementById("adminList").innerHTML = admins;
    })
    .catch(function(err) {
        console.log(err);
    })
}

// delete the user review from delete button
function deleteUserReview(i) {
    // delete the review for the game id
    var review = {"gameId": userReviews[i].gameId};
    sendReqData("deleteReview", review);
}

// show all of the games in the game library
function loadGames() {
    var games = document.getElementById("gameList");
    // get all of the games from database
    fetch("gameList")
    .then(function(res) {
        return res.json();
    })
    .then(function(gameList) {
        // no games added
        if (gameList.length == 0) {
            games.innerText = "There's no games yet";
        }
        else {
            var gamesHTML = "";
            // add each game
            for (var i = 0; i < gameList.length; i++) {
                var game = gameList[i];
                var rating = "No reviews";
                if (game.reviewCount == 1) {
                    rating = "Average: " + game.avgRating + "/5 (1 review)";
                }
                else if (game.reviewCount > 1) {
                    rating = "Average: " + game.avgRating + "/5 (" + game.reviewCount + " reviews)";
                }
                // click on game title to open the individual game
                gamesHTML += `
<p>
    <a onclick="openGame(${game.gameId})">${game.title}</a> (${game.genre}) ${rating}
</p>
                `
            }
            games.innerHTML = gamesHTML;
        }
    })
    .catch(function(err) {
        console.log(err);
    })
}

// get the basic information of the game when a game is clicked
function loadGameInfo() {
    var gameId = window.localStorage.getItem("gameId");
    // get game from database
    var body = {"gameId": gameId};
    fetch("gameInfo", {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.json();
    })
    .then(function(game) {
        var title = document.getElementById("title");
        var genre = document.getElementById("genre");
        var avg = document.getElementById("average");
        var desc = document.getElementById("description");
        title.innerText = game.title;
        genre.innerText = game.genre;
        desc.innerText = game.description;
        var rating = "No reviews";
        if (game.reviewCount == 1) {
            rating = "Average: " + game.avgRating + "/5 (1 review)";
        }
        else if (game.reviewCount > 1) {
            rating = "Average: " + game.avgRating + "/5 (" + game.reviewCount + " reviews)";
        }
        avg.innerText = rating;  
    })
    .catch(function(err) {
        console.log(err);
    });
}

// send the review to server
function submitReview() {
    var rating = 0;
    var ratings = document.getElementsByName("rating");
    // see what rating is checked
    for (var i = 0; i < ratings.length; i++) {
        if (ratings[i].checked) {
            rating = ratings[i].value;
        }
    }
    var game = document.getElementById("gameSelected").value;
    var text = document.getElementById("review").value;
    var review = {"gameId": game, "rating": rating, "text": text};
    sendReqData("submitReview", review);
}

// admins add new games
function addGame() {
    var title = document.getElementById("title").value;
    var genre = document.getElementById("genre").value;
    var desc = document.getElementById("description").value;
    var game = {"title": title, "genre": genre, "description": desc};
    sendReqData("addGame", game);
}


// add all of the games to the select
function reviewGames() {
    // dooo
}

// shows all of the games for admins to be edited or delete
function loadManageGames() {
    /// doooo
}

// for the saving the game after editing button
function saveGame(i) {
 // dooo
}

// for deleteing the game button
function deleteGame(i) {
    // dooo
}

// show all of the reviews for admins and admins can delete
function loadManageReviews() {
    // dooo
}

// delete review from button
function deleteReview(i) {
    // dooo
}

// shows all of the users and restrict buttons for admins
function loadUsers() {
    // doooo
}

// for restrict button to either restrict them or not
function toggleRestrictUser(i) {
    // doooo
}

