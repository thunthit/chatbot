// index.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.json());

// MySQL connection
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME
});

db.connect((err) => {
  if (err) throw err;
  console.log("Connected to MySQL");
});

// Webhook endpoint
app.post('/webhook', (req, res) => {
  const intent = req.body.queryResult.intent.displayName;
  console.log("Incoming intent:", intent);
  console.log("Request body:", JSON.stringify(req.body, null, 2));

  if (intent === "TrackOrderIntent") {
    console.log("Handling TrackOrderIntent");
    const orderId = req.body.queryResult.parameters.order_id;

    db.query('SELECT status FROM orders WHERE id = ?', [orderId], (err, results) => {
      if (err) {
        console.error("DB error:", err);
        return res.json({ fulfillmentText: "Sorry, an error occurred." });
      }

      if (results.length > 0) {
        const status = results[0].status;
        res.json({ fulfillmentText: `Your order status is currently: ${status}\n` });
      } else {
  res.json({
    fulfillmentText: 
      "❗ Sorry, we couldn’t find any order with that ID.\n" +
      "👉 Please double-check the order ID you entered.\n\n" +
      "Need help? Contact our support team:\n" +
      "📧 support@jumpstart.com\n" +
      "📞 +1-800-JUMP-123\n\n" +
      "Or try asking another question, such as:\n" +
      "🔹 How can I track my order?\n" +
      "🔹 Can I get refund information?"
  });
}
    });

  } else if (intent === "ProductInfoIntent") {
  console.log("Handling ProductInfoIntent");
  const productName = req.body.queryResult.parameters.product_name;

  db.query('SELECT name, description, price, stock FROM products WHERE name = ?', [productName], (err, results) => {
    if (err) {
      console.error("DB error:", err);
      return res.json({ fulfillmentText: "Sorry, I couldn't get the product info right now." });
    }

    if (results.length > 0) {
      const product = results[0];
      res.json({
        fulfillmentText: `🛍️ Product: ${product.name}\n📋 Description: ${product.description}\n💵 Price: $${product.price}\n📈 Stock:${product.stock}`
      });
    } else {
      res.json({
        fulfillmentText: `❗ I couldn’t find "${productName}" in our catalog.\n🔁 Please check the product name again or try something like:\n👉 "Show me Sparkling Necklace info"\n👉 "Do you have Burgundy Party Dress?"\n💬 Still stuck? Contact support:\n📧 support@jumpstart.com\n📞 +1-800-JUMP-123`
      });
    }
  });
}
 else if (intent === "StoreLocationIntent") {
  const city = req.body.queryResult.parameters.city;
  console.log("Handling StoreLocationIntent for city:", city || "All");

  let query = 'SELECT name, address, phone,open_hours, city FROM stores';
  let values = [];

  if (city && city.trim() !== '') {
    query += ' WHERE city = ?';
    values.push(city);
  }

  db.query(query, values, (err, results) => {
    if (err) {
      console.error("DB error:", err);
      return res.json({
        fulfillmentText: "Sorry, I couldn't get store locations right now.",
      });
    }

    if (results.length > 0) {
      let response = city
        ? `Here are our stores in ${city}:\n`
        : `Here are all our store locations:\n`;

      results.forEach((store) => {
     response += `\n🏙️ City: ${store.city}\n📍 Name: ${store.name}\n🏠 Address: ${store.address}\n📞 Phone: ${store.phone}\n⌚ ${store.open_hours}`;
        
    });

      res.json({ fulfillmentText: response });
    } else {
      res.json({
        fulfillmentText: city
          ? `Sorry, no stores found in ${city}.`
          : "Sorry, no stores found.",
      });
    }
  });
} else if (intent === "NearestStoreIntent") {
  const city = req.body.queryResult.parameters.city;
  console.log("Nearest store requested. City:", city);

  if (!city) {
    return res.json({
      fulfillmentText: "Which city are you in so I can find the nearest store?",
    });
  }

  db.query(
    'SELECT name, address, phone, open_hours FROM stores WHERE city = ? LIMIT 1',
    [city],
    (err, results) => {
      if (err) {
        console.error("DB error:", err);
        return res.json({
          fulfillmentText: "Sorry, something went wrong looking for the store.",
        });
      }

      if (results.length > 0) {
        const store = results[0];
        res.json({
          fulfillmentText: `The nearest store in ${city} is:\n📍 ${store.name}\n🏠 ${store.address}\n📞 ${store.phone}\n⌚ ${store.open_hours}`,
        });
      } else {
        res.json({ fulfillmentText: `Sorry, no stores found in ${city}.` });
      }
    }
  );
}
else {
    console.log("Unhandled intent:", intent);
    res.json({ fulfillmentText: "Intent not handled yet." });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
