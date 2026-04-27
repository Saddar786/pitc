const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  res.send("PITC API Running");
});

app.get("/pitc", async (req, res) => {
  try {
    const input = req.query.input;
    let reference = null;
    let searchData = null;

    if (!input) return res.json({ error: "No input" });

    // 🔍 Detect
    if (/^\d{13}$/.test(input)) {
      let r = await axios.post("https://ccms.pitc.com.pk/api/search", { cnic: input });
      searchData = r.data;
      reference = r.data?.data?.[0]?.REFNO;

    } else if (/^03\d{9}$/.test(input)) {
      let r = await axios.post("https://ccms.pitc.com.pk/api/search", { mobile: input });
      searchData = r.data;
      reference = r.data?.data?.[0]?.REFNO;

    } else if (/^\d{14}$/.test(input)) {
      reference = input;
      searchData = "Direct Reference Mode";

    } else {
      return res.json({ error: "Invalid input" });
    }

    if (!reference) return res.json({ search: searchData, error: "No reference found" });

    const user = await axios.get("https://ccms.pitc.com.pk/api/details/user", {
      params: { reference }
    });

    const bill = await axios.get("https://ccms.pitc.com.pk/api/details/bill", {
      params: { reference }
    });

    const feeder = await axios.get("https://ccms.pitc.com.pk/getFeederDetails", {
      params: { reference }
    });

    res.json({
      input,
      reference,
      search: searchData,
      user: user.data,
      bill: bill.data,
      feeder: feeder.data
    });

  } catch (err) {
    res.json({ error: err.message });
  }
});

app.listen(3000, () => console.log("Server running"));
