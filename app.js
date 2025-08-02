const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema} = require("./schema.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wonderlust";

main()
.then(() => {
    console.log("connected to DB");
})
.catch((err) => {
    console.log(err);
});

async function main(){
    await mongoose.connect(MONGO_URL);
};

app.set("view engine", "ejs");
app.set("views",path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.send("Hello ")
});

const validateListing =(req, res,next)=> {
    let {error} =  listingSchema.validate(req.body);
    if (error){
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400,error);
    }else{
        next();
    }
}

//Index Route
app.get("/listings", wrapAsync(async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings});
})
);

// New Route
app.get("/listings/new", (req, res) =>{
    res.render("listings/new.ejs");
});

// Show Route
app.get("/listings/:id",wrapAsync (async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/show.ejs", { listing });
})
);

//create Route
app.post("/listings",validateListing, wrapAsync(async (req, res) => {
    const newListing = new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
    
})
);


// Edit Route
app.get("/listings/:id/edit", wrapAsync (async(req, res )=> {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        // This prevents crashing on invalid/missing ID
        return next(new ExpressError(404, "Listing Not Found"));
    }
    res.render("listings/edit.ejs", {listing});
})
);

// Update Route
app.put("/listings/:id",validateListing, wrapAsync (async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });
    res.redirect(`/listings/${id}`);
})
);

// Delete Route

app.delete("/listings/:id", wrapAsync (async (req, res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log (deletedListing);
    res.redirect("/listings");
})
);


// app.get("/testListing", async (req, res) =>{
//     let sampleListing =new Listing({
//         title: "My new villa ",
//         decription: "By the beach",
//         price: 12000,
//         location: "goa",
//         country: "India",
//     });

//     await sampleListing.save();
//     console.log ("sample was saved");
//     res.send("successful testing");
// });

app.use( (req, res, next) => {
    next(new ExpressError(404 ,"Page Not Found"));
}); 

app.use((err, req, res, next) =>{
   let { statusCode = 500, message = "Something went wrong"} = err;
   res.status(statusCode).render("error.ejs", { message});
//    res.status(statusCode).send(message);
});

app.listen(3000, () => {
    console.log ("server is running on port 3000");

});