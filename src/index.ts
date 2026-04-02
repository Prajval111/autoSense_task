import express from "express";
import fetch from "node-fetch";
const JSONStream = require("JSONStream");

const S3_URL = "https://take-home-test-assets.s3.eu-west-1.amazonaws.com/public/ce_stations.json";

const app = express();

app.get("/stations", async (req, res) => {
  try {
    const { latSw, lngSw, latNe, lngNe } = req.query;
    if (!latSw || !lngSw || !latNe || !lngNe) {
      return res.status(400).json({ error: "Missing query params" });
    }
    const box = { latSw: Number(latSw), lngSw: Number(lngSw), latNe: Number(latNe), lngNe: Number(lngNe) };
    if (Object.values(box).some(isNaN)) {
      return res.status(400).json({ error: "Invalid coordinates" });
    }

    const response = await fetch(S3_URL);
    if (!response.ok || !response.body) {
      return res.status(502).json({ error: `S3 fetch failed: ${response.status}` });
    }

    const results: any[] = [];
    const pipeline = (response.body as any).pipe(JSONStream.parse("*"));

    pipeline.on("data", (station: any) => {
      if (
        station.latitude >= box.latSw && station.latitude <= box.latNe &&
        station.longitude >= box.lngSw && station.longitude <= box.lngNe
      ) {
        results.push(station);
      }
    });

    pipeline.on("end", () => res.json(results));
    pipeline.on("error", (err: any) => res.status(500).json({ error: err.message }));
  } catch (err: any) {
    res.status(500).json({ error: "Internal server error", details: err.message });
  }
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
