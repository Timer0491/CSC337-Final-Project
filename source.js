// save the username when logged in
function storeUser() {
    var username = document.getElementById("username").value.trim().toLowerCase();
    window.localStorage.setItem("username", username);
}

// Logout so session is gone
function logout() {
    window.localStorage.removeItem("username");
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
<div class="listPanelItem">
    <span class="title">${review.title}:</span> <span class="secInfo">${review.rating}/5</span> - <span class="text">${review.text}</span>
    <br>
    <button onclick="editUserReview(${i})" class="button">Edit</button>
    <button onclick="deleteUserReview(${i})" class="button">Delete</button>
    <div class="line"></div>
</div>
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
            div.classList.add("extraNote");
            div.innerText = "There are no reviews.";
        }
        else {
            for(var i = 0; i < reviewList.length; i++) {
                var review = reviewList[i];
                var reviewDiv = document.createElement("div");
                // add each review
                reviewDiv.classList.add("listPanelItem");
                reviewDiv.innerHTML = `<span class="title">${review.username}:</span> <span class="secInfo">${review.rating}/5</span> - <span class="text">${review.text}</span>`;
                var line = document.createElement("div");
                line.classList.add("line");
                div.appendChild(reviewDiv);
                div.append(line);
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
                admins += `<div class="listPanelItem"><p class="title">${userList[i].username}</p></div>`;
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
                var rating = `<span class="extraNote">No reviews</span>`;
                if (game.reviewCount == 1) {
                    rating = `Average Rating: <span class="avgRating">${game.avgRating}/5</span> <span class="extraNote">(1 review)</span>`;
                }
                else if (game.reviewCount > 1) {
                    rating = `Average Rating: <span class="avgRating">${game.avgRating}/5</span> <span class="extraNote">(${game.reviewCount} reviews)</span>`;
                }
                // click on game title to open the individual game
                gamesHTML += `
<div class="authForm gameLibItem" onclick="openGame(${game.gameId}); return false;">
    <div class="title">${game.title}</div>
    <div class="genre">${game.genre}</div>
    <div class="rating">${rating}</div>
</div>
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
        var rating = `<span class="extraNote">No reviews</span>`;
        if (game.reviewCount == 1) {
            rating = `${game.avgRating}/5 <span class="extraNote">(1 review)</span>`;
        }
        else if (game.reviewCount > 1) {
            rating = `${game.avgRating}/5 <span class="extraNote">(${game.reviewCount} reviews)</span>`;
        }
        avg.innerHTML = rating;  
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
    // get all of the games from database
    fetch("gameList")
    .then(function(res) {
        return res.json();
    })
    .then(function(gameList) {
        var select = document.getElementById("gameSelected");
        // add all of the current game options
        for(var i = 0; i < gameList.length; i++) {
            select.innerHTML += `
<option value="${gameList[i].gameId}">${gameList[i].title}</option>
            `
        }
        // pre-select the game is updating or reviewing game from the game library
        var reviewGameId = window.localStorage.getItem("reviewGameId");
        if (reviewGameId != null) {
            select.value = reviewGameId;
            window.localStorage.removeItem("reviewGameId");
        }
    })
    .catch(function(err) {
        console.log(err);
    })
}

// shows all of the games for admins to be edited or delete
var manageGames = [];
function loadManageGames() {
    // get all of the games from database
    fetch("gameList")
    .then(function(res) {
        return res.json();
    })
    .then(function(gameList) {
        manageGames = gameList;
        var games = document.getElementById("gameList");
        // no games right now
        if (manageGames.length == 0) {
            games.innerText = "Theres no games in the library."
        }
        else {
            var gamesHTML = "";
            // add the games and the buttons
            for (var i = 0; i < manageGames.length; i++) {
                var game = manageGames[i];
                gamesHTML += `
<div class="listPanelItem">
    <span class="title">${game.title}</span>
    <br>
    <span class="secInfo">${game.genre}</span>
    <br>
    <span class="text">${game.description}</span>
    <br>
    <button onclick="showEditGame('editGame${i}')" class="button">Edit</button>
    <button onclick="deleteGame('${i}')" class="button">Delete</button>
    <div class="line"></div>
</div>
<div id="editGame${i}" style="display: none;">
    <div class="authForm manageGamesPanel">
        <form>
            <label for="editTitle${i}">Title:</label>
            <input type="text" id="editTitle${i}" class="typingInput">
            <br>
            <label for="editGenre${i}">Genre:</label>
            <input type="text" id="editGenre${i}" class="typingInput">
            <br>
            <label for="editDescription${i}">Description:</label>
            <br>
            <textarea id="editDescription${i}" rows="3" cols="40"></textarea>
            <br>
            <button type="button" onclick="saveGame(${i})" class="button">Save</button>
            <button type="button" onclick="hideEditGame('editGame${i}')" class="button">Cancel</button>
        </form>
    </div>
    <div class="line"></div>
</div>
                `
            }
            games.innerHTML = gamesHTML;
        }
        // put the game's current info in the edit box
        for (var i = 0; i < manageGames.length; i++) {
            var title = document.getElementById("editTitle" + i);
            var genre = document.getElementById("editGenre" + i);
            var desc = document.getElementById("editDescription" + i);
            title.value = manageGames[i].title;
            genre.value = manageGames[i].genre;
            desc.value = manageGames[i].description;
        }
    })
    .catch(function(err) {
        console.log(err);
    }) 
}

// for the saving the game after editing button
function saveGame(i) {
    var title = document.getElementById("editTitle" + i).value ;
    var genre = document.getElementById("editGenre" + i).value ;
    var desc = document.getElementById("editDescription" + i).value;
    var game = {"gameId": manageGames[i].gameId, "title": title, "genre": genre, "description": desc};
    sendReqData("editGame", game);
}

// for deleteing the game button
function deleteGame(i) {
    // delete game which also means the reviews for it
    var game = {"gameId": manageGames[i].gameId};
    sendReqData("deleteGame", game);
}

// show all of the reviews for admins and admins can delete
var allReviews = [];
function loadManageReviews() {
    var username = window.localStorage.getItem("username");
    var body = {"username": username};
    fetch("allReviews", {
        "method": "POST",
        "headers": {"Content-Type": "application/json"},
        "body": JSON.stringify(body)
    })
    .then(function(res) {
        return res.json();
    })
    .then(function(reviewList) {
        allReviews = reviewList;
        var reviews = document.getElementById("reviewList");
        if (allReviews.length == 0) {
            reviews.innerText = "There's no reviews.";
        }
        else {
            var reviewsHTML = "";
            // all of the reviews with a delete button for admins
            for (var i = 0; i < allReviews.length; i++) {
                var review = allReviews[i];
                reviewsHTML += `
<div class="listPanelItem">
    <span class="title">${review.title}</span>
    <br>
    <span class="secInfo">${review.username}</span>
    <br>
    <span class="text">${review.rating}/5 - ${review.text}</span>
    <br>
    <button onclick="deleteReview('${i}')" class="button">Delete</button>
    <div class="line"></div>
</div>
                `
            }
            reviews.innerHTML = reviewsHTML;
        }
    })
    .catch(function(err) {
        console.log(err);
    });
}

// delete review from button
function deleteReview(i) {
    var review = {"user": allReviews[i].username, "gameId": allReviews[i].gameId};
    sendReqData("adminDeleteReview", review);
}

// shows all of the users and restrict buttons for admins
var regUsers = [];
function loadUsers() {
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
        // only do non admins
        for (var i = 0; i < userList.length; i++) {
            if (userList[i].role != "admin") {
                regUsers.push(userList[i]);
            }
        }
        var users = document.getElementById("userList");
        // no nonadmin users
        if (regUsers.length == 0) {
            users.innerText = "There's no users :("
        }
        else {
            var usersHTML = ""
            // give all the users and the restrict button
            for (var i = 0; i < regUsers.length; i++) {
                var user = regUsers[i];
                var restrictStatus = "";
                var buttonText = "Restrict";
                if (user.restricted) {
                    restrictStatus = "(Restricted)";
                    buttonText = "Unrestrict";
                }
                usersHTML += `
<p>
    ${user.username} - <span style="color: red;">${restrictStatus}</span>
    <button onclick="toggleRestrictUser(${i})" class="button">${buttonText}</button>
</p>
                `
            }
            users.innerHTML = usersHTML;
        }
    })
    .catch(function(err) {
        console.log(err);
    });
}

// for restrict button to either restrict them or not
function toggleRestrictUser(i) {
    // user to be restricted or not and then inverse their current status
    var user = {"user": regUsers[i].username, "restricted": !regUsers[i].restricted};
    sendReqData("restrictUser", user);
}