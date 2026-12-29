
const defaultFoodItems = [
    {
        id: 1,
        name: "Paneer Tikka",
        category: "Starters",
        price: 220,
        description: "Marinated paneer grilled with Indian spices.",
        image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d2?w=600",
        available: true
    },
    {
        id: 2,
        name: "Veg Spring Rolls",
        category: "Starters",
        price: 160,
        description: "Crispy rolls filled with fresh vegetables.",
        image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600",
        available: true
    },
    {
        id: 3,
        name: "Butter Paneer Masala",
        category: "Main Course",
        price: 280,
        description: "Paneer cooked in a rich creamy tomato gravy.",
        image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
        available: true
    },
    {
        id: 4,
        name: "Veg Biryani",
        category: "Main Course",
        price: 240,
        description: "Aromatic basmati rice with delicious spices.",
        image: "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=600",
        available: true
    },
    {
        id: 5,
        name: "Margherita Pizza",
        category: "Pizza",
        price: 299,
        description: "Classic pizza with cheese and fresh tomatoes.",
        image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=600",
        available: true
    },
    {
        id: 6,
        name: "Farmhouse Pizza",
        category: "Pizza",
        price: 379,
        description: "Loaded with capsicum, onion and mushrooms.",
        image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600",
        available: true
    },
    {
        id: 7,
        name: "Cold Coffee",
        category: "Beverages",
        price: 120,
        description: "Chilled creamy coffee with chocolate flavour.",
        image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600",
        available: true
    },
    {
        id: 8,
        name: "Fresh Lime Soda",
        category: "Beverages",
        price: 80,
        description: "Refreshing lime drink, sweet or salted.",
        image: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=600",
        available: true
    },
    {
        id: 9,
        name: "Chocolate Brownie",
        category: "Desserts",
        price: 150,
        description: "Rich chocolate brownie served as a sweet treat.",
        image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600",
        available: true
    }
];

let foodItems = [];

// Load menu from MongoDB
const menuDataReady = (async () => {
    try {
        let response = await fetch("/api/menu");

        if (!response.ok) {
            throw new Error("Could not load menu from server.");
        }

        let savedMenu = await response.json();

        // Add default food items if the MongoDB menu is empty.
        if (savedMenu.length === 0) {
            for (const food of defaultFoodItems) {
                const addResponse = await fetch("/api/menu", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(food)
                });

                if (!addResponse.ok) {
                    throw new Error("Could not initialize default menu.");
                }
            }

            response = await fetch("/api/menu");

            if (!response.ok) {
                throw new Error("Could not reload menu.");
            }

            savedMenu = await response.json();
        }

        foodItems = savedMenu;

        console.log("Menu loaded from MongoDB successfully!");

        return foodItems;

    } catch (error) {
        console.error("Menu loading error:", error);

        alert("Unable to load the menu. Please check your server connection.");

        throw error;
    }
})();
