
import User from "../models/User.js";
import Contact from "../models/Contact.js";


// ======================================
// ADD FRIEND
// ======================================

export const addContact = async (req, res) => {

    try {

        // Get the logged-in user's ID from JWT
        const userId = req.user.id;

        // Get the friend's ID from the frontend
        const contactId = req.body.contactId;


        // Check whether contact ID was provided
        if (!contactId) {
            return res.status(400).json({
                success: false,
                message: "Contact ID is required"
            });
        }


        // Check whether user is trying to add themselves
        if (userId.toString() === contactId.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot add yourself"
            });
        }


        // Check whether the friend exists in MongoDB
        const friend = await User.findById(contactId);

        if (!friend) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }


        // Check whether friendship already exists
        const existingContact = await Contact.findOne({
            user: userId,
            contact: contactId
        });

        if (existingContact) {
            return res.status(409).json({
                success: false,
                message: "Friend already added"
            });
        }


        // Create mutual friendship
        await Contact.create([
            {
                user: userId,
                contact: contactId
            },
            {
                user: contactId,
                contact: userId
            }
        ]);


        // Send success response
        return res.status(201).json({
            success: true,
            message: "Friend added successfully"
        });


    } catch (error) {

        console.log("Add Contact Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};


// ======================================
// GET ALL FRIENDS
// ======================================

export const getContacts = async (req, res) => {

    try {

        // Get logged-in user's ID
        const userId = req.user.id;


        // Find all contacts of this user
        const contacts = await Contact.find({
            user: userId
        })

        // Get friend's name and email from User collection
        .populate("contact", "fullName email");


        return res.status(200).json({
            success: true,
            contacts: contacts
        });


    } catch (error) {

        console.log("Get Contacts Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};


// ======================================
// REMOVE FRIEND
// ======================================

export const removeContact = async (req, res) => {

    try {

        // Get logged-in user's ID
        const userId = req.user.id;

        // Get friend's ID from URL
        const contactId = req.params.id;


        // Delete both friendship records
        const result = await Contact.deleteMany({

            $or: [
                {
                    user: userId,
                    contact: contactId
                },
                {
                    user: contactId,
                    contact: userId
                }
            ]

        });


        if (result.deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Friendship not found"
            });
        }


        return res.status(200).json({
            success: true,
            message: "Friend removed successfully"
        });


    } catch (error) {

        console.log("Remove Contact Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

};

// SEARCH USERS
export const searchUsers = async (req, res) => {
    try {

        // Get the search text from the URL
        const searchText = req.query.search;

        // Check if search text is empty
        if (!searchText || searchText.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Please enter a name or email to search"
            });
        }

        // Find users whose name or email matches the search text
        // Do not show the currently logged-in user
        const users = await User.find({
            _id: { $ne: req.user.id },
            $or: [
                { fullName: { $regex: searchText, $options: "i" } },
                { email: { $regex: searchText, $options: "i" } }
            ]
        }).select("fullName email");

        return res.status(200).json({
            success: true,
            users: users
        });

    } catch (error) {
        console.log("Search Users Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};