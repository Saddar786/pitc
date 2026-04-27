const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const client = axios.create({
  timeout: 20000,
  validateStatus: () => true
});

// 🔒 headers (important)
const HEADERS = {
  "User-Agent": "Mozilla/5.0",
  "Accept": "application/json, text/plain, */*",
  "Origin": "https://ccms.pitc.com.pk",
  "Referer": "https://ccms.pitc.com.pk/"
};

// 🔧 safe JSON
function safeParse(data) {
  try {
    return typeof data === "object" ? data : JSON.parse(data);
  } catch {
    return {
      error: "Non-JSON (blocked)",
      preview: String(data).slice(0, 200)
    };
  }
}

// 🔧 safe request wrapper
async function safeRequest(fn) {
  try {
    return await fn();
  } catch (e) {
    return {
      error: "Request failed",
      message: e.message
    };
  }
}

// 🔍 search
async function searchApi(payload) {
  const res = await client.post(
    "https://ccms.pitc.com.pk/api/search",
    payload,
    { headers: { ...HEADERS, "Content-Type": "application/json" } }
  );
  return safeParse(res.data);
}

// 👤 user
async function userApi(ref) {
  const res = await client.get(
    "https://ccms.pitc.com.pk/api/details/user",
    { params: { reference: ref }, headers: HEADERS }
  );
  return safeParse(res.data);
}

// 💰 bill
async function billApi(ref) {
  const res = await client.get(
    "https://ccms.pitc.com.pk/api/details/bill",
    { params: { reference: ref }, headers: HEADERS }
  );
  return safeParse(res.data);
}

// ⚡ feeder
async function feederApi(ref) {
  const res = await client.get(
    "https://ccms.pitc.com.pk/getFeederDetails",
    { params: { reference: ref }, headers: HEADERS }
  );
  return safeParse(res.data);
}

// 🚀 main route
app.get("/pitc", async (req, res) => {
  try {
    const input = (req.query.input || "").trim();

    if (!input) {
      return res.json({ error: "No input" });
    }

    let reference = null;
    let search = null;

    console.log("INPUT:", input);

    // CNIC
    if (/^\d{13}$/.test(input)) {
      search = await safeRequest(() => searchApi({ cnic: input }));
      reference = search?.data?.[0]?.REFNO;
    }

    // Mobile
    else if (/^03\d{9}$/.test(input)) {
      search = await safeRequest(() => searchApi({ mobile: input }));
      reference = search?.data?.[0]?.REFNO;
    }

    // Reference
    else if (/^\d{14}$/.test(input)) {
      reference = input;
      search = "Direct Reference Mode";
    }

    else {
      return res.json({ error: "Invalid input" });
    }

    console.log("REFERENCE:", reference);

    if (!reference) {
      return res.json({
        input,
        search,
        error: "No reference found"
      });
    }

    // APIs
    const user = await safeRequest(() => userApi(reference));
    const bill = await safeRequest(() => billApi(reference));
    const feeder = await safeRequest(() => feederApi(reference));

    return res.json({
      input,
      reference,
      search,
      user,
      bill,
      feeder
    });

  } catch (err) {
    return res.json({
      error: "Server crash",
      message: err.message
    });
  }
});

// root route
app.get("/", (req, res) => {
  res.send("PITC API Running");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on", PORT);
});
